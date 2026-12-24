import type { ANetOneTaskMeta } from "@anet-one/shared";
import type { SessionPhase } from "@anet-one/shared/anet-one-protocol-v4";
import {
  deriveTaskState,
  type TaskOutcome,
  type TaskStateInput,
  type TaskStateView,
} from "@/task-list/index.js";
import { getTaskListRowActivity } from "@/v4/taskListRowActivity.js";

/** The live facts of a local task that its state depends on (the snapshot, when it is open). */
export interface LocalTaskLiveFacts {
  /** The snapshot's control phase (a `SessionPhase`). */
  readonly phase: string | null;
  /** Open pending interactions (approvals, questions, plans). */
  readonly pendingInteractions: number;
  /** Input is queued to run, or a subagent works. */
  readonly queuedOrSubtaskWorking: boolean;
  /** The queue was paused by the owner's Stop or by a restart (lane runtime). */
  readonly pauseReason?: string | null;
}

function outcomeOfPhase(phase: SessionPhase | string | null | undefined): TaskOutcome {
  switch (phase) {
    case "completedSuccess":
      return "ok";
    case "completedInterrupted":
      return "stopped";
    case "error":
      return "error";
    default:
      return null;
  }
}

/**
 * The state input of a local ANet One task (ia-spec 4.2, "Local ANet One task"), from the live
 * snapshot when the task is open, else from the task list's row (sessions-index phase and
 * pending-interaction summary, then the stored status). A stopped turn, and a turn paused by a
 * restart, are Failed with *Can continue*.
 */
export function localTaskStateInputOf(
  task: ANetOneTaskMeta | null,
  live: LocalTaskLiveFacts | null = null,
): TaskStateInput {
  const activity = task ? getTaskListRowActivity(task) : null;
  const phase: string | null = live?.phase ?? activity?.phase ?? null;
  const summary = activity?.pendingInteractions;
  const openRequests =
    live?.pendingInteractions ??
    (summary ? summary.permissionCount + summary.userInputCount : task?.pendingInteraction ? 1 : 0);
  const running =
    phase === "running" ||
    phase === "prewarming" ||
    (live?.queuedOrSubtaskWorking ?? false) ||
    (phase === null && task?.status === "running");
  let outcome = outcomeOfPhase(phase);
  if (outcome === null && phase === null) {
    outcome = task?.status === "error" ? "error" : task?.status === "completed" ? "ok" : null;
  }
  if (live?.pauseReason === "restart" && !running) outcome = "interrupted";
  return {
    openRequests,
    running,
    outcome,
    canContinue: outcome === "stopped" || outcome === "interrupted",
  };
}

export function localTaskStateOf(
  task: ANetOneTaskMeta | null,
  live: LocalTaskLiveFacts | null = null,
): TaskStateView {
  return deriveTaskState(localTaskStateInputOf(task, live));
}
