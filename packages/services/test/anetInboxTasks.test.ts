import { createServer, type Server, type ServerResponse } from "node:http";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createANetInboxService } from "../src/anet-inbox/anetInboxService.js";
import type { ANetInboxAttention, IANetInboxService } from "../src/anet-inbox/contract.js";
import { createANetInboxClient } from "../src/anet-inbox/inboxClient.js";
import type { ServiceLogger } from "../src/logger/serviceLogger.js";

/* Tasks, routing, contract 1.1 answers and attention of the Host's ANet Inbox service
   (specs/anet-inbox-link.md), against a fake Inbox on a Unix socket in a temporary directory.
   The responses follow the Inbox's local interface (docs/reference/local-api.rst: tasks, task
   detail, owner messages, follow-ups, cancellation, routing policy, panel). An Inbox 0.1.0
   answers 404 to these paths. This test never connects to a real Inbox. */

interface Recorded {
  readonly method: string;
  readonly path: string;
  readonly query: URLSearchParams;
  readonly body: Record<string, unknown>;
}

const TASK = {
  id: "t-9x4cpd2m7q1rjv0z",
  thread: "claude:anet-card",
  title: "Update the firmware version and run the tests",
  state: "claimed",
  app: "claude-code",
  agent: "Claude Code",
  created: 1_796_800_000,
  updated: 1_796_800_200,
  progress: { state: "running", step: "Run the tests", ev: "milestone", n: 2, of: 3 },
  waiting: ["a-1"],
};

const OWN_TASK = {
  id: "t-own",
  thread: "anet-one:firmware",
  title: "Bump the version",
  state: "claimed",
  app: "anet-one",
  agent: "ANet One",
  created: 1_796_800_100,
  updated: 1_796_800_150,
};

const ASK_MESSAGE = {
  id: "a-1",
  kind: "ask",
  at: 1_796_800_200,
  text: "Which channel should the build use?",
  reply_to: TASK.id,
  thread: "claude:anet-card",
  agent: "Claude Code",
  ask: {
    type: "choice",
    form: "question",
    risk: 0,
    expires: 1_796_800_500,
    options: ["Stable", "Pre-release", "Skip"],
    deny: 2,
    free: 200,
    src: "hook:claude",
  },
};

const DEFAULT_ROUTING = {
  classes: {
    card: { decisions: true, lifecycle: true, progress: false, conversation: true },
    phone: { decisions: true, lifecycle: true, progress: true, conversation: true },
    desktop: { decisions: true, lifecycle: true, progress: true, conversation: true },
  },
  agents: [
    {
      thread: "*",
      routing: true,
      approvals: "always",
      questions: "away",
      progress: "milestones",
      card_titles: true,
    },
  ],
  quiet: { card: { on: true, from: "22:00", to: "07:30", asks: "hold" } },
  card_budget: { alerting: 6, silent: 30 },
  progress_every_s: { card: 600, phone: 60, desktop: 10 },
  redact: true,
  retention: { content_days: 30, audit_days: 90 },
  phone_wake: true,
  followups: true,
  visible_after_s: 120,
  long_task_s: 120,
  away_after_s: 120,
};

class FakeInbox {
  readonly recorded: Recorded[] = [];
  /** ANet Inbox 0.1.0: no tasks, no routing, no contract in the status. */
  legacy = false;
  routing: Record<string, unknown> = structuredClone(DEFAULT_ROUTING);
  panelSeq = 1;
  panelAsks: unknown[] = [];
  panelRecent: unknown[] = [];
  private waiters = new Set<() => void>();
  private server: Server | null = null;
  private closing = false;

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
        void this.handle(entry, res);
      });
    });
    await new Promise<void>((resolve) => this.server!.listen(this.socketPath, resolve));
  }

  async stop(): Promise<void> {
    this.closing = true;
    for (const wake of [...this.waiters]) wake();
    if (!this.server) return;
    this.server.closeAllConnections();
    await new Promise<void>((resolve) => this.server!.close(() => resolve()));
    this.server = null;
  }

  /** The panel changes: an item appears. */
  publish(change: { ask?: unknown; recent?: unknown }): void {
    if (change.ask) this.panelAsks.push(change.ask);
    if (change.recent) this.panelRecent.push(change.recent);
    this.panelSeq += 1;
    for (const wake of [...this.waiters]) wake();
  }

  calls(method: string, path: string): Recorded[] {
    return this.recorded.filter((entry) => entry.method === method && entry.path === path);
  }

  private panel() {
    return {
      seq: this.panelSeq,
      name: "Desk",
      asks: this.panelAsks,
      recent: this.panelRecent,
      inboxes: [],
    };
  }

  private async handle(entry: Recorded, res: ServerResponse): Promise<void> {
    const { method, path, body, query } = entry;
    if (method === "GET" && path === "/v1/status") {
      sendJson(res, 200, {
        aid: "aid-desk",
        name: "Desk",
        version: this.legacy ? "0.1.0" : "0.2.0",
        devices: [],
        node_up: true,
        ...(this.legacy ? {} : { contract: "1.1", features: ["ask", "task", "question", "multi"] }),
      });
      return;
    }
    if (method === "GET" && path === "/v1/panel") {
      const since = Number(query.get("since") ?? "0");
      const wait = Number(query.get("wait") ?? "0");
      if (wait > 0 && this.panelSeq <= since && !this.closing) {
        await new Promise<void>((resolve) => {
          const wake = () => {
            this.waiters.delete(wake);
            clearTimeout(timer);
            resolve();
          };
          const timer = setTimeout(wake, wait * 1000);
          this.waiters.add(wake);
        });
      }
      sendJson(res, 200, this.panel());
      return;
    }
    if (method === "POST" && path === "/v1/panel/answer") {
      sendJson(res, 200, { id: body.id, state: "answered", accepted: true });
      return;
    }
    if (this.legacy && (path.startsWith("/v1/tasks") || path.startsWith("/v1/routing"))) {
      sendJson(res, 404, { error: "not_found", message: "" });
      return;
    }
    if (method === "GET" && path === "/v1/tasks") {
      sendJson(res, 200, { tasks: query.get("state") === "ended" ? [] : [TASK, OWN_TASK] });
      return;
    }
    if (method === "GET" && path === `/v1/tasks/${TASK.id}`) {
      sendJson(res, 200, {
        task: TASK,
        messages: [
          {
            peer: "",
            dir: "out",
            received: 1_796_800_100,
            message: {
              id: "s-1",
              kind: "status",
              at: 1_796_800_100,
              reply_to: TASK.id,
              thread: TASK.thread,
              status: { state: "running", step: "Bump the version", ev: "milestone" },
            },
          },
        ],
        asks: [ASK_MESSAGE, { ...ASK_MESSAGE, id: "a-0", text: "Allow make flash?" }],
        inputs: [
          {
            task_id: TASK.id,
            id: "in-1",
            text: "Use the pre-release",
            at: 1_796_800_210,
            from: "Phone",
            taken: true,
          },
        ],
      });
      return;
    }
    if (method === "GET" && path === "/v1/tasks/t-gone") {
      sendJson(res, 422, { error: "unknown_task", message: "no such task" });
      return;
    }
    if (method === "GET" && path === "/v1/ask") {
      if (query.get("id") === "a-1") {
        sendJson(res, 200, { id: "a-1", state: "waiting", expires: 1_796_800_500 });
      } else {
        sendJson(res, 200, {
          id: "a-0",
          state: "allowed",
          choice: 0,
          option: "Allow once",
          scope: "task",
          by: "Phone",
          via: "app",
          expires: 1_796_800_500,
        });
      }
      return;
    }
    if (method === "POST" && path === `/v1/tasks/${TASK.id}/message`) {
      sendJson(res, 200, { id: "in-2", task: "input" });
      return;
    }
    if (method === "POST" && path === `/v1/tasks/${TASK.id}/cancel`) {
      sendJson(res, 200, { ok: true });
      return;
    }
    if (method === "POST" && path === `/v1/tasks/${TASK.id}/followup`) {
      sendJson(res, 422, { error: "task_open", message: "the task is open" });
      return;
    }
    if (method === "GET" && path === "/v1/routing") {
      sendJson(res, 200, this.routing);
      return;
    }
    if (method === "POST" && path === "/v1/routing") {
      const budget = (body.card_budget ?? {}) as Record<string, unknown>;
      if (typeof budget.alerting === "number" && budget.alerting > 1000) {
        sendJson(res, 422, { error: "internal", message: "card_budget.alerting must be 0–1000" });
        return;
      }
      this.routing = mergePatch(this.routing, body) as Record<string, unknown>;
      sendJson(res, 200, this.routing);
      return;
    }
    if (method === "POST" && path === "/v1/routing/reset") {
      this.routing = structuredClone(DEFAULT_ROUTING);
      sendJson(res, 200, this.routing);
      return;
    }
    sendJson(res, 404, { error: "not_found", message: "" });
  }
}

/** RFC 7396, as the Inbox applies it to the policy. */
function mergePatch(target: unknown, patch: unknown): unknown {
  if (patch === null || typeof patch !== "object" || Array.isArray(patch)) return patch;
  const result: Record<string, unknown> =
    target !== null && typeof target === "object" && !Array.isArray(target)
      ? { ...(target as Record<string, unknown>) }
      : {};
  for (const [key, value] of Object.entries(patch)) {
    if (value === null) delete result[key];
    else result[key] = mergePatch(result[key], value);
  }
  return result;
}

function sendJson(res: ServerResponse, status: number, value: unknown): void {
  if (res.destroyed) return;
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(value));
}

async function waitFor(check: () => boolean, timeoutMs = 4_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (!check()) {
    if (Date.now() > deadline) throw new Error("condition not met in time");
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
  dir = await mkdtemp(join(tmpdir(), "anet-inbox-tasks-"));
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
    createClient: (path) => createANetInboxClient({ socketPath: path, timeoutMs: 2_000 }),
    logger: fakeLogger(),
    ...overrides,
  });
}

describe("tasks", () => {
  it("lists the tasks of every agent and names ANet One's own sessions", async () => {
    await inbox.start();
    const reply = await service({
      sessionOfTask: (id) =>
        id === "t-own"
          ? {
              workspacePath: "/home/owner/firmware",
              workspaceIdentity: "ws-1",
              sessionId: "sess-1",
            }
          : null,
    }).listTasks({ state: "open" });
    if (reply.state !== "connected") throw new Error(reply.state);
    expect(reply.supported).toBe(true);
    expect(reply.tasks).toEqual([
      {
        id: TASK.id,
        thread: "claude:anet-card",
        title: "Update the firmware version and run the tests",
        text: null,
        state: "claimed",
        app: "claude-code",
        agent: "Claude Code",
        from: null,
        after: null,
        created: 1_796_800_000,
        updated: 1_796_800_200,
        progress: {
          state: "running",
          event: "milestone",
          step: "Run the tests",
          n: 2,
          of: 3,
          percent: null,
        },
        result: null,
        waiting: ["a-1"],
        held: 0,
        session: null,
      },
      expect.objectContaining({
        id: "t-own",
        session: {
          workspacePath: "/home/owner/firmware",
          workspaceIdentity: "ws-1",
          sessionId: "sess-1",
        },
      }),
    ]);
    expect(inbox.calls("GET", "/v1/tasks")[0]!.query.get("limit")).toBe("50");
  });

  it("reads a task with its conversation, requests and their outcomes", async () => {
    await inbox.start();
    const reply = await service().getTask({ id: TASK.id });
    if (reply.state !== "connected" || !reply.detail) throw new Error("no detail");
    const { detail } = reply;
    expect(detail.messages).toEqual([
      expect.objectContaining({ id: "s-1", kind: "status", direction: "out" }),
    ]);
    expect(detail.inputs).toEqual([
      { id: "in-1", text: "Use the pre-release", at: 1_796_800_210, from: "Phone", taken: true },
    ]);
    expect(detail.asks.map(({ ask, outcome }) => [ask.id, ask.state, outcome?.state])).toEqual([
      ["a-1", "waiting", "waiting"],
      ["a-0", "allowed", "allowed"],
    ]);
    expect(detail.asks[0]!.ask).toMatchObject({
      form: "question",
      free: 200,
      options: ["Stable", "Pre-release", "Skip"],
      deny: 2,
      taskId: TASK.id,
      inbox: "",
      inboxName: "Desk",
    });
    expect(detail.asks[1]!.outcome).toMatchObject({ scope: "task", by: "Phone", via: "app" });
    expect(await service().getTask({ id: "t-gone" })).toEqual({
      state: "connected",
      detail: null,
      reason: "unknown_task",
    });
  });

  it("sends the owner's message, cancels and reports refusals", async () => {
    await inbox.start();
    const inboxService = service();
    expect(
      await inboxService.sendTaskMessage({ id: TASK.id, text: "  Use the pre-release  " }),
    ).toEqual({
      state: "connected",
      sent: { outcome: "input", id: "in-2", reason: null },
    });
    expect(inbox.calls("POST", `/v1/tasks/${TASK.id}/message`)[0]!.body).toEqual({
      text: "Use the pre-release",
    });
    expect(await inboxService.cancelTask({ id: TASK.id })).toEqual({
      state: "connected",
      action: { outcome: "done", id: TASK.id, reason: null },
    });
    expect(await inboxService.startHeldMessages({ id: TASK.id })).toEqual({
      state: "connected",
      action: { outcome: "refused", id: null, reason: "task_open" },
    });
  });

  it("reports tasks as unsupported by ANet Inbox 0.1.0", async () => {
    inbox.legacy = true;
    await inbox.start();
    const inboxService = service();
    expect(await inboxService.listTasks({ state: "open" })).toEqual({
      state: "connected",
      supported: false,
      tasks: [],
    });
    expect(await inboxService.getRouting()).toEqual({ state: "connected", routing: null });
    expect(await inboxService.getTask({ id: TASK.id })).toEqual({
      state: "connected",
      detail: null,
      reason: "unsupported",
    });
  });
});

describe("routing", () => {
  it("reads the policy with the Inbox's defaults", async () => {
    await inbox.start();
    const reply = await service().getRouting();
    if (reply.state !== "connected" || !reply.routing) throw new Error("no routing");
    expect(reply.routing).toMatchObject({
      classes: { card: { progress: false }, phone: { progress: true } },
      agents: [
        {
          thread: "*",
          approvals: "always",
          questions: "away",
          progress: "milestones",
          cardTitles: true,
        },
      ],
      quiet: {
        card: { on: true, from: "22:00", to: "07:30", asks: "hold" },
        phone: { on: false },
      },
      cardBudget: { alerting: 6, silent: 30 },
      progressEvery: { card: 600, phone: 60, desktop: 10 },
      retention: { contentDays: 30, auditDays: 90 },
      phoneWake: true,
    });
  });

  it("saves only what the owner changed, as a merge patch", async () => {
    await inbox.start();
    const reply = await service().updateRouting({
      change: {
        classes: { card: { lifecycle: false } },
        quiet: { phone: { on: true, from: "23:00" } },
        agents: [
          {
            thread: "claude:*",
            routing: true,
            approvals: "always",
            questions: "always",
            progress: "all",
            cardTitles: false,
          },
          {
            thread: "*",
            routing: true,
            approvals: "always",
            questions: "away",
            progress: "milestones",
            cardTitles: true,
          },
        ],
        retention: { contentDays: 7 },
        phoneWake: false,
      },
    });
    expect(inbox.calls("POST", "/v1/routing")[0]!.body).toEqual({
      classes: { card: { lifecycle: false } },
      quiet: { phone: { on: true, from: "23:00" } },
      agents: [
        {
          thread: "claude:*",
          routing: true,
          approvals: "always",
          questions: "always",
          progress: "all",
          card_titles: false,
        },
        {
          thread: "*",
          routing: true,
          approvals: "always",
          questions: "away",
          progress: "milestones",
          card_titles: true,
        },
      ],
      retention: { content_days: 7 },
      phone_wake: false,
    });
    if (reply.state !== "connected" || reply.update.outcome !== "saved")
      throw new Error("not saved");
    expect(reply.update.routing).toMatchObject({
      classes: { card: { lifecycle: false, decisions: true } },
      quiet: { phone: { on: true, from: "23:00", to: "07:30" } },
      retention: { contentDays: 7, auditDays: 90 },
      phoneWake: false,
    });
  });

  it("reports the Inbox's refusal and resets to the defaults", async () => {
    await inbox.start();
    const inboxService = service();
    expect(
      await inboxService.updateRouting({ change: { cardBudget: { alerting: 5000 } } }),
    ).toEqual({
      state: "connected",
      update: { outcome: "refused", reason: "card_budget.alerting must be 0–1000", routing: null },
    });
    await inboxService.updateRouting({ change: { phoneWake: false } });
    const reset = await inboxService.resetRouting();
    if (reset.state !== "connected" || reset.update.outcome !== "saved")
      throw new Error("not reset");
    expect(reset.update.routing?.phoneWake).toBe(true);
    await expect(
      inboxService.updateRouting({ change: { classes: { watch: {} } } as never }),
    ).rejects.toThrow("invalid-request");
  });
});

describe("contract 1.1 answers", () => {
  it("passes choices, values, free text and the task scope", async () => {
    await inbox.start();
    const inboxService = service();
    await inboxService.answerAsk({
      id: "a-1",
      inbox: "",
      choice: 1,
      text: "Not latest",
      hold: false,
    });
    await inboxService.answerAsk({ id: "a-2", inbox: "", choices: [0, 2], hold: false });
    await inboxService.answerAsk({
      id: "a-3",
      inbox: "",
      values: [["Pre-release"], ["Fixes the card budget."]],
      hold: false,
    });
    await inboxService.answerAsk({ id: "a-4", inbox: "", choice: 0, scope: "task", hold: false });
    expect(inbox.calls("POST", "/v1/panel/answer").map((entry) => entry.body)).toEqual([
      { id: "a-1", inbox: "", choice: 1, text: "Not latest", hold: false, via: "panel" },
      { id: "a-2", inbox: "", choices: [0, 2], hold: false, via: "panel" },
      {
        id: "a-3",
        inbox: "",
        values: [["Pre-release"], ["Fixes the card budget."]],
        hold: false,
        via: "panel",
      },
      { id: "a-4", inbox: "", choice: 0, scope: "task", hold: false, via: "panel" },
    ]);
  });

  it("rejects malformed answers before contacting the Inbox", async () => {
    await inbox.start();
    const inboxService = service();
    for (const request of [
      { id: "a-1", inbox: "", hold: false },
      { id: "a-1", inbox: "", text: "x".repeat(2001), hold: false },
      { id: "a-1", inbox: "", values: [["a"], ["b"], ["c"], ["d"], ["e"]], hold: false },
      { id: "a-1", inbox: "", choices: [9], hold: false },
      { id: "a-1", inbox: "", choice: 0, scope: "timed" as never, hold: false },
    ]) {
      await expect(inboxService.answerAsk(request)).rejects.toThrow("invalid-request");
    }
    expect(inbox.calls("POST", "/v1/panel/answer")).toHaveLength(0);
  });
});

describe("attention", () => {
  const otherAsk = (id: string) => ({
    id,
    inbox: "",
    inbox_name: "Desk",
    state: "waiting",
    received: 1_796_800_300,
    message: { ...ASK_MESSAGE, id, text: `Allow ${"rm -rf build ".repeat(20)}` },
  });

  it("notifies new requests of other agents, never the ones already waiting or ANet One's own", async () => {
    inbox.publish({ ask: otherAsk("a-old") });
    await inbox.start();
    const seen: ANetInboxAttention[] = [];
    const subscription = service({
      attentionWaitSeconds: 1,
      attentionRetryMs: 50,
    }).onDidRequestAttention((item) => seen.push(item));
    try {
      await waitFor(() => inbox.calls("GET", "/v1/panel").length >= 2);
      inbox.publish({
        ask: {
          ...otherAsk("a-own"),
          message: { ...ASK_MESSAGE, id: "a-own", thread: "anet-one:firmware", agent: "ANet One" },
        },
      });
      inbox.publish({ ask: otherAsk("a-new") });
      inbox.publish({
        recent: {
          id: "r-1",
          inbox: "",
          inbox_name: "Desk",
          state: "unread",
          received: 1_796_800_400,
          message: {
            id: "r-1",
            kind: "result",
            at: 1_796_800_400,
            text: "Tests failed",
            reply_to: TASK.id,
            agent: "Claude Code",
            thread: "claude:anet-card",
            result: { state: "failed" },
          },
        },
      });
      await waitFor(() => seen.length === 2);
    } finally {
      subscription.dispose();
    }
    expect(seen[0]).toMatchObject({
      kind: "decision",
      id: "a-new",
      agent: "Claude Code",
      taskId: TASK.id,
    });
    expect([...seen[0]!.summary].length).toBeLessThanOrEqual(120);
    expect(seen[1]).toEqual({
      kind: "failed",
      id: "r-1",
      inbox: "",
      inboxName: "Desk",
      agent: "Claude Code",
      summary: "Tests failed",
      taskId: TASK.id,
    });
  });

  it("notifies nothing when the owner turned notifications off, and stops polling without listeners", async () => {
    await inbox.start();
    const seen: ANetInboxAttention[] = [];
    const subscription = service({
      attentionWaitSeconds: 1,
      notificationsEnabled: async () => false,
    }).onDidRequestAttention((item) => seen.push(item));
    await waitFor(() => inbox.calls("GET", "/v1/panel").length >= 2);
    inbox.publish({ ask: otherAsk("a-new") });
    await new Promise((resolve) => setTimeout(resolve, 200));
    subscription.dispose();
    expect(seen).toEqual([]);
    const polls = inbox.calls("GET", "/v1/panel").length;
    await new Promise((resolve) => setTimeout(resolve, 1_300));
    expect(inbox.calls("GET", "/v1/panel").length).toBeLessThanOrEqual(polls + 1);
  });

  it("does not connect while the Inbox is stopped", async () => {
    const createClient = vi.fn((path: string) => createANetInboxClient({ socketPath: path }));
    const subscription = service({ createClient, attentionRetryMs: 50 }).onDidRequestAttention(
      () => undefined,
    );
    await new Promise((resolve) => setTimeout(resolve, 200));
    subscription.dispose();
    expect(createClient).not.toHaveBeenCalled();
  });
});
