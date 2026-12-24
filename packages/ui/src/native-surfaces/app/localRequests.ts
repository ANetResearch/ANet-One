/**
 * 本窗口知道的本机请求（ia-spec 2.12）：请求 id → 任务 id，以及已通知过的请求。
 *
 * 通知点击与 anet-one://request?id= 深链据此打开持有该请求的任务；两条通知来源（打开中的任务的
 * 快照、各项目的 sessions-index）共用「已通知」记录，同一请求只通知一次。只存 id，不存内容；
 * 窗口关闭即失效。
 */

const MAX_ENTRIES = 200;

const taskByRequest = new Map<string, string>();
const latestRequestByTask = new Map<string, string>();
const notifiedRequests = new Set<string>();
/** The request of the newest notification shown for a task; absent when that notice was Done or Failed. */
const notifiedRequestByTask = new Map<string, string>();
/** Where a local task lives, as the sessions-index of a project of this window reported it. */
const MAX_TASK_LOCATIONS = 2_000;
const locationByTask = new Map<string, LocalTaskLocation>();

export interface LocalTaskLocation {
  readonly workspacePath: string;
  readonly workspaceIdentity?: string;
}
/** Sessions whose snapshot is open in this window: their requests notify from the snapshot (with text). */
const watchedSessions = new Map<string, number>();

function trim<K, V>(map: Map<K, V> | Set<K>): void {
  while (map.size > MAX_ENTRIES) {
    const oldest = map.keys().next().value;
    if (oldest === undefined) break;
    map.delete(oldest);
  }
}

/** Remembers that a local task holds an open request. */
export function rememberLocalRequest(taskId: string, requestId: string): void {
  if (!taskId || !requestId) return;
  taskByRequest.delete(requestId);
  taskByRequest.set(requestId, taskId);
  latestRequestByTask.delete(taskId);
  latestRequestByTask.set(taskId, requestId);
  trim(taskByRequest);
  trim(latestRequestByTask);
}

/**
 * The task's requests that are still open (from its snapshot or its sessions-index row): every other
 * request this window remembered for the task is answered and is forgotten.
 */
export function syncLocalRequestsOfTask(taskId: string, openRequestIds: readonly string[]): void {
  if (!taskId) return;
  const open = new Set(openRequestIds);
  for (const [requestId, owner] of taskByRequest) {
    if (owner === taskId && !open.has(requestId)) taskByRequest.delete(requestId);
  }
  const latest = latestRequestByTask.get(taskId);
  if (latest !== undefined && !open.has(latest)) {
    const stillOpen = [...taskByRequest].filter(([, owner]) => owner === taskId).at(-1)?.[0];
    if (stillOpen) latestRequestByTask.set(taskId, stillOpen);
    else latestRequestByTask.delete(taskId);
  }
  const notified = notifiedRequestByTask.get(taskId);
  if (notified !== undefined && !open.has(notified)) notifiedRequestByTask.delete(taskId);
}

/** A notification for the task was shown: with the request it names, or none (Done, Failed). */
export function rememberTaskNotification(taskId: string, requestId: string | null): void {
  if (!taskId) return;
  notifiedRequestByTask.delete(taskId);
  if (requestId) {
    notifiedRequestByTask.set(taskId, requestId);
    trim(notifiedRequestByTask);
  }
}

/**
 * The open request a click on the task's newest notification brings into view; null when that
 * notification was not a request, or the request has been answered since.
 */
export function notifiedRequestOf(taskId: string): string | null {
  const requestId = notifiedRequestByTask.get(taskId);
  if (!requestId) return null;
  return taskByRequest.get(requestId) === taskId ? requestId : null;
}

/** Remembers the project of a local task (deep links and notification clicks open it). */
export function rememberLocalTaskLocation(taskId: string, location: LocalTaskLocation): void {
  if (!taskId || !location.workspacePath) return;
  locationByTask.delete(taskId);
  locationByTask.set(taskId, {
    workspacePath: location.workspacePath,
    ...(location.workspaceIdentity ? { workspaceIdentity: location.workspaceIdentity } : {}),
  });
  while (locationByTask.size > MAX_TASK_LOCATIONS) {
    const oldest = locationByTask.keys().next().value;
    if (oldest === undefined) break;
    locationByTask.delete(oldest);
  }
}

export function localTaskLocationOf(taskId: string): LocalTaskLocation | null {
  return locationByTask.get(taskId) ?? null;
}

/** The local task that holds the request, when this window has seen it. */
export function localTaskOfRequest(requestId: string): string | null {
  return taskByRequest.get(requestId) ?? null;
}

/** The newest request this window has seen for a task (used when its notification is clicked). */
export function latestLocalRequestOf(taskId: string): string | null {
  return latestRequestByTask.get(taskId) ?? null;
}

/** Marks a request as notified; false when it was notified before (by either source). */
export function markRequestNotified(requestId: string): boolean {
  if (notifiedRequests.has(requestId)) return false;
  notifiedRequests.add(requestId);
  trim(notifiedRequests);
  return true;
}

/** The snapshot of `sessionId` is open; returns the release. */
export function watchSessionRequests(sessionId: string): () => void {
  watchedSessions.set(sessionId, (watchedSessions.get(sessionId) ?? 0) + 1);
  let released = false;
  return () => {
    if (released) return;
    released = true;
    const count = (watchedSessions.get(sessionId) ?? 1) - 1;
    if (count <= 0) watchedSessions.delete(sessionId);
    else watchedSessions.set(sessionId, count);
  };
}

export function isSessionRequestsWatched(sessionId: string): boolean {
  return watchedSessions.has(sessionId);
}

/** Tests only. */
export function resetLocalRequestsForTest(): void {
  taskByRequest.clear();
  latestRequestByTask.clear();
  notifiedRequests.clear();
  notifiedRequestByTask.clear();
  locationByTask.clear();
  watchedSessions.clear();
}
