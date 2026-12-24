import type { ANetOneTaskMeta } from "@anet-one/shared";
import { getTaskListRowActivity } from "@/v4/taskListRowActivity.js";
import type { LocalTaskFacts } from "@/task-list/domain/localTasks.js";

/** A row of the local task list: the task meta, with its list membership when known. */
export type LocalTaskRow = ANetOneTaskMeta & { readonly archived?: boolean };

/**
 * The facts of a local list row: the activity the sessions index attached to it (phase, background
 * work, pending-interaction summary) and the persisted status of the last prompt.
 */
export function localTaskFactsOf(task: LocalTaskRow): LocalTaskFacts {
  const activity = getTaskListRowActivity(task);
  const head = task.pendingInteraction;
  return {
    archived: task.archived === true,
    phase: activity?.phase ?? null,
    hasBackgroundWork: activity?.hasBackgroundWork === true,
    status: task.status ?? null,
    summary: activity?.pendingInteractions
      ? {
          permissionCount: activity.pendingInteractions.permissionCount,
          userInputCount: activity.pendingInteractions.userInputCount,
        }
      : null,
    pendingInteraction: head ? { kind: head.kind, toolName: head.toolName } : null,
  };
}

/** The key of a local task across hosts and workspaces. */
export function localTaskKeyOf(
  task: Pick<ANetOneTaskMeta, "taskId" | "workspacePath" | "workspaceIdentity"> & {
    readonly hostId?: string;
  },
): string {
  return JSON.stringify([
    task.hostId ?? "local",
    task.workspaceIdentity?.trim() || task.workspacePath,
    task.taskId,
  ]);
}
