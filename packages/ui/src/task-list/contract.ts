/**
 * task-list 模块合同：任务的四种状态与「需要你」的计数（docs/anet/task-states.rst）。
 * 纯函数在 domain/（taskStates.ts、needsYou.ts），由 index.ts 导出；本文件只有类型。
 */
export type TaskState = "needs-you" | "working" | "done" | "failed";
export type TaskOutcome = "ok" | "error" | "stopped" | "interrupted" | null;
export interface TaskStateInput {
  readonly openRequests: number;
  readonly running: boolean;
  readonly outcome: TaskOutcome;
  readonly canContinue: boolean;
}
export interface TaskStateView {
  readonly state: TaskState;
  readonly canContinue: boolean;
}
export type TaskSource = "local" | "inbox-session" | "inbox-task" | "remote-task" | "delegation";
export interface TaskRowKey {
  readonly place: string; // "this" or the agent id of the computer
  readonly source: TaskSource;
  readonly id: string;
}
export interface LocalRequestCounts {
  readonly archived: boolean;
  readonly permissionCount: number | null; // null: the task has no pending-interaction summary
  readonly userInputCount: number | null;
  readonly pendingInteractions: number;
}
export interface InboxAskRef {
  readonly id: string;
  readonly open: boolean;
  readonly expired: boolean;
  readonly inbox: string;
  readonly thread: string | null;
}
export interface NeedsYouSnapshot {
  readonly count: number;
  readonly localCount: number;
  readonly inboxCount: number;
}
/** The Inbox records the list and Needs you show; the UI layer reads them through this contract. */
export type { ANetInboxAsk, ANetInboxComputerRef } from "@anet-one/services";
