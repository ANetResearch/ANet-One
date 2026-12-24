import type { TaskOutcome, TaskState, TaskStateInput } from "@/task-list/contract.js";
import { localRequestCountOf } from "@/task-list/domain/needsYou.js";

/**
 * The facts of one task of this computer that the task list reads (docs/anet/task-states.rst):
 * the live phase of its session (sessions-index), the persisted status, and its requests. The app
 * layer builds them from the list row; this file only derives.
 */
export interface LocalTaskFacts {
  readonly archived: boolean;
  /** The live phase of the session; null while the sessions index has not described it. */
  readonly phase: string | null;
  /** Background work (detached subagents, workflow runs, background commands) is running. */
  readonly hasBackgroundWork: boolean;
  /** The persisted status of the last prompt, read only without a live phase. */
  readonly status: string | null;
  /** The pending-interaction summary of the sessions index; null when it is absent. */
  readonly summary: { readonly permissionCount: number; readonly userInputCount: number } | null;
  /** The first blocking interaction (kind and tool), when the session has one. */
  readonly pendingInteraction: {
    readonly kind: "permission" | "userInput";
    readonly toolName?: string | undefined;
  } | null;
}

export type RequestKind = "approval" | "question" | "plan";

/** The tool of a plan approval: the agent asks to leave planning and start the work. */
const PLAN_TOOLS = new Set(["ExitPlanMode", "exit_plan_mode"]);

/** The open requests of a local task, as the Needs you count counts them. */
export function localOpenRequestsOf(facts: LocalTaskFacts): number {
  return localRequestCountOf({
    archived: facts.archived,
    permissionCount: facts.summary?.permissionCount ?? null,
    userInputCount: facts.summary?.userInputCount ?? null,
    pendingInteractions: facts.pendingInteraction ? 1 : 0,
  });
}

function outcomeOf(facts: LocalTaskFacts): TaskOutcome {
  switch (facts.phase) {
    case "error":
      return "error";
    case "completedInterrupted":
      return "interrupted";
    case "completedSuccess":
      return "ok";
    case null:
      // Without the sessions index only the persisted result of the last prompt is known.
      if (facts.status === "error") return "error";
      if (facts.status === "completed") return "ok";
      return null;
    default:
      return null;
  }
}

/**
 * The state input of a local task (4.2, "Local ANet One task"): Needs you with a pending
 * interaction; Working while a turn runs or background work runs; Failed after an error or an
 * interrupted turn (a stop or a restart; a new message continues it); Done otherwise.
 */
export function localTaskStateInputOf(facts: LocalTaskFacts): TaskStateInput {
  const outcome = outcomeOf(facts);
  return {
    openRequests: facts.archived ? 0 : localOpenRequestsOf({ ...facts, archived: false }),
    running: facts.phase === "prewarming" || facts.phase === "running" || facts.hasBackgroundWork,
    outcome,
    canContinue: outcome === "interrupted",
  };
}

/** The kind of the first request of a local task: an approval, a question, or a plan. */
export function localRequestKindOf(facts: LocalTaskFacts): RequestKind {
  const head = facts.pendingInteraction;
  if (head) {
    if (head.toolName && PLAN_TOOLS.has(head.toolName)) return "plan";
    return head.kind === "userInput" ? "question" : "approval";
  }
  return (facts.summary?.userInputCount ?? 0) > 0 ? "question" : "approval";
}

/**
 * Whether a local task row is unread (4.3): `unreadAt` is set, for Done and Failed tasks alike
 * (U1, U6); a task that needs the owner is not unread, it is in Needs you (U2).
 */
export function isTaskUnread(
  task: { readonly unreadAt?: number | null },
  state: TaskState,
): boolean {
  // Unread follows a finished turn (U-rules): a Working or Needs you row is not bold.
  return typeof task.unreadAt === "number" && (state === "done" || state === "failed");
}
