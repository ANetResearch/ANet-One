import type { ANetInboxAttention } from "@/anet-link/contract.js";
import type { NotificationSubject } from "@/native-surfaces/contract.js";

/**
 * Desktop notifications for other agents' requests and failed tasks (specs/anet-inbox-link.md,
 * "Notifications"). The content is limited to the agent, the computer for an upstream Inbox, and
 * the request's summary of at most 120 characters: never details, previews, commands or paths.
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
export function attentionSubjectOf(attention: ANetInboxAttention): NotificationSubject {
  const summary = clipCharacters(attention.summary, MAX_SUMMARY_CHARACTERS);
  const remote = attention.inbox !== "";
  return {
    kind: attention.kind === "decision" ? "request" : "failed",
    source: "inbox",
    taskTitle: null,
    agent: attention.agent?.trim() || null,
    computer: remote ? attention.inboxName || attention.inbox : null,
    detail: summary === "" ? null : summary,
  };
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
