import type {
  ANetInboxAsk,
  ANetInboxComputerRef,
  ANetInboxSession,
  ANetInboxTask,
} from "@anet-one/services";
import {
  isRequestOpen,
  rowClaims,
  sessionRowKey,
  type ANetTaskAreaRow,
} from "@/anet-link/sources.js";
import type { TaskOutcome, TaskState, TaskStateView } from "@/task-list/contract.js";
import { isOwnInboxRequest } from "@/task-list/domain/needsYou.js";
import { deriveTaskState } from "@/task-list/domain/taskStates.js";
import type { RequestKind } from "@/task-list/domain/localTasks.js";
import { stepOfText } from "@/task-list/domain/sidebarView.js";

/**
 * The merge rules of the one task list (2.4.4), as pure functions over the Inbox sources:
 *
 * - M1 An Inbox task of this computer whose app is `anet-one`, or that carries a session reference
 *   to a local conversation, is not a row: the local task is the row.
 * - M2 An Inbox task with a session key is a turn of that session's row (taskAreaRowsOf of
 *   anet-link builds these session rows).
 * - M3 A request that no row claims is listed only in Needs you.
 * - M4 A permission bridged from a local task to the Inbox is one request, the local one: the
 *   Inbox copy is dropped from the count and from Needs you.
 * - M6 Child sessions (with contract 1.3, every session with a parent) are never rows. Their
 *   requests are listed under the parent ("{parent title} › {subtask title}"): a request belongs to
 *   a parent when the parent's `children.asks` names it, or when a child session whose `parent` is
 *   the parent's key claims it.
 */

/** The app name of the tasks ANet One reports to the Inbox (svc:anet-inbox/taskMapping.ts). */
export const ANET_ONE_TASK_APP = "anet-one";

/** The subtask counts of a session, when its computer reports subtasks (contract 1.3). */
export interface SubtaskCounts {
  readonly working: number;
  readonly waiting: number;
  readonly done: number;
  readonly failed: number;
  /** The open requests of the subtasks, by request id (contract 1.3 `children.asks`). */
  readonly askIds: readonly string[];
}

type SessionWithSubtasks = Extract<ANetTaskAreaRow, { kind: "session" }>["session"] & {
  readonly parent?: string | null;
  readonly children?: SubtaskCounts | null;
};

/** A row of another computer (or of an Inbox agent of this computer) in the task list. */
export interface RemoteTaskEntry {
  readonly key: string;
  /** "this" for an Inbox agent of this computer, else the computer's agent id. */
  readonly computer: string;
  readonly computerRef: ANetInboxComputerRef | null;
  readonly title: string;
  /** The project (directory label); null when the source names none. */
  readonly project: string | null;
  readonly state: TaskState;
  readonly canContinue: boolean;
  /** Open requests the row claims (M3: unclaimed ones are not here). */
  readonly openRequests: number;
  /** Working subtasks; null when the computer does not report subtasks (gate of 0.2). */
  readonly subtasksWorking: number | null;
  readonly step: { readonly i: number; readonly n: number } | null;
  /** Milliseconds. */
  readonly updatedAt: number;
  readonly pinned: false;
  /** What opening the row selects in the task view of another computer. */
  readonly target: {
    readonly computer: string | null;
    readonly session?: string;
    readonly task?: string;
  };
}

/** M1: an Inbox task of this computer that is the copy of a local ANet One task. */
export function isLocalTaskCopy(
  task: Pick<ANetInboxTask, "app" | "session">,
  computer: ANetInboxComputerRef | null,
): boolean {
  return computer === null && (task.app === ANET_ONE_TASK_APP || task.session !== null);
}

/** The subtask counts of a session; null when its computer does not report subtasks. */
export function subtaskCountsOf(row: ANetTaskAreaRow): SubtaskCounts | null {
  if (row.kind !== "session") return null;
  return (row.session as SessionWithSubtasks).children ?? null;
}

/** M6: a child session is never a row. */
export function isChildSession(row: ANetTaskAreaRow): boolean {
  if (row.kind !== "session") return false;
  const session = row.session as SessionWithSubtasks;
  return typeof session.parent === "string" && session.parent !== "";
}

/** Whether an area row is a row of the task list (M1, M6). */
export function isListedRow(row: ANetTaskAreaRow): boolean {
  if (isChildSession(row)) return false;
  if (row.kind === "task") return !isLocalTaskCopy(row.task, row.computer);
  // A session ANet One published of its own conversation (the transcript copy) is the local task.
  if (row.computer === null && row.session.app === ANET_ONE_TASK_APP) return false;
  return !(
    row.derived &&
    row.computer === null &&
    row.tasks.some((task) => isLocalTaskCopy(task, null))
  );
}

/** The Inbox requests the Needs you count and view use: open, unexpired, not own copies (M4). */
export function openInboxRequestsOf(
  asks: readonly ANetInboxAsk[],
  nowSeconds: number,
): ANetInboxAsk[] {
  return asks.filter((ask) => isRequestOpen(ask, nowSeconds) && !isOwnInboxRequest(ask));
}

/** Where an open request is listed: the row that claims it, and the subtask it came from. */
export interface RequestClaim {
  readonly row: ANetTaskAreaRow;
  /** The subtask's title when the request is a subtask's (M6); null when the row's own. */
  readonly subtask: string | null;
}

/**
 * The claims of the open requests over all area rows: a listed row that claims a request directly,
 * else the listed parent of the child session that claims it, else the listed parent whose
 * `children.asks` names it (M6). A request no listed row claims is absent (M3).
 */
export function requestClaimsOf(
  rows: readonly ANetTaskAreaRow[],
  asks: readonly ANetInboxAsk[],
): Map<ANetInboxAsk, RequestClaim> {
  const listed = rows.filter(isListedRow);
  const listedByKey = new Map(listed.map((row) => [row.key, row]));
  const children = rows.filter(isChildSession);
  const claims = new Map<ANetInboxAsk, RequestClaim>();
  for (const ask of asks) {
    const own = listed.find((row) => rowClaims(row, ask));
    if (own) {
      claims.set(ask, { row: own, subtask: null });
      continue;
    }
    const child = children.find((row) => rowClaims(row, ask));
    if (child && child.kind === "session") {
      const parentKey = (child.session as SessionWithSubtasks).parent ?? "";
      const parent = listedByKey.get(sessionRowKey(child.computer?.aid ?? null, parentKey));
      if (parent) {
        claims.set(ask, { row: parent, subtask: child.session.title });
        continue;
      }
    }
    const named = listed.find(
      (row) =>
        (row.computer?.aid ?? "") === ask.inbox &&
        (subtaskCountsOf(row)?.askIds.includes(ask.id) ?? false),
    );
    if (named) claims.set(ask, { row: named, subtask: ask.agent ?? ask.inboxName });
  }
  return claims;
}

function remoteStateOf(
  row: ANetTaskAreaRow,
  openRequests: number,
  subtasks: SubtaskCounts | null,
): TaskStateView {
  if (row.kind === "task") {
    const task = row.task;
    const ended = task.state === "done" || task.state === "failed" || task.state === "cancelled";
    return deriveTaskState({
      openRequests: openRequests > 0 || task.waiting.length > 0 ? 1 : 0,
      running: !ended,
      outcome:
        task.state === "failed"
          ? "error"
          : task.state === "cancelled"
            ? "stopped"
            : ended
              ? "ok"
              : null,
      canContinue: false,
    });
  }
  return remoteSessionStateOf({
    session: row.session,
    openRequests,
    subtasks,
    lastTurnState: lastTurnStateOf(row),
  });
}

/** The state of a session's latest turn among the turns the task lists carry; null when absent. */
function lastTurnStateOf(row: Extract<ANetTaskAreaRow, { kind: "session" }>): string | null {
  const latest =
    (row.session.task ? row.tasks.find((task) => task.id === row.session.task) : undefined) ??
    row.tasks.at(-1);
  return latest?.state ?? null;
}

/** The outcome of an Inbox turn by its state (4.2): failed is an error, cancelled a stop. */
function turnOutcomeOf(state: string | null): TaskOutcome {
  if (state === "failed") return "error";
  if (state === "cancelled") return "stopped";
  return "ok";
}

/**
 * The state of an Inbox session (4.2, "Inbox session"): Needs you while it waits or a request it
 * claims is open; Working while it works or a subtask works; once idle or ended, Failed when its
 * latest turn failed or was cancelled, with *Can continue* when the session allows resume from this
 * computer; Done otherwise (also when the latest turn is not known).
 */
export function remoteSessionStateOf(input: {
  readonly session: Pick<ANetInboxSession, "state" | "resumable">;
  readonly openRequests: number;
  readonly subtasks: SubtaskCounts | null;
  /** The state of the session's latest turn (an Inbox task state); null when not known. */
  readonly lastTurnState: string | null;
}): TaskStateView {
  const { session, subtasks } = input;
  const settled = session.state === "ended" || session.state === "idle";
  const outcome = settled ? turnOutcomeOf(input.lastTurnState) : null;
  return deriveTaskState({
    openRequests:
      input.openRequests > 0 || session.state === "waiting" || (subtasks?.askIds.length ?? 0) > 0
        ? 1
        : 0,
    running: session.state === "working" || (subtasks?.working ?? 0) > 0,
    outcome,
    canContinue: (outcome === "error" || outcome === "stopped") && session.resumable === true,
  });
}

function stepOfRow(row: ANetTaskAreaRow): { i: number; n: number } | null {
  if (row.kind === "session") return stepOfText(row.session.last?.step);
  const progress = row.task.progress;
  if (progress && progress.n !== null && progress.of !== null && progress.of > 0) {
    return { i: progress.n, n: progress.of };
  }
  return null;
}

/** The entries of the task list from the Inbox sources (M1, M2, M6), with their states. */
export function remoteTaskEntriesOf(input: {
  readonly rows: readonly ANetTaskAreaRow[];
  readonly asks: readonly ANetInboxAsk[];
  readonly nowSeconds: number;
}): RemoteTaskEntry[] {
  const open = openInboxRequestsOf(input.asks, input.nowSeconds);
  const claims = requestClaimsOf(input.rows, open);
  return input.rows.filter(isListedRow).map((row): RemoteTaskEntry => {
    // The row's own requests and those of its subtasks (M6), as Needs you lists them.
    const claimed = open.filter((ask) => claims.get(ask)?.row === row).length;
    const subtasks = subtaskCountsOf(row);
    const view = remoteStateOf(row, claimed, subtasks);
    const computer = row.computer?.aid ?? "this";
    if (row.kind === "task") {
      return {
        key: row.key,
        computer,
        computerRef: row.computer,
        title: row.task.title,
        project: projectOfThread(row.task.thread),
        state: view.state,
        canContinue: view.canContinue,
        openRequests: claimed,
        subtasksWorking: null,
        step: stepOfRow(row),
        updatedAt: row.task.updated * 1000,
        pinned: false,
        target: { computer: row.computer?.aid ?? null, task: row.task.id },
      };
    }
    return {
      key: row.key,
      computer,
      computerRef: row.computer,
      title: row.session.title,
      project: row.session.label ?? projectOfThread(row.session.thread),
      state: view.state,
      canContinue: view.canContinue,
      openRequests: claimed,
      subtasksWorking: subtasks ? subtasks.working : null,
      step: stepOfRow(row),
      updatedAt: row.session.updated * 1000,
      pinned: false,
      target: { computer: row.computer?.aid ?? null, session: row.session.id },
    };
  });
}

function projectOfThread(thread: string): string | null {
  const at = thread.indexOf(":");
  const label = (at >= 0 ? thread.slice(at + 1) : thread).trim();
  return label || null;
}

/** The kind of an Inbox request: a plan, an approval, or a question. */
export function askKindOf(ask: Pick<ANetInboxAsk, "type" | "form">): RequestKind {
  if (ask.form === "plan") return "plan";
  if (ask.type === "approval" && (ask.form === null || ask.form === "confirm")) return "approval";
  return "question";
}

// ---------------------------------------------------------------- Needs you rows

/** One local task with open requests, as the Needs you rows read it. */
export interface LocalNeedsYouTask {
  readonly key: string;
  readonly title: string;
  readonly project: string | null;
  readonly kind: RequestKind;
  readonly count: number;
  /** The tool of the first request (approvals), when known. */
  readonly toolName: string | null;
  /** Milliseconds; the last activity stands for the age of the request. */
  readonly at: number;
}

/** A row of Needs you: a task with open requests, or one request that no task claims (M3). */
export type NeedsYouRow =
  | {
      readonly type: "local";
      readonly key: string;
      readonly title: string;
      readonly project: string | null;
      readonly kind: RequestKind;
      readonly count: number;
      readonly toolName: string | null;
      readonly at: number;
    }
  | {
      readonly type: "task";
      readonly key: string;
      /** The key of the task's row in the list (RemoteTaskEntry.key). */
      readonly rowKey: string;
      readonly title: string;
      readonly project: string | null;
      readonly computerRef: ANetInboxComputerRef | null;
      /** The subtask the requests come from (M6: listed under the parent); null for the task's own. */
      readonly subtask: string | null;
      readonly kind: RequestKind;
      readonly count: number;
      /** The requests of the row, oldest first. */
      readonly asks: readonly ANetInboxAsk[];
      readonly at: number;
      readonly target: RemoteTaskEntry["target"];
    }
  | {
      readonly type: "ask";
      readonly key: string;
      /** The agent's name, or the name of its Inbox. */
      readonly title: string;
      readonly kind: RequestKind;
      readonly count: 1;
      readonly ask: ANetInboxAsk;
      readonly at: number;
    };

/**
 * The rows of Needs you, oldest request first: one per local task with open requests, one per task
 * of an Inbox source with open requests (titled after the task), and one per request that no task
 * claims (M3). Inbox copies of local requests are dropped (M4); a subtask's requests are listed
 * under its parent, one row per parent and subtask (M6, requestClaimsOf).
 */
export function needsYouRowsOf(input: {
  readonly local: readonly LocalNeedsYouTask[];
  readonly asks: readonly ANetInboxAsk[];
  readonly rows: readonly ANetTaskAreaRow[];
  readonly nowSeconds: number;
}): NeedsYouRow[] {
  const result: NeedsYouRow[] = input.local
    .filter((task) => task.count > 0)
    .map((task) => ({ type: "local", ...task }));
  const open = openInboxRequestsOf(input.asks, input.nowSeconds);
  const claims = requestClaimsOf(input.rows, open);
  const byRow = new Map<
    string,
    { row: ANetTaskAreaRow; subtask: string | null; asks: ANetInboxAsk[] }
  >();
  for (const ask of open) {
    const claim = claims.get(ask);
    if (!claim) {
      result.push({
        type: "ask",
        key: `ask:${ask.inbox}:${ask.id}`,
        title: ask.agent ?? ask.inboxName,
        kind: askKindOf(ask),
        count: 1,
        ask,
        at: ask.received * 1000,
      });
      continue;
    }
    const { row, subtask } = claim;
    const groupKey = subtask === null ? `row:${row.key}` : `row:${row.key}>${subtask}`;
    const group = byRow.get(groupKey) ?? { row, subtask, asks: [] };
    group.asks.push(ask);
    byRow.set(groupKey, group);
  }
  for (const [groupKey, { row, subtask, asks }] of byRow) {
    const sorted = [...asks].sort((a, b) => a.received - b.received || a.id.localeCompare(b.id));
    const oldest = sorted[0]!;
    result.push({
      type: "task",
      key: groupKey,
      rowKey: row.key,
      title: row.kind === "task" ? row.task.title : row.session.title,
      project:
        row.kind === "task"
          ? projectOfThread(row.task.thread)
          : (row.session.label ?? projectOfThread(row.session.thread)),
      computerRef: row.computer,
      subtask,
      kind: askKindOf(oldest),
      count: sorted.length,
      asks: sorted,
      at: oldest.received * 1000,
      target:
        row.kind === "task"
          ? { computer: row.computer?.aid ?? null, task: row.task.id }
          : { computer: row.computer?.aid ?? null, session: row.session.id },
    });
  }
  return result.sort((a, b) => a.at - b.at || a.key.localeCompare(b.key));
}

/** The number of requests the rows list; equal to the Needs you count of the same inputs. */
export function requestCountOfRows(rows: readonly NeedsYouRow[]): number {
  return rows.reduce((sum, row) => sum + row.count, 0);
}
