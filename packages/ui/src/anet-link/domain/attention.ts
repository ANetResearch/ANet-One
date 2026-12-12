import type { ANetInboxAttention } from "@/anet-link/contract.js";

/**
 * Desktop notifications for other agents' requests and failed tasks (specs/anet-inbox-link.md,
 * "Notifications"). The content is limited to the agent, the computer for an upstream Inbox, and
 * the request's summary of at most 120 characters: never details, previews, commands or paths.
 */

/** Notification ids of ANet Inbox start with this prefix; the click handler recognises them. */
export const ANET_ATTENTION_NOTIFICATION_PREFIX = "anet-inbox:";

const MAX_SUMMARY_CHARACTERS = 120;

export interface ANetAttentionCopy {
  readonly titleId: string;
  readonly titleValues: Record<string, string>;
  /** The summary, or null when the body is the fixed text of `bodyId`. */
  readonly body: string | null;
  readonly bodyId: string;
}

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

/** The localisable copy of a notification; `agentFallback` is the localised "An agent". */
export function attentionCopyOf(
  attention: ANetInboxAttention,
  agentFallback: string,
): ANetAttentionCopy {
  const agent = attention.agent?.trim() || agentFallback;
  const remote = attention.inbox !== "";
  const kind = attention.kind === "decision" ? "decision" : "failed";
  const summary = clipCharacters(attention.summary, MAX_SUMMARY_CHARACTERS);
  return {
    titleId: `anetLink.notification.${kind}.title${remote ? "Remote" : ""}`,
    titleValues: remote ? { agent, computer: attention.inboxName || attention.inbox } : { agent },
    body: summary === "" ? null : summary,
    bodyId: `anetLink.notification.${kind}.body`,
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
