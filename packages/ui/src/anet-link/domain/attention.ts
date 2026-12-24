import type { ANetInboxAttention } from "@/anet-link/contract.js";
import type { NotificationSubject } from "@/native-surfaces/contract.js";
import type { ANetTaskAreaRow } from "@/anet-link/domain/sessions.js";

/**
 * Desktop notifications for other agents' requests and failed tasks (specs/anet-inbox-link.md,
 * "Notifications"). The content is limited to the task's title when the window knows it, the agent,
 * the computer for an upstream Inbox, and the request's summary of at most 120 characters: never
 * details, previews, commands or paths.
 */

/** Notification ids of ANet Inbox start with this prefix; the click handler recognises them. */
export const ANET_ATTENTION_NOTIFICATION_PREFIX = "anet-inbox:";

const MAX_SUMMARY_CHARACTERS = 120;

export function attentionNotificationIdOf(attention: ANetInboxAttention): string {
  return `${ANET_ATTENTION_NOTIFICATION_PREFIX}${attention.inbox}:${attention.id}`;
}

export function isAttentionNotificationId(id: string): boolean {
  return id.startsWith(ANET_ATTENTION_NOTIFICATION_PREFIX);
}

function clipCharacters(text: string, max: number): string {
  const characters = Array.from(text.replace(/\s+/g, " ").trim());
  return characters.length <= max
    ? characters.join("")
    : `${characters.slice(0, max - 1).join("")}…`;
}

/**
 * The subject of a notification (ia-spec 2.12.1): titled with the agent (and the computer of an
 * upstream Inbox), with the body "{kind} · {summary}" or "Failed · {reason}". The copy itself is
 * written by ui:native-surfaces (notificationCopyOf).
 */
export function attentionSubjectOf(
  attention: ANetInboxAttention,
  /** The title of the task the request belongs to, from the window's rows; null when unknown. */
  taskTitle: string | null = null,
): NotificationSubject {
  const summary = clipCharacters(attention.summary, MAX_SUMMARY_CHARACTERS);
  const remote = attention.inbox !== "";
  const title = taskTitle?.trim() || null;
  return {
    kind: attention.kind === "decision" ? "request" : "failed",
    source: "inbox",
    taskTitle: title === null ? null : clipCharacters(title, MAX_SUMMARY_CHARACTERS),
    agent: attention.agent?.trim() || null,
    computer: remote ? attention.inboxName || attention.inbox : null,
    detail: summary === "" ? null : summary,
  };
}

/**
 * The title of the task an attention belongs to (ia-spec 2.12.1), found in the window's rows by its
 * Inbox task: the task row itself, or the session row whose turn it is. Null when no row matches;
 * the notification is then titled with the agent.
 */
export function attentionTaskTitleOf(
  attention: Pick<ANetInboxAttention, "inbox" | "taskId">,
  rows: readonly ANetTaskAreaRow[],
): string | null {
  const taskId = attention.taskId;
  if (!taskId) return null;
  for (const row of rows) {
    if ((row.computer?.aid ?? "") !== attention.inbox) continue;
    if (row.kind === "task" && row.task.id === taskId) return row.task.title || null;
    if (
      row.kind === "session" &&
      (row.session.task === taskId || row.tasks.some((task) => task.id === taskId))
    ) {
      return row.session.title || null;
    }
  }
  return null;
}

/** Remembers the targets of the notifications shown by this window, newest last. */
export class AttentionTargets {
  private readonly targets = new Map<string, ANetInboxAttention>();

  constructor(private readonly limit = 50) {}

  remember(attention: ANetInboxAttention): string {
    const id = attentionNotificationIdOf(attention);
    this.targets.delete(id);
    this.targets.set(id, attention);
    while (this.targets.size > this.limit) {
      const oldest = this.targets.keys().next().value;
      if (oldest === undefined) break;
      this.targets.delete(oldest);
    }
    return id;
  }

  take(id: string): ANetInboxAttention | null {
    const target = this.targets.get(id) ?? null;
    this.targets.delete(id);
    return target;
  }
}
