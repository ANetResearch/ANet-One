/**
 * task-list 标准用法：由一项任务的事实得到它的状态，由本机任务与 Inbox 请求得到「需要你」的计数。
 */
import {
  deriveTaskState,
  needsYouCount,
  type InboxAskRef,
  type LocalRequestCounts,
  type TaskStateView,
} from "@/task-list/index.js";

export function exampleStateOfStoppedTask(): TaskStateView {
  // A turn stopped by the owner: Failed, and a new message continues the work.
  return deriveTaskState({
    openRequests: 0,
    running: false,
    outcome: "stopped",
    canContinue: true,
  });
}

export function exampleBadgeCount(
  local: readonly LocalRequestCounts[],
  asks: readonly InboxAskRef[],
): number {
  return needsYouCount(local, asks).count;
}
