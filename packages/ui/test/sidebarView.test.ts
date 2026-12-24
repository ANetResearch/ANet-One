import { describe, expect, it } from "vitest";
import type { ANetOneTaskMeta } from "@anet-one/shared";
import { attachTaskListRowActivity } from "@/v4/taskListRowActivity.js";
import {
  EARLIER_PAGE_SIZE,
  RECENT_WINDOW_MS,
  computerFilterOf,
  deriveTaskState,
  effectiveViewOf,
  filterByComputer,
  formatRowTime,
  isTaskUnread,
  localTaskFactsOf,
  localTaskStateInputOf,
  placeLineOf,
  rowDetailOf,
  stateGroupsOf,
  stepOfText,
  viewChoicesOf,
  type TaskListEntry,
} from "@/task-list/index.js";
import {
  MAIN_VIEW_HISTORY_LIMIT,
  MAIN_VIEW_TASK_SETTLE_MS,
  MainViewHistoryStore,
  mainViewBackOf,
  nextMainViewHistory,
} from "@/app-shell/mainViewHistory.js";
import { readProjectSidebarView } from "@/project-sidebar/view-preference.js";
import { anetEntryStatusOf } from "@/project-sidebar/ProjectSidebarNavigation.js";
import { stateRowsOf } from "@/project-sidebar/StateTaskList.js";
import type { WorkspaceMainView } from "@/app-shell/types.js";

/**
 * The task list of the sidebar (ia-spec 2.3) and the back history of the main views (2.1): the
 * groups of the State view, the seven-day boundary, pinned tasks first, "Show earlier tasks", the
 * Computer filter, the views offered, the row's place line and time, and the stored view's
 * migration.
 */

const NOW = Date.UTC(2026, 11, 23, 15, 0, 0);
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

const entry = (overrides: Partial<TaskListEntry> & { key: string }): TaskListEntry => ({
  computer: "this",
  state: "done",
  pinned: false,
  updatedAt: NOW - HOUR,
  ...overrides,
});

describe("the groups of the State view", () => {
  it("puts Needs you and Working in Working, and the last seven days in Recent", () => {
    const groups = stateGroupsOf(
      [
        entry({ key: "asks", state: "needs-you", updatedAt: NOW - 30 * DAY }),
        entry({ key: "runs", state: "working", updatedAt: NOW - 2 * HOUR }),
        entry({ key: "done", state: "done", updatedAt: NOW - DAY }),
        entry({ key: "failed", state: "failed", updatedAt: NOW - 3 * DAY }),
        entry({ key: "old", state: "done", updatedAt: NOW - 8 * DAY }),
      ],
      NOW,
      0,
    );
    expect(groups.working.map((row) => row.key)).toEqual(["runs", "asks"]);
    expect(groups.recent.map((row) => row.key)).toEqual(["done", "failed"]);
    expect(groups.earlier).toEqual([]);
    expect(groups.earlierHidden).toBe(1);
  });

  it("keeps a task of exactly seven days in Recent and moves it out one millisecond later", () => {
    const edge = [entry({ key: "edge", updatedAt: NOW - RECENT_WINDOW_MS })];
    expect(stateGroupsOf(edge, NOW, 0).recent).toHaveLength(1);
    expect(stateGroupsOf(edge, NOW + 1, 0).recent).toHaveLength(0);
  });

  it("lists pinned tasks first within a group, then the newest", () => {
    const groups = stateGroupsOf(
      [
        entry({ key: "new", updatedAt: NOW - HOUR }),
        entry({ key: "pinned", pinned: true, updatedAt: NOW - 5 * DAY }),
        entry({ key: "older", updatedAt: NOW - 2 * DAY }),
      ],
      NOW,
      0,
    );
    expect(groups.recent.map((row) => row.key)).toEqual(["pinned", "new", "older"]);
  });

  it("shows 50 more older tasks each time", () => {
    const old = Array.from({ length: 120 }, (_, index) =>
      entry({ key: `old-${String(index).padStart(3, "0")}`, updatedAt: NOW - 10 * DAY - index }),
    );
    expect(stateGroupsOf(old, NOW, 0)).toMatchObject({ earlier: [], earlierHidden: 120 });
    const once = stateGroupsOf(old, NOW, EARLIER_PAGE_SIZE);
    expect(once.earlier).toHaveLength(50);
    expect(once.earlier[0]!.key).toBe("old-000");
    expect(once.earlierHidden).toBe(70);
    expect(stateGroupsOf(old, NOW, 3 * EARLIER_PAGE_SIZE)).toMatchObject({ earlierHidden: 0 });
  });
});

describe("the Computer filter and the views", () => {
  it("is offered only with two or more computers", () => {
    expect(computerFilterOf({ filter: "this", others: [] })).toEqual({
      offered: false,
      filter: "all",
    });
    expect(computerFilterOf({ filter: "this", others: ["aid-1"] })).toEqual({
      offered: true,
      filter: "this",
    });
    // A computer no longer listed reads as all computers.
    expect(computerFilterOf({ filter: "aid-gone", others: ["aid-1"] }).filter).toBe("all");
  });

  it("keeps the rows of the chosen computer", () => {
    const rows = [entry({ key: "a" }), entry({ key: "b", computer: "aid-1" })];
    expect(filterByComputer(rows, "all")).toHaveLength(2);
    expect(filterByComputer(rows, "aid-1").map((row) => row.key)).toEqual(["b"]);
    expect(filterByComputer(rows, "this").map((row) => row.key)).toEqual(["a"]);
  });

  it("offers Task group only while a task group exists", () => {
    expect(viewChoicesOf(false)).toEqual(["state", "projects"]);
    expect(viewChoicesOf(true)).toEqual(["state", "projects", "grouped"]);
    expect(effectiveViewOf("grouped", { known: true, any: false })).toBe("state");
    expect(effectiveViewOf("grouped", { known: false, any: false })).toBe("grouped");
    expect(effectiveViewOf("projects", { known: true, any: false })).toBe("projects");
  });

  it("migrates the stored view of an earlier release", () => {
    const storage = (values: Record<string, unknown>) => ({
      getItem: (key: string) => (key in values ? JSON.stringify(values[key]) : null),
    });
    const current = "anet-one-project-sidebar-preferences";
    expect(readProjectSidebarView(storage({}))).toBe("state");
    expect(readProjectSidebarView(storage({ [current]: { view: "timeline" } }))).toBe("state");
    expect(readProjectSidebarView(storage({ [current]: { view: "unread" } }))).toBe("state");
    expect(readProjectSidebarView(storage({ [current]: { view: "projects" } }))).toBe("projects");
    expect(readProjectSidebarView(storage({ [current]: { view: "grouped" } }))).toBe("grouped");
    expect(
      readProjectSidebarView(
        storage({ "anet-one-sidebar-task-preferences": { organizeBy: "grouped" } }),
      ),
    ).toBe("grouped");
  });
});

describe("the rows", () => {
  it("shows one detail on the place line, in order of precedence", () => {
    expect(
      rowDetailOf({ state: "needs-you", openRequests: 2, canContinue: false, subtasksWorking: 3 }),
    ).toEqual({
      kind: "requests",
      n: 2,
    });
    expect(
      rowDetailOf({ state: "working", openRequests: 0, canContinue: false, subtasksWorking: 3 }),
    ).toEqual({
      kind: "subtasksWorking",
      n: 3,
    });
    expect(
      rowDetailOf({
        state: "working",
        openRequests: 0,
        canContinue: false,
        step: stepOfText("3/5 Build"),
      }),
    ).toEqual({ kind: "step", i: 3, n: 5 });
    expect(rowDetailOf({ state: "failed", openRequests: 0, canContinue: true })).toEqual({
      kind: "canContinue",
    });
    expect(
      rowDetailOf({ state: "done", openRequests: 0, canContinue: false, subtasksWorking: null }),
    ).toBeNull();
    expect(placeLineOf({ place: null, project: "anet-one", detail: null })).toBe("anet-one");
    expect(placeLineOf({ place: "Build server", project: "No project", detail: "1 request" })).toBe(
      "Build server · No project · 1 request",
    );
  });

  it("formats the row time relative under one hour, then as time, weekday or date", () => {
    const now = new Date(2026, 11, 23, 15, 0, 0).getTime();
    expect(formatRowTime(now - 2 * 60_000, now, "en-US")).toBe("2m");
    expect(formatRowTime(now - 10_000, now, "en-US")).toBe("1m");
    expect(formatRowTime(now - 3 * HOUR, now, "en-US")).toBe("12:00 PM");
    expect(formatRowTime(new Date(2026, 11, 20, 9).getTime(), now, "en-US")).toBe("Sun");
    expect(formatRowTime(new Date(2026, 10, 2, 9).getTime(), now, "en-US")).toBe("Nov 2");
    expect(formatRowTime(new Date(2025, 10, 2, 9).getTime(), now, "en-US")).toBe("Nov 2, 2025");
  });

  it("lists local and remote rows of the State view, without archived tasks", () => {
    const task = (taskId: string, extra: Record<string, unknown> = {}) =>
      ({
        taskId,
        traceId: "trace",
        title: taskId,
        workspacePath: "/work/anet-one",
        hostId: "local",
        projectId: null,
        pinned: false,
        archived: false,
        createdAt: NOW - DAY,
        updatedAt: NOW - HOUR,
        ...extra,
      }) as never;
    const tree = {
      projects: [],
      tasks: [task("t-1"), task("t-2", { archived: true }), task("t-1")],
    } as never;
    const remote = [
      {
        key: "aid-1:s-1",
        computer: "aid-1",
        state: "working",
        updatedAt: NOW,
      },
    ] as never;
    const rows = stateRowsOf({ tree, remote, computer: "all" });
    expect(rows.map((row) => row.type)).toEqual(["local", "remote"]);
    expect(stateRowsOf({ tree, remote, computer: "aid-1" }).map((row) => row.type)).toEqual([
      "remote",
    ]);
  });
});

describe("the ANet entry", () => {
  it("names the state of ANet when it does not work here", () => {
    expect(anetEntryStatusOf({ reach: "absent", windows: false })).toBe("tasks.anet.notSetUp");
    expect(anetEntryStatusOf({ reach: "absent", windows: true })).toBe("tasks.anet.unavailable");
    expect(anetEntryStatusOf({ reach: "not-installed", windows: false })).toBe(
      "tasks.anet.notSetUp",
    );
    expect(anetEntryStatusOf({ reach: "unsupported", windows: false })).toBe(
      "tasks.anet.unavailable",
    );
    expect(anetEntryStatusOf({ reach: "unavailable", windows: false })).toBe(
      "tasks.anet.notResponding",
    );
    expect(anetEntryStatusOf({ reach: "connected", windows: false })).toBeNull();
  });
});

describe("the back history of the main views", () => {
  const walk = (views: readonly WorkspaceMainView[]) => {
    let history: WorkspaceMainView[] = [];
    for (let index = 1; index < views.length; index += 1) {
      history = nextMainViewHistory(history, views[index - 1]!, views[index]!);
    }
    return history;
  };

  it("returns to the previous view, not always to the task screen", () => {
    const history = walk(["chat", "automations", "needs-you"]);
    expect(mainViewBackOf({ view: "needs-you", history, canTaskBack: true })).toEqual({
      kind: "view",
      view: "automations",
    });
    // Back pops: the next Back from Automations returns to the task screen.
    const back = nextMainViewHistory(history, "needs-you", "automations", true);
    expect(mainViewBackOf({ view: "automations", history: back, canTaskBack: true })).toEqual({
      kind: "view",
      view: "chat",
    });
  });

  it("follows the task history on the task screen once the views are behind", () => {
    expect(mainViewBackOf({ view: "chat", history: [], canTaskBack: true })).toEqual({
      kind: "task",
    });
    expect(mainViewBackOf({ view: "chat", history: [], canTaskBack: false })).toBeNull();
    expect(mainViewBackOf({ view: "anet", history: [], canTaskBack: false })).toEqual({
      kind: "view",
      view: "chat",
    });
  });

  it("returns from a task opened in Needs you to Needs you", () => {
    const history = walk(["chat", "needs-you", "chat"]);
    expect(mainViewBackOf({ view: "chat", history, canTaskBack: true })).toEqual({
      kind: "view",
      view: "needs-you",
    });
  });

  it("records each change once for the keyboard and the Back button, and steps back", () => {
    const store = new MainViewHistoryStore();
    let now = 10_000;
    const observe = (view: WorkspaceMainView, task: string | null) => {
      // App and the Shell both observe every change.
      store.observe(view, task, now);
      store.observe(view, task, now);
    };
    observe("chat", "t-1");
    observe("needs-you", "t-1");
    observe("chat", "t-2");
    expect(store.snapshot()).toEqual(["chat", "needs-you"]);
    store.markBack("needs-you");
    observe("needs-you", "t-2");
    expect(store.snapshot()).toEqual(["chat"]);
    store.markBack("chat");
    observe("chat", "t-2");
    expect(store.snapshot()).toEqual([]);
  });

  it("hands Back to the task history when another task is chosen on the task screen", () => {
    const store = new MainViewHistoryStore();
    store.observe("chat", "t-1", 0);
    store.observe("anet", "t-1", 1_000);
    store.observe("chat", "t-1", 2_000);
    // The task a view change opens belongs to the change.
    store.observe("chat", "t-2", 2_000 + MAIN_VIEW_TASK_SETTLE_MS - 1);
    expect(store.snapshot()).toEqual(["chat", "anet"]);
    store.observe("chat", "t-3", 10_000);
    expect(store.snapshot()).toEqual([]);
  });

  it("keeps at most the last views", () => {
    const views: WorkspaceMainView[] = [];
    const cycle: WorkspaceMainView[] = ["automations", "anet", "needs-you", "plugin-store"];
    for (let index = 0; index < 50; index += 1) views.push(cycle[index % cycle.length]!);
    expect(walk(views).length).toBeLessThanOrEqual(MAIN_VIEW_HISTORY_LIMIT);
  });
});

describe("the unread mark of a local row (4.3)", () => {
  const meta = (overrides: Partial<ANetOneTaskMeta>): ANetOneTaskMeta =>
    ({
      traceId: "trace",
      taskId: "t-1",
      title: "Fix the flash script",
      workspacePath: "/work/anet-one",
      createdAt: NOW - DAY,
      updatedAt: NOW - HOUR,
      ...overrides,
    }) as ANetOneTaskMeta;
  const stateOf = (task: ANetOneTaskMeta) =>
    deriveTaskState(localTaskStateInputOf(localTaskFactsOf(task))).state;

  it("marks a Failed task unread, with and without a live phase (U1, U6)", () => {
    const failed = meta({ status: "error", unreadAt: NOW - 60 } as Partial<ANetOneTaskMeta>);
    expect(stateOf(failed)).toBe("failed");
    expect(isTaskUnread(failed, stateOf(failed))).toBe(true);
    const live = attachTaskListRowActivity(failed, {
      phase: "error",
      lastActivityAt: NOW - 60,
      hasBackgroundWork: false,
    } as never);
    expect(stateOf(live)).toBe("failed");
    expect(isTaskUnread(live, stateOf(live))).toBe(true);
  });

  it("marks a Done task unread until it is opened", () => {
    const done = meta({ status: "completed", unreadAt: NOW - 60 } as Partial<ANetOneTaskMeta>);
    expect(isTaskUnread(done, stateOf(done))).toBe(true);
    expect(isTaskUnread(meta({ status: "completed" } as Partial<ANetOneTaskMeta>), "done")).toBe(
      false,
    );
  });

  it("never marks a task that needs the owner (U2)", () => {
    expect(isTaskUnread({ unreadAt: NOW }, "needs-you")).toBe(false);
  });
});
