// @vitest-environment jsdom
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  ANetInboxAsk,
  ANetInboxComputerRef,
  ANetInboxSession,
  ANetInboxSessionTurn,
  ANetInboxTask,
  ANetInboxTranscriptEntry,
  IANetInboxService,
} from "@anet-one/services";
import {
  ANET_TASKS_DESTINATION,
  addANetPageOpenListener,
  addANetTasksOpenListener,
  clearANetPageFocus,
  clearANetTasksTarget,
  getANetPageFocus,
  requestANetPageOpen,
  requestANetRequestOpen,
  requestANetTasksOpen,
  useANetTasksTarget,
} from "@/anet-link/app/anetPageNavigation.js";
import {
  useANetSessions,
  type ANetSessionSelection,
  type ANetSessionsController,
} from "@/anet-link/app/useANetSessions.js";
import {
  useANetTranscript,
  type ANetTranscriptCache,
  type ANetTranscriptController,
} from "@/anet-link/app/useANetTranscript.js";
import { sessionRowKey, taskAreaRowsOf } from "@/anet-link/domain/sessions.js";
import {
  adjacentRowKey,
  askRowKey,
  orderedRowsOf,
  rowForRequest,
  rowForTarget,
  sessionOpenAsksOf,
  taskListGroupsOf,
  taskListRowsOf,
  waitingRequestCount,
} from "@/anet-link/domain/taskList.js";
import { ANET_TASKS_ALL_COMPUTERS } from "@/anet-link/domain/remoteTasks.js";
import { TooltipProvider } from "@/components/ui/tooltip.js";
import { ANetTasksPage } from "@/anet-link/ui/ANetTasksPage.js";
import { ANetNotSharedLine } from "@/anet-link/ui/ANetSessionPaneParts.js";
import { ANetSessionPane } from "@/anet-link/ui/ANetSessionPane.js";
import { ANetOneIntlProvider } from "@/i18n/IntlProvider.js";
import enUS from "@/i18n/locales/en-US.js";
import esES from "@/i18n/locales/es-ES.js";
import hiIN from "@/i18n/locales/hi-IN.js";
import idID from "@/i18n/locales/id-ID.js";
import jaJP from "@/i18n/locales/ja-JP.js";
import koKR from "@/i18n/locales/ko-KR.js";
import ptBR from "@/i18n/locales/pt-BR.js";
import ruRU from "@/i18n/locales/ru-RU.js";
import trTR from "@/i18n/locales/tr-TR.js";
import zhCN from "@/i18n/locales/zh-CN.js";

/**
 * The Tasks destination (specs/anet-inbox-link.md, "Tasks destination" and "Conversation log
 * store"): its list and groups, the badge of the navigation entry, notifications and deep links
 * that select a session, and the stored conversation logs shown while ANet Inbox or a computer
 * cannot be reached.
 */

const NOW = 1_796_800_300;
const SERVER: ANetInboxComputerRef = {
  aid: `bafy${"s".repeat(55)}`,
  name: "Build server",
  peer: false,
};

function task(overrides: Partial<ANetInboxTask> = {}): ANetInboxTask {
  return {
    id: "t-1",
    thread: "claude:anet-card",
    title: "Fix the flash script",
    text: null,
    state: "claimed",
    app: "claude-code",
    agent: "Claude Code",
    from: null,
    after: null,
    created: NOW - 600,
    updated: NOW - 60,
    progress: null,
    result: null,
    waiting: [],
    held: 0,
    session: null,
    sessionKey: null,
    turn: null,
    prompt: null,
    origin: null,
    ...overrides,
  };
}

function session(overrides: Partial<ANetInboxSession> = {}): ANetInboxSession {
  return {
    id: "s-aaaaaaaaaaaaaaaa",
    thread: "claude:anet-card",
    app: "claude-code",
    agent: "Claude Code",
    host: "Claude Code (Linux)",
    label: "anet-card",
    title: "Fix the flash script",
    state: "working",
    started: NOW - 3_600,
    updated: NOW - 30,
    turns: 3,
    task: "t-3",
    waiting: [],
    last: { prompt: "Run the tests", reply: null, step: null, tool: null, at: NOW - 30 },
    transcript: true,
    resumable: false,
    ...overrides,
  };
}

function ask(overrides: Partial<ANetInboxAsk> = {}): ANetInboxAsk {
  return {
    id: "a-1",
    inbox: "",
    inboxName: "Desk",
    state: "waiting",
    received: NOW - 10,
    text: "Bash: npm test",
    title: null,
    agent: "Claude Code",
    thread: "claude:anet-card",
    type: "approval",
    risk: 1,
    highRisk: false,
    category: null,
    expires: NOW + 600,
    options: ["Allow", "Deny"],
    deny: 1,
    reason: null,
    detail: null,
    preview: null,
    verdict: null,
    scopes: ["once"],
    form: null,
    free: 0,
    multi: null,
    questions: [],
    taskId: null,
    src: "hook:claude",
    ...overrides,
  };
}

function turn(n: number, overrides: Partial<ANetInboxSessionTurn> = {}): ANetInboxSessionTurn {
  return {
    task: `t-${n}`,
    n,
    title: `Turn ${n}`,
    prompt: `Prompt ${n}`,
    origin: "owner",
    state: "done",
    started: NOW - 1_000 + n,
    ended: NOW - 900 + n,
    result: `Result ${n}`,
    steps: [],
    waiting: [],
    ...overrides,
  };
}

function entry(seq: number, overrides: Partial<ANetInboxTranscriptEntry> = {}) {
  return {
    seq,
    at: NOW - 100 + seq,
    turn: 1,
    role: "agent",
    text: `entry ${seq}`,
    cut: false,
    tool: null,
    sub: false,
    ...overrides,
  } as ANetInboxTranscriptEntry;
}

const OFFLINE = {
  state: "unavailable",
  reason: "connection-failed",
  detail: "ECONNREFUSED",
} as const;

/** A service whose every method is offline unless a test gives it an answer. */
function fakeService(overrides: Partial<IANetInboxService> = {}): IANetInboxService {
  const offline = async () => OFFLINE;
  const base: Record<string, unknown> = {
    listSessions: offline,
    getSession: offline,
    getTranscript: offline,
    getTranscriptEntry: offline,
    getPanel: offline,
    onDidChangePanel: () => ({ dispose: () => {} }),
    readStoredSessions: async () => ({ sessions: [], syncedAt: null }),
    readStoredSession: async () => ({ detail: null }),
    readStoredTranscript: async () => ({ transcript: null }),
    readStoredTranscriptEntry: async () => ({ entry: null }),
  };
  return { ...base, ...overrides } as unknown as IANetInboxService;
}

describe("the list of the Tasks destination", () => {
  const local = session({ id: "s-local", state: "waiting", waiting: ["a-1"], updated: NOW - 5 });
  const working = session({ id: "s-work", task: "t-9", state: "working", updated: NOW - 20 });
  const ended = session({ id: "s-old", task: "t-8", state: "ended", updated: NOW - 9_000 });
  const remote = session({ id: "s-remote", task: "t-7", state: "idle", updated: NOW - 100 });
  const rows = taskAreaRowsOf({
    local: [task({ id: "t-5", thread: "codex:other", state: "done", updated: NOW - 50 })],
    remote: [],
    sources: [
      { computer: null, sessions: [local, working, ended] },
      { computer: SERVER, sessions: [remote] },
    ],
    filter: ANET_TASKS_ALL_COMPUTERS,
  });
  const asks = [
    ask({ id: "a-1" }),
    // A request of a task no row lists appears as a row of its own.
    ask({ id: "a-2", inbox: SERVER.aid, inboxName: "Build server", received: NOW - 2 }),
    // Expired and answered requests neither count nor appear.
    ask({ id: "a-3", expires: NOW - 1 }),
    ask({ id: "a-4", state: "answered" }),
  ];

  it("groups a row as waiting once it shows an open request, before its own state says so", () => {
    const busy = session({ id: "s-busy", task: "t-30", state: "working", updated: NOW - 40 });
    const busyRows = taskAreaRowsOf({
      local: [],
      remote: [],
      sources: [{ computer: SERVER, sessions: [busy] }],
      filter: ANET_TASKS_ALL_COMPUTERS,
    });
    const request = ask({ id: "a-9", inbox: SERVER.aid, taskId: "t-30" });
    const groups = taskListGroupsOf(
      taskListRowsOf({ rows: busyRows, asks: [request], nowSeconds: NOW }),
    );
    expect(groups.map((group) => group.id)).toEqual(["waiting"]);
    expect(groups[0]!.rows.map((row) => row.key)).toEqual([sessionRowKey(SERVER.aid, "s-busy")]);
    // Without the request it is working.
    expect(
      taskListGroupsOf(taskListRowsOf({ rows: busyRows, asks: [], nowSeconds: NOW })).map(
        (group) => group.id,
      ),
    ).toEqual(["working"]);
  });

  it("groups the rows as Waiting for you, Working and Recent, newest first", () => {
    const list = taskListRowsOf({ rows, asks, nowSeconds: NOW });
    const groups = taskListGroupsOf(list);
    expect(groups.map((group) => group.id)).toEqual(["waiting", "working", "recent"]);
    expect(groups[0]!.rows.map((row) => row.key)).toEqual([
      askRowKey(SERVER.aid, "a-2"),
      sessionRowKey(null, "s-local"),
    ]);
    expect(groups[1]!.rows.map((row) => row.key)).toEqual([sessionRowKey(null, "s-work")]);
    expect(groups[2]!.rows.map((row) => row.key)).toEqual([
      "this:t-5",
      sessionRowKey(SERVER.aid, "s-remote"),
      sessionRowKey(null, "s-old"),
    ]);
    // An empty group is left out.
    expect(taskListGroupsOf(rows.filter((row) => row.key === "this:t-5")).map((g) => g.id)).toEqual(
      ["recent"],
    );
  });

  it("counts the requests that wait for the owner for the badge", () => {
    expect(waitingRequestCount(asks, NOW)).toBe(2);
    expect(waitingRequestCount([], NOW)).toBe(0);
  });

  it("moves through the rows with the arrow keys, Home and End", () => {
    const keys = orderedRowsOf(
      taskListGroupsOf(taskListRowsOf({ rows, asks, nowSeconds: NOW })),
    ).map((row) => row.key);
    expect(adjacentRowKey(keys, null, "down")).toBe(keys[0]);
    expect(adjacentRowKey(keys, keys[0]!, "down")).toBe(keys[1]);
    expect(adjacentRowKey(keys, keys[0]!, "up")).toBe(keys[0]);
    expect(adjacentRowKey(keys, keys.at(-1)!, "down")).toBe(keys.at(-1));
    expect(adjacentRowKey(keys, keys[2]!, "first")).toBe(keys[0]);
    expect(adjacentRowKey(keys, keys[0]!, "last")).toBe(keys.at(-1));
    expect(adjacentRowKey([], null, "down")).toBeNull();
  });

  it("selects the row of a notification's request and of a deep link's session or task", () => {
    const list = taskListRowsOf({ rows, asks, nowSeconds: NOW });
    expect(rowForRequest(list, { id: "a-1", inbox: "", taskId: null })?.key).toBe(
      sessionRowKey(null, "s-local"),
    );
    expect(rowForRequest(list, { id: "a-2", inbox: SERVER.aid, taskId: "t-x" })?.key).toBe(
      askRowKey(SERVER.aid, "a-2"),
    );
    expect(rowForRequest(list, { id: "zz", inbox: "", taskId: "t-9" })?.key).toBe(
      sessionRowKey(null, "s-work"),
    );
    expect(rowForTarget(list, { computer: SERVER.aid, session: "s-remote" })?.key).toBe(
      sessionRowKey(SERVER.aid, "s-remote"),
    );
    expect(rowForTarget(list, { computer: null, task: "t-5" })?.key).toBe("this:t-5");
    expect(rowForTarget(list, { computer: null, session: "s-unknown" })).toBeNull();
  });

  it("collects the open requests of a session for the end of its view", () => {
    const open = sessionOpenAsksOf({
      asks: [
        ask({ id: "a-1" }),
        ask({ id: "a-5", taskId: "t-2" }),
        ask({ id: "a-6", taskId: "t-2", inbox: SERVER.aid }),
        ask({ id: "a-7", taskId: "t-2", expires: NOW - 1 }),
      ],
      inbox: "",
      session: { waiting: ["a-1"], task: "t-3" },
      turns: [turn(2)],
      nowSeconds: NOW,
    });
    expect(open.map((item) => item.id)).toEqual(["a-1", "a-5"]);
  });
});

describe("opening the Tasks destination", () => {
  afterEach(() => {
    clearANetPageFocus();
    clearANetTasksTarget();
  });

  it('opens Tasks for requestANetPageOpen("tasks"), a notification and the shortcut', () => {
    const tasksOpened = vi.fn();
    const pageOpened = vi.fn();
    const stopTasks = addANetTasksOpenListener(tasksOpened);
    const stopPage = addANetPageOpenListener(pageOpened);
    requestANetPageOpen(ANET_TASKS_DESTINATION);
    expect(tasksOpened).toHaveBeenCalledTimes(1);
    expect(pageOpened).not.toHaveBeenCalled();
    requestANetRequestOpen({ id: "a-1", inbox: SERVER.aid, taskId: "t-7" });
    expect(tasksOpened).toHaveBeenCalledTimes(2);
    expect(getANetPageFocus()).toMatchObject({ id: "a-1", inbox: SERVER.aid, taskId: "t-7" });
    requestANetPageOpen("components");
    expect(pageOpened).toHaveBeenCalledTimes(1);
    stopTasks();
    stopPage();
  });

  it("hands a deep link's session to the destination until it is handled", async () => {
    let seen: ReturnType<typeof useANetTasksTarget>[0] = null;
    let clear: () => void = () => {};
    function Probe() {
      [seen, clear] = useANetTasksTarget();
      return null;
    }
    const container = document.createElement("div");
    const root = createRoot(container);
    await act(async () => root.render(createElement(Probe)));
    expect(seen).toBeNull();
    await act(async () => requestANetTasksOpen({ computer: SERVER.aid, session: "s-remote" }));
    expect(seen).toMatchObject({ computer: SERVER.aid, session: "s-remote" });
    await act(async () => clear());
    expect(seen).toBeNull();
    await act(async () => root.unmount());
  });
});

describe("messages of the ANet pages", () => {
  it("has every message id the pages name, in all ten locales", () => {
    const root = join(__dirname, "../src/anet-link");
    const files = readdirSync(root, { recursive: true, encoding: "utf8" })
      .filter((file) => /\.(ts|tsx)$/.test(file) && !file.includes("messages"))
      .map((file) => join(root, file))
      .concat(join(__dirname, "../src/project-sidebar/ProjectSidebarNavigation.tsx"));
    const ids = new Set<string>();
    for (const file of files) {
      for (const match of readFileSync(file, "utf8").matchAll(
        /id:\s*"(anetLink\.[A-Za-z0-9_.]+)"/g,
      )) {
        ids.add(match[1]!);
      }
    }
    expect(ids.has("anetLink.tasksPage.description")).toBe(true);
    const locales = { enUS, esES, hiIN, idID, jaJP, koKR, ptBR, ruRU, trTR, zhCN };
    for (const [locale, messages] of Object.entries(locales)) {
      const missing = [...ids].filter((id) => !(id in messages));
      expect({ locale, missing }).toEqual({ locale, missing: [] });
    }
  });
});

describe("hooks of the Tasks destination", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement("div");
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
  });

  const flush = async () => {
    for (let index = 0; index < 5; index += 1) {
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
      });
    }
  };

  it("shows the stored sessions and turns while ANet Inbox cannot be reached", async () => {
    const stored = session({ id: "s-stored", state: "idle", updated: NOW - 400 });
    const readStoredSession = vi.fn(async () => ({
      detail: { session: stored, turns: [turn(2), turn(1)], more: false, syncedAt: NOW - 300 },
    }));
    const service = fakeService({
      readStoredSessions: vi.fn(async () => ({ sessions: [stored], syncedAt: NOW - 300 })),
      readStoredSession,
    } as Partial<IANetInboxService>);
    let controller: ANetSessionsController | null = null;
    function Probe() {
      controller = useANetSessions(service, true, []);
      return null;
    }
    await act(async () => root.render(createElement(Probe)));
    await flush();
    const source = controller!.sources.get("");
    expect(source?.sessions?.map((item) => item.id)).toEqual(["s-stored"]);
    // The list is labelled with the time of the stored copy; ANet Inbox is offline.
    expect(source?.reach).toEqual({ lastOkAt: NOW - 300, failing: "offline" });

    await act(async () => controller!.open(null, stored, false));
    await flush();
    expect(readStoredSession).toHaveBeenCalledWith({ id: "s-stored" });
    const selected = controller!.selected!;
    expect(selected.stored).toBe(true);
    expect(selected.turns.map((item) => item.n)).toEqual([2, 1]);
    expect(selected.fetchedAt).toBe(NOW - 300);
  });

  it("opens a deep link's session from the store when no list holds it", async () => {
    const stored = session({ id: "s-deep" });
    const service = fakeService({
      readStoredSession: async (request: { id: string }) => ({
        detail:
          request.id === "s-deep"
            ? { session: stored, turns: [], more: false, syncedAt: NOW - 30 }
            : null,
      }),
    } as Partial<IANetInboxService>);
    let controller: ANetSessionsController | null = null;
    function Probe() {
      controller = useANetSessions(service, true, []);
      return null;
    }
    await act(async () => root.render(createElement(Probe)));
    let found = false;
    await act(async () => {
      found = await controller!.openById(null, "s-deep");
    });
    expect(found).toBe(true);
    expect(controller!.selected?.id).toBe("s-deep");
    let missing = true;
    await act(async () => {
      missing = await controller!.openById(null, "s-none");
    });
    expect(missing).toBe(false);
    // The owner chose another row meanwhile: the session is found but does not replace the choice.
    await act(async () => controller!.close());
    await act(async () => {
      found = await controller!.openById(null, "s-deep", () => false);
    });
    expect(found).toBe(true);
    expect(controller!.selected).toBeNull();
  });

  it("shows the stored transcript at once, then reads only the entries after its last one", async () => {
    const getTranscript = vi.fn(async (request: { after?: number }) =>
      request.after === 3
        ? {
            state: "connected" as const,
            page: { entries: [entry(4)], first: 4, last: 4, more: false },
            reason: null,
          }
        : OFFLINE,
    );
    const service = fakeService({
      readStoredTranscript: async () => ({
        transcript: {
          page: { entries: [entry(1), entry(2), entry(3)], first: 1, last: 3, more: true },
          syncedAt: NOW - 60,
        },
      }),
      getTranscript,
    } as unknown as Partial<IANetInboxService>);
    const cache: ANetTranscriptCache = new Map();
    let controller: ANetTranscriptController | null = null;
    function Probe() {
      controller = useANetTranscript(
        service,
        { computer: null, session: "s-1" },
        { open: true, visible: true, status: "idle", blockedBySession: false, cache },
      );
      return null;
    }
    await act(async () => root.render(createElement(Probe)));
    await flush();
    expect(getTranscript).toHaveBeenCalledWith(
      expect.objectContaining({ session: "s-1", after: 3 }),
    );
    expect(getTranscript).not.toHaveBeenCalledWith(
      expect.not.objectContaining({ after: expect.anything() }),
    );
    expect(controller!.transcript.entries.map((item) => item.seq)).toEqual([1, 2, 3, 4]);
    expect(controller!.transcript.olderMore).toBe(true);
  });

  it("keeps the stored transcript readable while the computer cannot be reached", async () => {
    const service = fakeService({
      readStoredTranscript: async () => ({
        transcript: {
          page: { entries: [entry(1), entry(2)], first: 1, last: 2, more: false },
          syncedAt: NOW - 60,
        },
      }),
    } as Partial<IANetInboxService>);
    let controller: ANetTranscriptController | null = null;
    function Probe() {
      controller = useANetTranscript(
        service,
        { computer: SERVER.aid, session: "s-2" },
        {
          open: true,
          visible: true,
          status: "unreachable",
          blockedBySession: false,
          cache: new Map(),
        },
      );
      return null;
    }
    await act(async () => root.render(createElement(Probe)));
    await flush();
    expect(controller!.transcript.entries.map((item) => item.seq)).toEqual([1, 2]);
    expect(controller!.transcript.fetchedAt).toBe(NOW - 60);
  });

  it("reads a tool entry live, again after it was read while running, and from the store offline", async () => {
    const tool = (state: string) => ({ id: "toolu_1", name: "Bash", label: "npm test", state });
    let reads = 0;
    const getTranscriptEntry = vi.fn(async (request: { seq: number }) => ({
      state: "connected" as const,
      entry: {
        seq: request.seq,
        input: "npm test",
        inputCut: false,
        diff: null,
        output: request.seq !== 2 ? "done" : reads++ === 0 ? null : "all passed",
      },
      reason: null,
      explanation: null,
    }));
    const readStoredTranscriptEntry = vi.fn(async () => ({ entry: null }));
    const service = fakeService({
      readStoredTranscript: async () => ({
        transcript: {
          page: {
            entries: [
              entry(2, { role: "tool", tool: tool("running") as never }),
              entry(3, { role: "tool", tool: tool("done") as never }),
            ],
            first: 2,
            last: 3,
            more: false,
          },
          syncedAt: NOW - 60,
        },
      }),
      getTranscriptEntry,
      readStoredTranscriptEntry,
    } as unknown as Partial<IANetInboxService>);
    let controller: ANetTranscriptController | null = null;
    function Probe() {
      controller = useANetTranscript(
        service,
        { computer: null, session: "s-1" },
        { open: true, visible: true, status: "idle", blockedBySession: false, cache: new Map() },
      );
      return null;
    }
    await act(async () => root.render(createElement(Probe)));
    await flush();
    // Live first; the store is not asked while ANet Inbox answers.
    await act(async () => controller!.expand(2));
    await flush();
    expect(controller!.details.get(2)?.detail?.output).toBeNull();
    // Read while running: opening it again reads it again, and the output appears.
    await act(async () => controller!.expand(2));
    await flush();
    expect(controller!.details.get(2)?.detail?.output).toBe("all passed");
    // A finished entry is read once.
    await act(async () => controller!.expand(3));
    await flush();
    await act(async () => controller!.expand(3));
    await flush();
    expect(getTranscriptEntry.mock.calls.filter(([request]) => request.seq === 3)).toHaveLength(1);
    expect(readStoredTranscriptEntry).not.toHaveBeenCalled();

    // ANet Inbox cannot be reached: the stored detail is shown.
    const offline = fakeService({
      readStoredTranscript: async () => ({
        transcript: {
          page: {
            entries: [entry(5, { role: "tool", tool: tool("done") as never })],
            first: 5,
            last: 5,
            more: false,
          },
          syncedAt: NOW - 60,
        },
      }),
      readStoredTranscriptEntry: async () => ({
        entry: { seq: 5, input: "ls", inputCut: false, diff: null, output: "kept" },
      }),
    } as unknown as Partial<IANetInboxService>);
    let stored: ANetTranscriptController | null = null;
    function Offline() {
      stored = useANetTranscript(
        offline,
        { computer: null, session: "s-5" },
        { open: true, visible: true, status: "idle", blockedBySession: false, cache: new Map() },
      );
      return null;
    }
    await act(async () => root.render(createElement(Offline)));
    await flush();
    await act(async () => stored!.expand(5));
    await flush();
    expect(stored!.details.get(5)?.detail?.output).toBe("kept");
  });
});

describe("the layout of the Tasks destination (ia-spec 2.6.2)", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement("div");
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
  });

  const show = async (layout?: "detail" | "two-pane") => {
    const page = createElement(ANetTasksPage, {
      service: fakeService(),
      active: true,
      ...(layout ? { layout } : {}),
    });
    await act(async () =>
      root.render(
        createElement(ANetOneIntlProvider, {
          initialLocale: "en-US",
          children: createElement(TooltipProvider, { children: page }),
        }),
      ),
    );
  };

  it("shows the list and the detail by default, and only the detail in the detail layout", async () => {
    await show();
    expect(container.querySelector('[data-testid="anet-tasks-list-pane"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="anet-tasks-detail-pane"]')).not.toBeNull();
    await show("detail");
    expect(
      container.querySelector('[data-testid="anet-tasks-page"]')?.getAttribute("data-layout"),
    ).toBe("detail");
    expect(container.querySelector('[data-testid="anet-tasks-list-pane"]')).toBeNull();
    expect(container.querySelector('[data-testid="anet-tasks-detail-pane"]')).not.toBeNull();
  });

  it("renders the requests of a session after its conversation", async () => {
    const waiting = session({ id: "s-wait", state: "waiting", waiting: ["a-1"], task: "t-1" });
    const selected: ANetSessionSelection = {
      computer: null,
      id: waiting.id,
      summary: waiting,
      derived: false,
      session: waiting,
      turns: [turn(1, { waiting: ["a-1"] })],
      fallbackTurns: [],
      more: false,
      pagedOlder: false,
      loaded: true,
      loadingOlder: false,
      reason: null,
      fetchedAt: NOW - 5,
      stored: false,
    };
    const sessions = {
      selected,
      sources: new Map(),
      open: () => {},
      openById: async () => false,
      close: () => {},
      refresh: async () => {},
      loadOlderTurns: async () => {},
      send: async () => ({ kind: "failed" }),
    } as unknown as ANetSessionsController;
    const pane = createElement(ANetSessionPane, {
      service: fakeService(),
      sessions,
      source: null,
      computer: null,
      localName: "Desk",
      asks: [ask({ id: "a-1", taskId: "t-1" })],
      transcriptCache: new Map() as unknown as ANetTranscriptCache,
      visible: true,
      nowSeconds: NOW,
      inbox: { answer: async () => ({ kind: "failed" }) as never, answering: new Set() } as never,
      remoteControl: false,
      canAllowHighRisk: false,
      onOpenTask: null,
    });
    await act(async () =>
      root.render(
        createElement(ANetOneIntlProvider, {
          initialLocale: "en-US",
          children: createElement(TooltipProvider, { children: pane }),
        }),
      ),
    );
    const conversation = container.querySelector('[data-testid="anet-session-conversation"]');
    const asksBlock = container.querySelector('[data-testid="anet-session-asks"]');
    expect(conversation).not.toBeNull();
    expect(asksBlock).not.toBeNull();
    // DOCUMENT_POSITION_FOLLOWING: the requests come after the conversation in the DOM.
    expect(
      conversation!.compareDocumentPosition(asksBlock!) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("shows a line for a closed composer and for an unshared conversation", () => {
    const source = readFileSync(join(__dirname, "../src/anet-link/ui/ANetSessionPane.tsx"), "utf8");
    expect(source).toContain("<ANetMessagesNotAllowedLine />");
    const html = renderToStaticMarkup(
      createElement(ANetOneIntlProvider, {
        initialLocale: "en-US",
        children: createElement(ANetNotSharedLine),
      }),
    );
    expect(html).toContain("The full conversation is not shared with this computer.");
    expect(html).toContain("Command line");
  });
});
