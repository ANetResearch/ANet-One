// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ANetInboxAsk } from "@anet-one/services";
import {
  clearANetPageFocus,
  clearANetTasksTarget,
  getANetPageFocus,
  requestANetRequestOpen,
  requestANetTasksOpen,
} from "@/anet-link/app/anetPageNavigation.js";
import { useTasksOpenRouting } from "@/app-shell/useTasksOpenRouting.js";
import {
  MainViewHistoryStore,
  mainViewBackOf,
  useMainViewBack,
} from "@/app-shell/mainViewHistory.js";
import type { WorkspaceMainView } from "@/app-shell/types.js";
import { tasksOpenDestinationOf, type NeedsYouRow } from "@/task-list/index.js";

/**
 * Where requests to open the tasks lead (ia-spec 2.4.1, 5.1), and the back history when the Shell
 * leaves a view on its own (2.1): a notification's request that no task claims opens Needs you with
 * that request selected, one a task claims opens the task, a named task opens its detail, and a
 * redirect is not a step of the back history. Back keeps one identity across renders.
 */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const SERVER = `bafy${"s".repeat(55)}`;

function claimedRow(id: string, subtask: string | null = null): NeedsYouRow {
  return {
    type: "task",
    key: subtask ? `row:k>${subtask}` : "row:k",
    rowKey: "k",
    title: "Draft the Q1 report",
    project: null,
    computerRef: { aid: SERVER, name: "Mac mini", peer: false },
    subtask,
    kind: "approval",
    count: 1,
    asks: [{ id, inbox: SERVER } as ANetInboxAsk],
    at: 0,
    target: { computer: SERVER, session: "s-1" },
  };
}

describe("tasksOpenDestinationOf", () => {
  it("opens a named task's detail, and Needs you when nothing is named", () => {
    expect(
      tasksOpenDestinationOf({ hasTarget: true, focus: null, rows: [], hasService: true }),
    ).toEqual({ view: "anet-tasks" });
    expect(
      tasksOpenDestinationOf({ hasTarget: false, focus: null, rows: [], hasService: true }),
    ).toEqual({ view: "needs-you", highlight: null, consumedFocus: false });
  });

  it("opens Needs you on the card of a request no task claims", () => {
    const focus = { id: "a-free", inbox: SERVER, taskId: null };
    expect(tasksOpenDestinationOf({ hasTarget: false, focus, rows: [], hasService: true })).toEqual(
      { view: "needs-you", highlight: `ask:${SERVER}:a-free`, consumedFocus: true },
    );
  });

  it("opens the task of a request a task claims, or of a failed task", () => {
    const claimed = { id: "a-1", inbox: SERVER, taskId: null };
    expect(
      tasksOpenDestinationOf({
        hasTarget: false,
        focus: claimed,
        rows: [claimedRow("a-1")],
        hasService: true,
      }),
    ).toEqual({ view: "anet-tasks" });
    const failed = { id: "m-result", inbox: SERVER, taskId: "t-9" };
    expect(
      tasksOpenDestinationOf({ hasTarget: false, focus: failed, rows: [], hasService: true }),
    ).toEqual({ view: "anet-tasks" });
  });

  it("answers a subtask's request in Needs you, under its parent", () => {
    const focus = { id: "a-sub", inbox: SERVER, taskId: "t-child" };
    expect(
      tasksOpenDestinationOf({
        hasTarget: false,
        focus,
        rows: [claimedRow("a-sub", "Check the figures")],
        hasService: true,
      }),
    ).toEqual({ view: "needs-you", highlight: `ask:${SERVER}:a-sub`, consumedFocus: true });
  });

  it("opens Needs you for everything without the Inbox service", () => {
    expect(
      tasksOpenDestinationOf({ hasTarget: true, focus: null, rows: [], hasService: false }).view,
    ).toBe("needs-you");
  });
});

describe("in the window", () => {
  let host: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
    clearANetPageFocus();
    clearANetTasksTarget();
  });

  it("routes requestANetRequestOpen and requestANetTasksOpen through the Shell's hook", async () => {
    const onOpenTaskDetail = vi.fn();
    const onOpenNeedsYou = vi.fn();
    function Probe({ rows }: { rows: readonly NeedsYouRow[] }) {
      useTasksOpenRouting({ rows, hasService: true, onOpenTaskDetail, onOpenNeedsYou });
      return null;
    }
    await act(async () => root.render(createElement(Probe, { rows: [claimedRow("a-1")] })));

    // A notification of a request no task claims: Needs you with the card selected.
    await act(async () => requestANetRequestOpen({ id: "a-free", inbox: SERVER, taskId: null }));
    expect(onOpenNeedsYou).toHaveBeenLastCalledWith(`ask:${SERVER}:a-free`);
    expect(onOpenTaskDetail).not.toHaveBeenCalled();
    // Needs you took the focus over: it cannot later select a row of the task detail.
    expect(getANetPageFocus()).toBeNull();

    // A notification of a request a task claims: that task, with the focus left for its detail.
    await act(async () => requestANetRequestOpen({ id: "a-1", inbox: SERVER, taskId: null }));
    expect(onOpenTaskDetail).toHaveBeenCalledTimes(1);
    expect(getANetPageFocus()).toMatchObject({ id: "a-1" });
    clearANetPageFocus();

    // A row of another computer: its detail. Nothing named: Needs you.
    await act(async () => requestANetTasksOpen({ computer: SERVER, session: "s-1" }));
    expect(onOpenTaskDetail).toHaveBeenCalledTimes(2);
    clearANetTasksTarget();
    await act(async () => requestANetTasksOpen());
    expect(onOpenNeedsYou).toHaveBeenLastCalledWith(null);
    expect(onOpenNeedsYou).toHaveBeenCalledTimes(2);
  });

  it("does not record a redirect, so that Back is never trapped", async () => {
    const store = new MainViewHistoryStore();
    let view: WorkspaceMainView = "chat";
    let api: ReturnType<typeof useMainViewBack> | null = null;
    const backs = new Set<() => void>();
    function Probe() {
      api = useMainViewBack({
        view,
        activeTaskId: "t-1",
        canTaskBack: false,
        onTaskBack: () => {},
        onViewChange: (next) => {
          view = next;
        },
        store,
      });
      backs.add(api.back);
      return null;
    }
    const rerender = () => act(async () => root.render(createElement(Probe)));
    await rerender();
    // The owner opens the task detail of another computer; it cannot be shown and is left.
    view = "automations";
    await rerender();
    view = "anet-tasks";
    await rerender();
    await act(async () => api!.redirect("chat"));
    await rerender();
    expect(store.snapshot()).toEqual(["chat", "automations"]);
    // Back goes to Automations, then to the chat, and the history is empty.
    await act(async () => api!.back());
    await rerender();
    expect(view).toBe("automations");
    await act(async () => api!.back());
    await rerender();
    expect(view).toBe("chat");
    expect(store.snapshot()).toEqual([]);
    // The same back function across every render (the memoised sidebar keeps its props).
    expect(backs.size).toBe(1);
  });

  it("a redirect to the view before returns there as Back would", () => {
    const store = new MainViewHistoryStore();
    store.observe("chat", null, 0);
    store.observe("anet-tasks", null, 1_000);
    expect(store.snapshot()).toEqual(["chat"]);
    store.markRedirect("chat");
    store.observe("chat", null, 1_001);
    expect(store.snapshot()).toEqual([]);
    expect(mainViewBackOf({ view: "chat", history: store.snapshot(), canTaskBack: false })).toBe(
      null,
    );
  });
});
