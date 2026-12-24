import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionSummary } from "@anet-one/shared/anet-one-protocol-v4";
import {
  collectIndexedRequestNotificationPayloads,
  collectTerminalTaskNotificationPayloads,
} from "@/lib/taskNotificationOrchestrator.js";
import {
  attachSubtaskSource,
  firstLineOf,
  isKnownSubtask,
  isTaskStartedHere,
  localTaskOfRequest,
  notificationCopyOf,
  notifiedRequestOf,
  noteSubtaskIndex,
  rememberLocalRequest,
  rememberTaskNotification,
  resetLocalRequestsForTest,
  resetSubtasksForTest,
  shouldNotify,
  subtaskActivitySourceOf,
  syncLocalRequestsOfTask,
  whenSubtasksSettled,
  type NotificationSubject,
  type NotificationSwitches,
  type SubtaskActivitySource,
  type SubtaskSessionRef,
} from "@/native-surfaces/index.js";
import { nativeSurfacesMessagesEnUS } from "@/native-surfaces/messages/en-US.js";
import { nativeSurfacesMessagesZhCN } from "@/native-surfaces/messages/zh-CN.js";
import enUSLocale from "@/i18n/locales/en-US.js";
import esESLocale from "@/i18n/locales/es-ES.js";
import hiINLocale from "@/i18n/locales/hi-IN.js";
import idIDLocale from "@/i18n/locales/id-ID.js";
import jaJPLocale from "@/i18n/locales/ja-JP.js";
import koKRLocale from "@/i18n/locales/ko-KR.js";
import ptBRLocale from "@/i18n/locales/pt-BR.js";
import ruRULocale from "@/i18n/locales/ru-RU.js";
import trTRLocale from "@/i18n/locales/tr-TR.js";
import zhCNLocale from "@/i18n/locales/zh-CN.js";

/* Notifications (ia-spec 2.12.1): the title is the task's title, the body "{kind} · {detail}".
   Subtasks never notify; Done notifies only for tasks started on this computer. */

function formatter(messages: Record<string, string>) {
  return (descriptor: { id: string }, values?: Record<string, string | number>): string => {
    let text = messages[descriptor.id] ?? descriptor.id;
    for (const [key, value] of Object.entries(values ?? {})) {
      text = text.replaceAll(`{${key}}`, String(value));
    }
    return text;
  };
}

const en = formatter(nativeSurfacesMessagesEnUS);
const zh = formatter(nativeSurfacesMessagesZhCN);

const ALL_ON: NotificationSwitches = {
  enabled: true,
  notifyNeedsYou: true,
  notifyFailed: true,
  notifyDone: true,
};

function local(overrides: Partial<NotificationSubject>): NotificationSubject {
  return { kind: "approval", source: "local", taskTitle: "Fix the build", ...overrides };
}

function session(overrides: Partial<SessionSummary>): SessionSummary {
  return {
    sessionId: "s-1",
    workspaceId: "w-1",
    title: "Fix the build",
    phase: "running",
    sessionEnded: false,
    hasBackgroundWork: false,
    lastActivityAt: "2026-12-23T00:00:00.000Z",
    createdAt: "2026-12-23T00:00:00.000Z",
    ...overrides,
  } as SessionSummary;
}

describe("notification copy", () => {
  it("writes each kind of the table", () => {
    expect(notificationCopyOf(local({ detail: "Bash" }), en)).toEqual({
      title: "Fix the build",
      body: "Approval · Bash",
    });
    expect(
      notificationCopyOf(local({ kind: "question", detail: "Which branch?\nmore" }), en),
    ).toEqual({ title: "Fix the build", body: "Question · Which branch?" });
    expect(notificationCopyOf(local({ kind: "plan" }), en)?.body).toBe("Plan · Fix the build");
    expect(
      notificationCopyOf(local({ kind: "failed", detail: "The agent could not continue" }), en)
        ?.body,
    ).toBe("Failed · The agent could not continue");
    expect(notificationCopyOf(local({ kind: "done", detail: "All tests pass." }), en)?.body).toBe(
      "Done · All tests pass.",
    );
    expect(notificationCopyOf(local({ kind: "done", detail: null }), en)?.body).toBe("Done");
  });

  it("uses the Chinese table", () => {
    expect(notificationCopyOf(local({ kind: "failed", detail: "已停止" }), zh)).toEqual({
      title: "Fix the build",
      body: "未完成 · 已停止",
    });
    expect(notificationCopyOf(local({ taskTitle: "  " }), zh)?.title).toBe("未命名任务");
  });

  it("titles requests without a task with the agent and its computer", () => {
    expect(
      notificationCopyOf(
        {
          kind: "request",
          source: "inbox",
          taskTitle: null,
          agent: "builder",
          computer: "Studio",
          detail: "Publish 1.2.0",
        },
        en,
      ),
    ).toEqual({ title: "builder · Studio", body: "Request · Publish 1.2.0" });
  });

  it("never notifies for subtasks, nor Done for work started elsewhere", () => {
    expect(notificationCopyOf(local({ isSubtask: true }), en)).toBeNull();
    expect(notificationCopyOf(local({ kind: "done", startedHere: false }), en)).toBeNull();
    expect(shouldNotify(local({ isSubtask: true }), ALL_ON)).toBe(false);
    expect(shouldNotify(local({ kind: "done", startedHere: false }), ALL_ON)).toBe(false);
  });

  it("follows the switches of Settings > Notifications", () => {
    const off = { ...ALL_ON, notifyNeedsYou: false };
    expect(shouldNotify(local({ kind: "question" }), off)).toBe(false);
    expect(shouldNotify(local({ kind: "failed" }), off)).toBe(true);
    expect(shouldNotify(local({ kind: "failed" }), { ...ALL_ON, notifyFailed: false })).toBe(false);
    expect(shouldNotify(local({ kind: "done" }), { ...ALL_ON, notifyDone: false })).toBe(false);
    expect(shouldNotify(local({}), { ...ALL_ON, enabled: false })).toBe(false);
    // Requests of other computers are filtered by the Host before they reach the window.
    expect(shouldNotify({ ...local({ kind: "request" }), source: "inbox" }, off)).toBe(true);
  });

  it("keeps details to one line of at most 120 characters", () => {
    const line = firstLineOf(`\n\n  ${"字".repeat(300)}  \nsecond`);
    expect(Array.from(line)).toHaveLength(120);
    expect(line.endsWith("…")).toBe(true);
  });

  it("uses no never-say term of the Failed state in its reasons", () => {
    expect(nativeSurfacesMessagesZhCN["notifyReason.error"]).not.toMatch(/失败|出错|已取消/);
    expect(nativeSurfacesMessagesEnUS["notifyReason.error"]).not.toMatch(
      /\b(error|lost|cancelled|interrupted)\b/i,
    );
  });
});

describe("removed notification bodies", () => {
  const tables = {
    "en-US": enUSLocale,
    "es-ES": esESLocale,
    "hi-IN": hiINLocale,
    "id-ID": idIDLocale,
    "ja-JP": jaJPLocale,
    "ko-KR": koKRLocale,
    "pt-BR": ptBRLocale,
    "ru-RU": ruRULocale,
    "tr-TR": trTRLocale,
    "zh-CN": zhCNLocale,
  };

  it("has no anetLink.notification.* key in any locale", () => {
    for (const [locale, table] of Object.entries(tables)) {
      const keys = Object.keys(table).filter((key) => key.startsWith("anetLink.notification."));
      expect(keys, locale).toEqual([]);
    }
    expect(Object.values(enUSLocale)).not.toContain("Open the request on the ANet page.");
    expect(Object.values(enUSLocale)).not.toContain("Open the task on the ANet page.");
  });

  it("has every notification key in every locale", () => {
    const keys = Object.keys(nativeSurfacesMessagesEnUS);
    for (const [locale, table] of Object.entries(tables)) {
      expect(
        keys.filter((key) => !(key in table)),
        locale,
      ).toEqual([]);
    }
  });
});

function fakeCoordinator(subtasksOf: Record<string, string[]>) {
  let listener: ((change: { session?: SubtaskSessionRef }) => void) | null = null;
  const reads: string[] = [];
  const source: SubtaskActivitySource = {
    getTaskActivity: vi.fn(async (session: SubtaskSessionRef) => {
      reads.push(session.sessionId);
      return {
        subtasks: (subtasksOf[session.sessionId] ?? []).map((sessionId) => ({
          session: { sessionId },
        })),
      };
    }),
    onDidChange: (next) => {
      listener = next;
      return { dispose: () => (listener = null) };
    },
  };
  return { source, reads, fire: (sessionId: string) => listener?.({ session: ref(sessionId) }) };
}

function ref(sessionId: string): SubtaskSessionRef {
  return { workspacePath: "/w", sessionId };
}

function row(sessionId: string, phase: string, lastActivityAt = Date.now()) {
  return { sessionId, phase, lastActivityAt };
}

describe("subtasks", () => {
  beforeEach(() => resetSubtasksForTest());
  afterEach(() => resetSubtasksForTest());

  it("treats nothing as a subtask without the coordinator, a fork included", () => {
    expect(subtaskActivitySourceOf({ anetInboxService: {} })).toBeNull();
    expect(subtaskActivitySourceOf(null)).toBeNull();
    // A fork of the sessions-index (parentSessionId) that is not the open task still notifies.
    const fork = session({ sessionId: "fork-1", parentSessionId: "s-1", phase: "running" });
    const payloads = collectTerminalTaskNotificationPayloads({
      previousBySessionId: new Map([["fork-1", fork]]),
      sessions: [{ ...fork, phase: "completedSuccess", lastAssistantPreview: "Done." }],
      formatMessage: en as never,
      switches: ALL_ON,
      isSubtask: (value) => isKnownSubtask(value.sessionId),
    });
    expect(payloads.map((payload) => payload.taskId)).toEqual(["fork-1"]);
  });

  it("learns subtasks from the coordinator when it reports a change of their task", async () => {
    const coordinator = fakeCoordinator({ "s-1": ["child-1"] });
    expect(subtaskActivitySourceOf({ agentHostService: coordinator.source })).toBe(
      coordinator.source,
    );
    const release = attachSubtaskSource(coordinator.source);
    coordinator.fire("s-1");
    await whenSubtasksSettled();
    expect(isKnownSubtask("child-1")).toBe(true);
    expect(isKnownSubtask("s-1")).toBe(false);
    release();
  });

  it("asks the working tasks when a new session appears, and seeds the recent tasks once", async () => {
    const coordinator = fakeCoordinator({ "s-1": ["child-2"] });
    attachSubtaskSource(coordinator.source);
    const old = Date.now() - 30 * 24 * 60 * 60_000;
    noteSubtaskIndex(
      coordinator.source,
      { workspacePath: "/w" },
      [row("s-1", "completedSuccess"), row("s-old", "completedSuccess", old)],
      null,
    );
    await whenSubtasksSettled();
    expect(coordinator.reads).toEqual(["s-1"]);
    noteSubtaskIndex(
      coordinator.source,
      { workspacePath: "/w" },
      [row("s-1", "running"), row("child-2", "running"), row("s-3", "completedSuccess")],
      new Set(["s-1", "s-3"]),
    );
    await whenSubtasksSettled();
    expect(coordinator.reads).toEqual(["s-1", "s-1"]);
    expect(isKnownSubtask("child-2")).toBe(true);
  });

  it("stops asking for a while after the coordinator refuses", async () => {
    const source: SubtaskActivitySource = {
      getTaskActivity: vi.fn(async () => {
        throw new Error("unknown channel");
      }),
      onDidChange: () => ({ dispose: () => {} }),
    };
    attachSubtaskSource(source);
    noteSubtaskIndex(source, { workspacePath: "/w" }, [row("s-1", "running")], null);
    await whenSubtasksSettled();
    noteSubtaskIndex(
      source,
      { workspacePath: "/w" },
      [row("s-1", "running"), row("s-2", "running")],
      new Set(["s-1"]),
    );
    await whenSubtasksSettled();
    expect(source.getTaskActivity).toHaveBeenCalledTimes(1);
    expect(isKnownSubtask("s-2")).toBe(false);
  });
});

describe("work started elsewhere", () => {
  const where = { workspacePath: "/w", sessionId: "s-1" };

  it("counts a task as started here when the Host has no contract 1.3 operations", async () => {
    const service = {
      getOneStatus: vi.fn(async () => {
        throw new Error("method not found");
      }),
      getWorkOrigin: vi.fn(async () => ({ origin: null })),
    };
    expect(await isTaskStartedHere(service, where)).toBe(true);
    expect(await isTaskStartedHere(service, where)).toBe(true);
    // The probe is cached; getWorkOrigin is never called on such a Host.
    expect(service.getOneStatus).toHaveBeenCalledTimes(1);
    expect(service.getWorkOrigin).not.toHaveBeenCalled();
    expect(await isTaskStartedHere(null, where)).toBe(true);
  });

  it("reads the origin when the Inbox serves contract 1.3", async () => {
    const service = {
      getOneStatus: vi.fn(async () => ({ state: "connected", one: { supported: true } })),
      getWorkOrigin: vi.fn(async (session: { sessionId: string }) => ({
        origin:
          session.sessionId === "s-1" ? { kind: "device", name: "iPhone", taskId: "t" } : null,
      })),
    };
    expect(await isTaskStartedHere(service, where)).toBe(false);
    expect(await isTaskStartedHere(service, { ...where, sessionId: "s-2" })).toBe(true);
    expect(service.getOneStatus).toHaveBeenCalledTimes(1);
  });

  it("does not read origins from an Inbox without contract 1.3", async () => {
    const service = {
      getOneStatus: vi.fn(async () => ({ state: "connected", one: { supported: false } })),
      getWorkOrigin: vi.fn(async () => ({ origin: { kind: "device" } })),
    };
    expect(await isTaskStartedHere(service, where)).toBe(true);
    expect(service.getWorkOrigin).not.toHaveBeenCalled();
  });

  it("shows the notice when a read does not answer in time", async () => {
    const service = {
      getOneStatus: vi.fn(() => new Promise<never>(() => {})),
      getWorkOrigin: vi.fn(async () => ({ origin: null })),
    };
    expect(await isTaskStartedHere(service, where, 10)).toBe(true);
    const slowOrigin = {
      getOneStatus: vi.fn(async () => ({ state: "connected", one: { supported: true } })),
      getWorkOrigin: vi.fn(() => new Promise<never>(() => {})),
    };
    expect(await isTaskStartedHere(slowOrigin, where, 10)).toBe(true);
  });
});

describe("notification clicks", () => {
  beforeEach(() => resetLocalRequestsForTest());

  it("brings a request into view only for a request notice that is still open", () => {
    rememberLocalRequest("s-1", "r-1");
    rememberTaskNotification("s-1", "r-1");
    expect(notifiedRequestOf("s-1")).toBe("r-1");
    // The request is answered; later the task ends and its Done notice is shown.
    syncLocalRequestsOfTask("s-1", []);
    expect(localTaskOfRequest("r-1")).toBeNull();
    expect(notifiedRequestOf("s-1")).toBeNull();
    rememberLocalRequest("s-1", "r-2");
    rememberTaskNotification("s-1", null);
    expect(notifiedRequestOf("s-1")).toBeNull();
  });
});

describe("local task notifications", () => {
  it("notifies Done with the reply and Failed with the reason", () => {
    const previous = new Map([
      ["s-1", session({ phase: "running" })],
      ["s-2", session({ sessionId: "s-2", phase: "running" })],
      ["s-3", session({ sessionId: "s-3", phase: "running" })],
    ]);
    const payloads = collectTerminalTaskNotificationPayloads({
      previousBySessionId: previous,
      sessions: [
        session({ phase: "completedSuccess", lastAssistantPreview: "All tests pass.\nDetails" }),
        session({ sessionId: "s-2", phase: "error" }),
        session({ sessionId: "s-3", phase: "completedInterrupted" }),
      ],
      formatMessage: en as never,
      switches: ALL_ON,
    });
    expect(payloads).toEqual([
      {
        taskId: "s-1",
        status: "completed",
        title: "Fix the build",
        body: "Done · All tests pass.",
      },
      {
        taskId: "s-2",
        status: "failed",
        title: "Fix the build",
        body: "Failed · The agent could not continue",
      },
      { taskId: "s-3", status: "failed", title: "Fix the build", body: "Failed · Stopped" },
    ]);
  });

  it("stays silent for subtasks and switched-off kinds", () => {
    const previous = new Map([["s-1", session({})]]);
    const sessions = [session({ phase: "completedSuccess" })];
    expect(
      collectTerminalTaskNotificationPayloads({
        previousBySessionId: previous,
        sessions,
        formatMessage: en as never,
        switches: ALL_ON,
        isSubtask: (value) => value.sessionId === "s-1",
      }),
    ).toEqual([]);
    expect(
      collectTerminalTaskNotificationPayloads({
        previousBySessionId: new Map([["s-1", session({})]]),
        sessions: [session({ phase: "completedSuccess" })],
        formatMessage: en as never,
        switches: { ...ALL_ON, notifyDone: false },
      }),
    ).toEqual([]);
  });

  it("notifies new requests of tasks that are not open, once", () => {
    const previous = new Map([["s-1", session({})]]);
    const next = session({
      pendingInteraction: { interactionId: "r-1", kind: "permission", toolName: "Bash" },
    });
    const first = collectIndexedRequestNotificationPayloads({
      previousBySessionId: previous,
      sessions: [next],
      formatMessage: en as never,
      switches: ALL_ON,
    });
    expect(first).toEqual([
      {
        taskId: "s-1",
        status: "permission_request",
        requestId: "r-1",
        title: "Fix the build",
        body: "Approval · Bash",
      },
    ]);
    expect(
      collectIndexedRequestNotificationPayloads({
        previousBySessionId: new Map([["s-1", next]]),
        sessions: [next],
        formatMessage: en as never,
        switches: ALL_ON,
      }),
    ).toEqual([]);
  });
});
