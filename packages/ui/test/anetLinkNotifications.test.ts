import { afterEach, describe, expect, it } from "vitest";
import type { ANetInboxAttention } from "@/anet-link/contract.js";
import {
  ANET_PAGE_FOCUS_TTL_MS,
  clearANetPageFocus,
  getANetPageFocus,
} from "@/anet-link/app/anetPageNavigation.js";
import {
  AttentionTargets,
  attentionSubjectOf,
  attentionNotificationIdOf,
  isAttentionNotificationId,
} from "@/anet-link/domain/attention.js";
import { notificationCopyOf } from "@/native-surfaces/index.js";
import { nativeSurfacesMessagesEnUS } from "@/native-surfaces/messages/en-US.js";

function format(descriptor: { id: string }, values?: Record<string, string | number>): string {
  let text = nativeSurfacesMessagesEnUS[descriptor.id] ?? descriptor.id;
  for (const [key, value] of Object.entries(values ?? {})) {
    text = text.replaceAll(`{${key}}`, String(value));
  }
  return text;
}
import {
  handleANetNotificationClick,
  rememberANetNotification,
} from "@/anet-link/ui/ANetAttentionNotifications.js";

/* Desktop notifications for other agents' requests (specs/anet-inbox-link.md, "Notifications"):
   the content is the agent, the computer of an upstream Inbox and a summary of at most 120
   characters; a click opens the request's task, or Needs you with the request selected. */

function attention(overrides: Partial<ANetInboxAttention> = {}): ANetInboxAttention {
  return {
    kind: "decision",
    id: "ask-1",
    inbox: "",
    inboxName: "",
    agent: "claude",
    summary: "Bash: npm publish",
    taskId: null,
    ...overrides,
  };
}

afterEach(() => clearANetPageFocus());

describe("notification content", () => {
  it("names the agent and the summary only", () => {
    expect(notificationCopyOf(attentionSubjectOf(attention()), format)).toEqual({
      title: "claude",
      body: "Request · Bash: npm publish",
    });
  });

  it("names the computer of an upstream Inbox and a failed task", () => {
    expect(
      notificationCopyOf(
        attentionSubjectOf(
          attention({ kind: "failed", inbox: "aid-2", inboxName: "Studio", agent: null }),
        ),
        format,
      ),
    ).toEqual({ title: "An agent · Studio", body: "Failed · Bash: npm publish" });
  });

  it("keeps the summary to one line of at most 120 characters", () => {
    const subject = attentionSubjectOf(attention({ summary: `${"界".repeat(200)}\nsecond line` }));
    expect(Array.from(subject.detail!)).toHaveLength(120);
    expect(subject.detail!.endsWith("…")).toBe(true);
    expect(subject.detail).not.toContain("\n");
    expect(attentionSubjectOf(attention({ summary: "  " })).detail).toBeNull();
    // Without a summary the body is the kind alone; the old fixed bodies are gone.
    expect(notificationCopyOf(attentionSubjectOf(attention({ summary: "" })), format)?.body).toBe(
      "Request",
    );
  });
});

describe("notification clicks", () => {
  it("recognises only notifications of ANet Inbox", () => {
    expect(isAttentionNotificationId(attentionNotificationIdOf(attention()))).toBe(true);
    expect(isAttentionNotificationId("task-123")).toBe(false);
    expect(handleANetNotificationClick("task-123")).toBe(false);
    expect(getANetPageFocus()).toBeNull();
  });

  it("forgets the oldest targets beyond its limit", () => {
    const targets = new AttentionTargets(2);
    const first = targets.remember(attention({ id: "a" }));
    targets.remember(attention({ id: "b" }));
    targets.remember(attention({ id: "c" }));
    expect(targets.take(first)).toBeNull();
    expect(targets.take(attentionNotificationIdOf(attention({ id: "c" })))?.id).toBe("c");
  });

  it("brings the request, or the task it belongs to, forward in the Tasks destination", () => {
    const id = rememberANetNotification(attention({ id: "ask-7", taskId: "task-3" }));
    expect(handleANetNotificationClick(id)).toBe(true);
    const focus = getANetPageFocus();
    expect(focus).toMatchObject({ id: "ask-7", inbox: "", taskId: "task-3" });
    expect(Date.now() - focus!.at).toBeLessThan(ANET_PAGE_FOCUS_TTL_MS);
    // A click on a notification this window no longer remembers still opens the page.
    expect(handleANetNotificationClick(id)).toBe(true);
    expect(getANetPageFocus()).toMatchObject({ id: "", taskId: null });
    // A request of another computer keeps its task: the Tasks destination selects that task.
    const upstream = rememberANetNotification(
      attention({ id: "ask-8", inbox: "aid-2", inboxName: "Studio", taskId: "task-9" }),
    );
    handleANetNotificationClick(upstream);
    expect(getANetPageFocus()).toMatchObject({ id: "ask-8", inbox: "aid-2", taskId: "task-9" });
  });
});
