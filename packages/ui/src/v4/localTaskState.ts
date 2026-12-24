import type { ANetOneTaskMeta } from "@anet-one/shared";
import {
  deriveTaskState,
  localTaskFactsOf,
  localTaskStateInputOf as localTaskStateInputOfFacts,
  type LocalTaskFacts,
  type TaskStateInput,
  type TaskStateView,
} from "@/task-list/index.js";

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

const NO_TASK_FACTS: LocalTaskFacts = {
  archived: false,
  phase: null,
  hasBackgroundWork: false,
  status: null,
  summary: null,
  pendingInteraction: null,
};

/**
 * The facts of a local task as the task list reads them (`localTaskFactsOf`), with the live
 * snapshot of the open task laid over them: its phase, its open requests, and queued input or a
 * working subtask as background work. A turn paused by a restart reads as an interrupted turn.
 */
export function localTaskFactsWithLive(
  task: ANetOneTaskMeta | null,
  live: LocalTaskLiveFacts | null = null,
): LocalTaskFacts {
  const base = task ? localTaskFactsOf(task) : NO_TASK_FACTS;
  if (!live) return base;
  const phase = live.phase ?? base.phase;
  const pausedByRestart =
    live.pauseReason === "restart" && phase !== "running" && phase !== "prewarming";
  return {
    ...base,
    phase: pausedByRestart ? "completedInterrupted" : phase,
    hasBackgroundWork: base.hasBackgroundWork || live.queuedOrSubtaskWorking,
    summary: { permissionCount: Math.max(0, live.pendingInteractions), userInputCount: 0 },
    pendingInteraction: live.pendingInteractions > 0 ? base.pendingInteraction : null,
  };
}

/**
 * The state input of a local ANet One task (ia-spec 4.2, "Local ANet One task"). There is one
 * derivation, the task list's (`task-list` `localTaskStateInputOf`); this adapter only builds its
 * facts from the task meta and, when the task is open, its live snapshot, so the header, the task
 * menu and the row show one state for one task (C7).
 */
export function localTaskStateInputOf(
  task: ANetOneTaskMeta | null,
  live: LocalTaskLiveFacts | null = null,
): TaskStateInput {
  return localTaskStateInputOfFacts(localTaskFactsWithLive(task, live));
}

export function localTaskStateOf(
  task: ANetOneTaskMeta | null,
  live: LocalTaskLiveFacts | null = null,
): TaskStateView {
  return deriveTaskState(localTaskStateInputOf(task, live));
}
