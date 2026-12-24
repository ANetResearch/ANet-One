import { createServer, type Server } from "node:http";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createANetInboxService } from "../src/anet-inbox/anetInboxService.js";
import {
  ANET_ONE_INBOX_CONTRACT,
  ANET_ONE_INBOX_FEATURES,
  type IANetInboxService,
} from "../src/anet-inbox/contract.js";
import { createANetInboxClient } from "../src/anet-inbox/inboxClient.js";
import { scopeANetInboxServiceForRemoteControl } from "../src/anet-inbox/remoteControl.js";
import type { ServiceLogger } from "../src/logger/serviceLogger.js";

/* Sessions of ANet Inbox contract 1.2 through the Host's ANet Inbox service, against a fake Inbox on
   a Unix socket in a temporary directory (notes/inbox-contract-1.2.md). The queries are
   inbox.query/1 ops: this computer's Inbox at POST /v1/query, another computer's through the
   query proxy at POST /v1/upstreams/{aid}/query (whose refusals arrive as "refused" with that
   Inbox's reason). Continuing a session is a task message with resume: true. JSON as Go encodes
   it: omitempty fields left out, nil slices as null, refusals as HTTP 422 {error, message}. An
   older Inbox answers an unknown path with Go's 404. This test never connects to a real Inbox. */

interface Recorded {
  readonly method: string;
  readonly path: string;
  readonly body: Record<string, unknown>;
}
type Answer = { readonly status: number; readonly body: unknown };

const SERVER_AID = `bafy${"s".repeat(55)}`;
const NOW = 1_796_800_300;

const SESSION = {
  id: "s-abcdefghijklmnop",
  thread: "claude:anet-card-yaka",
  app: "claude-code",
  agent: "claude",
  host: "Claude Code (Linux)",
  label: "anet-card-yaka",
  title: "Fix the flash script",
  state: "working",
  started: NOW - 3_600,
  updated: NOW - 20,
  turns: 12,
  task: "t-12",
  waiting: null,
  last: {
    prompt: "Run the tests",
    reply: "",
    step: "2/5 Flash",
    tool: "Bash: go test ./...",
    at: NOW - 20,
  },
  transcript: true,
};

class FakeInbox {
  readonly recorded: Recorded[] = [];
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
        const body = text ? (JSON.parse(text) as Record<string, unknown>) : {};
        const entry = { method: req.method ?? "", path: url.pathname, body };
        this.recorded.push(entry);
        const scripted = this.answers.get(`${entry.method} ${entry.path}`);
        const answer = typeof scripted === "function" ? scripted(body) : scripted;
        if (!answer) {
          res.writeHead(404, { "content-type": "text/plain" });
          res.end("404 page not found\n");
          return;
        }
        res.writeHead(answer.status, { "content-type": "application/json" });
        res.end(JSON.stringify(answer.body));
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

const refusal = (error: string, message = ""): Answer => ({
  status: 422,
  body: { error, message },
});

function fakeLogger(): ServiceLogger {
  return { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() };
}

let dir: string;
let socketPath: string;
let inbox: FakeInbox;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "anet-inbox-sessions-"));
  await mkdir(join(dir, "run"));
  socketPath = join(dir, "run", "inbox.sock");
  inbox = new FakeInbox(socketPath);
  await inbox.start();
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

describe("sessions", () => {
  it("lists this computer's sessions through POST /v1/query, newest first", async () => {
    inbox.answers.set("POST /v1/query", {
      status: 200,
      body: {
        sessions: [
          { ...SESSION, id: "s-old", updated: NOW - 9_000, state: "ended", resumable: true },
          SESSION,
          { id: "s-bare" },
        ],
        more: false,
      },
    });
    const reply = connected(await service().listSessions({ state: "recent" }));
    expect(inbox.calls("POST", "/v1/query")[0]!.body).toEqual({ op: "sessions", state: "recent" });
    expect(reply).toMatchObject({ supported: true, more: false, reason: null });
    expect(reply.sessions.map((session) => session.id)).toEqual([
      "s-abcdefghijklmnop",
      "s-old",
      "s-bare",
    ]);
    expect(reply.sessions[0]).toEqual({
      id: "s-abcdefghijklmnop",
      thread: "claude:anet-card-yaka",
      app: "claude-code",
      agent: "claude",
      host: "Claude Code (Linux)",
      label: "anet-card-yaka",
      title: "Fix the flash script",
      state: "working",
      started: NOW - 3_600,
      updated: NOW - 20,
      turns: 12,
      task: "t-12",
      waiting: [],
      last: {
        prompt: "Run the tests",
        reply: null,
        step: "2/5 Flash",
        tool: "Bash: go test ./...",
        at: NOW - 20,
      },
      transcript: true,
      resumable: false,
    });
    expect(reply.sessions[1]).toMatchObject({ state: "ended", resumable: true });
    // Omitted fields: an unknown state reads as idle, the title falls back to the key.
    expect(reply.sessions[2]).toMatchObject({
      title: "s-bare",
      state: "idle",
      turns: 0,
      last: null,
    });
  });

  it("reads parent and children of contract 1.3: asks is a list of request ids", async () => {
    inbox.answers.set("POST /v1/query", {
      status: 200,
      body: {
        sessions: [
          {
            ...SESSION,
            id: "s-parent",
            children: {
              working: 1,
              waiting: 1,
              done: 3,
              failed: 0,
              asks: ["a-aji7xgkwgiiny252", "a-aji7xgkwgiiny252", "a-second"],
            },
          },
          {
            ...SESSION,
            id: "s-quiet",
            children: { working: 0, waiting: 0, done: 2, failed: 1, asks: [] },
          },
          { ...SESSION, id: "s-nil", children: { working: 1, asks: null } },
          { ...SESSION, id: "s-child", parent: "s-parent" },
          { ...SESSION, id: "s-plain" },
        ],
        more: false,
      },
    });
    const reply = connected(await service().listSessions({ state: "recent" }));
    const byId = new Map(reply.sessions.map((session) => [session.id, session]));
    // Every session is kept: a session with children is not dropped as malformed.
    expect([...byId.keys()].sort()).toEqual(["s-child", "s-nil", "s-parent", "s-plain", "s-quiet"]);
    expect(byId.get("s-parent")!.children).toEqual({
      working: 1,
      waiting: 1,
      done: 3,
      failed: 0,
      askIds: ["a-aji7xgkwgiiny252", "a-second"],
    });
    expect(byId.get("s-quiet")!.children).toEqual({
      working: 0,
      waiting: 0,
      done: 2,
      failed: 1,
      askIds: [],
    });
    expect(byId.get("s-nil")!.children).toEqual({
      working: 1,
      waiting: 0,
      done: 0,
      failed: 0,
      askIds: [],
    });
    expect(byId.get("s-child")!.parent).toBe("s-parent");
    expect(byId.get("s-plain")).not.toHaveProperty("children");
    expect(byId.get("s-plain")).not.toHaveProperty("parent");

    inbox.answers.set("POST /v1/query", {
      status: 200,
      body: {
        session: {
          ...SESSION,
          children: { working: 0, waiting: 1, done: 0, failed: 0, asks: ["a-1"] },
        },
        turns: [],
        more: false,
      },
    });
    const detail = connected(await service().getSession({ id: SESSION.id })).detail;
    expect(detail?.session.children?.askIds).toEqual(["a-1"]);
  });

  it("asks another computer through the query proxy and reports it unreachable as a reason", async () => {
    inbox.answers.set(
      `POST /v1/upstreams/${SERVER_AID}/query`,
      refusal("timeout", "the Inbox did not answer in time"),
    );
    const reply = connected(
      await service().listSessions({ computer: SERVER_AID, state: "open", limit: 500 }),
    );
    expect(inbox.calls("POST", `/v1/upstreams/${SERVER_AID}/query`)[0]!.body).toEqual({
      op: "sessions",
      state: "open",
      limit: 50,
    });
    expect(reply).toMatchObject({ supported: true, sessions: [], reason: "timeout" });
  });

  it("reports an Inbox without sessions as unsupported: a 404, bad_op, or bad_op passed through the proxy", async () => {
    expect(connected(await service().listSessions({ state: "recent" }))).toMatchObject({
      supported: false,
      reason: "unsupported",
    });
    inbox.answers.set("POST /v1/query", refusal("bad_op", 'unknown op "sessions"'));
    expect(connected(await service().listSessions({ state: "recent" })).supported).toBe(false);
    inbox.answers.set(`POST /v1/upstreams/${SERVER_AID}/query`, refusal("refused", "bad_op"));
    expect(
      connected(await service().listSessions({ computer: SERVER_AID, state: "recent" })).supported,
    ).toBe(false);
  });

  it("reads a session with its turns newest first, without a system turn's prompt", async () => {
    inbox.answers.set("POST /v1/query", {
      status: 200,
      body: {
        session: SESSION,
        turns: [
          {
            task: "t-11",
            n: 11,
            title: "Background task finished",
            prompt: "<task-notification>",
            origin: "system",
            state: "done",
            started: NOW - 900,
            ended: NOW - 890,
            steps: null,
          },
          {
            task: "t-12",
            n: 12,
            title: "Run the tests",
            prompt: "Run the tests and fix failures",
            origin: "owner",
            state: "claimed",
            started: NOW - 60,
            steps: ["Build", { step: "Flash", n: 2, of: 5, at: NOW - 30 }],
            waiting: ["a-1"],
          },
        ],
        more: true,
      },
    });
    const reply = connected(await service().getSession({ id: SESSION.id, before: 13, limit: 2 }));
    expect(inbox.calls("POST", "/v1/query")[0]!.body).toEqual({
      op: "session",
      id: SESSION.id,
      before: 13,
      limit: 2,
    });
    const detail = reply.detail!;
    expect(detail.more).toBe(true);
    expect(detail.turns.map((turn) => turn.n)).toEqual([12, 11]);
    expect(detail.turns[0]).toEqual({
      task: "t-12",
      n: 12,
      title: "Run the tests",
      prompt: "Run the tests and fix failures",
      origin: "owner",
      state: "claimed",
      started: NOW - 60,
      ended: null,
      result: null,
      steps: [
        { text: "Build", at: null, n: null, of: null },
        { text: "Flash", at: NOW - 30, n: 2, of: 5 },
      ],
      waiting: ["a-1"],
    });
    expect(detail.turns[1]).toMatchObject({
      origin: "system",
      prompt: null,
      ended: NOW - 890,
      steps: [],
    });
  });

  it("also reads a session whose fields are not nested under session", async () => {
    inbox.answers.set("POST /v1/query", {
      status: 200,
      body: { ...SESSION, turns: [{ task: "t-12", n: 12, state: "claimed" }], more: false },
    });
    const reply = connected(await service().getSession({ id: SESSION.id }));
    expect(reply.detail?.session).toMatchObject({ title: "Fix the flash script", turns: 12 });
    expect(reply.detail?.turns.map((turn) => turn.task)).toEqual(["t-12"]);
    inbox.answers.set("POST /v1/query", refusal("unknown_session", "no session"));
    expect(connected(await service().getSession({ id: "s-gone" }))).toMatchObject({
      detail: null,
      reason: "unknown_session",
    });
  });
});

describe("transcript", () => {
  it("reads a page with its bounds, oldest first, and refuses both bounds at once", async () => {
    inbox.answers.set("POST /v1/query", {
      status: 200,
      body: {
        entries: [
          {
            seq: 413,
            at: NOW - 5,
            turn: 7,
            role: "tool",
            text: "",
            tool: { id: "toolu_1", name: "Bash", label: "go test ./...", state: "error" },
          },
          { seq: 412, at: NOW - 9, turn: 7, role: "agent", text: "Running the tests.", cut: true },
          { seq: 412, at: NOW - 9, turn: 7, role: "agent", text: "duplicate" },
          { seq: 414, role: "thinking", text: "dropped" },
          { seq: 415, at: NOW - 1, turn: 7, role: "agent", text: "Sub", sub: true },
        ],
        first: 412,
        last: 415,
        more: true,
      },
    });
    const reply = connected(
      await service().getTranscript({ session: SESSION.id, after: 411, limit: 100 }),
    );
    expect(inbox.calls("POST", "/v1/query")[0]!.body).toEqual({
      op: "transcript",
      session: SESSION.id,
      after: 411,
      limit: 100,
    });
    const page = reply.page!;
    expect(page).toMatchObject({ first: 412, last: 415, more: true });
    expect(page.entries.map((entry) => entry.seq)).toEqual([412, 413, 415]);
    expect(page.entries[0]).toEqual({
      seq: 412,
      at: NOW - 9,
      turn: 7,
      role: "agent",
      text: "Running the tests.",
      cut: true,
      tool: null,
      sub: false,
    });
    expect(page.entries[1]!.tool).toEqual({
      id: "toolu_1",
      name: "Bash",
      label: "go test ./...",
      state: "error",
    });
    expect(page.entries[2]!.sub).toBe(true);
    await expect(
      service().getTranscript({ session: SESSION.id, before: 400, after: 300 }),
    ).rejects.toThrow(/invalid-request/);
  });

  it("reports the switch being off, also when another computer's Inbox says so through the proxy", async () => {
    inbox.answers.set(
      "POST /v1/query",
      refusal("transcript_off", "transcripts are off for this device"),
    );
    expect(connected(await service().getTranscript({ session: SESSION.id }))).toMatchObject({
      page: null,
      reason: "transcript_off",
    });
    inbox.answers.set(
      `POST /v1/upstreams/${SERVER_AID}/query`,
      refusal("refused", "transcript_gone"),
    );
    expect(
      connected(await service().getTranscript({ computer: SERVER_AID, session: SESSION.id })),
    ).toMatchObject({ page: null, reason: "transcript_gone" });
    // Only the code that leads the detail counts: a word in an explanation is not a refusal code.
    inbox.answers.set(
      `POST /v1/upstreams/${SERVER_AID}/query`,
      refusal("refused", "pairing changed; sessions_off may apply later"),
    );
    expect(
      connected(await service().getTranscript({ computer: SERVER_AID, session: SESSION.id })),
    ).toMatchObject({ page: null, reason: "refused" });
  });

  it("reads one tool entry in full, an input object as indented JSON", async () => {
    inbox.answers.set("POST /v1/query", {
      status: 200,
      body: {
        seq: 413,
        input: { command: "go test ./...", description: "Run tests" },
        cut: true,
        diff: "",
        output: "FAIL",
      },
    });
    const reply = connected(await service().getTranscriptEntry({ session: SESSION.id, seq: 413 }));
    expect(inbox.calls("POST", "/v1/query")[0]!.body).toEqual({
      op: "entry",
      session: SESSION.id,
      seq: 413,
    });
    expect(reply.entry).toEqual({
      seq: 413,
      input: '{\n  "command": "go test ./...",\n  "description": "Run tests"\n}',
      inputCut: true,
      diff: null,
      output: "FAIL",
    });
  });
});

describe("resume", () => {
  it("sends the text to the session's latest turn with resume: true and reports the new turn", async () => {
    inbox.answers.set("POST /v1/tasks/t-12/message", {
      status: 200,
      body: { id: "m-1", task: "t-13", resumed: true },
    });
    const reply = connected(
      await service().resumeSession({ task: "t-12", text: "  Continue with the docs  " }),
    );
    expect(inbox.calls("POST", "/v1/tasks/t-12/message")[0]!.body).toEqual({
      text: "Continue with the docs",
      resume: true,
    });
    expect(reply.sent).toEqual({
      outcome: "resumed",
      id: "m-1",
      turn: "t-13",
      reason: null,
      detail: null,
    });
    inbox.answers.set("POST /v1/tasks/t-12/message", {
      status: 200,
      body: { id: "m-2", resumed: true },
    });
    expect(
      connected(await service().resumeSession({ task: "t-12", text: "Go on" })).sent,
    ).toMatchObject({
      outcome: "resumed",
      turn: null,
    });
    // A turn that is still open takes the text as before.
    inbox.answers.set("POST /v1/tasks/t-12/message", {
      status: 200,
      body: { id: "m-3", task: "input" },
    });
    expect(
      connected(await service().resumeSession({ task: "t-12", text: "Go on" })).sent.outcome,
    ).toBe("input");
  });

  it("returns the Inbox's refusal codes", async () => {
    for (const code of ["resume_off", "session_busy", "unknown_session"]) {
      inbox.answers.set("POST /v1/tasks/t-12/message", refusal(code, "refused"));
      expect(
        connected(await service().resumeSession({ task: "t-12", text: "Go on" })).sent,
      ).toMatchObject({
        outcome: "refused",
        reason: code,
      });
    }
  });

  it("queues the text with resume: true for another computer", async () => {
    inbox.answers.set(`POST /v1/upstreams/${SERVER_AID}/tasks/t-r/message`, {
      status: 200,
      body: { id: "o-1", state: "sent" },
    });
    const reply = connected(
      await service().resumeSession({ computer: SERVER_AID, task: "t-r", text: "Go on" }),
    );
    expect(inbox.calls("POST", `/v1/upstreams/${SERVER_AID}/tasks/t-r/message`)[0]!.body).toEqual({
      text: "Go on",
      resume: true,
    });
    expect(reply.sent).toMatchObject({ outcome: "sent", id: "o-1" });
  });
});

describe("contract 1.2 in tasks, answers and declarations", () => {
  it("reads the session key, turn, prompt and origin of tasks", async () => {
    inbox.answers.set("GET /v1/tasks", {
      status: 200,
      body: {
        tasks: [
          {
            id: "t-12",
            thread: "claude:x",
            title: "Run",
            state: "claimed",
            created: NOW,
            updated: NOW,
            session: "s-1",
            turn: 12,
            prompt: "Run the tests",
            origin: "owner",
          },
          {
            id: "t-11",
            thread: "claude:x",
            title: "Background task finished",
            state: "done",
            created: NOW,
            updated: NOW,
            session: "s-1",
            turn: 11,
            prompt: "<x>",
            origin: "system",
          },
          { id: "t-old", thread: "cli", title: "Old", state: "done", created: NOW, updated: NOW },
        ],
      },
    });
    const tasks = connected(await service().listTasks({ state: "open" })).tasks;
    expect(tasks.map((task) => [task.sessionKey, task.turn, task.prompt, task.origin])).toEqual([
      ["s-1", 12, "Run the tests", "owner"],
      ["s-1", 11, undefined, "system"],
      [undefined, undefined, undefined, undefined],
    ]);
    // A task of contract 1.1 carries none of the new fields.
    expect(Object.keys(tasks[2]!)).not.toContain("sessionKey");
  });

  it("answers with scope session, which the remote-control instance does not pass on", async () => {
    inbox.answers.set("POST /v1/panel/answer", {
      status: 200,
      body: { id: "a-1", state: "allowed", accepted: true },
    });
    const local = service();
    await local.answerAsk({ id: "a-1", inbox: "", choice: 0, hold: false, scope: "session" });
    expect(inbox.calls("POST", "/v1/panel/answer")[0]!.body).toMatchObject({
      scope: "session",
      via: "panel",
    });
    inbox.answers.set("GET /v1/panel", {
      status: 200,
      body: { seq: 1, name: "Desk", asks: null, recent: null, inboxes: null },
    });
    inbox.answers.set("GET /v1/messages", { status: 200, body: { messages: null } });
    await scopeANetInboxServiceForRemoteControl(local).answerAsk({
      id: "a-1",
      inbox: "",
      choice: 0,
      hold: false,
      scope: "session",
    });
    expect(inbox.calls("POST", "/v1/panel/answer")[1]!.body).not.toHaveProperty("scope");
    await expect(
      local.answerAsk({ id: "a-1", inbox: "", choice: 0, hold: false, scope: "forever" as "once" }),
    ).rejects.toThrow(/invalid-request/);
  });

  it("declares ANet One's contract and features when checking another computer", async () => {
    inbox.answers.set(`POST /v1/upstreams/${SERVER_AID}/hello`, {
      status: 200,
      body: {
        inbox: { name: "Build server", version: "0.4.0", contract: "1.2", features: ["session"] },
        device: { contract: "1.2" },
      },
    });
    await service().checkComputer({ aid: SERVER_AID });
    expect(inbox.calls("POST", `/v1/upstreams/${SERVER_AID}/hello`)[0]!.body).toEqual({
      contract: ANET_ONE_INBOX_CONTRACT,
      features: [...ANET_ONE_INBOX_FEATURES],
    });
    expect(ANET_ONE_INBOX_FEATURES).toEqual(["session", "transcript", "resume"]);
  });

  it("passes the session operations through the remote-control instance", async () => {
    inbox.answers.set("POST /v1/query", { status: 200, body: { sessions: [SESSION] } });
    const scoped = scopeANetInboxServiceForRemoteControl(service());
    expect(connected(await scoped.listSessions({ state: "recent" })).sessions).toHaveLength(1);
    inbox.answers.set("POST /v1/tasks/t-12/message", {
      status: 200,
      body: { id: "m-1", resumed: true },
    });
    expect(
      connected(await scoped.resumeSession({ task: "t-12", text: "Go on" })).sent.outcome,
    ).toBe("resumed");
  });
});
