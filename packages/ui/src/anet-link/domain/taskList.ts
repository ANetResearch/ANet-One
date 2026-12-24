import type { ANetInboxAsk, ANetInboxSession, ANetInboxSessionTurn } from "@anet-one/services";
import { askPhaseOf } from "@/anet-link/domain/asks.js";
import { sessionRowKey, type ANetTaskAreaRow } from "@/anet-link/domain/sessions.js";
import { isTaskEnded, taskStatusOf } from "@/anet-link/domain/tasks.js";

/**
 * The Tasks destination (pure functions; specs/anet-inbox-link.md, "Tasks destination"): the list
 * of sessions, tasks and requests grouped as Waiting for you, Working and Recent, the count of the
 * sidebar badge, the row a notification or a deep link selects, and the keyboard movement in the
 * list.
 */

/** A request that waits for the owner and belongs to no listed session or task. */
export interface ANetAskRow {
  readonly kind: "ask";
  readonly key: string;
  readonly ask: ANetInboxAsk;
}

/**
 * A row of the list. `waitingAsk`: the row shows an open request (its own state may lag behind, as
 * the sessions of other computers are read less often than the panel), so it is grouped as waiting.
 */
export type ANetTaskListRow = (ANetTaskAreaRow & { readonly waitingAsk?: boolean }) | ANetAskRow;

export type ANetTaskListGroupId = "waiting" | "working" | "recent";

export const ANET_TASK_LIST_GROUPS: readonly ANetTaskListGroupId[] = [
  "waiting",
  "working",
  "recent",
];

export interface ANetTaskListGroup {
  readonly id: ANetTaskListGroupId;
  readonly rows: readonly ANetTaskListRow[];
}

export function askRowKey(inbox: string, id: string): string {
  return `ask:${inbox}:${id}`;
}

/** A request is open while it waits and has not expired. */
export function isRequestOpen(ask: ANetInboxAsk, nowSeconds: number): boolean {
  return askPhaseOf(ask, nowSeconds) === "open";
}

/** The sidebar badge: requests that wait for the owner, on this computer and the others. */
export function waitingRequestCount(asks: readonly ANetInboxAsk[], nowSeconds: number): number {
  return asks.filter((ask) => isRequestOpen(ask, nowSeconds)).length;
}

/**
 * Whether a request is the Inbox copy of a request of this computer's own ANet One tasks (a
 * permission bridged to the Inbox): a request of this computer's Inbox whose thread is `anet-one` or
 * starts with `anet-one:`. The Host applies the same rule to its notifications; the Needs you count
 * and view drop these copies, so that the request is counted and listed once, as the local one.
 */
export function isOwnInboxAsk(ask: Pick<ANetInboxAsk, "inbox" | "thread">): boolean {
  const thread = ask.thread ?? "";
  return ask.inbox === "" && (thread === "anet-one" || thread.startsWith("anet-one:"));
}

function inboxOfRow(row: ANetTaskAreaRow): string {
  return row.computer?.aid ?? "";
}

/** Whether a row shows a request: its session lists it as waiting, or it belongs to its task. */
export function rowClaims(row: ANetTaskAreaRow, ask: ANetInboxAsk): boolean {
  if (inboxOfRow(row) !== ask.inbox) return false;
  if (row.kind === "task") {
    return row.task.id === ask.taskId || row.task.waiting.includes(ask.id);
  }
  if (row.session.waiting.includes(ask.id)) return true;
  if (ask.taskId === null) return false;
  return row.session.task === ask.taskId || row.tasks.some((task) => task.id === ask.taskId);
}

/**
 * The rows of the list: sessions and tasks as the Tasks destination groups them, and each open request
 * that no row shows, so that everything that waits for the owner is in one place.
 */
export function taskListRowsOf(input: {
  readonly rows: readonly ANetTaskAreaRow[];
  readonly asks: readonly ANetInboxAsk[];
  readonly nowSeconds: number;
}): ANetTaskListRow[] {
  const open = input.asks.filter((ask) => isRequestOpen(ask, input.nowSeconds));
  const unclaimed = open
    .filter((ask) => !input.rows.some((row) => rowClaims(row, ask)))
    .sort((a, b) => b.received - a.received)
    .map((ask): ANetAskRow => ({ kind: "ask", key: askRowKey(ask.inbox, ask.id), ask }));
  const rows = input.rows.map(
    (row): ANetTaskListRow =>
      open.some((ask) => rowClaims(row, ask)) ? { ...row, waitingAsk: true } : row,
  );
  return [...unclaimed, ...rows];
}

/** The group of a row: what waits for the owner, what runs, and what has ended or is idle. */
export function rowGroupOf(row: ANetTaskListRow): ANetTaskListGroupId {
  switch (row.kind) {
    case "ask":
      return "waiting";
    case "task": {
      if (row.waitingAsk) return "waiting";
      const status = taskStatusOf(row.task);
      if (status === "waiting") return "waiting";
      return isTaskEnded(row.task) ? "recent" : "working";
    }
    case "session":
      if (row.waitingAsk || row.session.state === "waiting") return "waiting";
      return row.session.state === "working" ? "working" : "recent";
  }
}

export function rowUpdatedOf(row: ANetTaskListRow): number {
  switch (row.kind) {
    case "ask":
      return row.ask.received;
    case "task":
      return row.task.updated;
    case "session":
      return row.session.updated;
  }
}

/** The groups in order, each newest first; empty groups are left out. */
export function taskListGroupsOf(rows: readonly ANetTaskListRow[]): ANetTaskListGroup[] {
  return ANET_TASK_LIST_GROUPS.map((id) => ({
    id,
    rows: rows
      .filter((row) => rowGroupOf(row) === id)
      .sort((a, b) => rowUpdatedOf(b) - rowUpdatedOf(a) || a.key.localeCompare(b.key)),
  })).filter((group) => group.rows.length > 0);
}

/** The rows in the order they are shown (for the keyboard). */
export function orderedRowsOf(groups: readonly ANetTaskListGroup[]): ANetTaskListRow[] {
  return groups.flatMap((group) => group.rows);
}

/** The row above or below the focused one; the first or last when none is focused. */
export function adjacentRowKey(
  keys: readonly string[],
  current: string | null,
  direction: "up" | "down" | "first" | "last",
): string | null {
  if (keys.length === 0) return null;
  if (direction === "first") return keys[0]!;
  if (direction === "last") return keys.at(-1)!;
  const index = current === null ? -1 : keys.indexOf(current);
  if (index < 0) return direction === "down" ? keys[0]! : keys.at(-1)!;
  const next = direction === "down" ? Math.min(keys.length - 1, index + 1) : Math.max(0, index - 1);
  return keys[next]!;
}

/** A request to bring forward (a notification's click). */
export interface ANetRequestTarget {
  readonly id: string;
  /** "" for this computer's Inbox, else the other computer's AID. */
  readonly inbox: string;
  readonly taskId: string | null;
}

/** The row that shows a request: its session, its task, or the request itself. */
export function rowForRequest(
  rows: readonly ANetTaskListRow[],
  target: ANetRequestTarget,
): ANetTaskListRow | null {
  const ask = { id: target.id, inbox: target.inbox, taskId: target.taskId } as ANetInboxAsk;
  return (
    rows.find(
      (row) => row.kind === "ask" && row.ask.inbox === target.inbox && row.ask.id === target.id,
    ) ??
    rows.find((row) => row.kind !== "ask" && rowClaims(row, ask)) ??
    null
  );
}

/** A session or task to open (a deep link). */
export interface ANetTasksTargetRef {
  /** null for this computer; else the other computer's AID. */
  readonly computer: string | null;
  readonly session?: string;
  readonly task?: string;
}

/** The row of a deep link's session or task. */
export function rowForTarget(
  rows: readonly ANetTaskListRow[],
  target: ANetTasksTargetRef,
): ANetTaskListRow | null {
  if (target.session) {
    const key = sessionRowKey(target.computer, target.session);
    const found = rows.find((row) => row.kind === "session" && row.key === key);
    if (found) return found;
  }
  if (target.task) {
    const inbox = target.computer ?? "";
    return (
      rows.find(
        (row) =>
          row.kind !== "ask" &&
          inboxOfRow(row) === inbox &&
          (row.kind === "task"
            ? row.task.id === target.task
            : row.session.task === target.task ||
              row.tasks.some((task) => task.id === target.task)),
      ) ?? null
    );
  }
  return null;
}

/**
 * The open requests of a session, shown at the top of its view: those the session lists as
 * waiting, and those of its turns.
 */
export function sessionOpenAsksOf(input: {
  readonly asks: readonly ANetInboxAsk[];
  /** "" for this computer, else the other computer's AID. */
  readonly inbox: string;
  readonly session: Pick<ANetInboxSession, "waiting" | "task"> | null;
  readonly turns: readonly Pick<ANetInboxSessionTurn, "task" | "waiting">[];
  readonly nowSeconds: number;
}): ANetInboxAsk[] {
  const tasks = new Set(input.turns.map((turn) => turn.task));
  if (input.session?.task) tasks.add(input.session.task);
  const waiting = new Set([
    ...(input.session?.waiting ?? []),
    ...input.turns.flatMap((turn) => turn.waiting),
  ]);
  return input.asks.filter(
    (ask) =>
      ask.inbox === input.inbox &&
      isRequestOpen(ask, input.nowSeconds) &&
      (waiting.has(ask.id) || (ask.taskId !== null && tasks.has(ask.taskId))),
  );
}
