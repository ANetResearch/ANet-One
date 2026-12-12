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
const PHONE_AID = aidOf("phone");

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

const THREAD = "claude:anet-card";
const ASK_BODY = {
  type: "approval",
  risk: 1,
  expires: NOW + 600,
  options: ["Allow", "Deny"],
  deny: 1,
  scopes: ["once", "task"],
};

/** store.Remote rows of MIRROR_TASK as core.MirrorDetail returns them, oldest first. */
const MIRROR_MESSAGES = [
  {
    id: "n-1",
    inbox: SERVER_AID,
    kind: "notice",
    message: {
      id: "n-1",
      kind: "notice",
      at: NOW - 800,
      text: "Flashing the board",
      agent: "Claude Code",
      thread: THREAD,
      reply_to: "t-remote-1",
    },
    state: "new",
    received: NOW - 800,
    updated: NOW - 800,
    task_id: "t-remote-1",
  },
  {
    // The owner's text from another device: relayed without an agent.
    id: "m-phone",
    inbox: SERVER_AID,
    kind: "text",
    message: {
      id: "m-phone",
      kind: "text",
      at: NOW - 700,
      text: "Use the spare board",
      thread: THREAD,
      reply_to: "t-remote-1",
    },
    state: "new",
    received: NOW - 700,
    updated: NOW - 700,
    task_id: "t-remote-1",
  },
  {
    id: "a-done",
    inbox: SERVER_AID,
    kind: "ask",
    message: {
      id: "a-done",
      kind: "ask",
      at: NOW - 650,
      text: "Erase the flash?",
      agent: "Claude Code",
      thread: THREAD,
      reply_to: "t-remote-1",
      ask: { ...ASK_BODY, expires: NOW + 60 },
    },
    state: "answered",
    received: NOW - 650,
    updated: NOW - 640,
    verdict: JSON.stringify({ id: "p-1", state: "delivered", accepted: true, by: "Build server" }),
    task_id: "t-remote-1",
  },
  {
    id: "o-1",
    inbox: SERVER_AID,
    kind: "text",
    message: {
      id: "o-1",
      kind: "text",
      at: NOW - 600,
      text: "Stop after flashing",
      thread: THREAD,
      reply_to: "t-remote-1",
    },
    state: "delivered",
    received: NOW - 600,
    updated: NOW - 598,
    verdict: JSON.stringify({ id: "o-1", state: "delivered" }),
    task_id: "t-remote-1",
  },
  {
    id: "o-2",
    inbox: SERVER_AID,
    kind: "text",
    message: {
      id: "o-2",
      kind: "text",
      at: NOW - 500,
      text: "And run the tests",
      thread: THREAD,
      reply_to: "t-remote-1",
    },
    state: "refused",
    received: NOW - 500,
    updated: NOW - 499,
    verdict: JSON.stringify({
      id: "o-2",
      state: "delivered",
      task: "refused",
      reason: "task_ended",
    }),
    task_id: "t-remote-1",
  },
  {
    id: "x-1",
    inbox: SERVER_AID,
    kind: "task",
    message: {
      id: "x-1",
      kind: "task",
      at: NOW - 400,
      reply_to: "t-remote-1",
      task: { op: "cancel" },
    },
    state: "sent",
    received: NOW - 400,
    updated: NOW - 400,
    task_id: "t-remote-1",
  },
  {
    id: "a-remote-1",
    inbox: SERVER_AID,
    kind: "ask",
    message: {
      id: "a-remote-1",
      kind: "ask",
      at: NOW - 300,
      text: "Flash the board?",
      agent: "Claude Code",
      thread: THREAD,
      reply_to: "t-remote-1",
      ask: ASK_BODY,
    },
    state: "waiting",
    received: NOW - 300,
    updated: NOW - 300,
    task_id: "t-remote-1",
  },
  {
    id: "st:t-remote-1",
    inbox: SERVER_AID,
    kind: "status",
    message: {
      id: "s-9",
      kind: "status",
      at: NOW - 60,
      reply_to: "t-remote-1",
      status: { state: "running", ev: "milestone", step: "Flash the board", n: 2, of: 4 },
    },
    state: "new",
    received: NOW - 60,
    updated: NOW - 60,
    task_id: "t-remote-1",
  },
];

/** A panel item of an upstream's request (core.PanelItem). */
function panelAsk(inbox: string, inboxName: string, id: string, risk: number) {
  return {
    id,
    inbox,
    inbox_name: inboxName,
    state: "waiting",
    received: NOW - 30,
    message: {
      id,
      kind: "ask",
      at: NOW - 30,
      text: "Push the branch?",
      agent: "Claude Code",
      thread: THREAD,
      reply_to: "t-remote-1",
      ask: { ...ASK_BODY, risk, ...(risk >= 2 ? { kind: "p0raw" } : {}) },
    },
  };
}

const WEEK = 7 * 86_400;
/** store.Grant rows as GET /v1/grants returns them, newest first. */
const GRANT_ACTIVE = {
  id: "g-1",
  kind: "peer",
  max_risk: 0,
  until: NOW + WEEK,
  by_aid: SELF_AID,
  by_name: "Desk",
  aid: ALICE_AID,
  label: "Alice",
  threads: ["claude:docs"],
  may: ["view", "answer"],
  created: NOW - 3_600,
  allowed_by_us: true,
};
const GRANT_SCOPE = {
  id: "g-scope",
  kind: "scope",
  scope: "task",
  task_id: "t-1",
  thread: THREAD,
  category: "send",
  max_risk: 1,
  created: NOW - 4_000,
};
const GRANT_EXPIRED = { ...GRANT_ACTIVE, id: "g-0", until: NOW - 10, created: NOW - WEEK - 10 };
const GRANT_REVOKED = { ...GRANT_ACTIVE, id: "g-r", revoked: NOW - 100, created: NOW - 9_000 };

type Scripted = { readonly status: number; readonly body: unknown } | "hang";

class FakeInbox {
  readonly recorded: Recorded[] = [];
  /** ANet Inbox 0.2.0: no upstream mirror, no join, no collaborator grants. */
  version: "0.2.0" | "0.3.0" = "0.3.0";
  upstreams: Record<string, unknown>[] = [SERVER_UPSTREAM, ALICE_UPSTREAM];
  mirror: Record<string, unknown>[] = [MIRROR_TASK, MIRROR_TASK_RUNNING];
  /** Scripted answers by "METHOD path"; the default handlers answer otherwise. */
  readonly scripted = new Map<string, Scripted>();
  grants: Record<string, unknown>[] = [GRANT_ACTIVE];
  panelSeq = 7;
  panelAsks: Record<string, unknown>[] = [
    panelAsk(SERVER_AID, "Build server", "a-remote-1", 1),
    panelAsk(SERVER_AID, "Build server", "a-high", 2),
    panelAsk(ALICE_AID, "Alice's server", "a-alice", 1),
  ];
  private readonly waiters = new Set<() => void>();
  /** A change of the panel, as core.bumpPanel signals it. */
  bump(): void {
    this.panelSeq += 1;
    for (const wake of [...this.waiters]) wake();
  }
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
    for (const wake of [...this.waiters]) wake();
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
        devices: [
          { aid: PHONE_AID, kind: "phone", name: "Phone", max_risk: 2, added: NOW - 9_000 },
        ],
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
    if (method === "GET" && path === "/v1/panel") {
      const since = Number(query.get("since") ?? "0");
      const wait = Number(query.get("wait") ?? "0");
      const reply = () =>
        sendJson(res, 200, {
          seq: this.panelSeq,
          name: "Desk",
          asks: this.panelAsks,
          recent: [],
          inboxes: this.upstreams,
        });
      if (wait > 0 && this.panelSeq <= since) {
        const wake = () => {
          this.waiters.delete(wake);
          clearTimeout(timer);
          reply();
        };
        const timer = setTimeout(wake, wait * 1000);
        this.waiters.add(wake);
        return;
      }
      reply();
      return;
    }
    if (method === "GET" && path === "/v1/messages") {
      sendJson(res, 200, { messages: [] });
      return;
    }
    if (method === "POST" && path === "/v1/panel/answer") {
      // An answer to an upstream's request is queued for that Inbox (core.AnswerPanel).
      sendJson(res, 200, { id: "p-2", state: "queued" });
      return;
    }
    if (method === "GET" && path === "/v1/grants") {
      // 0.2.0 lists the scope grants of answers too.
      const all = query.get("all") === "1";
      sendJson(res, 200, {
        grants: all
          ? [...this.grants, GRANT_SCOPE, GRANT_EXPIRED, GRANT_REVOKED]
          : [...this.grants.filter((grant) => !grant.revoked), GRANT_SCOPE],
      });
      return;
    }
    if (this.version === "0.2.0" && path === "/v1/grants") {
      // Go's ServeMux: a known path with another method is 405.
      res.writeHead(405, { "content-type": "text/plain; charset=utf-8", allow: "GET, HEAD" });
      res.end("Method Not Allowed\n");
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
    if (method === "POST" && path === "/v1/grants") {
      const grant = {
        id: "g-2",
        kind: "peer",
        max_risk: body.max_risk,
        until: NOW + Number(body.days ?? 7) * 86_400,
        by_aid: SELF_AID,
        by_name: "Desk",
        aid: body.aid,
        label: body.label,
        threads: body.threads,
        may: body.may,
        created: NOW,
        allowed_by_us: true,
      };
      this.grants = [grant, ...this.grants];
      sendJson(res, 200, grant);
      return;
    }
    if (method === "POST" && path === "/v1/grants/revoke") {
      const grant = this.grants.find((entry) => entry.id === body.id && !entry.revoked);
      if (!grant) {
        sendJson(res, 422, {
          error: "unknown_request",
          message: `no grant ${String(body.id)} in force`,
        });
        return;
      }
      this.grants = this.grants.map((entry) =>
        entry === grant ? { ...entry, revoked: NOW } : entry,
      );
      sendJson(res, 200, { ok: true });
      return;
    }
    const detail = /^\/v1\/upstreams\/([^/]+)\/tasks\/([^/]+)$/.exec(path);
    if (method === "GET" && detail) {
      const id = decodeURIComponent(detail[2]!);
      const task = this.mirror.find((entry) => entry.id === id);
      if (!task) {
        sendJson(res, 422, {
          error: "unknown_request",
          message: `no task ${id} of the Inbox ${detail[1]} in the mirror`,
        });
        return;
      }
      sendJson(res, 200, { task, messages: id === "t-remote-1" ? MIRROR_MESSAGES : [] });
      return;
    }
    const action = /^\/v1\/upstreams\/([^/]+)\/tasks\/([^/]+)\/(message|cancel)$/.exec(path);
    if (method === "POST" && action) {
      if (action[3] === "message" && !String(body.text ?? "").trim()) {
        sendJson(res, 422, { error: "bad_text", message: "empty text" });
        return;
      }
      sendJson(res, 200, { id: action[3] === "cancel" ? "x-2" : "o-3", state: "sent" });
      return;
    }
    const submit = /^\/v1\/upstreams\/([^/]+)\/tasks$/.exec(path);
    if (method === "POST" && submit) {
      if (!this.upstreams.some((entry) => entry.aid === decodeURIComponent(submit[1]!))) {
        sendJson(res, 422, {
          error: "unknown_request",
          message: `not a member of the Inbox ${submit[1]}`,
        });
        return;
      }
      sendJson(res, 200, { id: "m-4", state: "sent" });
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

async function waitFor(check: () => boolean, timeoutMs = 3_000): Promise<void> {
  const started = Date.now();
  while (!check()) {
    if (Date.now() - started > timeoutMs) throw new Error("timed out");
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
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

describe("tasks of other computers", () => {
  const SERVER = { aid: SERVER_AID, name: "Build server", peer: false };

  it("lists the mirror's tasks with their computer", async () => {
    await inbox.start();
    const reply = connected(await service().listRemoteTasks({ state: "open" }));
    expect(reply.supported).toBe(true);
    expect(reply.computers).toEqual([
      SERVER,
      { aid: ALICE_AID, name: "Alice's server", peer: true },
    ]);
    expect(
      reply.tasks.map((task) => [task.computer.aid, task.id, task.state, task.waiting]),
    ).toEqual([
      [SERVER_AID, "t-remote-1", "waiting", ["a-remote-1"]],
      [SERVER_AID, "t-remote-2", "running", []],
    ]);
    expect(reply.tasks[0]).toMatchObject({
      title: "Run the firmware tests",
      thread: THREAD,
      agent: "Claude Code",
      app: "claude-code",
      host: "Build server",
      created: NOW - 900,
      held: 0,
      session: null,
      progress: { step: "Flash the board", n: 2, of: 4 },
    });
    const [call] = inbox.calls("GET", "/v1/upstreams/tasks");
    expect(call?.query.get("state")).toBe("open");
    expect(call?.query.get("limit")).toBe("50");
    await service().listRemoteTasks({ state: "ended", computer: SERVER_AID });
    const [one] = inbox.calls("GET", `/v1/upstreams/${SERVER_AID}/tasks`);
    expect(one?.query.get("state")).toBe("ended");
    await expect(service().listRemoteTasks({ state: "new" as "open" })).rejects.toThrow(
      "anet-inbox.invalid-request: state",
    );
  });

  it("reads a task's conversation: requests, the owner's words and their delivery", async () => {
    await inbox.start();
    const reply = connected(
      await service().getRemoteTask({ computer: SERVER_AID, id: "t-remote-1" }),
    );
    expect(
      inbox.calls("GET", `/v1/upstreams/${SERVER_AID}/tasks/t-remote-1`)[0]?.query.get("refresh"),
    ).toBeNull();
    const detail = reply.detail!;
    expect(detail.task.computer).toEqual(SERVER);
    expect(detail.asks.map(({ ask }) => [ask.id, ask.state, ask.inbox, ask.inboxName])).toEqual([
      ["a-done", "answered", SERVER_AID, "Build server"],
      ["a-remote-1", "waiting", SERVER_AID, "Build server"],
    ]);
    expect(detail.asks[0]!.ask.verdict).toMatchObject({ accepted: true, by: "Build server" });
    expect(detail.asks[1]!.ask).toMatchObject({
      risk: 1,
      taskId: "t-remote-1",
      scopes: ["once", "task"],
    });
    expect(detail.sent).toEqual([
      {
        id: "o-1",
        kind: "text",
        text: "Stop after flashing",
        at: NOW - 600,
        state: "delivered",
        reason: null,
      },
      {
        id: "o-2",
        kind: "text",
        text: "And run the tests",
        at: NOW - 500,
        state: "refused",
        reason: "task_ended",
      },
      { id: "x-1", kind: "cancel", text: "", at: NOW - 400, state: "sent", reason: null },
    ]);
    expect(detail.messages.map((message) => [message.id, message.kind, message.direction])).toEqual(
      [
        ["n-1", "notice", "out"],
        ["m-phone", "text", "in"],
        ["s-9", "status", "out"],
      ],
    );
  });

  it("reads a task again from the other computer, and reports why when it cannot", async () => {
    await inbox.start();
    const inboxService = service();
    await inboxService.getRemoteTask({ computer: SERVER_AID, id: "t-remote-1", refresh: true });
    expect(
      inbox.calls("GET", `/v1/upstreams/${SERVER_AID}/tasks/t-remote-1`)[0]?.query.get("refresh"),
    ).toBe("1");
    inbox.scripted.set(`GET /v1/upstreams/${SERVER_AID}/tasks/t-remote-1`, {
      status: 422,
      body: { error: "timeout", message: "the Inbox did not answer in time" },
    });
    expect(
      connected(
        await inboxService.getRemoteTask({ computer: SERVER_AID, id: "t-remote-1", refresh: true }),
      ),
    ).toEqual({
      state: "connected",
      detail: null,
      reason: "timeout",
      explanation: "the Inbox did not answer in time",
    });
    expect(
      connected(await inboxService.getRemoteTask({ computer: SERVER_AID, id: "t-gone" })),
    ).toMatchObject({ detail: null, reason: "unknown_request" });
  });

  it("sends the owner's message, a cancellation and a new task to the other computer", async () => {
    await inbox.start();
    const inboxService = service();
    expect(
      connected(
        await inboxService.sendRemoteTaskMessage({
          computer: SERVER_AID,
          id: "t-remote-1",
          text: "  Use the spare board  ",
        }),
      ).sent,
    ).toEqual({ outcome: "sent", id: "o-3", reason: null, detail: null });
    expect(
      inbox.calls("POST", `/v1/upstreams/${SERVER_AID}/tasks/t-remote-1/message`)[0]?.body,
    ).toEqual({
      text: "Use the spare board",
    });
    expect(
      connected(await inboxService.cancelRemoteTask({ computer: SERVER_AID, id: "t-remote-1" }))
        .sent,
    ).toMatchObject({ outcome: "sent", id: "x-2" });
    expect(inbox.calls("POST", `/v1/upstreams/${SERVER_AID}/tasks/t-remote-1/cancel`)).toHaveLength(
      1,
    );
    expect(
      connected(
        await inboxService.submitRemoteTask({
          computer: SERVER_AID,
          thread: " claude:docs ",
          text: "Rewrite the install page",
        }),
      ).sent,
    ).toMatchObject({ outcome: "sent", id: "m-4" });
    expect(inbox.calls("POST", `/v1/upstreams/${SERVER_AID}/tasks`)[0]?.body).toEqual({
      thread: "claude:docs",
      text: "Rewrite the install page",
    });
    // The default thread of that computer.
    await inboxService.submitRemoteTask({
      computer: SERVER_AID,
      thread: "",
      text: "Check the logs",
    });
    expect(inbox.calls("POST", `/v1/upstreams/${SERVER_AID}/tasks`)[1]?.body).toEqual({
      thread: "",
      text: "Check the logs",
    });
  });

  it("checks a new task before sending and reports the Inbox's refusals by reason", async () => {
    await inbox.start();
    const inboxService = service();
    for (const thread of ["claude anet", "*", "x".repeat(33)]) {
      await expect(
        inboxService.submitRemoteTask({ computer: SERVER_AID, thread, text: "Run" }),
      ).rejects.toThrow("anet-inbox.invalid-request: thread");
    }
    await expect(
      inboxService.sendRemoteTaskMessage({ computer: SERVER_AID, id: "t-remote-1", text: " " }),
    ).rejects.toThrow("anet-inbox.invalid-request: text");
    expect(inbox.calls("POST", `/v1/upstreams/${SERVER_AID}/tasks`)).toEqual([]);
    const stranger = aidOf("stranger");
    expect(
      connected(
        await inboxService.submitRemoteTask({ computer: stranger, thread: "", text: "Run" }),
      ).sent,
    ).toEqual({
      outcome: "refused",
      id: null,
      reason: "unknown_request",
      detail: `not a member of the Inbox ${stranger}`,
    });
  });

  it("answers another computer's request through the panel, naming that computer", async () => {
    await inbox.start();
    const reply = connected(
      await service().answerAsk({ id: "a-remote-1", inbox: SERVER_AID, choice: 0, hold: false }),
    );
    expect(reply.answer).toMatchObject({ outcome: "queued" });
    expect(inbox.calls("POST", "/v1/panel/answer")[0]?.body).toMatchObject({
      id: "a-remote-1",
      inbox: SERVER_AID,
      choice: 0,
    });
  });

  it("states that ANet Inbox 0.2.0 does not offer the tasks of other computers", async () => {
    inbox.version = "0.2.0";
    await inbox.start();
    expect(connected(await service().listRemoteTasks({ state: "open" }))).toEqual({
      state: "connected",
      supported: false,
      computers: [],
      tasks: [],
    });
    expect(
      connected(await service().cancelRemoteTask({ computer: SERVER_AID, id: "t-remote-1" })).sent,
    ).toMatchObject({ outcome: "refused", reason: "unsupported" });
  });

  it("signals a change of the panel while someone listens, not for the first read", async () => {
    await inbox.start();
    const seen: number[] = [];
    const subscription = service({ attentionWaitSeconds: 5 }).onDidChangePanel((change) =>
      seen.push(change.seq),
    );
    try {
      await waitFor(() => inbox.calls("GET", "/v1/panel").length >= 2);
      expect(seen).toEqual([]);
      inbox.bump();
      await waitFor(() => seen.length === 1);
      expect(seen).toEqual([8]);
    } finally {
      subscription.dispose();
    }
    const reads = inbox.calls("GET", "/v1/panel").length;
    inbox.bump();
    await new Promise((resolve) => setTimeout(resolve, 100));
    // No listener: the long poll has ended.
    expect(inbox.calls("GET", "/v1/panel").length).toBeLessThanOrEqual(reads + 1);
    expect(seen).toEqual([8]);
  });

  it("never connects for the change signal while the Inbox is stopped", async () => {
    const createClient = vi.fn((path: string) => createANetInboxClient({ socketPath: path }));
    const subscription = service({ createClient, attentionRetryMs: 50 }).onDidChangePanel(() => {});
    await new Promise((resolve) => setTimeout(resolve, 150));
    subscription.dispose();
    expect(createClient).not.toHaveBeenCalled();
  });
});

describe("collaborators", () => {
  const REQUEST = {
    aid: ` ${aidOf("bob")} `,
    label: "  Bob\tfrom\u0007 the lab ",
    threads: ["claude:docs", " claude:docs ", "anet-one:firmware"],
    may: ["view", "message", "view"],
  };

  it("lists collaborator grants with their state, and every one under all", async () => {
    await inbox.start();
    const inboxService = service();
    const active = connected(await inboxService.listGrants({ all: false }));
    expect(active).toEqual({
      state: "connected",
      supported: true,
      grants: [
        {
          id: "g-1",
          aid: ALICE_AID,
          label: "Alice",
          threads: ["claude:docs"],
          may: ["view", "answer"],
          until: NOW + WEEK,
          created: NOW - 3_600,
          revoked: null,
          state: "active",
        },
      ],
    });
    const all = connected(await inboxService.listGrants({ all: true }));
    // The scope grants of answers are not collaborators.
    expect(all.grants.map((grant) => [grant.id, grant.state])).toEqual([
      ["g-1", "active"],
      ["g-0", "expired"],
      ["g-r", "revoked"],
    ]);
    expect(inbox.calls("GET", "/v1/grants").map((call) => call.query.get("all"))).toEqual([
      null,
      "1",
    ]);
  });

  it("creates a grant with the request cleaned as ANet Inbox cleans it", async () => {
    await inbox.start();
    const reply = connected(await service().createGrant({ ...REQUEST, days: 14 }));
    expect(inbox.calls("POST", "/v1/grants")[0]?.body).toEqual({
      aid: aidOf("bob"),
      label: "Bob from the lab",
      threads: ["claude:docs", "anet-one:firmware"],
      may: ["view", "message"],
      max_risk: 0,
      days: 14,
    });
    expect(reply.result).toMatchObject({
      outcome: "created",
      reason: null,
      problems: [],
      grant: { id: "g-2", label: "Bob from the lab", state: "active", until: NOW + 14 * 86_400 },
    });
    // Seven days when no duration is given.
    await service().createGrant(REQUEST);
    expect(inbox.calls("POST", "/v1/grants")[1]?.body).toMatchObject({ days: 7 });
  });

  it("refuses a grant that breaks the Inbox's rules before sending it", async () => {
    await inbox.start();
    const cases: [Record<string, unknown>, unknown[]][] = [
      [{ aid: "bafy-short" }, [{ kind: "aid" }]],
      [{ aid: SELF_AID }, [{ kind: "aid_own" }]],
      [{ aid: PHONE_AID }, [{ kind: "aid_device" }]],
      [{ label: " \u0007 " }, [{ kind: "label" }]],
      [{ threads: [] }, [{ kind: "threads" }]],
      [{ threads: ["claude:*"] }, [{ kind: "thread", thread: "claude:*" }]],
      [{ threads: Array.from({ length: 17 }, (_, index) => `t${index}`) }, [{ kind: "threads" }]],
      [{ may: [] }, [{ kind: "may" }]],
      [{ may: ["view", "admin"] }, [{ kind: "may" }]],
      [{ days: 31 }, [{ kind: "duration" }]],
      [{ days: 0 }, [{ kind: "duration" }]],
      [{ days: 3, until: NOW + 60 }, [{ kind: "duration" }]],
      [{ until: NOW + 31 * 86_400 }, [{ kind: "duration" }]],
      [{ until: NOW - 1 }, [{ kind: "duration" }]],
    ];
    for (const [change, problems] of cases) {
      const reply = connected(await service().createGrant({ ...REQUEST, ...change } as never));
      expect(reply.result, JSON.stringify(change)).toEqual({
        outcome: "refused",
        reason: "bad_grant",
        detail: null,
        problems,
        grant: null,
      });
    }
    expect(inbox.calls("POST", "/v1/grants")).toEqual([]);
    // A date within the next 30 days is accepted.
    await service().createGrant({ ...REQUEST, until: NOW + 29 * 86_400 });
    expect(inbox.calls("POST", "/v1/grants")[0]?.body).toMatchObject({ until: NOW + 29 * 86_400 });
  });

  it("reports the Inbox's refusals of a grant by reason", async () => {
    await inbox.start();
    for (const [error, message] of [
      ["bad_grant", "the AID is a device of the owner's group, which needs no grant"],
      ["node_unavailable", "dial unix api.sock: connect: no such file"],
      ["node_refused", "allow: permission denied"],
    ]) {
      inbox.scripted.set("POST /v1/grants", { status: 422, body: { error, message } });
      expect(connected(await service().createGrant(REQUEST)).result).toEqual({
        outcome: "refused",
        reason: error,
        detail: message,
        problems: [],
        grant: null,
      });
    }
  });

  it("revokes a grant in force and reports one that is not", async () => {
    await inbox.start();
    const inboxService = service();
    expect(connected(await inboxService.revokeGrant({ id: "g-1" })).result).toEqual({
      outcome: "revoked",
      reason: null,
    });
    expect(inbox.calls("POST", "/v1/grants/revoke")[0]?.body).toEqual({ id: "g-1" });
    expect(connected(await inboxService.revokeGrant({ id: "g-1" })).result).toEqual({
      outcome: "refused",
      reason: "unknown_request",
    });
    expect(connected(await inboxService.listGrants({ all: false })).grants).toEqual([]);
  });

  it("states that ANet Inbox 0.2.0 does not offer collaborators", async () => {
    inbox.version = "0.2.0";
    await inbox.start();
    expect(connected(await service().listGrants({ all: true }))).toEqual({
      state: "connected",
      supported: false,
      grants: [],
    });
    expect(connected(await service().createGrant(REQUEST)).result).toMatchObject({
      outcome: "refused",
      reason: "unsupported",
    });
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

  it("keeps the tasks of other computers readable and answerable within the remote rule", async () => {
    await inbox.start();
    const scoped = scopeANetInboxServiceForRemoteControl(service());
    expect(connected(await scoped.listRemoteTasks({ state: "open" })).tasks).toHaveLength(2);
    expect(
      connected(
        await scoped.getRemoteTask({ computer: SERVER_AID, id: "t-remote-1", refresh: true }),
      ).detail?.asks,
    ).toHaveLength(2);
    await scoped.sendRemoteTaskMessage({ computer: SERVER_AID, id: "t-remote-1", text: "Pause" });
    await scoped.cancelRemoteTask({ computer: SERVER_AID, id: "t-remote-1" });
    await scoped.submitRemoteTask({ computer: SERVER_AID, thread: "", text: "Check the logs" });
    expect(
      inbox.calls("POST", `/v1/upstreams/${SERVER_AID}/tasks/t-remote-1/message`),
    ).toHaveLength(1);
    expect(inbox.calls("POST", `/v1/upstreams/${SERVER_AID}/tasks/t-remote-1/cancel`)).toHaveLength(
      1,
    );
    expect(inbox.calls("POST", `/v1/upstreams/${SERVER_AID}/tasks`)).toHaveLength(1);
    // A medium-risk request of the other computer: answered once, marked as a remote surface.
    expect(
      connected(
        await scoped.answerAsk({ id: "a-remote-1", inbox: SERVER_AID, choice: 0, hold: true }),
      ).answer.outcome,
    ).toBe("queued");
    expect(inbox.calls("POST", "/v1/panel/answer")[0]?.body).toMatchObject({
      id: "a-remote-1",
      inbox: SERVER_AID,
      choice: 0,
      via: "remote-control",
    });
    expect(inbox.calls("POST", "/v1/panel/answer")[0]?.body.hold).toBe(false);
    // Allowing a high-risk request of the other computer is refused by the Host; declining passes.
    expect(
      connected(await scoped.answerAsk({ id: "a-high", inbox: SERVER_AID, choice: 0, hold: true }))
        .answer,
    ).toEqual({ outcome: "refused", reason: "remote_high_risk", by: null });
    expect(inbox.calls("POST", "/v1/panel/answer")).toHaveLength(1);
    await scoped.answerAsk({ id: "a-high", inbox: SERVER_AID, choice: 1, hold: false });
    expect(inbox.calls("POST", "/v1/panel/answer")[1]?.body).toMatchObject({
      id: "a-high",
      choice: 1,
    });
    // Collaborator grants are read-only on the phone.
    expect(connected(await scoped.listGrants({ all: false })).grants).toHaveLength(1);
    expect(
      connected(
        await scoped.createGrant({
          aid: aidOf("bob"),
          label: "Bob",
          threads: ["claude:docs"],
          may: ["view"],
        }),
      ).result,
    ).toEqual({
      outcome: "refused",
      reason: "remote_read_only",
      detail: null,
      problems: [],
      grant: null,
    });
    expect(connected(await scoped.revokeGrant({ id: "g-1" })).result).toEqual({
      outcome: "refused",
      reason: "remote_read_only",
    });
    expect(inbox.calls("POST", "/v1/grants")).toEqual([]);
    expect(inbox.calls("POST", "/v1/grants/revoke")).toEqual([]);
    // The change signal is the Host's, followed on the phone too.
    expect(scoped.onDidChangePanel).toBeTypeOf("function");
  });
});
