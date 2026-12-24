import { describe, expect, it } from "vitest";
import type {
  ANetInboxAsk,
  ANetInboxComputerRef,
  ANetInboxSession,
  ANetInboxTask,
} from "@anet-one/services";
import type { ANetTaskAreaRow } from "@/anet-link/sources.js";
import {
  isChildSession,
  isListedRow,
  isLocalTaskCopy,
  needsYouRowsOf,
  openInboxRequestsOf,
  remoteTaskEntriesOf,
  requestCountOfRows,
  subtaskCountsOf,
  type LocalNeedsYouTask,
} from "@/task-list/index.js";

/**
 * The merge rules of the one task list (ia-spec 2.4.4): the Inbox copies of local tasks are not rows
 * (M1), turns belong to their session (M2), unclaimed requests are only in Needs you (M3), bridged
 * permissions count once (M4), child sessions are never rows (M6), and subtask counts appear only
 * for computers that report them (contract 1.3 feature `subtasks`).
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
    thread: "agent:anet-card",
    title: "Fix the flash script",
    text: null,
    state: "claimed",
    app: "coding-agent",
    agent: "Coding agent",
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
    id: "s-1",
    thread: "agent:anet-card",
    app: "coding-agent",
    agent: "Coding agent",
    host: "Coding agent (Linux)",
    label: "anet-card",
    title: "Review the release",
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
    agent: "Coding agent",
    thread: "agent:anet-card",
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
    src: "hook:agent",
    ...overrides,
  };
}

const taskRow = (
  value: ANetInboxTask,
  computer: ANetInboxComputerRef | null = null,
): ANetTaskAreaRow => ({
  kind: "task",
  key: `${computer?.aid ?? "this"}:${value.id}`,
  task: value,
  computer,
});

const sessionRow = (
  value: ANetInboxSession,
  computer: ANetInboxComputerRef | null = SERVER,
  tasks: readonly ANetInboxTask[] = [],
): ANetTaskAreaRow => ({
  kind: "session",
  key: `${computer?.aid ?? "this"}~${value.id}`,
  session: value,
  computer,
  derived: tasks.length > 0,
  tasks,
});

const localTask = (overrides: Partial<LocalNeedsYouTask> = {}): LocalNeedsYouTask => ({
  key: "local-1",
  title: "Write the release notes",
  project: "anet-one",
  kind: "approval",
  count: 1,
  toolName: "Bash",
  at: (NOW - 120) * 1000,
  ...overrides,
});

describe("M1: the Inbox copy of a local task is not a row", () => {
  it("drops tasks of this computer with app anet-one or a session reference", () => {
    expect(isLocalTaskCopy({ app: "anet-one", session: null }, null)).toBe(true);
    expect(isLocalTaskCopy({ app: "coding-agent", session: "s-9" }, null)).toBe(true);
    expect(isLocalTaskCopy({ app: "coding-agent", session: null }, null)).toBe(false);
    // On another computer the same task is that computer's row.
    expect(isLocalTaskCopy({ app: "anet-one", session: null }, SERVER)).toBe(false);
    const rows = [
      taskRow(task({ id: "t-own", app: "anet-one" })),
      taskRow(task({ id: "t-ref", session: "s-local" })),
      taskRow(task({ id: "t-agent" })),
      sessionRow(session({ id: "s-own", app: "anet-one" }), null),
    ];
    const entries = remoteTaskEntriesOf({ rows, asks: [], nowSeconds: NOW });
    expect(entries.map((entry) => entry.key)).toEqual(["this:t-agent"]);
  });

  it("drops a session built from the turns of a local copy", () => {
    const copy = task({ id: "t-copy", app: "anet-one", sessionKey: "k" });
    expect(isListedRow(sessionRow(session({ id: "s-derived" }), null, [copy]))).toBe(false);
    expect(isListedRow(sessionRow(session({ id: "s-derived" }), SERVER, [copy]))).toBe(true);
  });
});

describe("M2: turns belong to their session's row", () => {
  it("lists the session once and claims the requests of its turns", () => {
    const turn = task({ id: "t-turn", sessionKey: "k", app: "coding-agent" });
    const row = sessionRow(session({ id: "s-2", task: null }), SERVER, [turn]);
    const request = ask({ id: "a-turn", inbox: SERVER.aid, taskId: "t-turn" });
    const entries = remoteTaskEntriesOf({ rows: [row], asks: [request], nowSeconds: NOW });
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ openRequests: 1, state: "needs-you", computer: SERVER.aid });
    const rows = needsYouRowsOf({ local: [], asks: [request], rows: [row], nowSeconds: NOW });
    expect(rows).toEqual([
      expect.objectContaining({ type: "task", title: "Review the release", count: 1 }),
    ]);
  });
});

describe("M3: a request no row claims is listed only in Needs you", () => {
  it("is an ask row of Needs you and no row of the list", () => {
    const free = ask({ id: "a-free", inbox: SERVER.aid, agent: "Deploy agent" });
    const rows = [sessionRow(session({ id: "s-3", waiting: [] }))];
    const entries = remoteTaskEntriesOf({ rows, asks: [free], nowSeconds: NOW });
    expect(entries[0]!.openRequests).toBe(0);
    const needsYou = needsYouRowsOf({ local: [], asks: [free], rows, nowSeconds: NOW });
    expect(needsYou).toEqual([
      expect.objectContaining({ type: "ask", title: "Deploy agent", count: 1 }),
    ]);
  });
});

describe("M4: a bridged permission counts once, as the local request", () => {
  const ownCopy = ask({ id: "a-own", inbox: "", thread: "anet-one:task-1" });

  it("drops the Inbox copy when the bridge is on", () => {
    expect(openInboxRequestsOf([ownCopy], NOW)).toEqual([]);
    const rows = needsYouRowsOf({
      local: [localTask()],
      asks: [ownCopy],
      rows: [],
      nowSeconds: NOW,
    });
    expect(rows.map((row) => row.type)).toEqual(["local"]);
    expect(requestCountOfRows(rows)).toBe(1);
  });

  it("lists the local request alone when the bridge is off", () => {
    const rows = needsYouRowsOf({ local: [localTask()], asks: [], rows: [], nowSeconds: NOW });
    expect(requestCountOfRows(rows)).toBe(1);
  });

  it("keeps a request of another computer's anet-one thread", () => {
    const remoteCopy = ask({ id: "a-remote", inbox: SERVER.aid, thread: "anet-one:task-1" });
    expect(openInboxRequestsOf([remoteCopy], NOW)).toHaveLength(1);
  });
});

describe("M6: child sessions are never rows", () => {
  it("drops sessions with a parent", () => {
    const child = sessionRow({ ...session({ id: "s-child" }), parent: "s-1" } as ANetInboxSession);
    expect(isChildSession(child)).toBe(true);
    expect(isListedRow(child)).toBe(false);
    const parent = sessionRow(session({ id: "s-1" }));
    expect(remoteTaskEntriesOf({ rows: [parent, child], asks: [], nowSeconds: NOW })).toHaveLength(
      1,
    );
  });
});

describe("M6: a subtask's requests are listed under its parent", () => {
  const parent = sessionRow({
    ...session({ id: "s-parent", title: "Draft the Q1 report", state: "working" }),
    children: { working: 1, waiting: 1, done: 0, failed: 0, askIds: ["a-sub"] },
  } as ANetInboxSession);

  it("claims a request named by the parent's children.asks", () => {
    const request = ask({ id: "a-sub", inbox: SERVER.aid, agent: "Check the figures" });
    const rows = needsYouRowsOf({ local: [], asks: [request], rows: [parent], nowSeconds: NOW });
    expect(rows).toEqual([
      expect.objectContaining({
        type: "task",
        title: "Draft the Q1 report",
        subtask: "Check the figures",
        rowKey: parent.key,
        count: 1,
        target: { computer: SERVER.aid, session: "s-parent" },
      }),
    ]);
    expect(rows.some((row) => row.type === "ask")).toBe(false);
    const [entry] = remoteTaskEntriesOf({ rows: [parent], asks: [request], nowSeconds: NOW });
    expect(entry).toMatchObject({ openRequests: 1, state: "needs-you" });
  });

  it("claims a request of a child session through the child's parent, titled by the child", () => {
    const child = sessionRow({
      ...session({ id: "s-child", title: "Check the figures", waiting: ["a-child"] }),
      parent: "s-parent",
    } as ANetInboxSession);
    const request = ask({ id: "a-child", inbox: SERVER.aid, agent: "Coding agent" });
    const rows = needsYouRowsOf({
      local: [],
      asks: [request],
      rows: [parent, child],
      nowSeconds: NOW,
    });
    expect(rows).toEqual([
      expect.objectContaining({
        type: "task",
        title: "Draft the Q1 report",
        subtask: "Check the figures",
        target: { computer: SERVER.aid, session: "s-parent" },
      }),
    ]);
  });

  it("keeps the parent's own requests and each subtask's requests apart", () => {
    const own = ask({ id: "a-own", inbox: SERVER.aid, received: NOW - 50 });
    const sub = ask({ id: "a-sub", inbox: SERVER.aid, agent: "Check the figures" });
    const withOwn = sessionRow({
      ...session({ id: "s-parent", title: "Draft the Q1 report", waiting: ["a-own"] }),
      children: { working: 1, waiting: 1, done: 0, failed: 0, askIds: ["a-sub"] },
    } as ANetInboxSession);
    const rows = needsYouRowsOf({ local: [], asks: [own, sub], rows: [withOwn], nowSeconds: NOW });
    expect(rows.map((row) => (row.type === "task" ? row.subtask : row.type))).toEqual([
      null,
      "Check the figures",
    ]);
    expect(requestCountOfRows(rows)).toBe(2);
    const [entry] = remoteTaskEntriesOf({ rows: [withOwn], asks: [own, sub], nowSeconds: NOW });
    expect(entry!.openRequests).toBe(2);
  });

  it("does not claim a request of another Inbox with the same id", () => {
    const request = ask({ id: "a-sub", inbox: "", agent: "Local agent" });
    const rows = needsYouRowsOf({ local: [], asks: [request], rows: [parent], nowSeconds: NOW });
    expect(rows).toEqual([expect.objectContaining({ type: "ask", title: "Local agent" })]);
  });
});

describe("subtask counts of another computer (contract 1.3 feature subtasks)", () => {
  it("shows no subtask count for a computer that does not report subtasks", () => {
    const row = sessionRow(session({ id: "s-old" }));
    expect(subtaskCountsOf(row)).toBeNull();
    expect(
      remoteTaskEntriesOf({ rows: [row], asks: [], nowSeconds: NOW })[0]!.subtasksWorking,
    ).toBeNull();
  });

  it("reads working subtasks and their requests (a list of request ids) when it reports them", () => {
    const children = { working: 2, waiting: 1, done: 3, failed: 0, askIds: ["a-sub"] };
    const row = sessionRow({
      ...session({ id: "s-new", state: "idle" }),
      children,
    } as ANetInboxSession);
    const request = ask({ id: "a-sub", inbox: SERVER.aid });
    const [entry] = remoteTaskEntriesOf({ rows: [row], asks: [request], nowSeconds: NOW });
    expect(entry).toMatchObject({ subtasksWorking: 2, openRequests: 1, state: "needs-you" });
    // Before the panel lists the request, the parent already needs the owner.
    const [early] = remoteTaskEntriesOf({ rows: [row], asks: [], nowSeconds: NOW });
    expect(early).toMatchObject({ openRequests: 0, state: "needs-you" });
  });

  it("an empty list of subtask requests leaves the state to the session", () => {
    const children = { working: 0, waiting: 0, done: 2, failed: 0, askIds: [] };
    const row = sessionRow({
      ...session({ id: "s-done", state: "idle" }),
      children,
    } as ANetInboxSession);
    const [entry] = remoteTaskEntriesOf({ rows: [row], asks: [], nowSeconds: NOW });
    expect(entry).toMatchObject({ subtasksWorking: 0, openRequests: 0, state: "done" });
  });
});

describe("the rows of Needs you", () => {
  it("lists the oldest request first and counts what the rows show", () => {
    const local = localTask({ at: (NOW - 300) * 1000 });
    const old = ask({ id: "a-old", inbox: SERVER.aid, received: NOW - 900 });
    const fresh = ask({ id: "a-new", inbox: SERVER.aid, received: NOW - 5 });
    const rows = needsYouRowsOf({ local: [local], asks: [fresh, old], rows: [], nowSeconds: NOW });
    expect(rows.map((row) => row.key)).toEqual([
      `ask:${SERVER.aid}:a-old`,
      "local-1",
      `ask:${SERVER.aid}:a-new`,
    ]);
    expect(requestCountOfRows(rows)).toBe(3);
  });

  it("leaves out expired and answered requests", () => {
    const expired = ask({ id: "a-exp", expires: NOW - 1 });
    const answered = ask({ id: "a-done", state: "answered" });
    expect(
      needsYouRowsOf({ local: [], asks: [expired, answered], rows: [], nowSeconds: NOW }),
    ).toEqual([]);
  });

  it("names a task by its title and the kind of its oldest request", () => {
    const row = taskRow(task({ id: "t-q", waiting: ["a-q"] }), SERVER);
    const question = ask({ id: "a-q", inbox: SERVER.aid, type: "question", form: "choice" });
    const [needsYou] = needsYouRowsOf({
      local: [],
      asks: [question],
      rows: [row],
      nowSeconds: NOW,
    });
    expect(needsYou).toMatchObject({
      type: "task",
      title: "Fix the flash script",
      kind: "question",
      target: { computer: SERVER.aid, task: "t-q" },
    });
  });
});
