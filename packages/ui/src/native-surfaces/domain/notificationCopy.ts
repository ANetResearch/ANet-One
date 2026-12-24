/**
 * 系统通知的文案与是否通知（ia-spec 2.12.1）。纯函数：标题是任务标题（或智能体名），正文是
 * 「{种类} · {细节}」。子任务从不通知；「已完成」只对在这台电脑上开始的任务通知；
 * 设置 > 通知 的开关决定各种类是否通知。旧正文「在 ANet 页打开请求/任务」已删除。
 */
import type {
  FormatNotificationMessage,
  NotificationCopy,
  NotificationSubject,
  NotificationSwitches,
} from "@/native-surfaces/contract.js";

export const NOTIFICATION_DETAIL_MAX_CHARACTERS = 120;

/** The first non-empty line, with runs of white space folded, at most `max` characters. */
export function firstLineOf(
  text: string | null | undefined,
  max = NOTIFICATION_DETAIL_MAX_CHARACTERS,
): string {
  const line =
    (text ?? "")
      .split(/\r?\n/u)
      .map((part) => part.replace(/\s+/gu, " ").trim())
      .find((part) => part !== "") ?? "";
  const characters = Array.from(line);
  return characters.length <= max ? line : `${characters.slice(0, max - 1).join("")}…`;
}

/**
 * Whether a notification of this kind is shown at all. Local requests follow "Needs you", local
 * failures "Failed tasks", Done "Done, for tasks started on this computer". Requests and failures
 * of other computers are filtered by the Host's own switch before they reach the window, so here
 * only "Show notifications" applies to them.
 */
export function shouldNotify(
  subject: NotificationSubject,
  switches: NotificationSwitches,
): boolean {
  if (!switches.enabled || subject.isSubtask === true) return false;
  if (subject.source === "inbox") return true;
  switch (subject.kind) {
    case "approval":
    case "question":
    case "plan":
    case "request":
      return switches.notifyNeedsYou;
    case "failed":
      return switches.notifyFailed;
    case "done":
      return switches.notifyDone && subject.startedHere !== false;
  }
}

function titleOf(subject: NotificationSubject, format: FormatNotificationMessage): string {
  const taskTitle = firstLineOf(subject.taskTitle);
  if (taskTitle) return taskTitle;
  const agent = firstLineOf(subject.agent);
  const computer = firstLineOf(subject.computer);
  if (agent && computer) {
    return format({ id: "notifyTitle.agentOnComputer" }, { agent, computer });
  }
  if (agent) return agent;
  if (subject.source === "inbox") {
    const fallback = format({ id: "notifyTitle.agentUnknown" });
    return computer
      ? format({ id: "notifyTitle.agentOnComputer" }, { agent: fallback, computer })
      : fallback;
  }
  return format({ id: "notifyTitle.untitled" });
}

function bodyOf(subject: NotificationSubject, format: FormatNotificationMessage): string {
  const detail = firstLineOf(subject.detail);
  const kindLabel = format({ id: `notifyKind.${subject.kind}` });
  switch (subject.kind) {
    case "approval":
      return detail ? format({ id: "notifyBody.approval" }, { tool: detail }) : kindLabel;
    case "question":
      return detail ? format({ id: "notifyBody.question" }, { text: detail }) : kindLabel;
    case "plan": {
      const title = firstLineOf(subject.taskTitle) || detail;
      return title ? format({ id: "notifyBody.plan" }, { title }) : kindLabel;
    }
    case "request":
      return detail
        ? format({ id: "notifyBody.request" }, { kind: kindLabel, summary: detail })
        : kindLabel;
    case "failed":
      return detail ? format({ id: "notifyBody.failed" }, { reason: detail }) : kindLabel;
    case "done":
      return detail ? format({ id: "notifyBody.done" }, { text: detail }) : kindLabel;
  }
}

/** The title and body of a notification; null when this subject never notifies (subtasks, Done elsewhere). */
export function notificationCopyOf(
  subject: NotificationSubject,
  format: FormatNotificationMessage,
): NotificationCopy | null {
  if (subject.isSubtask === true) return null;
  if (subject.kind === "done" && subject.startedHere === false) return null;
  return { title: titleOf(subject, format), body: bodyOf(subject, format) };
}

/** The Failed reason of a local task whose last turn ended with an error or was stopped. */
export function failedReasonId(outcome: "error" | "stopped"): string {
  return outcome === "error" ? "notifyReason.error" : "notifyReason.stopped";
}
