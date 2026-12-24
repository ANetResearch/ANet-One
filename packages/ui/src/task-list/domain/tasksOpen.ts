import type { NeedsYouRow } from "@/task-list/domain/merge.js";

/** A request or task brought forward by a notification's click (anet-link's ANetPageFocus). */
export interface TasksOpenFocus {
  readonly id: string;
  /** "" for this computer's Inbox, else the upstream Inbox's AID. */
  readonly inbox: string;
  readonly taskId: string | null;
}

/** Where a request to open the tasks (requestANetTasksOpen, requestANetRequestOpen) leads. */
export type TasksOpenDestination =
  | { readonly view: "anet-tasks" }
  | {
      readonly view: "needs-you";
      /** The card to scroll into view and outline; null to open the view only. */
      readonly highlight: string | null;
      /** The focus was taken over by Needs you and is no longer pending. */
      readonly consumedFocus: boolean;
    };

/** The key of the Needs you card of an Inbox request (needsYouCardsOf). */
export function needsYouAskKey(inbox: string, id: string): string {
  return `ask:${inbox}:${id}`;
}

/**
 * Where a request to open the tasks leads (2.4.1, 5.1):
 *
 * - a task named by a link or a row of another computer opens its detail (view anet-tasks);
 * - a notification's request or failed task that belongs to a task of the list opens that task's
 *   detail, where the request is shown with its task;
 * - any other request (one no task claims, or a subtask's request listed under its parent) opens
 *   Needs you with that request's card selected;
 * - nothing named opens Needs you.
 *
 * Without the Inbox service there is no task detail; everything opens Needs you.
 */
export function tasksOpenDestinationOf(input: {
  readonly hasTarget: boolean;
  readonly focus: TasksOpenFocus | null;
  readonly rows: readonly NeedsYouRow[];
  readonly hasService: boolean;
}): TasksOpenDestination {
  if (input.hasService && input.hasTarget) return { view: "anet-tasks" };
  const focus = input.focus;
  if (!focus) return { view: "needs-you", highlight: null, consumedFocus: false };
  const claim = input.rows.find(
    (row): row is Extract<NeedsYouRow, { type: "task" }> =>
      row.type === "task" &&
      row.asks.some((ask) => ask.inbox === focus.inbox && ask.id === focus.id),
  );
  // A subtask's request is answered under its parent in Needs you (M6), not in the subtask's detail.
  const ownTask = claim ? claim.subtask === null : focus.taskId !== null;
  if (input.hasService && ownTask) return { view: "anet-tasks" };
  return {
    view: "needs-you",
    highlight: needsYouAskKey(focus.inbox, focus.id),
    consumedFocus: true,
  };
}
