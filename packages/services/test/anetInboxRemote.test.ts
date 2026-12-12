import { createServer, type Server, type ServerResponse } from "node:http";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createANetInboxService } from "../src/anet-inbox/anetInboxService.js";
import type { IANetInboxService } from "../src/anet-inbox/contract.js";
import { createANetInboxClient } from "../src/anet-inbox/inboxClient.js";
import { readInboxJoinText } from "../src/anet-inbox/remoteContract.js";
import { scopeANetInboxServiceForRemoteControl } from "../src/anet-inbox/remoteControl.js";
import type { ServiceLogger } from "../src/logger/serviceLogger.js";

/* Other computers, their tasks and collaborator grants of the Host's ANet Inbox service
   (specs/anet-inbox-link.md, "Other computers"), against a fake Inbox on a Unix socket in a
   temporary directory. The responses follow ANet Inbox 0.3.0 (internal/localapi upstreamRoutes and
   ownerRoutes, internal/core/upstream.go and peer.go, internal/store): JSON as Go encodes it, with
   omitempty fields left out, refusals as HTTP 422 with {error, message}. An Inbox 0.2.0 answers the
   new paths as Go's ServeMux does: 404 "404 page not found" in plain text, or 405 for a method of a
   known path. This test never connects to a real Inbox. */

interface Recorded {
  readonly method: string;
  readonly path: string;
  readonly query: URLSearchParams;
  readonly body: Record<string, unknown>;
}

/** An anet node AID: 59 characters, "bafy" and base32 in lower case. */
const aidOf = (seed: string) => `bafy${seed}${"q".repeat(55)}`.slice(0, 59);
const SELF_AID = aidOf("desk");
const SERVER_AID = aidOf("buildserver");
const ALICE_AID = aidOf("alice");

const NOW = Math.floor(Date.now() / 1000);

function joinText(overrides: { aid?: string; code?: string; name?: string; exp?: number } = {}) {
  return `anet-inbox:1;aid=${overrides.aid ?? SERVER_AID};code=${overrides.code ?? "ABCDE-FGHIJ"};name=${overrides.name ?? "Build server"};exp=${overrides.exp ?? NOW + 180}`;
}

/** store.Upstream as Go encodes it: peer and allowed_by_us are omitted when false. */
const SERVER_UPSTREAM = {
  aid: SERVER_AID,
  name: "Build server",
  added: NOW - 3_600,
  allowed_by_us: true,
};
const ALICE_UPSTREAM = { aid: ALICE_AID, name: "Alice's server", added: NOW - 600, peer: true };

/** core.MirrorTask: store.RemoteTask flattened, with inbox_name, peer and waiting. */
const MIRROR_TASK = {
  inbox: SERVER_AID,
  id: "t-remote-1",
  thread: "claude:anet-card",
  title: "Run the firmware tests",
  app: "claude-code",
  agent: "Claude Code",
  host: "Build server",
  state: "waiting",
  progress: { state: "running", ev: "milestone", step: "Flash the board", n: 2, of: 4 },
  started: NOW - 900,
  created: NOW - 900,
  updated: NOW - 60,
  inbox_name: "Build server",
  waiting: ["a-remote-1"],
};
const MIRROR_TASK_RUNNING = {
  inbox: SERVER_AID,
  id: "t-remote-2",
  thread: "claude:docs",
  title: "Rewrite the install page",
  state: "running",
  created: NOW - 400,
  updated: NOW - 30,
  inbox_name: "Build server",
};

type Scripted = { readonly status: number; readonly body: unknown } | "hang";

class FakeInbox {
  readonly recorded: Recorded[] = [];
  /** ANet Inbox 0.2.0: no upstream mirror, no join, no collaborator grants. */
  version: "0.2.0" | "0.3.0" = "0.3.0";
  upstreams: Record<string, unknown>[] = [SERVER_UPSTREAM, ALICE_UPSTREAM];
  mirror: Record<string, unknown>[] = [MIRROR_TASK, MIRROR_TASK_RUNNING];
  /** Scripted answers by "METHOD path"; the default handlers answer otherwise. */
  readonly scripted = new Map<string, Scripted>();
  private server: Server | null = null;
  private readonly hanging = new Set<ServerResponse>();

  constructor(private readonly socketPath: string) {}

  async start(): Promise<void> {
    this.server = createServer((req, res) => {
      const chunks: Buffer[] = [];
      req.on("data", (chunk: Buffer) => chunks.push(chunk));
      req.on("end", () => {
        const url = new URL(req.url ?? "/", "http://inbox");
        const text = Buffer.concat(chunks).toString("utf8");
        const entry = {
          method: req.method ?? "",
          path: url.pathname,
          query: url.searchParams,
          body: text ? (JSON.parse(text) as Record<string, unknown>) : {},
        };
        this.recorded.push(entry);
        this.handle(entry, res);
      });
    });
    await new Promise<void>((resolve) => this.server!.listen(this.socketPath, resolve));
  }

  async stop(): Promise<void> {
    for (const res of this.hanging) res.destroy();
    if (!this.server) return;
    this.server.closeAllConnections();
    await new Promise<void>((resolve) => this.server!.close(() => resolve()));
    this.server = null;
  }

  calls(method: string, path: string): Recorded[] {
    return this.recorded.filter((entry) => entry.method === method && entry.path === path);
  }

  private handle(entry: Recorded, res: ServerResponse): void {
    const { method, path, body, query } = entry;
    const scripted = this.scripted.get(`${method} ${path}`);
    if (scripted === "hang") {
      this.hanging.add(res);
      return;
    }
    if (scripted) {
      sendJson(res, scripted.status, scripted.body);
      return;
    }
    if (method === "GET" && path === "/v1/status") {
      sendJson(res, 200, {
        aid: SELF_AID,
        name: "Desk",
        version: this.version,
        contract: "1.1",
        features: ["ask", "result", "status", "read", "voice", "task", "question", "multi", "pull"],
        config_writer: false,
        devices: [],
        pending: [],
        outbox: {},
        node_up: true,
      });
      return;
    }
    if (method === "GET" && path === "/v1/upstreams") {
      sendJson(res, 200, { inboxes: this.upstreams });
      return;
    }
    if (method === "POST" && path === "/v1/upstreams") {
      if (typeof body.aid !== "string" || body.aid.length !== 59) {
        sendJson(res, 422, { error: "bad_aid", message: `not an AID: ${String(body.aid)}` });
        return;
      }
      this.upstreams.push({ aid: body.aid, name: body.name, added: NOW, peer: body.peer === true });
      sendJson(res, 200, { ok: true });
      return;
    }
    if (method === "POST" && path === "/v1/upstreams/remove") {
      const before = this.upstreams.length;
      this.upstreams = this.upstreams.filter((entry) => entry.aid !== body.aid);
      if (this.upstreams.length === before) {
        sendJson(res, 422, {
          error: "unknown_request",
          message: `no Inbox ${String(body.aid)} among this machine's upstreams`,
        });
        return;
      }
      sendJson(res, 200, { ok: true });
      return;
    }
    if (this.version === "0.2.0") {
      // Go's ServeMux: an unknown path is 404 in plain text.
      notFound(res);
      return;
    }
    if (method === "POST" && path === "/v1/upstreams/join") {
      const text = String(body.text ?? "");
      if (!text.startsWith("anet-inbox:1;")) {
        sendJson(res, 422, { error: "bad_pair", message: "not an ANet Inbox pairing text" });
        return;
      }
      const upstream = { aid: SERVER_AID, name: "Build server", added: NOW, allowed_by_us: true };
      this.upstreams = [...this.upstreams.filter((entry) => entry.aid !== SERVER_AID), upstream];
      sendJson(res, 200, upstream);
      return;
    }
    const upstreamTasks = /^\/v1\/upstreams\/(?:([^/]+)\/)?tasks$/.exec(path);
    if (method === "GET" && (path === "/v1/upstreams/tasks" || upstreamTasks)) {
      const inbox = path === "/v1/upstreams/tasks" ? "" : decodeURIComponent(upstreamTasks![1]!);
      const state = query.get("state") || "open";
      const ended = (task: Record<string, unknown>) =>
        ["done", "failed", "cancelled"].includes(String(task.state));
      const tasks = this.mirror.filter(
        (task) =>
          (inbox === "" || task.inbox === inbox) &&
          (state === "all" || (state === "ended" ? ended(task) : !ended(task))),
      );
      sendJson(res, 200, { tasks });
      return;
    }
    const hello = /^\/v1\/upstreams\/([^/]+)\/hello$/.exec(path);
    if (method === "POST" && hello) {
      sendJson(res, 200, {
        inbox: {
          aid: decodeURIComponent(hello[1]!),
          name: "Build server",
          version: "0.3.0",
          contract: "1.1",
          features: [
            "ask",
            "result",
            "status",
            "read",
            "voice",
            "task",
            "question",
            "multi",
            "pull",
          ],
        },
        device: {
          aid: SELF_AID,
          kind: "desktop",
          name: "Desk",
          features: ["ask", "result", "status", "task", "question", "multi"],
          limits: { text: 16000 },
          max_risk: 2,
          added: NOW - 3_600,
          allowed_by_us: false,
          contract: "1.1",
          hello_at: NOW,
        },
        time: NOW,
      });
      return;
    }
    const refresh = /^\/v1\/upstreams\/([^/]+)\/tasks\/refresh$/.exec(path);
    if (method === "POST" && refresh) {
      sendJson(res, 200, { tasks: 2 });
      return;
    }
    notFound(res);
  }
}

function sendJson(res: ServerResponse, status: number, value: unknown): void {
  if (res.destroyed) return;
  res.writeHead(status, { "content-type": "application/json" });
  res.end(`${JSON.stringify(value)}\n`);
}

function notFound(res: ServerResponse): void {
  res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
  res.end("404 page not found\n");
}

function fakeLogger(): ServiceLogger {
  return { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() };
}

let dir: string;
let socketPath: string;
let inbox: FakeInbox;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "anet-inbox-remote-"));
  await mkdir(join(dir, "run"));
  socketPath = join(dir, "run", "inbox.sock");
  inbox = new FakeInbox(socketPath);
});

afterEach(async () => {
  await inbox.stop();
  await rm(dir, { recursive: true, force: true });
});

function service(overrides: Parameters<typeof createANetInboxService>[0] = {}): IANetInboxService {
  return createANetInboxService({
    resolveSocket: () => ({ supported: true, socketPath }),
    createClient: (path) =>
      createANetInboxClient({ socketPath: path, timeoutMs: 2_000, remoteTimeoutMs: 2_000 }),
    logger: fakeLogger(),
    ...overrides,
  });
}

function connected<T extends { state: string }>(reply: T): Extract<T, { state: "connected" }> {
  if (reply.state !== "connected") throw new Error(`not connected: ${reply.state}`);
  return reply as Extract<T, { state: "connected" }>;
}

describe("the pairing text", () => {
  it("is read as ANet Inbox reads it, without exposing the code", () => {
    expect(readInboxJoinText(joinText(), { nowSeconds: NOW })).toEqual({
      ok: true,
      aid: SERVER_AID,
      name: "Build server",
      expires: NOW + 180,
    });
    // Spaces and dashes in the code are ignored, letters are case-insensitive.
    expect(readInboxJoinText(joinText({ code: "ab cd-efghij" }), { nowSeconds: NOW }).ok).toBe(
      true,
    );
    expect(readInboxJoinText(joinText({ code: "ABCDE" }), { nowSeconds: NOW })).toEqual({
      ok: false,
      problem: "format",
    });
    expect(readInboxJoinText("anet-inbox:2;aid=b", { nowSeconds: NOW })).toEqual({
      ok: false,
      problem: "format",
    });
    expect(readInboxJoinText(joinText({ exp: NOW - 1 }), { nowSeconds: NOW })).toEqual({
      ok: false,
      problem: "expired",
    });
    expect(
      readInboxJoinText(joinText({ aid: SELF_AID }), { nowSeconds: NOW, ownAid: SELF_AID }),
    ).toEqual({ ok: false, problem: "own" });
    // A name is cleaned of control characters and clipped to 32 bytes, as the Inbox stores it.
    const long = readInboxJoinText(joinText({ name: `Rack\u0007 ${"x".repeat(40)}` }), {
      nowSeconds: NOW,
    });
    expect(long.ok && long.name).toBe(`Rack ${"x".repeat(27)}`);
  });
});

describe("other computers", () => {
  it("lists the joined computers with their open tasks and requests", async () => {
    await inbox.start();
    const reply = connected(await service().listComputers());
    expect(reply.supported).toBe(true);
    expect(reply.computers).toEqual([
      {
        aid: SERVER_AID,
        name: "Build server",
        added: NOW - 3_600,
        peer: false,
        openTasks: 2,
        waiting: 1,
      },
      {
        aid: ALICE_AID,
        name: "Alice's server",
        added: NOW - 600,
        peer: true,
        openTasks: 0,
        waiting: 0,
      },
    ]);
    const [tasks] = inbox.calls("GET", "/v1/upstreams/tasks");
    expect(tasks?.query.get("state")).toBe("open");
    expect(tasks?.query.get("limit")).toBe("200");
  });

  it("joins with the pairing text and reads the new computer's tasks", async () => {
    await inbox.start();
    inbox.upstreams = [];
    const inboxService = service();
    const joined = connected(await inboxService.joinComputer({ text: `  ${joinText()}\n` }));
    expect(joined.action).toEqual({
      outcome: "done",
      reason: null,
      detail: null,
      computer: {
        aid: SERVER_AID,
        name: "Build server",
        added: NOW,
        peer: false,
        openTasks: 0,
        waiting: 0,
      },
      tasks: null,
    });
    expect(inbox.calls("POST", "/v1/upstreams/join")[0]?.body).toEqual({ text: joinText() });
    const refreshed = connected(await inboxService.refreshComputer({ aid: SERVER_AID }));
    expect(refreshed.action).toMatchObject({ outcome: "done", tasks: 2 });
    expect(inbox.calls("POST", `/v1/upstreams/${SERVER_AID}/tasks/refresh`)).toHaveLength(1);
  });

  it("refuses a malformed pairing text before contacting the Inbox", async () => {
    await inbox.start();
    await expect(service().joinComputer({ text: "anet-inbox:1;aid=x;code=1" })).rejects.toThrow(
      "anet-inbox.invalid-request: text",
    );
    await expect(service().joinComputer({ text: 42 as unknown as string })).rejects.toThrow();
    expect(inbox.recorded).toEqual([]);
  });

  it("reports the Inbox's refusals of a join by reason, with its explanation", async () => {
    await inbox.start();
    const cases: [string, string][] = [
      [
        "no_window",
        "the pairing text has expired; open a new pairing window on the other computer",
      ],
      ["node_unavailable", "dial unix /home/owner/.anet/run/api.sock: connect: no such file"],
      ["timeout", "the Inbox did not answer in time"],
      ["refused", 'the other Inbox did not accept the pairing: {"ok":false}'],
    ];
    for (const [error, message] of cases) {
      inbox.scripted.set("POST /v1/upstreams/join", { status: 422, body: { error, message } });
      const reply = connected(await service().joinComputer({ text: joinText() }));
      expect(reply.action).toEqual({
        outcome: "refused",
        reason: error,
        detail: message,
        computer: null,
        tasks: null,
      });
    }
  });

  it("adds another person's computer by its AID", async () => {
    await inbox.start();
    inbox.upstreams = [];
    const reply = connected(
      await service().addPeerComputer({ aid: ` ${ALICE_AID} `, name: "  Alice's\tserver " }),
    );
    expect(inbox.calls("POST", "/v1/upstreams")[0]?.body).toEqual({
      aid: ALICE_AID,
      name: "Alice's server",
      peer: true,
    });
    expect(reply.action.computer).toMatchObject({ aid: ALICE_AID, peer: true });
    await expect(service().addPeerComputer({ aid: "bafy-short", name: "x" })).rejects.toThrow(
      "anet-inbox.invalid-request: aid",
    );
    await expect(
      service().addPeerComputer({ aid: ALICE_AID, name: "n".repeat(33) }),
    ).rejects.toThrow("anet-inbox.invalid-request: name");
  });

  it("checks a computer: its ANet Inbox and the contract it records for this computer", async () => {
    await inbox.start();
    const reply = connected(await service().checkComputer({ aid: SERVER_AID }));
    expect(reply.check).toEqual({
      outcome: "reachable",
      reason: null,
      detail: null,
      name: "Build server",
      version: "0.3.0",
      contract: "1.1",
      features: ["ask", "result", "status", "read", "voice", "task", "question", "multi", "pull"],
      registeredContract: "1.1",
    });
  });

  it("reports an unreachable computer as a refusal, never as an offline Inbox", async () => {
    await inbox.start();
    inbox.scripted.set(`POST /v1/upstreams/${SERVER_AID}/hello`, {
      status: 422,
      body: { error: "unreachable", message: "invoke: peer not reachable" },
    });
    inbox.scripted.set(`POST /v1/upstreams/${SERVER_AID}/tasks/refresh`, {
      status: 422,
      body: { error: "timeout", message: "the Inbox did not answer in time" },
    });
    const inboxService = service();
    expect(connected(await inboxService.checkComputer({ aid: SERVER_AID })).check).toMatchObject({
      outcome: "refused",
      reason: "unreachable",
      detail: "invoke: peer not reachable",
      version: null,
    });
    expect(connected(await inboxService.refreshComputer({ aid: SERVER_AID })).action).toMatchObject(
      {
        outcome: "refused",
        reason: "timeout",
      },
    );
    // The local reads go on as before.
    expect(connected(await inboxService.listComputers()).computers).toHaveLength(2);
  });

  it("never holds other reads while a computer is slow to answer", async () => {
    await inbox.start();
    inbox.scripted.set(`POST /v1/upstreams/${SERVER_AID}/hello`, "hang");
    const inboxService = service({
      createClient: (path) =>
        createANetInboxClient({ socketPath: path, timeoutMs: 2_000, remoteTimeoutMs: 300 }),
    });
    const check = inboxService.checkComputer({ aid: SERVER_AID });
    const started = Date.now();
    expect(connected(await inboxService.listComputers()).supported).toBe(true);
    expect(Date.now() - started).toBeLessThan(250);
    // The check ends at its own deadline.
    expect(await check).toMatchObject({ state: "unavailable", reason: "timeout" });
  });

  it("removes a computer and reports one it no longer belongs to", async () => {
    await inbox.start();
    const inboxService = service();
    expect(connected(await inboxService.removeComputer({ aid: ALICE_AID })).action.outcome).toBe(
      "done",
    );
    expect(inbox.calls("POST", "/v1/upstreams/remove")[0]?.body).toEqual({ aid: ALICE_AID });
    expect(connected(await inboxService.removeComputer({ aid: ALICE_AID })).action).toMatchObject({
      outcome: "refused",
      reason: "unknown_request",
    });
  });

  it("states that ANet Inbox 0.2.0 does not offer other computers", async () => {
    inbox.version = "0.2.0";
    await inbox.start();
    const inboxService = service();
    expect(connected(await inboxService.listComputers())).toEqual({
      state: "connected",
      supported: false,
      computers: [],
    });
    expect(connected(await inboxService.joinComputer({ text: joinText() })).action).toMatchObject({
      outcome: "refused",
      reason: "unsupported",
      detail: null,
    });
    expect(connected(await inboxService.checkComputer({ aid: SERVER_AID })).check).toMatchObject({
      outcome: "refused",
      reason: "unsupported",
    });
  });

  it("does not connect while the Inbox is stopped", async () => {
    const createClient = vi.fn((path: string) => createANetInboxClient({ socketPath: path }));
    const inboxService = service({ createClient });
    expect(await inboxService.listComputers()).toEqual({ state: "not-installed" });
    expect(await inboxService.checkComputer({ aid: SERVER_AID })).toEqual({
      state: "not-installed",
    });
    expect(createClient).not.toHaveBeenCalled();
  });
});

describe("mobile remote control", () => {
  it("keeps other computers read-only: list and refresh pass, membership changes are refused", async () => {
    await inbox.start();
    const scoped = scopeANetInboxServiceForRemoteControl(service());
    expect(connected(await scoped.listComputers()).computers).toHaveLength(2);
    expect(connected(await scoped.refreshComputer({ aid: SERVER_AID })).action.outcome).toBe(
      "done",
    );
    const refused = {
      outcome: "refused",
      reason: "remote_read_only",
      detail: null,
      computer: null,
      tasks: null,
    };
    expect(connected(await scoped.joinComputer({ text: joinText() })).action).toEqual(refused);
    expect(
      connected(await scoped.addPeerComputer({ aid: ALICE_AID, name: "Alice" })).action,
    ).toEqual(refused);
    expect(connected(await scoped.removeComputer({ aid: SERVER_AID })).action).toEqual(refused);
    expect(connected(await scoped.checkComputer({ aid: SERVER_AID })).check).toMatchObject({
      outcome: "refused",
      reason: "remote_read_only",
    });
    expect(inbox.calls("POST", "/v1/upstreams/join")).toEqual([]);
    expect(inbox.calls("POST", "/v1/upstreams")).toEqual([]);
    expect(inbox.calls("POST", "/v1/upstreams/remove")).toEqual([]);
    expect(inbox.calls("POST", `/v1/upstreams/${SERVER_AID}/hello`)).toEqual([]);
  });
});
