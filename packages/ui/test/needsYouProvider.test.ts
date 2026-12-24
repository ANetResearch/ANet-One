// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ANetInboxAsk } from "@anet-one/services";
import type { ANetOneTaskMeta, IPlatformService } from "@anet-one/shared";
import { PlatformProvider } from "@/hooks/usePlatform.js";
import { StoreContext } from "@/store/StoreProvider.js";
import type { ANetOneStore } from "@/store/index.js";
import { attachTaskListRowActivity } from "@/v4/taskListRowActivity.js";
import {
  NeedsYouProvider,
  needsYouBadgeText,
  needsYouStateOf,
  useNeedsYou,
  type NeedsYouLocalSource,
  type NeedsYouState,
} from "@/task-list/index.js";

/**
 * The one Needs you count (ia-spec 2.4.3): the local requests from the summaries of the sessions
 * index (or one per pending interaction without them), archived tasks left out, Inbox copies of
 * local requests left out, "99+" above 99, and the same number sent to the Dock badge.
 */

const NOW = 1_796_800_300;

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function meta(overrides: Partial<ANetOneTaskMeta> & { taskId: string }): ANetOneTaskMeta {
  return {
    traceId: "trace",
    title: `Task ${overrides.taskId}`,
    workspacePath: "/work/anet-one",
    createdAt: (NOW - 3_600) * 1000,
    updatedAt: (NOW - 60) * 1000,
    ...overrides,
  } as ANetOneTaskMeta;
}

function withSummary(task: ANetOneTaskMeta, permissionCount: number, userInputCount: number) {
  return attachTaskListRowActivity(task, {
    phase: "running",
    lastActivityAt: task.updatedAt,
    hasBackgroundWork: false,
    pendingInteractions: { permissionCount, userInputCount } as never,
  });
}

function source(
  task: NeedsYouLocalSource["task"],
  project: string | null = "anet-one",
): NeedsYouLocalSource {
  return { task, project };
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

const stateOf = (local: readonly NeedsYouLocalSource[], asks: readonly ANetInboxAsk[] = []) =>
  needsYouStateOf({ local, asks, rows: [], nowSeconds: NOW });

describe("the Needs you count", () => {
  it("counts the summaries of the sessions index", () => {
    const state = stateOf([source(withSummary(meta({ taskId: "t-1" }), 2, 1))]);
    expect(state).toMatchObject({ count: 3, localCount: 3, inboxCount: 0 });
    expect(state.rows).toEqual([expect.objectContaining({ type: "local", count: 3 })]);
  });

  it("counts one request per pending interaction without summaries", () => {
    const task = meta({
      taskId: "t-2",
      pendingInteraction: { kind: "userInput", toolName: "AskUserQuestion" } as never,
    });
    const state = stateOf([source(task)]);
    expect(state.count).toBe(1);
    expect(state.rows[0]).toMatchObject({ kind: "question", project: "anet-one" });
  });

  it("names a plan approval as a plan", () => {
    const task = meta({
      taskId: "t-plan",
      pendingInteraction: { kind: "permission", toolName: "ExitPlanMode" } as never,
    });
    expect(stateOf([source(task)]).rows[0]).toMatchObject({ kind: "plan" });
  });

  it("leaves out archived tasks", () => {
    const archived = { ...withSummary(meta({ taskId: "t-3" }), 1, 0), archived: true };
    expect(stateOf([source(archived)]).count).toBe(0);
  });

  it("counts a task listed twice once", () => {
    const task = withSummary(meta({ taskId: "t-4" }), 1, 0);
    expect(stateOf([source(task), source(task)]).count).toBe(1);
  });

  it("leaves out the Inbox copies of local requests and counts the others", () => {
    const own = ask({ id: "a-own", thread: "anet-one:t-1" });
    const other = ask({ id: "a-other" });
    const state = stateOf([source(withSummary(meta({ taskId: "t-1" }), 1, 0))], [own, other]);
    expect(state).toMatchObject({ count: 2, localCount: 1, inboxCount: 1 });
    expect(state.rows.map((row) => row.type).sort()).toEqual(["ask", "local"]);
  });

  it('shows "99+" above 99 and no badge at 0', () => {
    expect(needsYouBadgeText(0)).toBeNull();
    expect(needsYouBadgeText(7)).toBe("7");
    expect(needsYouBadgeText(99)).toBe("99");
    expect(needsYouBadgeText(100)).toBe("99+");
    const many = Array.from({ length: 100 }, (_, index) =>
      source(withSummary(meta({ taskId: `t-${index}` }), 1, 0)),
    );
    expect(needsYouBadgeText(stateOf(many).count)).toBe("99+");
  });

  it("shows the local requests without an Inbox", () => {
    const state = needsYouStateOf({
      local: [source(withSummary(meta({ taskId: "t-5" }), 1, 0), null)],
      asks: [],
      rows: [],
      nowSeconds: NOW,
    });
    expect(state.count).toBe(1);
    expect(state.rows[0]).toMatchObject({ type: "local", project: null });
  });
});

describe("the provider", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
  });

  it("sends the Needs you count to the Dock badge and to its consumers", async () => {
    const syncWindowUnreadCount = vi.fn();
    const platform = { syncWindowUnreadCount } as unknown as IPlatformService;
    let seen: NeedsYouState | null = null;
    function Probe() {
      seen = useNeedsYou();
      return null;
    }
    const render = (local: readonly NeedsYouLocalSource[]) =>
      createElement(PlatformProvider, {
        platform,
        children: createElement(NeedsYouProvider, { local, children: createElement(Probe) }),
      });
    const first = [source(withSummary(meta({ taskId: "t-1" }), 2, 0))];
    await act(async () => root.render(render(first)));
    // The menu count, then the badge count.
    expect(syncWindowUnreadCount).toHaveBeenLastCalledWith(2, 2);
    expect(seen!.count).toBe(2);
    await act(async () => root.render(render([])));
    expect(syncWindowUnreadCount).toHaveBeenLastCalledWith(0, 0);
    expect(seen!.count).toBe(0);
  });

  it("keeps the menu count with Show notifications off and gates only the badge", async () => {
    const syncWindowUnreadCount = vi.fn();
    const platform = { syncWindowUnreadCount } as unknown as IPlatformService;
    // The store holds Settings > General > Show notifications = off.
    const store = {
      subscribe: () => () => {},
      getState: () => ({ notificationEnabled: false }),
    } as unknown as ANetOneStore;
    const first = [source(withSummary(meta({ taskId: "t-1" }), 2, 0))];
    await act(async () =>
      root.render(
        createElement(StoreContext.Provider, {
          value: store,
          children: createElement(PlatformProvider, {
            platform,
            children: createElement(NeedsYouProvider, { local: first, children: null }),
          }),
        }),
      ),
    );
    expect(syncWindowUnreadCount).toHaveBeenLastCalledWith(2, 0);
  });
});
