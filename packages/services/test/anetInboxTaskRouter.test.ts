import { createServer, type Server, type ServerResponse } from "node:http";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ANetOneUserInputRequestParams } from "@anet-one/shared";
import type { PlanItem, SessionSummary } from "@anet-one/shared/anet-one-protocol-v4";
import type { ANetInboxInteractionAnswer } from "../src/anet-inbox/contract.js";
import { createANetInboxClient } from "../src/anet-inbox/inboxClient.js";
import {
  createANetInboxTaskRouter,
  type ANetInboxTaskRouter,
  type ANetInboxTaskRouterOptions,
} from "../src/anet-inbox/taskRouter.js";
import type { ServiceLogger } from "../src/logger/serviceLogger.js";

/* Task routing for ANet One's own sessions (specs/anet-inbox-link.md, "Task routing"), against a
   fake ANet Inbox on a Unix socket in a temporary directory. The responses follow the Inbox's
   local interface (docs/reference/local-api.rst, contract 1.1): agent tasks, inbound messages,
   turns, requests and their decisions. This test never connects to a real Inbox. */

interface Recorded {
  readonly method: string;
  readonly path: string;
  readonly query: URLSearchParams;
  readonly body: Record<string, unknown>;
}

interface FakeTask {
  id: string;
  state: string;
  provisional: boolean;
  ended: boolean;
  sourceRef: string;
  inputs: { id: string; text: string; at: number; from: string; taken: boolean }[];
  result: { state: string; text: string } | null;
}

interface FakeAsk {
  id: string;
  state: string;
  expires: number;
  body: Record<string, unknown>;
  verdict: Record<string, unknown>;
}

class FakeInbox {
  readonly recorded: Recorded[] = [];
  readonly tasks = new Map<string, FakeTask>();
  readonly asks = new Map<string, FakeAsk>();
  /** Contract of GET /v1/status: "1.1" for 0.2.0, null for 0.1.0. */
  contract: string | null = "1.1";
  private waiters = new Set<() => void>();
  private next = 1;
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
        const entry: Recorded = {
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
    this.wake();
    if (!this.server) return;
    this.server.closeAllConnections();
    await new Promise<void>((resolve) => this.server!.close(() => resolve()));
    this.server = null;
  }

  wake(): void {
    for (const wake of [...this.waiters]) wake();
  }

  calls(method: string, path: string | RegExp): Recorded[] {
    return this.recorded.filter(
      (entry) =>
        entry.method === method &&
        (typeof path === "string" ? entry.path === path : path.test(entry.path)),
    );
  }

  only<T>(map: Map<string, T>): T {
    expect(map.size).toBe(1);
    return [...map.values()][0]!;
  }

  /** A device answers a request: the verdict of contract.Judge (answer.json). */
  decide(id: string, verdict: Record<string, unknown>): void {
    const ask = this.asks.get(id)!;
    ask.state = String(verdict.state);
    ask.verdict = verdict;
    this.wake();
  }

  /** The owner writes to a task from a device. */
  message(taskId: string, text: string): void {
    const task = this.tasks.get(taskId)!;
    task.inputs.push({ id: `in-${this.next++}`, text, at: 1, from: "Phone", taken: false });
    this.wake();
  }

  /** The owner cancels a task from a device. */
  cancel(taskId: string): void {
    const task = this.tasks.get(taskId)!;
    task.state = "cancelled";
    task.ended = true;
    this.wake();
  }

  private async wait(seconds: number, ready: () => boolean): Promise<void> {
    if (ready() || seconds <= 0) return;
    await new Promise<void>((resolve) => {
      const wake = () => {
        if (!ready() && !this.closing) return;
        this.waiters.delete(wake);
        clearTimeout(timer);
        resolve();
      };
      const timer = setTimeout(() => {
        this.waiters.delete(wake);
        resolve();
      }, seconds * 1000);
      this.waiters.add(wake);
    });
  }

  private async handle(entry: Recorded, res: ServerResponse): Promise<void> {
    const { method, path, body } = entry;
    if (method === "GET" && path === "/v1/status") {
      sendJson(res, 200, {
        aid: "aid-desk",
        name: "Desk",
        version: this.contract ? "0.2.0" : "0.1.0",
        devices: [],
        pending: [],
        node_up: true,
        ...(this.contract
          ? {
              contract: this.contract,
              features: ["ask", "result", "status", "task", "question", "multi"],
            }
          : {}),
      });
      return;
    }
    if (method === "POST" && path === "/v1/agent/tasks") {
      const sourceRef = String(body.source_ref);
      const open = [...this.tasks.values()].find((t) => t.sourceRef === sourceRef && !t.ended);
      if (open) {
        sendJson(res, 200, {
          id: open.id,
          fresh: false,
          state: open.state,
          provisional: open.provisional,
        });
        return;
      }
      const task: FakeTask = {
        id: `t-${this.next++}`,
        state: "working",
        provisional: body.provisional === true,
        ended: false,
        sourceRef,
        inputs: [],
        result: null,
      };
      this.tasks.set(task.id, task);
      sendJson(res, 200, {
        id: task.id,
        fresh: true,
        state: task.state,
        provisional: task.provisional,
      });
      return;
    }
    let match = /^\/v1\/agent\/tasks\/([^/]+)\/finish$/.exec(path);
    if (method === "POST" && match) {
      const task = this.tasks.get(match[1]!);
      if (!task || task.ended) {
        sendJson(res, 422, { error: "closed", message: "task ended" });
        return;
      }
      task.ended = true;
      task.state = String(body.state);
      task.result = { state: String(body.state), text: String(body.text) };
      this.wake();
      sendJson(res, 200, { ok: true });
      return;
    }
    match = /^\/v1\/agent\/tasks\/([^/]+)\/inbound$/.exec(path);
    if (method === "GET" && match) {
      const task = this.tasks.get(match[1]!);
      if (!task) {
        sendJson(res, 422, { error: "unknown_task", message: "no task" });
        return;
      }
      const fresh = () => task.ended || task.inputs.some((input) => !input.taken);
      await this.wait(Number(entry.query.get("wait") ?? "0"), fresh);
      if (res.destroyed) return;
      const inputs = task.inputs.filter((input) => !input.taken);
      for (const input of inputs) input.taken = true;
      sendJson(res, 200, {
        inputs: inputs.map((input) => ({ task_id: task.id, ...input, taken: true })),
        state: task.state,
        ended: task.ended,
      });
      return;
    }
    if (method === "POST" && path === "/v1/turns") {
      const task = this.tasks.get(String(body.task_id));
      if (task && (body.event === "plan" || body.event === "attention")) task.provisional = false;
      sendJson(res, 200, { ok: true });
      return;
    }
    if (method === "POST" && path === "/v1/ask") {
      const id = `a-${this.next++}`;
      const task = this.tasks.get(String(body.task_id));
      if (task) task.provisional = false;
      const expires = Math.floor(Date.now() / 1000) + 300;
      this.asks.set(id, { id, state: "waiting", expires, body, verdict: {} });
      sendJson(res, 200, { id, state: "waiting", expires });
      return;
    }
    if (method === "GET" && path === "/v1/ask") {
      const ask = this.asks.get(entry.query.get("id") ?? "");
      if (!ask) {
        sendJson(res, 422, { error: "unknown_request", message: "no ask" });
        return;
      }
      await this.wait(Number(entry.query.get("wait") ?? "0"), () => ask.state !== "waiting");
      if (res.destroyed) return;
      sendJson(res, 200, { id: ask.id, expires: ask.expires, ...ask.verdict, state: ask.state });
      return;
    }
    if (method === "POST" && path === "/v1/ask/cancel") {
      const ask = this.asks.get(String(body.id));
      if (!ask || ask.state !== "waiting") {
        sendJson(res, 422, { error: "closed", message: "already decided" });
        return;
      }
      ask.state = "cancelled";
      this.wake();
      sendJson(res, 200, { ok: true });
      return;
    }
    sendJson(res, 404, { error: "not_found", message: "" });
  }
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

const settle = (ms = 150) => new Promise((resolve) => setTimeout(resolve, ms));

function fakeLogger(): ServiceLogger & { debug: ReturnType<typeof vi.fn> } {
  return { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() };
}

const WORKSPACE = { workspacePath: "/home/owner/firmware", workspaceIdentity: "ws-1" };

function summary(phase: SessionSummary["phase"], overrides: Partial<SessionSummary> = {}) {
  return {
    sessionId: "sess-1",
    title: "Update the firmware version",
    phase,
    lastAssistantPreview: null,
    ...overrides,
  } as unknown as SessionSummary;
}

function question(requestId = "ui-1"): ANetOneUserInputRequestParams {
  return {
    requestId,
    sessionId: "sess-1",
    turnId: "turn-1",
    toolCallId: "call-1",
    toolName: "AskUserQuestion",
    questions: [
      {
        question: "Which channel should the build use?",
        header: "Channel",
        multiSelect: false,
        options: [
          { value: "Stable", label: "Stable" },
          { value: "Pre-release", label: "Pre-release" },
        ],
      },
    ],
  } as ANetOneUserInputRequestParams;
}

let dir: string;
let socketPath: string;
let inbox: FakeInbox;
let router: ANetInboxTaskRouter | null;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "anet-inbox-router-"));
  await mkdir(join(dir, "run"));
  socketPath = join(dir, "run", "inbox.sock");
  inbox = new FakeInbox(socketPath);
  router = null;
});

afterEach(async () => {
  router?.dispose();
  await inbox.stop();
  await rm(dir, { recursive: true, force: true });
});

function createRouter(overrides: Partial<ANetInboxTaskRouterOptions> = {}) {
  const logger = fakeLogger();
  const answerInteraction = vi.fn(async () => true);
  const sendOwnerMessage = vi.fn(async () => true);
  const stopSession = vi.fn(async () => undefined);
  const answers: ANetInboxInteractionAnswer[] = [];
  router = createANetInboxTaskRouter({
    readSettings: async () => ({ enabled: true, locale: "en-US" }),
    answerInteraction,
    sendOwnerMessage,
    stopSession,
    resolveSocket: () => ({ supported: true, socketPath }),
    createClient: (path) => createANetInboxClient({ socketPath: path, timeoutMs: 2_000 }),
    logger,
    inboundWaitSeconds: 1,
    askWaitSeconds: 1,
    retryDelaysMs: [20],
    ...overrides,
  });
  router.onDidAnswer((answer) => answers.push(answer));
  return { router, logger, answerInteraction, sendOwnerMessage, stopSession, answers };
}

describe("task lifecycle", () => {
  it("declares a provisional task when a session runs and finishes it with the result", async () => {
    await inbox.start();
    const { router } = createRouter();
    router.sessionsChanged(WORKSPACE, [summary("running")]);
    await waitFor(() => inbox.tasks.size === 1);
    const declared = inbox.calls("POST", "/v1/agent/tasks")[0]!.body;
    expect(declared).toEqual({
      thread: "anet-one:firmware",
      agent: "ANet One",
      app: "anet-one",
      source: "anet-one",
      title: "Update the firmware version",
      source_ref: "ws-1\u0000sess-1",
      provisional: true,
      visible_after_s: 60,
    });
    router.sessionsChanged(WORKSPACE, [
      summary("completedSuccess", { lastAssistantPreview: "Flashed and verified." }),
    ]);
    const task = inbox.only(inbox.tasks);
    await waitFor(() => task.result !== null);
    expect(task.result).toEqual({ state: "done", text: "Flashed and verified." });
    // A short run stays provisional: nothing was routed, and no inbound poll was started.
    expect(inbox.calls("GET", /\/inbound$/)).toHaveLength(0);
    expect(inbox.calls("POST", "/v1/turns")).toHaveLength(0);
  });

  it("saves the task map to the durable store and loads it after a restart", async () => {
    await inbox.start();
    const saved: { taskId: string; session: unknown }[] = [];
    const { router } = createRouter({
      taskLinks: { load: () => [], save: (taskId, session) => saved.push({ taskId, session }) },
    });
    router.sessionsChanged(WORKSPACE, [summary("running")]);
    await waitFor(() => saved.length === 1);
    const taskId = saved[0]!.taskId;
    expect(router.sessionOfTask(taskId)).toEqual(saved[0]!.session);
    router.dispose();
    // 重启后的路由从存储读回映射：任务仍能找到会话。
    const restarted = createRouter({
      taskLinks: { load: () => saved as never, save: () => undefined },
    }).router;
    expect(restarted.sessionOfTask(taskId)).toEqual(saved[0]!.session);
  });

  it("reports a failed and a stopped run", async () => {
    await inbox.start();
    const { router } = createRouter();
    router.sessionsChanged(WORKSPACE, [summary("running")]);
    await waitFor(() => inbox.tasks.size === 1);
    router.sessionsChanged(WORKSPACE, [summary("error")]);
    await waitFor(() => [...inbox.tasks.values()][0]!.result !== null);
    router.sessionsChanged(WORKSPACE, [summary("running")]);
    await waitFor(() => inbox.tasks.size === 2);
    router.sessionsChanged(WORKSPACE, [summary("completedInterrupted")]);
    await waitFor(() => [...inbox.tasks.values()][1]!.result !== null);
    expect([...inbox.tasks.values()].map((task) => task.result)).toEqual([
      { state: "failed", text: "The session ended with an error." },
      { state: "cancelled", text: "Stopped on the computer." },
    ]);
  });

  it("ends the task of a session that left the index after the grace period", async () => {
    await inbox.start();
    const { router } = createRouter({ missingGraceMs: 100 });
    router.sessionsChanged(WORKSPACE, [summary("running")]);
    await waitFor(() => inbox.tasks.size === 1);
    router.sessionsChanged(WORKSPACE, []);
    const task = inbox.only(inbox.tasks);
    await waitFor(() => task.result !== null, 3_000);
    expect(task.result).toEqual({
      state: "cancelled",
      text: "The session is no longer running on the computer.",
    });
  });

  it("uses the interface language for the texts it sends", async () => {
    await inbox.start();
    const { router } = createRouter({
      readSettings: async () => ({ enabled: true, locale: "zh-CN" }),
    });
    router.sessionsChanged(WORKSPACE, [summary("running", { title: "" })]);
    await waitFor(() => inbox.tasks.size === 1);
    expect(inbox.calls("POST", "/v1/agent/tasks")[0]!.body.title).toBe("ANet One 会话");
    router.sessionsChanged(WORKSPACE, [summary("completedSuccess", { title: "" })]);
    await waitFor(() => inbox.only(inbox.tasks).result !== null);
    expect(inbox.only(inbox.tasks).result).toEqual({ state: "done", text: "已完成。" });
  });

  it("finishes open tasks when the Host stops", async () => {
    await inbox.start();
    const { router } = createRouter();
    router.sessionsChanged(WORKSPACE, [summary("running")]);
    await waitFor(() => inbox.tasks.size === 1);
    router.dispose();
    await waitFor(() => inbox.only(inbox.tasks).result !== null);
    expect(inbox.only(inbox.tasks).result?.state).toBe("cancelled");
  });
});

describe("questions and plan approvals", () => {
  it("offers a question for the task and answers the session with the first decision", async () => {
    await inbox.start();
    const { router, answerInteraction, answers } = createRouter();
    router.sessionsChanged(WORKSPACE, [summary("running")]);
    router.userInputRequested(WORKSPACE, question());
    await waitFor(() => inbox.asks.size === 1);
    const ask = inbox.only(inbox.asks);
    const task = inbox.only(inbox.tasks);
    expect(ask.body).toMatchObject({
      task_id: task.id,
      form: "question",
      type: "choice",
      options: ["Stable", "Pre-release"],
      free: 500,
    });
    // A request that names the task shows it: the owner's messages are followed from now on.
    await waitFor(() => inbox.calls("GET", /\/inbound$/).length > 0);
    // Re-sending the same request (every second while it waits) creates nothing new.
    router.userInputRequested(WORKSPACE, question());
    inbox.decide(ask.id, { state: "chosen", choice: 1, values: [["Pre-release"]], by: "Phone" });
    await waitFor(() => answerInteraction.mock.calls.length === 1);
    expect(answerInteraction).toHaveBeenCalledWith(
      { workspacePath: "/home/owner/firmware", workspaceIdentity: "ws-1", sessionId: "sess-1" },
      "ui-1",
      {
        action: "accept",
        content: {
          answers: { "Which channel should the build use?": "Pre-release" },
          answer_0: "Pre-release",
          answer: "Pre-release",
        },
      },
    );
    await waitFor(() => answers.length === 1);
    expect(answers[0]).toMatchObject({ kind: "question", outcome: "answered", device: "Phone" });
    expect(inbox.asks.size).toBe(1);
  });

  it("withdraws the request when the question is answered on the computer", async () => {
    await inbox.start();
    const { router, answerInteraction } = createRouter();
    router.sessionsChanged(WORKSPACE, [summary("running")]);
    router.userInputRequested(WORKSPACE, question());
    await waitFor(() => inbox.asks.size === 1 && inbox.only(inbox.asks).state === "waiting");
    await settle(50);
    router.settled({ ...WORKSPACE, sessionId: "sess-1", requestId: "ui-1" });
    await waitFor(() => inbox.only(inbox.asks).state === "cancelled");
    expect(answerInteraction).not.toHaveBeenCalled();
  });

  it("approves a plan or keeps planning", async () => {
    await inbox.start();
    const { router, answerInteraction } = createRouter();
    router.sessionsChanged(WORKSPACE, [summary("running")]);
    const plan = (requestId: string) =>
      ({
        ...question(requestId),
        toolName: "ExitPlanMode",
        questions: [],
        input: { plan: "1. Bump the version" },
        schema: { interaction: "plan_approval", toolName: "ExitPlanMode" },
      }) as ANetOneUserInputRequestParams;
    router.userInputRequested(WORKSPACE, plan("plan-1"));
    await waitFor(() => inbox.asks.size === 1);
    const first = [...inbox.asks.values()][0]!;
    expect(first.body).toMatchObject({
      form: "plan",
      type: "approval",
      detail: "1. Bump the version",
    });
    inbox.decide(first.id, { state: "allowed", choice: 0 });
    await waitFor(() => answerInteraction.mock.calls.length === 1);
    router.userInputRequested(WORKSPACE, plan("plan-2"));
    await waitFor(() => inbox.asks.size === 2);
    inbox.decide([...inbox.asks.values()][1]!.id, { state: "denied", choice: 1 });
    await waitFor(() => answerInteraction.mock.calls.length === 2);
    expect(answerInteraction.mock.calls.map((call) => [call[1], call[2]])).toEqual([
      [
        "plan-1",
        {
          action: "accept",
          content: {
            answers: { "Review this implementation plan.": "approve" },
            answer_0: "approve",
            answer: "approve",
          },
        },
      ],
      ["plan-2", { action: "decline" }],
    ]);
  });

  it("asks for attention when a device cannot answer the request", async () => {
    await inbox.start();
    const { router } = createRouter();
    router.sessionsChanged(WORKSPACE, [summary("running")]);
    router.userInputRequested(WORKSPACE, {
      ...question(),
      toolName: "McpElicitation",
      questions: [],
      schema: { interaction: "mcp_elicitation" },
    } as ANetOneUserInputRequestParams);
    await waitFor(() => inbox.calls("POST", "/v1/turns").length === 1);
    expect(inbox.calls("POST", "/v1/turns")[0]!.body).toEqual({
      event: "attention",
      task_id: inbox.only(inbox.tasks).id,
      text: "Needs attention on the computer: Update the firmware version",
    });
    expect(inbox.asks.size).toBe(0);
  });
});

describe("owner messages, cancellation and milestones", () => {
  it("delivers a message from a device and stops the session when the task is cancelled", async () => {
    await inbox.start();
    const order: string[] = [];
    const discardPendingMessages = vi.fn(() => {
      order.push("discard");
      return 0;
    });
    const stopSession = vi.fn(async () => {
      order.push("stop");
    });
    const { router, sendOwnerMessage } = createRouter({ discardPendingMessages, stopSession });
    router.sessionsChanged(WORKSPACE, [summary("running")]);
    // A request names the task, which shows it.
    const taskId = await router.taskIdFor({ ...WORKSPACE, sessionId: "sess-1" });
    expect(taskId).toBe(inbox.only(inbox.tasks).id);
    await waitFor(() => inbox.calls("GET", /\/inbound$/).length > 0);
    inbox.message(taskId!, "Use the pre-release channel");
    await waitFor(() => sendOwnerMessage.mock.calls.length === 1);
    expect(sendOwnerMessage).toHaveBeenCalledWith(
      { workspacePath: "/home/owner/firmware", workspaceIdentity: "ws-1", sessionId: "sess-1" },
      expect.objectContaining({ text: "Use the pre-release channel", from: "Phone" }),
    );
    inbox.cancel(taskId!);
    await waitFor(() => stopSession.mock.calls.length === 1);
    // Messages still waiting in the burst window are dropped before the stop, so they do not
    // start a new turn on the cancelled task.
    expect(order).toEqual(["discard", "stop"]);
    expect(discardPendingMessages).toHaveBeenCalledWith(
      expect.objectContaining({ sessionId: "sess-1" }),
    );
    // The run stops; the task the owner cancelled is not finished again.
    router.sessionsChanged(WORKSPACE, [summary("completedInterrupted")]);
    await settle();
    expect(inbox.calls("POST", /\/finish$/)).toHaveLength(0);
  });

  it("reports the plan item in progress as a milestone once the task is visible", async () => {
    await inbox.start();
    const items: PlanItem[] = [
      { id: "1", content: "Bump the version", status: "completed" },
      { id: "2", content: "Run the tests", status: "inProgress" },
    ];
    const readPlan = vi.fn(async () => items);
    const { router } = createRouter({ readPlan, planIntervalMs: 50 });
    router.sessionsChanged(WORKSPACE, [summary("running")]);
    await waitFor(() => inbox.tasks.size === 1);
    await settle(100);
    // Not visible yet: nothing is read or sent.
    expect(readPlan).not.toHaveBeenCalled();
    await router.taskIdFor({ ...WORKSPACE, sessionId: "sess-1" });
    await waitFor(() => inbox.calls("POST", "/v1/turns").length === 1);
    expect(inbox.calls("POST", "/v1/turns")[0]!.body).toEqual({
      event: "plan",
      task_id: inbox.only(inbox.tasks).id,
      plan: {
        replace: true,
        items: [
          { id: "1", subject: "Bump the version", status: "completed" },
          { id: "2", subject: "Run the tests", status: "in_progress" },
        ],
      },
    });
    // The same plan is not sent again.
    await settle(200);
    expect(inbox.calls("POST", "/v1/turns")).toHaveLength(1);
  });
});

describe("compatibility and failures", () => {
  it("sends nothing to an Inbox without contract 1.1 (ANet Inbox 0.1.0)", async () => {
    inbox.contract = null;
    await inbox.start();
    const { router } = createRouter();
    router.sessionsChanged(WORKSPACE, [summary("running")]);
    router.userInputRequested(WORKSPACE, question());
    await settle(300);
    expect(inbox.recorded.map((entry) => entry.path)).toEqual(
      expect.arrayContaining(["/v1/status"]),
    );
    expect(inbox.recorded.filter((entry) => entry.path !== "/v1/status")).toEqual([]);
    expect(await router.taskIdFor({ ...WORKSPACE, sessionId: "sess-1" })).toBeNull();
  });

  it("returns at once and stays silent while the Inbox is stopped", async () => {
    const { router, logger, answerInteraction } = createRouter();
    const started = performance.now();
    router.sessionsChanged(WORKSPACE, [summary("running")]);
    router.userInputRequested(WORKSPACE, question());
    router.settled({ ...WORKSPACE, sessionId: "sess-1", requestId: "ui-1" });
    expect(performance.now() - started).toBeLessThan(20);
    expect(await router.taskIdFor({ ...WORKSPACE, sessionId: "sess-1" })).toBeNull();
    await settle();
    expect(logger.debug).not.toHaveBeenCalled();
    expect(answerInteraction).not.toHaveBeenCalled();
  });

  it("sends nothing when the owner turned routing off", async () => {
    await inbox.start();
    const { router } = createRouter({
      readSettings: async () => ({ enabled: false, locale: null }),
    });
    router.sessionsChanged(WORKSPACE, [summary("running")]);
    router.userInputRequested(WORKSPACE, question());
    await settle(200);
    expect(inbox.recorded).toEqual([]);
  });

  it("logs a failing Inbox once per reason, never on every attempt", async () => {
    await inbox.start();
    const { router, logger } = createRouter({
      createClient: (path) => {
        const client = createANetInboxClient({ socketPath: path, timeoutMs: 2_000 });
        return {
          ...client,
          startAgentTask: async () => {
            throw new Error("boom");
          },
        };
      },
    });
    for (let index = 0; index < 3; index += 1) {
      router.sessionsChanged(WORKSPACE, [summary("running", { sessionId: `sess-${index}` })]);
    }
    await settle(200);
    expect(logger.debug).toHaveBeenCalledTimes(1);
  });
});

describe("work the contract 1.3 link took from the Inbox", () => {
  it("uses the linked task: no task of its own, owner messages followed, no finish", async () => {
    await inbox.start();
    inbox.tasks.set("t-linked", {
      id: "t-linked",
      state: "working",
      provisional: false,
      ended: false,
      sourceRef: "",
      inputs: [],
      result: null,
    });
    let linked: string | null = "t-linked";
    const { router, sendOwnerMessage } = createRouter({
      linkedTaskOf: () => linked,
    });
    router.sessionsChanged(WORKSPACE, [summary("running")]);
    await waitFor(() => inbox.calls("GET", /\/inbound$/).length >= 1);
    expect(inbox.calls("POST", "/v1/agent/tasks")).toHaveLength(0);
    expect(router.currentTaskIdOf({ ...WORKSPACE, sessionId: "sess-1" })).toBe("t-linked");
    expect(router.sessionOfTask("t-linked")).toMatchObject({
      sessionId: "sess-1",
    });
    inbox.message("t-linked", "Use the stable channel.");
    await waitFor(() => sendOwnerMessage.mock.calls.length === 1);
    router.sessionsChanged(WORKSPACE, [summary("completedSuccess")]);
    await settle(200);
    // The link finishes the task with the session's result, not the router.
    expect(inbox.calls("POST", /\/finish$/)).toHaveLength(0);
    expect(router.currentTaskIdOf({ ...WORKSPACE, sessionId: "sess-1" })).toBeNull();
    // A later run of the session is a task of its own again.
    linked = null;
    router.sessionsChanged(WORKSPACE, [summary("running")]);
    await waitFor(() => inbox.calls("POST", "/v1/agent/tasks").length === 1);
  });

  it("saves a linked task through the durable task map, so it is found after a restart", async () => {
    await inbox.start();
    inbox.tasks.set("t-linked", {
      id: "t-linked",
      state: "working",
      provisional: false,
      ended: false,
      sourceRef: "",
      inputs: [],
      result: null,
    });
    const saved: { taskId: string; session: unknown }[] = [];
    const { router } = createRouter({
      linkedTaskOf: () => "t-linked",
      taskLinks: { load: () => [], save: (taskId, session) => saved.push({ taskId, session }) },
    });
    router.sessionsChanged(WORKSPACE, [summary("running")]);
    await waitFor(() => saved.length === 1);
    expect(saved[0]).toMatchObject({ taskId: "t-linked", session: { sessionId: "sess-1" } });
    expect(inbox.calls("POST", "/v1/agent/tasks")).toHaveLength(0);
    router.dispose();
    // After a Host restart the router reads the map back: the device's task still finds the session.
    const restarted = createRouter({
      taskLinks: { load: () => saved as never, save: () => undefined },
    }).router;
    expect(restarted.sessionOfTask("t-linked")).toMatchObject({ sessionId: "sess-1" });
    restarted.dispose();
  });
});
