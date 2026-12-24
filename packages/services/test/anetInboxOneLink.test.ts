import { mkdtemp, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ConversationRow, SessionSummary } from "@anet-one/shared/anet-one-protocol-v4";
import type { ANetInboxClient } from "../src/anet-inbox/inboxClient.js";
import { ANetInboxApiError } from "../src/anet-inbox/inboxClient.js";
import type { ANetInboxDelegation } from "../src/anet-inbox/oneContract.js";
import {
  createANetInboxOneLink,
  type ANetInboxOneLink,
  type ANetInboxOneLinkOptions,
  type ANetInboxStartSessionRequest,
} from "../src/anet-inbox/oneLink.js";
import { createOneOperations } from "../src/anet-inbox/oneOperations.js";
import type {
  WireDelegation,
  WireOneEntries,
  WireOneSession,
  WireOneWork,
} from "../src/anet-inbox/oneWire.js";
import { scopeANetInboxServiceForRemoteControl } from "../src/anet-inbox/remoteControl.js";
import { createANetInboxService } from "../src/anet-inbox/anetInboxService.js";
import type { ServiceLogger } from "../src/logger/serviceLogger.js";

/* ANet One's side of contract 1.3 (spec-base 5.5, 6.3, 6.5, 6.6) against a fake local interface:
   capability by the Inbox's status, registration, projects, work from devices and other
   computers, copies of sessions, presence and delegation. Nothing here connects to a real Inbox. */

const silent: ServiceLogger = {
  debug: () => undefined,
  info: () => undefined,
  warn: () => undefined,
  error: () => undefined,
} as unknown as ServiceLogger;

interface Call {
  readonly op: string;
  readonly args: readonly unknown[];
}

class FakeInbox {
  contract = "1.3";
  features = ["live", "presence", "subtasks", "start", "delegate"];
  registered = false;
  transcripts = false;
  toolOutput = false;
  readonly calls: Call[] = [];
  readonly work: WireOneWork[] = [];
  readonly sessions = new Map<string, WireOneSession>();
  readonly entries = new Map<string, Map<number, { rev: number; text?: string }>>();
  readonly delegationList: WireDelegation[] = [];
  delegationRev = 0;
  fullNext = new Set<string>();
  readonly finishFailures: Error[] = [];
  statusFailures = 0;
  private waiters: (() => void)[] = [];

  record(op: string, ...args: unknown[]): void {
    this.calls.push({ op, args });
  }
  ops(op: string): Call[] {
    return this.calls.filter((call) => call.op === op);
  }
  wake(): void {
    for (const wake of this.waiters.splice(0)) wake();
  }
  private wait(ms: number, signal?: AbortSignal): Promise<void> {
    return new Promise((resolve) => {
      const timer = setTimeout(resolve, ms);
      this.waiters.push(() => {
        clearTimeout(timer);
        resolve();
      });
      signal?.addEventListener("abort", () => {
        clearTimeout(timer);
        resolve();
      });
    });
  }
  private oneStatusValue() {
    return {
      inbox: {
        aid: "inbox-1",
        name: "Studio",
        version: "0.4.0",
        contract: this.contract,
        features: this.features,
      },
      registered: this.registered,
      transcripts: this.transcripts,
      tool_output: this.toolOutput,
    };
  }
  private reply(key: string) {
    const full = this.transcripts && (this.fullNext.has(key) || !this.entries.has(key));
    return {
      session: key,
      ref: `inbox-1/${key}`,
      epoch: "x",
      rev: 1,
      transcripts: this.transcripts,
      tool_output: this.transcripts && this.toolOutput,
      full,
      stored: 0,
    };
  }

  client(): ANetInboxClient {
    const inbox = this;
    const client = {
      status: async () => {
        inbox.record("status");
        if (inbox.statusFailures > 0) {
          inbox.statusFailures -= 1;
          throw new Error("connect ECONNREFUSED");
        }
        return {
          aid: "inbox-1",
          name: "Studio",
          version: "0.4.0",
          devices: [],
          node_up: true,
          contract: inbox.contract,
          features: inbox.features,
        };
      },
      oneStatus: async () => {
        inbox.record("oneStatus");
        return inbox.oneStatusValue();
      },
      oneHello: async (body: unknown) => {
        inbox.record("oneHello", body);
        inbox.registered = true;
        return inbox.oneStatusValue();
      },
      oneBye: async () => {
        inbox.record("oneBye");
        inbox.registered = false;
        return { tasks: 0 };
      },
      oneProjects: async (body: unknown) => {
        inbox.record("oneProjects", body);
      },
      oneWork: async (_query: unknown, options: { signal?: AbortSignal } = {}) => {
        const next = inbox.work.shift();
        if (next) {
          inbox.record("oneWork", next.id);
          return next;
        }
        await inbox.wait(200, options.signal);
        if (options.signal?.aborted) throw new Error("aborted");
        return null;
      },
      oneLinkWork: async (id: string, body: { workspace: string; session: string }) => {
        inbox.record("oneLinkWork", id, body);
        const key = `s-${body.session}`;
        inbox.sessions.set(key, { ...body, state: "working", task: id });
        return inbox.reply(key);
      },
      onePublishSession: async (body: WireOneSession) => {
        inbox.record("onePublishSession", body);
        const key = `s-${body.session}`;
        inbox.sessions.set(key, body);
        return inbox.reply(key);
      },
      onePublishEntries: async (key: string, body: WireOneEntries) => {
        inbox.record("onePublishEntries", key, body);
        if (!inbox.transcripts) return inbox.reply(key);
        if (inbox.fullNext.has(key) && !body.full) return { ...inbox.reply(key), full: true };
        inbox.fullNext.delete(key);
        if (body.full) inbox.entries.set(key, new Map());
        const stored = inbox.entries.get(key) ?? new Map();
        inbox.entries.set(key, stored);
        for (const entry of body.entries)
          stored.set(entry.seq, { rev: entry.rev, text: entry.text });
        for (const seq of body.removed ?? []) stored.delete(seq);
        return {
          ...inbox.reply(key),
          full: false,
          stored: body.entries.length,
        };
      },
      oneDeleteSession: async (key: string) => {
        inbox.record("oneDeleteSession", key);
        inbox.entries.delete(key);
        inbox.sessions.delete(key);
      },
      onePresence: async (body: unknown) => {
        inbox.record("onePresence", body);
      },
      finishAgentTask: async (id: string, body: unknown) => {
        inbox.record("finishAgentTask", id, body);
        const failure = inbox.finishFailures.shift();
        if (failure) throw failure;
      },
      computers: async () => [
        {
          aid: "inbox-2",
          name: "Server",
          via: "upstream",
          accept: false,
          takes: true,
          last_seen: 5,
        },
      ],
      acceptWork: async (body: { computer: string; accept: boolean }) => {
        inbox.record("acceptWork", body);
        if (body.computer === "nobody") throw new ANetInboxApiError("unknown_computer", "no", 422);
        return {
          aid: "inbox-2",
          name: "Server",
          via: "upstream",
          accept: body.accept,
          takes: true,
          last_seen: 5,
        };
      },
      delegate: async (body: unknown) => {
        inbox.record("delegate", body);
        const delegation = inbox.delegation("d-1", "sent");
        return delegation;
      },
      delegations: async (
        query: { since: number; limit?: number; waitSeconds?: number },
        options: { signal?: AbortSignal } = {},
      ) => {
        inbox.record("delegations", query.since);
        const changed = () =>
          inbox.delegationList.filter((d) => d.rev > query.since).sort((a, b) => a.rev - b.rev);
        if (changed().length === 0 && (query.waitSeconds ?? 0) > 0)
          await inbox.wait(300, options.signal);
        // Pages of at most limit, as the Inbox: rev is then the last delegation included.
        const all = changed();
        const page = all.slice(0, query.limit ?? 200);
        const more = all.length > page.length;
        return {
          delegations: page,
          rev: more ? page.at(-1)!.rev : inbox.delegationRev,
          more,
        };
      },
      delegation: async (id: string) => inbox.delegationList.find((d) => d.id === id)!,
      cancelDelegation: async (id: string) => inbox.delegationList.find((d) => d.id === id)!,
    };
    return client as unknown as ANetInboxClient;
  }

  delegation(id: string, state: string, result = ""): WireDelegation {
    this.delegationRev += 1;
    const existing = this.delegationList.findIndex((d) => d.id === id);
    const delegation: WireDelegation = {
      id,
      target: "inbox-2",
      title: "Check the figures",
      brief_hash: "ab",
      project: "",
      role: "",
      notify: true,
      parent_task: "",
      parent_session: "s-s1",
      state,
      reason: "",
      remote_task: "",
      step: "",
      result,
      created: 1,
      updated: 1,
      rev: this.delegationRev,
    };
    if (existing >= 0) this.delegationList.splice(existing, 1, delegation);
    else this.delegationList.push(delegation);
    this.wake();
    return delegation;
  }
}

function summary(sessionId: string, value: Partial<SessionSummary> = {}): SessionSummary {
  return {
    sessionId,
    workspaceId: "/work/web",
    title: "Session",
    phase: "completedSuccess",
    sessionEnded: false,
    hasBackgroundWork: false,
    lastActivityAt: Date.now(),
    createdAt: Date.now() - 1000,
    ...value,
  } as SessionSummary;
}

function text(
  rowId: number,
  kind: string,
  value: string,
  extra: Record<string, unknown> = {},
): ConversationRow {
  return {
    rowId,
    turnId: "turn-1",
    createdAt: 1_796_800_000_000 + rowId,
    createdAtSeq: rowId,
    kind,
    text: value,
    ...(kind === "userInput" ? { origin: "realUser" } : { state: "complete" }),
    ...extra,
  } as unknown as ConversationRow;
}

async function until(check: () => boolean, ms = 3000): Promise<void> {
  const deadline = Date.now() + ms;
  while (!check()) {
    if (Date.now() > deadline) throw new Error("condition not reached");
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

const workspace = { workspacePath: "/work/web" };

let dir: string;
let inbox: FakeInbox;
let link: ANetInboxOneLink | null;
let rows: Map<string, ConversationRow[]>;
let settings: { enabled: boolean; locale: string | null };

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "anet-inbox-one-"));
  inbox = new FakeInbox();
  link = null;
  rows = new Map();
  settings = { enabled: true, locale: "en" };
});

afterEach(async () => {
  link?.dispose();
  inbox.wake();
  // The origins file may still be written by the link that was just disposed.
  await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 20 });
});

function create(overrides: Partial<ANetInboxOneLinkOptions> = {}): ANetInboxOneLink {
  const options: ANetInboxOneLinkOptions = {
    version: "4.10.0",
    readSettings: async () => settings,
    readProjects: async () => [
      {
        id: "web",
        name: "Website",
        openedAt: Date.now() - 1000,
        rootPath: "/work/web",
      },
    ],
    ensureTasksProject: vi.fn(async () => "tasks-project"),
    startSession: vi.fn(async () => ({
      workspacePath: "/work/web",
      sessionId: "s1",
    })),
    readTail: async (target) => ({
      logEpoch: "log-1",
      rows: rows.get(target.sessionId) ?? [],
      firstRowId: rows.get(target.sessionId)?.[0]?.rowId ?? null,
    }),
    readRowsBefore: async () => [],
    readFinalReply: async () => "The report is ready.",
    originsPath: join(dir, "origins.json"),
    documentsDir: join(dir, "Documents"),
    resolveSocket: () => ({
      supported: true,
      socketPath: join(dir, "inbox.sock"),
    }),
    socketExists: async () => true,
    createClient: () => inbox.client(),
    logger: silent,
    workWaitSeconds: 1,
    statusIntervalMs: 60_000,
    presenceIntervalMs: 100,
    delegationWaitSeconds: 1,
    retryDelaysMs: [20],
    publisher: { intervalMs: 0, missingGraceMs: 50 },
    ...overrides,
  };
  link = createANetInboxOneLink(options);
  return link;
}

describe("capability and registration", () => {
  it("does nothing with an Inbox of contract 1.2", async () => {
    inbox.contract = "1.2";
    const one = create();
    one.start();
    await one.settled();
    expect(inbox.calls.map((call) => call.op)).toEqual(["status"]);
    one.sessionsChanged(workspace, [summary("s1", { phase: "running" })]);
    one.reportPresence({ window: "w", visible: true, focused: true });
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(inbox.calls.map((call) => call.op)).toEqual(["status"]);
    expect(await one.statusOf(inbox.client())).toMatchObject({
      supported: false,
      active: false,
    });
  });

  it("registers with its version and publishes the projects", async () => {
    const one = create();
    one.start();
    await one.settled();
    expect(inbox.ops("oneHello")[0]!.args[0]).toEqual({ version: "4.10.0" });
    const projects = inbox.ops("oneProjects")[0]!.args[0] as {
      projects: { id: string; name: string }[];
    };
    expect(projects.projects.map((project) => project.name)).toEqual(["ANet Tasks", "Website"]);
    expect(await one.statusOf(inbox.client())).toMatchObject({
      supported: true,
      active: true,
      delegate: true,
    });
  });

  it("unregisters once when routing is switched off", async () => {
    inbox.registered = true;
    settings = { enabled: false, locale: null };
    const one = create();
    one.start();
    await one.settled();
    expect(inbox.ops("oneBye")).toHaveLength(1);
    one.refresh();
    await one.settled();
    expect(inbox.ops("oneBye")).toHaveLength(1);
    expect(inbox.ops("oneHello")).toHaveLength(0);
  });
});

describe("work from devices and other computers", () => {
  it("starts a session in the project, links it and reports its result", async () => {
    const startSession = vi.fn(async () => ({
      workspacePath: "/work/web",
      sessionId: "s1",
    }));
    const one = create({ startSession });
    inbox.work.push({
      id: "t-1",
      kind: "new",
      title: "Draft",
      text: "Draft the report.",
      project: "web",
      role: "",
      from: "iPhone",
      parent_title: "",
      notify: true,
      thread: "anet-one",
      created: 1,
    });
    one.start();
    await until(() => inbox.ops("oneLinkWork").length === 1);
    expect(startSession).toHaveBeenCalledWith(
      expect.objectContaining({
        projectId: "web",
        text: "Draft the report.",
        title: "Draft",
      }),
    );
    expect(inbox.ops("oneLinkWork")[0]!.args).toEqual([
      "t-1",
      { workspace: expect.stringMatching(/^w[0-9a-f]+$/u), session: "s1" },
    ]);
    const target = { workspacePath: "/work/web", sessionId: "s1" };
    expect(one.linkedTaskOf(target)).toBe("t-1");
    expect(one.originOf(target)).toMatchObject({
      kind: "device",
      name: "iPhone",
      taskId: "t-1",
    });
    // The session runs, then ends: the task is finished with the final reply.
    one.sessionsChanged(workspace, [summary("s1", { phase: "running" })]);
    one.sessionsChanged(workspace, [
      summary("s1", { phase: "completedSuccess", lastOutcome: "completed" }),
    ]);
    await until(() => inbox.ops("finishAgentTask").length === 1);
    expect(inbox.ops("finishAgentTask")[0]!.args).toEqual([
      "t-1",
      { state: "done", text: "The report is ready." },
    ]);
    await until(() => one.linkedTaskOf(target) === null);
    expect(one.originOf(target)?.name).toBe("iPhone");
  });

  it("runs delegated work in the folder ANet Tasks, marked with its origin", async () => {
    const startSession = vi.fn(async () => ({
      workspacePath: "/tasks",
      sessionId: "s2",
    }));
    const ensureTasksProject = vi.fn(async () => "tasks-project");
    const one = create({ startSession, ensureTasksProject });
    inbox.work.push({
      id: "t-2",
      kind: "delegate",
      title: "Check the figures",
      text: "Compare the figures.",
      project: "",
      role: "",
      from: "Mac mini",
      parent_title: "Quarterly report",
      notify: false,
      thread: "anet-one",
      created: 1,
    });
    one.start();
    await until(() => inbox.ops("oneLinkWork").length === 1);
    const folder = join(dir, "Documents", "ANet Tasks");
    expect((await stat(folder)).isDirectory()).toBe(true);
    expect(ensureTasksProject).toHaveBeenCalledWith(folder, "ANet Tasks");
    const request = (startSession.mock.calls[0] as unknown[])[0] as {
      text: string;
      projectId: string;
    };
    expect(request.projectId).toBe("tasks-project");
    expect(
      request.text.startsWith("Subtask from Mac mini\nPart of the task: Quarterly report"),
    ).toBe(true);
    expect(one.originOf({ workspacePath: "/tasks", sessionId: "s2" })).toMatchObject({
      kind: "computer",
      name: "Mac mini",
      notify: false,
    });
  });

  it("refuses work in a project that is no longer listed", async () => {
    const startSession = vi.fn();
    const one = create({ startSession });
    inbox.work.push({
      id: "t-3",
      kind: "new",
      title: "",
      text: "Hello",
      project: "gone",
      role: "",
      from: "iPhone",
      parent_title: "",
      notify: true,
      thread: "",
      created: 1,
    });
    one.start();
    await until(() => inbox.ops("finishAgentTask").length === 1);
    expect(inbox.ops("finishAgentTask")[0]!.args).toEqual([
      "t-3",
      {
        state: "failed",
        text: "The project is no longer available on this computer.",
      },
    ]);
    expect(startSession).not.toHaveBeenCalled();
  });

  it("keeps the origin of open work across a restart", async () => {
    const first = create();
    inbox.work.push({
      id: "t-4",
      kind: "new",
      title: "",
      text: "Hello",
      project: "web",
      role: "",
      from: "iPad",
      parent_title: "",
      notify: true,
      thread: "",
      created: 1,
    });
    first.start();
    await until(() => inbox.ops("oneLinkWork").length === 1);
    await new Promise((resolve) => setTimeout(resolve, 50));
    first.dispose();
    const second = create();
    second.start();
    await second.settled();
    await new Promise((resolve) => setTimeout(resolve, 20));
    const target = { workspacePath: "/work/web", sessionId: "s1" };
    expect(second.linkedTaskOf(target)).toBe("t-4");
    // Seen ended after the restart (it ran while ANet One was closed): finished.
    second.sessionsChanged(workspace, [summary("s1", { phase: "error", lastOutcome: "error" })]);
    await until(() => inbox.ops("finishAgentTask").length === 1);
    expect((inbox.ops("finishAgentTask")[0]!.args[1] as { state: string }).state).toBe("failed");
  });
});

describe("copies of sessions", () => {
  it("publishes nothing while no device may read transcripts", async () => {
    const one = create();
    one.start();
    await one.settled();
    rows.set("s1", [text(1, "userInput", "Hello")]);
    one.sessionsChanged(workspace, [summary("s1", { phase: "running" })]);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(inbox.ops("onePublishSession")).toHaveLength(0);
    expect(inbox.ops("onePublishEntries")).toHaveLength(0);
  });

  it("copies entries, then only what changed, and removes rows", async () => {
    inbox.transcripts = true;
    const one = create();
    one.start();
    await one.settled();
    rows.set("s1", [
      text(1, "userInput", "Run the tests"),
      {
        rowId: 2,
        turnId: "turn-1",
        createdAt: 1_796_800_000_002,
        createdAtSeq: 2,
        kind: "toolCall",
        toolCallId: "c1",
        toolName: "Bash",
        status: "running",
        inputText: '{"command":"make check"}',
        output: { text: "secret output" },
      } as unknown as ConversationRow,
    ]);
    one.sessionsChanged(workspace, [summary("s1", { phase: "running", title: "Tests" })]);
    await until(() => inbox.ops("onePublishEntries").length === 1);
    const first = inbox.ops("onePublishEntries")[0]!.args[1] as WireOneEntries;
    expect(first.full).toBe(true);
    expect(first.entries.map((entry) => entry.seq)).toEqual([1, 2]);
    expect(first.entries[1]!.output).toBeUndefined();
    const meta = inbox.ops("onePublishSession")[0]!.args[0] as WireOneSession;
    expect(meta).toMatchObject({
      session: "s1",
      title: "Tests",
      state: "working",
    });
    // The tool call ends in place and a reply follows.
    rows.set("s1", [
      text(1, "userInput", "Run the tests"),
      {
        ...(rows.get("s1")![1] as unknown as Record<string, unknown>),
        status: "success",
      } as unknown as ConversationRow,
      text(3, "assistantText", "All tests pass."),
    ]);
    one.sessionsChanged(workspace, [
      summary("s1", {
        phase: "running",
        title: "Tests",
        lastActivityAt: Date.now() + 5,
      }),
    ]);
    await until(() => inbox.ops("onePublishEntries").length === 2);
    const second = inbox.ops("onePublishEntries")[1]!.args[1] as WireOneEntries;
    expect(second.full).toBeUndefined();
    expect(second.entries.map((entry) => [entry.seq, entry.tool?.state ?? entry.role])).toEqual([
      [2, "done"],
      [3, "agent"],
    ]);
    expect(Math.min(...second.entries.map((entry) => entry.rev))).toBeGreaterThan(
      Math.max(...first.entries.map((entry) => entry.rev)),
    );
    // A retry removes the reply.
    rows.set("s1", rows.get("s1")!.slice(0, 2));
    one.sessionsChanged(workspace, [
      summary("s1", {
        phase: "running",
        title: "Tests",
        lastActivityAt: Date.now() + 10,
      }),
    ]);
    await until(() => inbox.ops("onePublishEntries").length === 3);
    const third = inbox.ops("onePublishEntries")[2]!.args[1] as WireOneEntries;
    expect(third.entries).toEqual([]);
    expect(third.removed).toEqual([3]);
    expect([...inbox.entries.get("s-s1")!.keys()]).toEqual([1, 2]);
  });

  it("sends everything again when the Inbox asks for it", async () => {
    inbox.transcripts = true;
    const one = create();
    one.start();
    await one.settled();
    rows.set("s1", [text(1, "userInput", "Hello")]);
    one.sessionsChanged(workspace, [summary("s1", { phase: "running" })]);
    await until(() => inbox.ops("onePublishEntries").length === 1);
    inbox.fullNext.add("s-s1");
    rows.set("s1", [text(1, "userInput", "Hello"), text(2, "assistantText", "Hi")]);
    one.sessionsChanged(workspace, [
      summary("s1", { phase: "running", lastActivityAt: Date.now() + 5 }),
    ]);
    await until(() => inbox.ops("onePublishEntries").length === 3);
    const again = inbox.ops("onePublishEntries")[2]!.args[1] as WireOneEntries;
    expect(again.full).toBe(true);
    expect(again.entries.map((entry) => entry.seq)).toEqual([1, 2]);
  });

  it("includes tools' output only when the Inbox allows it", async () => {
    inbox.transcripts = true;
    inbox.toolOutput = true;
    const one = create();
    one.start();
    await one.settled();
    rows.set("s1", [
      {
        rowId: 1,
        turnId: "t",
        createdAt: 1,
        createdAtSeq: 1,
        kind: "toolCall",
        toolCallId: "c1",
        toolName: "Bash",
        status: "success",
        inputText: "{}",
        output: { text: "ok" },
      } as unknown as ConversationRow,
    ]);
    one.sessionsChanged(workspace, [summary("s1", { phase: "running" })]);
    await until(() => inbox.ops("onePublishEntries").length === 1);
    expect((inbox.ops("onePublishEntries")[0]!.args[1] as WireOneEntries).entries[0]!.output).toBe(
      "ok",
    );
  });

  it("deletes the copy of a session confirmed deleted", async () => {
    inbox.transcripts = true;
    const confirmGone = vi.fn(async (_workspace: unknown, ids: readonly string[]) => new Set(ids));
    const one = create({ confirmGone });
    one.start();
    await one.settled();
    rows.set("s1", [text(1, "userInput", "Hello")]);
    one.sessionsChanged(workspace, [summary("s1", { phase: "running" })]);
    await until(() => inbox.ops("onePublishEntries").length === 1);
    one.sessionsChanged(workspace, []);
    await until(() => inbox.ops("oneDeleteSession").length === 1);
    expect(inbox.ops("oneDeleteSession")[0]!.args[0]).toBe("s-s1");
  });
});

describe("presence", () => {
  it("reports the shown task while visible, and the end of visibility", async () => {
    inbox.transcripts = true;
    const one = create();
    one.start();
    await one.settled();
    rows.set("s1", [text(1, "userInput", "Hello")]);
    one.sessionsChanged(workspace, [summary("s1", { phase: "running" })]);
    await until(() => inbox.ops("onePublishEntries").length === 1);
    one.reportPresence({
      window: "w1",
      visible: true,
      focused: true,
      session: { workspacePath: "/work/web", sessionId: "s1" },
    });
    await until(() => inbox.ops("onePresence").length >= 1);
    expect(inbox.ops("onePresence")[0]!.args[0]).toEqual({
      visible: true,
      focus: "s-s1",
    });
    // Repeated while visible.
    await until(() => inbox.ops("onePresence").length >= 2, 1000);
    one.reportPresence({ window: "w1", visible: false, focused: false });
    await until(() =>
      inbox
        .ops("onePresence")
        .some((call) => (call.args[0] as { visible: boolean }).visible === false),
    );
    const count = inbox.ops("onePresence").length;
    await new Promise((resolve) => setTimeout(resolve, 250));
    expect(inbox.ops("onePresence").length).toBe(count);
  });
});

describe("delegation and the service operations", () => {
  it("publishes the delegating session, delegates and follows the result", async () => {
    const one = create();
    one.start();
    await one.settled();
    const seen: ANetInboxDelegation[] = [];
    const subscription = one.onDidChangeDelegation((delegation) => seen.push(delegation));
    const result = await one.delegate(inbox.client(), {
      computer: "Server",
      brief: "Compare the figures.",
      session: { workspacePath: "/work/web", sessionId: "s1" },
    });
    expect(result).toMatchObject({
      outcome: "sent",
      delegation: { id: "d-1", state: "sent" },
    });
    expect(inbox.ops("onePublishSession")).toHaveLength(1);
    expect(inbox.ops("delegate")[0]!.args[0]).toMatchObject({
      computer: "Server",
      brief: "Compare the figures.",
      notify: true,
      session: { session: "s1" },
    });
    await until(() => inbox.ops("delegations").length >= 2);
    inbox.delegation("d-1", "done", "Figures match.");
    await until(() => seen.some((delegation) => delegation.state === "done"));
    expect(seen.at(-1)).toMatchObject({
      id: "d-1",
      state: "done",
      result: "Figures match.",
    });
    subscription.dispose();
  });

  it("reads computers and switches acceptance; the phone may not switch or delegate", async () => {
    const one = create();
    one.start();
    await one.settled();
    const service = createANetInboxService({
      resolveSocket: () => ({
        supported: true,
        socketPath: join(dir, "inbox.sock"),
      }),
      socketExists: async () => true,
      createClient: () => inbox.client(),
      logger: silent,
      oneLink: one,
    });
    const computers = await service.listOwnerComputers();
    expect(computers).toMatchObject({
      state: "connected",
      supported: true,
      computers: [
        {
          aid: "inbox-2",
          name: "Server",
          acceptsWork: false,
          takesWork: true,
          via: "upstream",
        },
      ],
    });
    expect(await service.setAcceptWork({ computer: "Server", accept: true })).toMatchObject({
      state: "connected",
      result: { outcome: "done", computer: { acceptsWork: true } },
    });
    expect(await service.setAcceptWork({ computer: "nobody", accept: true })).toMatchObject({
      result: { outcome: "refused", reason: "unknown_computer" },
    });
    const phone = scopeANetInboxServiceForRemoteControl(service);
    expect(await phone.setAcceptWork({ computer: "Server", accept: true })).toMatchObject({
      result: { outcome: "refused", reason: "remote_read_only" },
    });
    expect(
      await phone.delegateTask({
        computer: "Server",
        brief: "x",
        session: { workspacePath: "/w", sessionId: "s" },
      }),
    ).toMatchObject({
      result: { outcome: "refused", reason: "remote_read_only" },
    });
    expect(inbox.ops("acceptWork")).toHaveLength(2);
    expect(await service.getOneStatus()).toMatchObject({
      one: { supported: true, active: true },
    });
  });

  it("reports contract 1.3 as unsupported with an older Inbox, without a link", async () => {
    inbox.contract = "1.2";
    const operations = createOneOperations(async (run) => {
      const value = await run(inbox.client());
      return { state: "connected", ...value };
    }, null);
    expect(await operations.listOwnerComputers()).toMatchObject({
      supported: false,
      computers: [],
    });
    expect(await operations.getOneStatus()).toMatchObject({
      one: { supported: false },
    });
    expect(
      await operations.delegateTask({
        computer: "Server",
        brief: "x",
        session: { workspacePath: "/w", sessionId: "s" },
      }),
    ).toMatchObject({
      result: { outcome: "refused", reason: "not_supported" },
    });
    expect(
      await operations.reportPresence({
        window: "w",
        visible: true,
        focused: true,
      }),
    ).toEqual({ ok: false });
  });
});

function newWork(id: string, value: Partial<WireOneWork> = {}): WireOneWork {
  return {
    id,
    kind: "new",
    title: "Draft",
    text: "Draft the report.",
    project: "web",
    role: "",
    from: "iPhone",
    parent_title: "",
    notify: true,
    thread: "anet-one",
    created: 1,
    ...value,
  };
}

/** A session the Host reserves before it creates it, as createANetInboxOneHostPorts does. */
function reservingStart(sessionId: string, workspacePath = "/work/web") {
  return vi.fn(async (request: ANetInboxStartSessionRequest) => {
    const target = { workspacePath, sessionId };
    request.onReserved?.(target);
    return target;
  });
}

describe("work: the order of origin and first turn", () => {
  it("records the origin before the session starts its first turn", async () => {
    let seenDuringStart: string | null | undefined;
    const startSession = vi.fn(async (request: ANetInboxStartSessionRequest) => {
      const target = { workspacePath: "/work/web", sessionId: "sess_r" };
      request.onReserved?.(target);
      // The first turn starts before createSession answers: the task routing asks now.
      seenDuringStart = link!.linkedTaskOf(target);
      return target;
    });
    const one = create({ startSession });
    inbox.work.push(newWork("t-1"));
    one.start();
    await until(() => inbox.ops("oneLinkWork").length === 1);
    expect(seenDuringStart).toBe("t-1");
  });

  it("removes the origin of a session that could not be created", async () => {
    const reserved = { workspacePath: "/work/web", sessionId: "sess_x" };
    const startSession = vi.fn(async (request: ANetInboxStartSessionRequest) => {
      request.onReserved?.(reserved);
      throw new Error("createSession not accepted (rejected)");
    });
    const one = create({ startSession });
    inbox.work.push(newWork("t-1"));
    one.start();
    await until(() => inbox.ops("finishAgentTask").length === 1);
    expect(inbox.ops("finishAgentTask")[0]!.args[1]).toMatchObject({ state: "failed" });
    expect(one.linkedTaskOf(reserved)).toBeNull();
    expect(one.originOf(reserved)).toBeNull();
  });
});

describe("work: finishing", () => {
  const target = { workspacePath: "/work/web", sessionId: "s1" };

  async function runToEnd(one: ANetInboxOneLink): Promise<void> {
    inbox.work.push(newWork("t-1"));
    one.start();
    await until(() => inbox.ops("oneLinkWork").length === 1);
    one.sessionsChanged(workspace, [summary("s1", { phase: "running" })]);
    one.sessionsChanged(workspace, [
      summary("s1", { phase: "completedSuccess", lastOutcome: "completed" }),
    ]);
  }

  it("tries a finish again until the Inbox records it", async () => {
    inbox.finishFailures.push(
      new Error("connect ECONNREFUSED"),
      new ANetInboxApiError("internal", "", 500),
    );
    const one = create({ startSession: reservingStart("s1") });
    await runToEnd(one);
    await until(() => inbox.ops("finishAgentTask").length >= 1);
    // Not recorded yet: the work stays open.
    expect(one.linkedTaskOf(target)).toBe("t-1");
    await until(() => inbox.ops("finishAgentTask").length === 3);
    await until(() => one.linkedTaskOf(target) === null);
    expect(inbox.ops("finishAgentTask").map((call) => call.args[0])).toEqual(["t-1", "t-1", "t-1"]);
  });

  it("closes the work when the Inbox refuses the finish of an ended task", async () => {
    inbox.finishFailures.push(new ANetInboxApiError("task_ended", "", 409));
    const one = create({ startSession: reservingStart("s1") });
    await runToEnd(one);
    await until(() => one.linkedTaskOf(target) === null);
    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(inbox.ops("finishAgentTask")).toHaveLength(1);
  });

  it("finishes taken work after routing was switched off", async () => {
    const one = create({ startSession: reservingStart("s1") });
    inbox.work.push(newWork("t-1"));
    one.start();
    await until(() => inbox.ops("oneLinkWork").length === 1);
    one.sessionsChanged(workspace, [summary("s1", { phase: "running" })]);
    settings = { enabled: false, locale: "en" };
    one.refresh();
    await one.settled();
    one.sessionsChanged(workspace, [
      summary("s1", { phase: "completedSuccess", lastOutcome: "completed" }),
    ]);
    await until(() => inbox.ops("finishAgentTask").length === 1);
    expect(inbox.ops("finishAgentTask")[0]!.args).toEqual([
      "t-1",
      { state: "done", text: "The report is ready." },
    ]);
  });

  it("finishes open work of an earlier start from the session's persisted state", async () => {
    const first = create({ startSession: reservingStart("s1") });
    inbox.work.push(newWork("t-1"));
    first.start();
    await until(() => inbox.ops("oneLinkWork").length === 1);
    await new Promise((resolve) => setTimeout(resolve, 50));
    first.dispose();
    // ANet One starts again; the project of the work is not opened, no index reports it.
    const readWorkFacts = vi.fn(async (targets: readonly { sessionId: string }[]) => {
      return new Map(
        targets.map((entry) => [`/work/web\u0000${entry.sessionId}`, "done" as const]),
      );
    });
    const second = create({ readWorkFacts });
    second.start();
    await until(() => inbox.ops("finishAgentTask").length === 1);
    expect(readWorkFacts.mock.calls[0]![0]).toEqual([target]);
    expect(inbox.ops("finishAgentTask")[0]!.args).toEqual([
      "t-1",
      { state: "done", text: "The report is ready." },
    ]);
    await until(() => second.linkedTaskOf(target) === null);
  });

  it("reports deleted work as cancelled", async () => {
    const first = create({ startSession: reservingStart("s1") });
    inbox.work.push(newWork("t-1"));
    first.start();
    await until(() => inbox.ops("oneLinkWork").length === 1);
    await new Promise((resolve) => setTimeout(resolve, 50));
    first.dispose();
    const second = create({
      readWorkFacts: async () => new Map([["/work/web\u0000s1", "gone" as const]]),
    });
    second.start();
    await until(() => inbox.ops("finishAgentTask").length === 1);
    expect(inbox.ops("finishAgentTask")[0]!.args[1]).toEqual({
      state: "cancelled",
      text: "The task was deleted on the computer.",
    });
  });

  it("publishes the session with the routing's task once the work has ended", async () => {
    inbox.transcripts = true;
    const one = create({ startSession: reservingStart("s1"), taskOf: () => "t-router" });
    await runToEnd(one);
    await until(() => one.linkedTaskOf(target) === null);
    await until(() =>
      inbox
        .ops("onePublishSession")
        .some((call) => (call.args[0] as WireOneSession).task === "t-router"),
    );
    expect((inbox.ops("onePublishSession").at(-1)!.args[0] as WireOneSession).task).toBe(
      "t-router",
    );
  });
});

describe("delegation: one hop and the first read", () => {
  it("refuses to delegate from a session that runs a delegated subtask", async () => {
    const one = create({ startSession: reservingStart("s2", "/tasks") });
    inbox.work.push(newWork("t-2", { kind: "delegate", from: "Mac mini", project: "" }));
    one.start();
    await until(() => inbox.ops("oneLinkWork").length === 1);
    const result = await one.delegate(inbox.client(), {
      computer: "Server",
      brief: "Ask a third computer.",
      session: { workspacePath: "/tasks", sessionId: "s2" },
    });
    expect(result).toMatchObject({ outcome: "refused", reason: "one_hop" });
    expect(inbox.ops("delegate")).toHaveLength(0);
  });

  it("reads past every page at first and announces only later changes", async () => {
    for (let index = 0; index < 250; index += 1) inbox.delegation(`old-${index}`, "done");
    const one = create();
    one.start();
    await one.settled();
    const seen: string[] = [];
    const subscription = one.onDidChangeDelegation((delegation) => seen.push(delegation.id));
    await until(() => inbox.ops("delegations").length >= 3);
    expect(
      inbox
        .ops("delegations")
        .slice(0, 2)
        .map((call) => call.args[0]),
    ).toEqual([0, 200]);
    inbox.delegation("d-new", "done", "ok");
    await until(() => seen.length > 0);
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(seen).toEqual(["d-new"]);
    subscription.dispose();
  });
});

describe("status: a transient failure", () => {
  it("keeps the link after one failed status read and ends it after two", async () => {
    const one = create();
    one.start();
    await one.settled();
    inbox.statusFailures = 1;
    one.refresh();
    await one.settled();
    expect(await one.statusOf(inbox.client())).toMatchObject({ active: true });
    inbox.statusFailures = 2;
    one.refresh();
    await one.settled();
    one.refresh();
    await one.settled();
    expect(await one.statusOf(inbox.client())).toMatchObject({ active: false });
  });
});
