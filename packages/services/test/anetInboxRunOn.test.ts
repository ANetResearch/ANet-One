import { createServer, type Server, type ServerResponse } from "node:http";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createANetInboxService } from "../src/anet-inbox/anetInboxService.js";
import {
  ANET_INBOX_RUN_ON_NOT_RESPONDING,
  type IANetInboxService,
} from "../src/anet-inbox/contract.js";
import { createANetInboxClient } from "../src/anet-inbox/inboxClient.js";
import { scopeANetInboxServiceForRemoteControl } from "../src/anet-inbox/remoteControl.js";
import type { ServiceLogger } from "../src/logger/serviceLogger.js";

/* Run on (contract 1.3) of the Host's ANet Inbox service: the projects of another computer and a
   task started there, against a fake Inbox on a Unix socket in a temporary directory. The answers
   follow ANet Inbox 0.4.0 (internal/localapi computerRoutes, internal/core/runon.go): JSON as Go
   encodes it, omitempty fields left out, refusals as HTTP 422 with {error, message}. An Inbox 0.3
   answers the new paths with 404 "404 page not found" as Go's ServeMux does. This test never
   connects to a real Inbox. */

const aidOf = (seed: string) => `bafy${seed}${"q".repeat(55)}`.slice(0, 59);
const SERVER_AID = aidOf("buildserver");
const NOW = Math.floor(Date.now() / 1000);

/** core.Computer of the server, as POST /v1/computers/projects names it. */
const SERVER = { aid: SERVER_AID, name: "Build server", via: "upstream", takes: true };

/** core.ComputerProjects of the server with ANet One registered there. */
const SERVER_PROJECTS = {
  computer: SERVER,
  version: "0.4.0",
  contract: "1.3",
  features: [
    "ask",
    "result",
    "status",
    "task",
    "live",
    "presence",
    "subtasks",
    "start",
    "delegate",
  ],
  app: "anet-one",
  projects: [
    { id: "p-tasks", name: "ANet Tasks", tasks: true },
    { id: "p-web", name: "Website", opened: NOW - 3_600 },
  ],
  roles: [{ id: "writer", name: "Writer" }],
};

interface Recorded {
  readonly method: string;
  readonly path: string;
  readonly body: Record<string, unknown>;
}

type Answer = { readonly status: number; readonly body: unknown } | "not-found" | "drop";

class FakeInbox {
  readonly recorded: Recorded[] = [];
  /** Answers by "METHOD path"; anything else is 404 as an Inbox 0.3 answers new paths. */
  readonly answers = new Map<string, Answer | ((body: Record<string, unknown>) => Answer)>();
  private server: Server | null = null;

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
          body: text ? (JSON.parse(text) as Record<string, unknown>) : {},
        };
        this.recorded.push(entry);
        const scripted = this.answers.get(`${entry.method} ${entry.path}`);
        const answer = typeof scripted === "function" ? scripted(entry.body) : scripted;
        if (answer === "drop") {
          // The Inbox goes away in the middle of the call.
          res.socket?.destroy();
          return;
        }
        if (!answer || answer === "not-found") {
          notFound(res);
          return;
        }
        sendJson(res, answer.status, answer.body);
      });
    });
    await new Promise<void>((resolve) => this.server!.listen(this.socketPath, resolve));
  }

  async stop(): Promise<void> {
    if (!this.server) return;
    this.server.closeAllConnections();
    await new Promise<void>((resolve) => this.server!.close(() => resolve()));
    this.server = null;
  }

  calls(method: string, path: string): Recorded[] {
    return this.recorded.filter((entry) => entry.method === method && entry.path === path);
  }
}

function sendJson(res: ServerResponse, status: number, value: unknown): void {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(`${JSON.stringify(value)}\n`);
}

function notFound(res: ServerResponse): void {
  res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
  res.end("404 page not found\n");
}

function refusal(error: string, message: string): Answer {
  return { status: 422, body: { error, message } };
}

function fakeLogger(): ServiceLogger {
  return { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() };
}

let dir: string;
let socketPath: string;
let inbox: FakeInbox;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "anet-inbox-runon-"));
  await mkdir(join(dir, "run"));
  socketPath = join(dir, "run", "inbox.sock");
  inbox = new FakeInbox(socketPath);
});

afterEach(async () => {
  await inbox.stop();
  await rm(dir, { recursive: true, force: true });
});

function service(): IANetInboxService {
  return createANetInboxService({
    resolveSocket: () => ({ supported: true, socketPath }),
    createClient: (path) =>
      createANetInboxClient({ socketPath: path, timeoutMs: 2_000, remoteTimeoutMs: 2_000 }),
    logger: fakeLogger(),
  });
}

function connected<T extends { state: string }>(reply: T): Extract<T, { state: "connected" }> {
  if (reply.state !== "connected") throw new Error(`not connected: ${reply.state}`);
  return reply as Extract<T, { state: "connected" }>;
}

describe("the projects of another computer", () => {
  it("lists them with the features that computer declares", async () => {
    inbox.answers.set("POST /v1/computers/projects", { status: 200, body: SERVER_PROJECTS });
    await inbox.start();
    const reply = connected(await service().listComputerProjects({ computer: ` ${SERVER_AID} ` }));
    expect(reply).toEqual({
      state: "connected",
      supported: true,
      features: SERVER_PROJECTS.features,
      projects: [
        { id: "p-tasks", name: "ANet Tasks", opened: null, tasks: true },
        { id: "p-web", name: "Website", opened: NOW - 3_600, tasks: false },
      ],
      reason: null,
      detail: null,
    });
    expect(inbox.calls("POST", "/v1/computers/projects")[0]?.body).toEqual({
      computer: SERVER_AID,
    });
  });

  it("reads Go's null lists as empty: ANet One does not take tasks there", async () => {
    inbox.answers.set("POST /v1/computers/projects", {
      status: 200,
      body: { ...SERVER_PROJECTS, app: "", projects: null, roles: null },
    });
    await inbox.start();
    expect(
      connected(await service().listComputerProjects({ computer: "Build server" })),
    ).toMatchObject({ supported: true, projects: [] });
  });

  it("is not supported by a computer of contract 1.2, nor by an Inbox older than 0.4", async () => {
    inbox.answers.set(
      "POST /v1/computers/projects",
      refusal(
        "not_supported",
        "the Inbox on Build server (contract 1.2) does not start tasks in projects: it needs ANet Inbox 0.4 or later",
      ),
    );
    await inbox.start();
    expect(connected(await service().listComputerProjects({ computer: SERVER_AID }))).toEqual({
      state: "connected",
      supported: false,
      projects: [],
      reason: "not_supported",
      detail:
        "the Inbox on Build server (contract 1.2) does not start tasks in projects: it needs ANet Inbox 0.4 or later",
    });
    // This Inbox is 0.3: the path does not exist.
    inbox.answers.set("POST /v1/computers/projects", "not-found");
    expect(connected(await service().listComputerProjects({ computer: SERVER_AID }))).toMatchObject(
      {
        supported: false,
        projects: [],
        reason: "not_supported",
      },
    );
  });

  it("reports a computer that does not answer as not supported for now, not responding", async () => {
    inbox.answers.set(
      "POST /v1/computers/projects",
      refusal("timeout", "the Inbox did not answer in time"),
    );
    await inbox.start();
    expect(connected(await service().listComputerProjects({ computer: SERVER_AID }))).toMatchObject(
      {
        supported: false,
        reason: ANET_INBOX_RUN_ON_NOT_RESPONDING,
      },
    );
  });

  it("is offline when the Inbox is not installed, and checks the computer before asking", async () => {
    // No server on the socket.
    expect((await service().listComputerProjects({ computer: SERVER_AID })).state).not.toBe(
      "connected",
    );
    await expect(service().listComputerProjects({ computer: " " })).rejects.toThrow(
      "anet-inbox.invalid-request: computer",
    );
    await expect(
      service().listComputerProjects({ computer: 7 as unknown as string }),
    ).rejects.toThrow("anet-inbox.invalid-request: computer");
  });
});

describe("a task started on another computer", () => {
  it("is sent with its project and title, and accepted", async () => {
    inbox.answers.set("POST /v1/computers/tasks", {
      status: 200,
      body: { id: "m-7k2q", computer: SERVER, state: "accepted" },
    });
    await inbox.start();
    const reply = connected(
      await service().startComputerTask({
        computer: SERVER_AID,
        text: "  Fix the broken link on the home page  ",
        project: "p-web",
        title: " Broken link ",
      }),
    );
    expect(reply.sent).toEqual({ outcome: "sent", id: "m-7k2q", reason: null, detail: null });
    expect(inbox.calls("POST", "/v1/computers/tasks")[0]?.body).toEqual({
      id: expect.stringMatching(/^m-[0-9a-f]{20}$/u),
      computer: SERVER_AID,
      text: "Fix the broken link on the home page",
      project: "p-web",
      title: "Broken link",
    });
  });

  it("leaves out an absent project and title (the folder ANet Tasks, the first line)", async () => {
    inbox.answers.set("POST /v1/computers/tasks", {
      status: 200,
      body: { id: "m-1", computer: SERVER, state: "accepted" },
    });
    await inbox.start();
    await service().startComputerTask({
      computer: SERVER_AID,
      text: "Summarise the notes",
      title: "",
    });
    expect(inbox.calls("POST", "/v1/computers/tasks")[0]?.body).toEqual({
      id: expect.stringMatching(/^m-[0-9a-f]{20}$/u),
      computer: SERVER_AID,
      text: "Summarise the notes",
    });
  });

  it("is sent when the computer did not answer in time: the Inbox delivers it later", async () => {
    inbox.answers.set("POST /v1/computers/tasks", {
      status: 200,
      body: {
        id: "m-2",
        computer: SERVER,
        state: "queued",
        message: "Build server did not answer in time; the task is delivered when it answers.",
      },
    });
    await inbox.start();
    expect(
      connected(await service().startComputerTask({ computer: SERVER_AID, text: "Run the tests" }))
        .sent,
    ).toEqual({
      outcome: "sent",
      id: "m-2",
      reason: null,
      detail: "Build server did not answer in time; the task is delivered when it answers.",
    });
  });

  it("reports that computer's refusal with its code and the task's id", async () => {
    inbox.answers.set("POST /v1/computers/tasks", {
      status: 200,
      body: { id: "m-3", computer: SERVER, state: "refused", reason: "unknown_project" },
    });
    await inbox.start();
    expect(
      connected(
        await service().startComputerTask({
          computer: SERVER_AID,
          text: "Clean up",
          project: "p-old",
        }),
      ).sent,
    ).toEqual({ outcome: "refused", id: "m-3", reason: "unknown_project", detail: null });
  });

  it("reports this Inbox's refusals, and not_supported before Inbox 0.4", async () => {
    inbox.answers.set(
      "POST /v1/computers/tasks",
      refusal(
        "not_supported",
        "the Inbox on Build server (contract 1.2) does not start tasks in projects",
      ),
    );
    await inbox.start();
    expect(
      connected(await service().startComputerTask({ computer: SERVER_AID, text: "Build" })).sent,
    ).toEqual({
      outcome: "refused",
      id: null,
      reason: "not_supported",
      detail: "the Inbox on Build server (contract 1.2) does not start tasks in projects",
    });
    inbox.answers.set("POST /v1/computers/tasks", "not-found");
    expect(
      connected(await service().startComputerTask({ computer: SERVER_AID, text: "Build" })).sent,
    ).toEqual({ outcome: "refused", id: null, reason: "not_supported", detail: null });
  });

  it("sends the caller's id, and a new id for each start without one", async () => {
    inbox.answers.set("POST /v1/computers/tasks", (body) => ({
      status: 200,
      body: { id: body["id"], computer: SERVER, state: "accepted" },
    }));
    await inbox.start();
    const inboxService = service();
    const own = connected(
      await inboxService.startComputerTask({ computer: SERVER_AID, text: "Build", id: "r-0001" }),
    );
    expect(own.sent).toMatchObject({ outcome: "sent", id: "r-0001" });
    await inboxService.startComputerTask({ computer: SERVER_AID, text: "Build" });
    await inboxService.startComputerTask({ computer: SERVER_AID, text: "Build" });
    const ids = inbox.calls("POST", "/v1/computers/tasks").map((call) => call.body["id"]);
    expect(ids[0]).toBe("r-0001");
    expect(ids[1]).not.toBe(ids[2]);
  });

  it("asks once more under the same id when the connection breaks during the call", async () => {
    let calls = 0;
    inbox.answers.set("POST /v1/computers/tasks", (body) => {
      calls += 1;
      if (calls === 1) return "drop";
      return { status: 200, body: { id: body["id"], computer: SERVER, state: "queued" } };
    });
    await inbox.start();
    const reply = connected(
      await service().startComputerTask({ computer: SERVER_AID, text: "Deploy" }),
    );
    const sent = inbox.calls("POST", "/v1/computers/tasks");
    expect(sent).toHaveLength(2);
    expect(sent[0]?.body["id"]).toBe(sent[1]?.body["id"]);
    expect(reply.sent).toMatchObject({ outcome: "sent", id: sent[0]?.body["id"] });
  });

  it("does not report a state it does not know as sent", async () => {
    for (const state of ["pending", ""]) {
      inbox.answers.set("POST /v1/computers/tasks", {
        status: 200,
        body: { id: "m-5", computer: SERVER, state },
      });
      if (state === "pending") await inbox.start();
      expect(
        connected(await service().startComputerTask({ computer: SERVER_AID, text: "Build" })).sent,
      ).toEqual({ outcome: "refused", id: "m-5", reason: "bad_reply", detail: state || null });
    }
  });

  it("reports a computer that did not answer before anything was sent as not responding", async () => {
    for (const code of ["timeout", "unreachable"]) {
      inbox.answers.set(
        "POST /v1/computers/tasks",
        refusal(code, "the Inbox did not answer in time"),
      );
      if (code === "timeout") await inbox.start();
      expect(
        connected(await service().startComputerTask({ computer: SERVER_AID, text: "Build" })).sent,
      ).toEqual({
        outcome: "refused",
        id: null,
        reason: ANET_INBOX_RUN_ON_NOT_RESPONDING,
        detail: "the Inbox did not answer in time",
      });
    }
  });

  it("checks the request before sending", async () => {
    await inbox.start();
    const inboxService = service();
    for (const [request, field] of [
      [{ computer: SERVER_AID, text: " " }, "text"],
      [{ computer: SERVER_AID, text: "x".repeat(4_001) }, "text"],
      [{ computer: "", text: "Run" }, "computer"],
      [{ computer: SERVER_AID, text: "Run", project: "/home/owner" }, "project"],
      [{ computer: SERVER_AID, text: "Run", project: "" }, "project"],
      [{ computer: SERVER_AID, text: "Run", title: "t".repeat(1_001) }, "title"],
      [{ computer: SERVER_AID, text: "Run", id: "an id" }, "id"],
      [{ computer: SERVER_AID, text: "Run", id: "m-".padEnd(24, "0") }, "id"],
    ] as const) {
      await expect(inboxService.startComputerTask(request)).rejects.toThrow(
        `anet-inbox.invalid-request: ${field}`,
      );
    }
    expect(inbox.calls("POST", "/v1/computers/tasks")).toEqual([]);
  });
});

describe("Run on in phone remote control", () => {
  it("passes both through, as a new task of another computer is", async () => {
    inbox.answers.set("POST /v1/computers/projects", { status: 200, body: SERVER_PROJECTS });
    inbox.answers.set("POST /v1/computers/tasks", {
      status: 200,
      body: { id: "m-4", computer: SERVER, state: "accepted" },
    });
    await inbox.start();
    const scoped = scopeANetInboxServiceForRemoteControl(service());
    expect(connected(await scoped.listComputerProjects({ computer: SERVER_AID })).supported).toBe(
      true,
    );
    expect(
      connected(await scoped.startComputerTask({ computer: SERVER_AID, text: "Check the logs" }))
        .sent,
    ).toMatchObject({ outcome: "sent", id: "m-4" });
    expect(inbox.calls("POST", "/v1/computers/tasks")).toHaveLength(1);
  });
});
