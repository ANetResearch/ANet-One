import {
  isThreadName,
  type ANetInboxAsk,
  type ANetInboxComputerRef,
  type ANetInboxRemoteSent,
  type ANetInboxRemoteTask,
  type ANetInboxRemoteTaskDetail,
  type ANetInboxTask,
} from "@anet-one/services";
import { compareTasksForDisplay, isTaskMessageValid } from "@/anet-link/domain/tasks.js";

/**
 * 其他电脑的任务（纯函数；specs/anet-inbox-link.md「Tasks of other computers」）：与本机任务合并的
 * 列表与按电脑筛选、镜像中任务的对话、请求在镜像中的结局，以及给那台电脑的新任务的检查。
 */

/** 筛选：全部电脑、本机，或一台其他电脑的 AID。 */
export const ANET_TASKS_ALL_COMPUTERS = "all";
export const ANET_TASKS_THIS_COMPUTER = "this";
export type ANetTaskComputerFilter = string;

/** 任务列表的一行：本机任务的 computer 为 null。 */
export interface ANetTaskRow {
  readonly key: string;
  readonly task: ANetInboxTask;
  readonly computer: ANetInboxComputerRef | null;
}

export function remoteTaskKey(task: Pick<ANetInboxRemoteTask, "computer" | "id">): string {
  return `${task.computer.aid}:${task.id}`;
}

/** 本机与其他电脑的任务合为一个列表，按筛选取舍，等待本人的在前、新的在前。 */
export function taskRowsOf(
  local: readonly ANetInboxTask[],
  remote: readonly ANetInboxRemoteTask[],
  filter: ANetTaskComputerFilter,
): ANetTaskRow[] {
  const rows: ANetTaskRow[] = [];
  if (filter === ANET_TASKS_ALL_COMPUTERS || filter === ANET_TASKS_THIS_COMPUTER) {
    for (const task of local) rows.push({ key: `this:${task.id}`, task, computer: null });
  }
  if (filter !== ANET_TASKS_THIS_COMPUTER) {
    for (const task of remote) {
      if (filter !== ANET_TASKS_ALL_COMPUTERS && task.computer.aid !== filter) continue;
      rows.push({ key: remoteTaskKey(task), task, computer: task.computer });
    }
  }
  return rows.sort((a, b) => compareTasksForDisplay(a.task, b.task) || a.key.localeCompare(b.key));
}

/** 筛选值不再对应一台电脑时（电脑被移除）回到全部。 */
export function normalizeComputerFilter(
  filter: ANetTaskComputerFilter,
  computers: readonly ANetInboxComputerRef[],
): ANetTaskComputerFilter {
  if (filter === ANET_TASKS_ALL_COMPUTERS || filter === ANET_TASKS_THIS_COMPUTER) return filter;
  return computers.some((computer) => computer.aid === filter) ? filter : ANET_TASKS_ALL_COMPUTERS;
}

/**
 * 镜像中一个请求的结局：waiting 为可回答（由 describeAsk 呈现），answering 为回答已发出、等待那台
 * 电脑确认，answered 为那台电脑接受了本机的回答，closed 为由别处决定或撤回，expired 为过期，
 * refused 为那台电脑不再接受本机的回答（例如协作授权已结束）。
 */
export type ANetRemoteAskOutcome =
  | { readonly kind: "open" }
  | { readonly kind: "answering" }
  | { readonly kind: "answered" }
  | { readonly kind: "closed"; readonly by: string | null }
  | { readonly kind: "expired" }
  | { readonly kind: "refused"; readonly reason: string | null };

export function remoteAskOutcomeOf(ask: ANetInboxAsk, nowSeconds: number): ANetRemoteAskOutcome {
  switch (ask.state) {
    case "waiting":
      return ask.expires > nowSeconds ? { kind: "open" } : { kind: "expired" };
    case "answering":
      return { kind: "answering" };
    case "answered":
      return { kind: "answered" };
    case "expired":
      return { kind: "expired" };
    case "refused":
      return { kind: "refused", reason: ask.verdict?.reason ?? ask.verdict?.error ?? null };
    default:
      if (ask.verdict?.reason === "expired") return { kind: "expired" };
      return { kind: "closed", by: ask.verdict?.by ?? null };
  }
}

export type ANetRemoteTimelineEntry =
  | {
      readonly kind: "agent";
      readonly key: string;
      readonly at: number;
      readonly text: string;
      readonly messageKind: string;
      readonly state: string | null;
    }
  | {
      /** 本人在其他设备上写给任务的文字（那台电脑转来）。 */
      readonly kind: "owner";
      readonly key: string;
      readonly at: number;
      readonly text: string;
    }
  | { readonly kind: "ask"; readonly key: string; readonly at: number; readonly ask: ANetInboxAsk }
  | {
      /** 本机发给那台电脑的文字或取消请求，及其投递结果。 */
      readonly kind: "sent";
      readonly key: string;
      readonly at: number;
      readonly sent: ANetInboxRemoteSent;
    };

/** 镜像中任务的对话，旧的在前；请求以请求呈现，不重复为消息。 */
export function remoteTaskTimelineOf(detail: ANetInboxRemoteTaskDetail): ANetRemoteTimelineEntry[] {
  const askIds = new Set(detail.asks.map(({ ask }) => ask.id));
  const entries: ANetRemoteTimelineEntry[] = [
    ...detail.messages.flatMap((message): ANetRemoteTimelineEntry[] => {
      if (askIds.has(message.id)) return [];
      if (message.direction === "in") {
        return message.text
          ? [{ kind: "owner", key: `m:${message.id}`, at: message.at, text: message.text }]
          : [];
      }
      const text = message.text || message.progress?.step || "";
      if (!text && !message.progress) return [];
      return [
        {
          kind: "agent",
          key: `m:${message.id}`,
          at: message.at,
          text,
          messageKind: message.kind,
          state: message.progress?.state ?? null,
        },
      ];
    }),
    ...detail.asks.map(
      ({ ask }): ANetRemoteTimelineEntry => ({
        kind: "ask",
        key: `a:${ask.id}`,
        at: ask.received,
        ask,
      }),
    ),
    // 新任务不属于已有任务的对话；这里只有文字与取消请求。
    ...detail.sent
      .filter((sent) => sent.kind !== "task")
      .map(
        (sent): ANetRemoteTimelineEntry => ({
          kind: "sent",
          key: `s:${sent.id}`,
          at: sent.at,
          sent,
        }),
      ),
  ];
  return entries.sort((a, b) => a.at - b.at || a.key.localeCompare(b.key));
}

/** 投递状态的文案键：sent、delivered、refused、failed；其他按 sent。 */
export function sentStateMessageId(sent: Pick<ANetInboxRemoteSent, "state">): string {
  switch (sent.state) {
    case "delivered":
    case "refused":
    case "failed":
      return `anetLink.remoteTasks.sent.${sent.state}`;
    default:
      return "anetLink.remoteTasks.sent.sent";
  }
}

/** 已知拒绝原因的说明；其他原因按代码显示。 */
const KNOWN_REFUSALS = new Set([
  "unknown_request",
  "not_owner",
  "task_ended",
  "timeout",
  "unreachable",
  "refused",
  "node_unavailable",
  "bad_text",
  "unsupported",
]);

export function remoteTaskRefusalMessageId(reason: string | null): string {
  return reason && KNOWN_REFUSALS.has(reason)
    ? `anetLink.remoteTasks.refusal.${reason}`
    : "anetLink.remoteTasks.refusal.other";
}

/** 给另一台电脑的新任务：线程为空（那台电脑的缺省线程）或一个线程名；文字 1–4000 个字符。 */
export type ANetNewTaskProblem = "thread" | "text";

export function newRemoteTaskProblemsOf(input: {
  readonly thread: string;
  readonly text: string;
}): ANetNewTaskProblem[] {
  const problems: ANetNewTaskProblem[] = [];
  const thread = input.thread.trim();
  if (thread !== "" && !isThreadName(thread)) problems.push("thread");
  if (!isTaskMessageValid(input.text)) problems.push("text");
  return problems;
}

/** 本机发出、尚未得到那台电脑确认的文字与取消请求的个数。 */
export function pendingSentCount(detail: ANetInboxRemoteTaskDetail): number {
  return detail.sent.filter((sent) => sent.state === "sent").length;
}
