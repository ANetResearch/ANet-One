/**
 * The task sources of anet-link, as a leaf entry point: the polling hooks the Tasks destination
 * uses, their intervals and the request rules, without any page or component.
 *
 * `ANetTaskSourcesProvider` of task-list holds these hooks once for the window, and `ANetTasksPage`
 * reads the provider through `@/task-list/index.js`. Importing `@/anet-link/index.js` from task-list
 * would close a file cycle through `ANetTasksPage`; this file keeps that path open. It must never
 * import task-list, a page or anything under `anet-link/ui/`.
 */
export {
  useANetInbox,
  type ANetActionResult,
  type ANetInboxController,
} from "@/anet-link/app/useANetInbox.js";
export {
  useANetTasks,
  type ANetTaskDetailState,
  type ANetTasksController,
  type ANetTasksState,
} from "@/anet-link/app/useANetTasks.js";
export {
  useANetRemoteTasks,
  type ANetRemoteTaskSelection,
  type ANetRemoteTasksController,
  type ANetRemoteTasksState,
} from "@/anet-link/app/useANetRemoteTasks.js";
export {
  useANetSessions,
  type ANetSessionSelection,
  type ANetSessionSourceState,
  type ANetSessionsController,
} from "@/anet-link/app/useANetSessions.js";
export { useDocumentVisible } from "@/anet-link/app/useDocumentVisible.js";
export { useNowSeconds } from "@/anet-link/app/useNowSeconds.js";
export {
  ANET_DEVICES_POLL_MS,
  ANET_OFFLINE_RECHECK_MS,
  ANET_PANEL_POLL_MS,
  ANET_STATUS_POLL_MS,
} from "@/anet-link/domain/polling.js";
export {
  ANET_REMOTE_SESSIONS_POLL_MS,
  ANET_SESSIONS_POLL_MS,
  sessionRowKey,
  taskAreaRowsOf,
  type ANetSessionSource,
  type ANetTaskAreaRow,
} from "@/anet-link/domain/sessions.js";
export { remoteTaskKey } from "@/anet-link/domain/remoteTasks.js";
export { askPhaseOf, type ANetAskPhase } from "@/anet-link/domain/asks.js";
export {
  askRowKey,
  isOwnInboxAsk,
  isRequestOpen,
  rowClaims,
  taskListRowsOf,
  waitingRequestCount,
  type ANetAskRow,
  type ANetTaskListRow,
} from "@/anet-link/domain/taskList.js";
export {
  remoteNewTaskOutcomeOf,
  sendANetRemoteNewTask,
  type ANetRemoteNewTaskOutcome,
} from "@/anet-link/app/remoteNewTask.js";
