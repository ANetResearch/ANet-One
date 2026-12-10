import type {
  ANetInboxDevice,
  ANetInboxMessage,
  ANetInboxPanel,
  ANetInboxRecipient,
} from "@anet-one/services";
import { shortAid } from "@/anet-link/domain/devices.js";

/**
 * 会话：本机 Inbox 的消息按 thread 分组（每个 thread 是与一个 Agent 的会话），
 * 本机所属的每个上游 Inbox 各为一个会话（它的最近条目来自面板）。纯函数，不持有状态。
 */

/** 回答、已读、关闭是协议回执，不作为会话内容显示。 */
const HIDDEN_KINDS = new Set(["answer", "read", "close"]);
/** 文本为空时仍有意义的类型（进度、结果、语音）。 */
const KINDS_WITHOUT_TEXT = new Set(["status", "result", "voice"]);
/** Inbox 的消息正文上限（contract.MaxTextRunes）。 */
export const ANET_MESSAGE_MAX_CHARACTERS = 4000;

export interface ANetConversationEntry {
  readonly key: string;
  /** agent：Agent 或 Inbox 发往设备的；owner：本人从设备或本机发出的。 */
  readonly from: "agent" | "owner";
  /** 作者名；null 表示本人在这台电脑上发出。 */
  readonly author: string | null;
  readonly kind: string;
  readonly text: string;
  readonly title: string | null;
  readonly progress: ANetInboxMessage["progress"];
  readonly receivedMs: number;
}

export interface ANetConversation {
  readonly key: string;
  /** "" 为本机 Inbox；否则为上游 Inbox 的 AID。 */
  readonly inbox: string;
  readonly thread: string | null;
  readonly title: string;
  readonly lastActivityMs: number | null;
  readonly entries: readonly ANetConversationEntry[];
}

function isShown(message: ANetInboxMessage): boolean {
  if (HIDDEN_KINDS.has(message.kind)) return false;
  return (
    message.text.trim() !== "" || message.title !== null || KINDS_WITHOUT_TEXT.has(message.kind)
  );
}

interface AuthorContext {
  readonly deviceNames: ReadonlyMap<string, string>;
  readonly selfAid: string | null;
  readonly inboxName: string;
}

/**
 * 本机消息：out 是 Inbox 发往设备的（Agent 的通知、请求、结果），in 是本人从设备或本机发出的。
 * 上游条目：in 是上游 Inbox 发来的（它的 Agent），out 是本人向它提的问题（kind sent）。
 */
function isFromAgent(message: ANetInboxMessage): boolean {
  return (message.inbox === "") === (message.direction === "out");
}

function authorOf(message: ANetInboxMessage, context: AuthorContext): string | null {
  if (isFromAgent(message)) return message.agent ?? message.inboxName ?? context.inboxName;
  if (message.peer === null || message.inbox !== "") return null;
  if (context.selfAid !== null && message.peer === context.selfAid) return null;
  return context.deviceNames.get(message.peer) ?? shortAid(message.peer);
}

function toEntry(message: ANetInboxMessage, context: AuthorContext): ANetConversationEntry {
  return {
    key: `${message.inbox}:${message.direction}:${message.id}`,
    from: isFromAgent(message) ? "agent" : "owner",
    author: authorOf(message, context),
    kind: message.kind,
    text: message.text,
    title: message.title,
    progress: message.progress,
    receivedMs: message.received * 1000,
  };
}

export function buildConversations(input: {
  panel: ANetInboxPanel;
  devices: readonly ANetInboxDevice[] | null;
  selfAid: string | null;
}): ANetConversation[] {
  const { panel } = input;
  const context: AuthorContext = {
    deviceNames: new Map((input.devices ?? []).map((device) => [device.aid, device.name])),
    selfAid: input.selfAid,
    inboxName: panel.inboxName,
  };
  const byThread = new Map<string, ANetInboxMessage[]>();
  for (const message of panel.messages) {
    if (!isShown(message)) continue;
    const thread = message.thread ?? "";
    byThread.set(thread, [...(byThread.get(thread) ?? []), message]);
  }
  const local: ANetConversation[] = [...byThread.entries()].map(([thread, messages]) => {
    const sorted = [...messages].sort((a, b) => a.received - b.received);
    const agentName = [...sorted].reverse().find((message) => message.agent !== null)?.agent;
    return {
      key: `local:${thread}`,
      inbox: "",
      thread: thread === "" ? null : thread,
      title: agentName ?? (thread === "" ? panel.inboxName : thread),
      lastActivityMs: (sorted.at(-1)?.received ?? 0) * 1000,
      entries: sorted.map((message) => toEntry(message, context)),
    };
  });
  const upstream: ANetConversation[] = panel.upstreams.map((inbox) => {
    const messages = panel.recent
      .filter((message) => message.inbox === inbox.aid && isShown(message))
      .sort((a, b) => a.received - b.received);
    return {
      key: `upstream:${inbox.aid}`,
      inbox: inbox.aid,
      thread: null,
      title: inbox.name,
      lastActivityMs: messages.length > 0 ? messages.at(-1)!.received * 1000 : null,
      entries: messages.map((message) => toEntry(message, context)),
    };
  });
  return [...local, ...upstream].sort(
    (a, b) => (b.lastActivityMs ?? -1) - (a.lastActivityMs ?? -1) || a.key.localeCompare(b.key),
  );
}

export type ANetRecipientOption =
  | {
      readonly key: string;
      readonly recipient: ANetInboxRecipient;
      readonly target: "local-agent";
      readonly name: string;
    }
  | {
      readonly key: string;
      readonly recipient: ANetInboxRecipient;
      readonly target: "upstream-agent";
      readonly name: string;
    }
  | { readonly key: string; readonly recipient: ANetInboxRecipient; readonly target: "devices" };

export const ANET_DEVICES_RECIPIENT_KEY = "devices";

export function recipientKeyOf(inbox: string): string {
  return `agent:${inbox}`;
}

/** 接收方：本机的 Agent、各上游 Inbox 的 Agent、本人的全部设备（Inbox 不支持单独发给一台设备）。 */
export function buildRecipients(panel: ANetInboxPanel): ANetRecipientOption[] {
  return [
    {
      key: recipientKeyOf(""),
      recipient: { kind: "agent", inbox: "" },
      target: "local-agent",
      name: panel.inboxName,
    },
    ...panel.upstreams.map(
      (inbox): ANetRecipientOption => ({
        key: recipientKeyOf(inbox.aid),
        recipient: { kind: "agent", inbox: inbox.aid },
        target: "upstream-agent",
        name: inbox.name,
      }),
    ),
    { key: ANET_DEVICES_RECIPIENT_KEY, recipient: { kind: "devices" }, target: "devices" },
  ];
}

export type ANetDraftCheck =
  | { readonly ok: true; readonly text: string }
  | { readonly ok: false; readonly reason: "empty" | "too-long" };

export function checkDraft(draft: string): ANetDraftCheck {
  const text = draft.trim();
  if (text === "") return { ok: false, reason: "empty" };
  if ([...text].length > ANET_MESSAGE_MAX_CHARACTERS) return { ok: false, reason: "too-long" };
  return { ok: true, text };
}
