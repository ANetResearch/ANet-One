import type { TaskStateInput, TaskStateView } from "@/task-list/contract.js";

/**
 * The four states of a task (docs/anet/task-states.rst), first match wins:
 *
 * 1. Needs you: the task, or one of its subtasks, has an open request.
 * 2. Working: a turn runs, input is queued to run, or a subtask works.
 * 3. Failed: the last turn ended with an error, was stopped or was interrupted.
 * 4. Done: otherwise (the last turn ended normally, or no turn has ended yet).
 *
 * *Can continue* is a detail of Failed only; elsewhere it is reported as false. The same rules are
 * implemented by ANet Hi and both are tested against `packages/ui/test/fixtures/task-states.json`.
 */
export function deriveTaskState(input: TaskStateInput): TaskStateView {
  if (input.openRequests > 0) return { state: "needs-you", canContinue: false };
  if (input.running) return { state: "working", canContinue: false };
  if (input.outcome === "error" || input.outcome === "stopped" || input.outcome === "interrupted") {
    return { state: "failed", canContinue: input.canContinue };
  }
  return { state: "done", canContinue: false };
}
