import type {
  ANetInboxAnswerResult,
  ANetInboxAsk,
  ANetInboxDevice,
  ANetInboxIdentity,
  ANetInboxMessage,
  ANetInboxPanel,
  ANetInboxVerdict,
} from "./contract.js";
import {
  wireVerdictSchema,
  type WireAck,
  type WireDevice,
  type WireMessage,
  type WirePanel,
  type WirePanelItem,
  type WireStatus,
  type WireStoredMessage,
} from "./inboxWire.js";

/** Inbox 的应答到服务合同的纯映射；空字符串统一为 null，避免界面区分两种「没有」。 */

const textOrNull = (value: string | undefined): string | null => (value ? value : null);

export function mapIdentity(status: WireStatus): ANetInboxIdentity {
  return {
    aid: status.aid,
    name: status.name,
    version: status.version,
    nodeUp: status.node_up,
    nodeVersion: textOrNull(status.node_version),
    pendingAsks: status.pending?.length ?? 0,
    devices: status.devices.length,
  };
}

export function mapDevice(device: WireDevice): ANetInboxDevice {
  return {
    aid: device.aid,
    kind: device.kind,
    name: device.name,
    added: device.added,
    lastSeen: device.last_seen && device.last_seen > 0 ? device.last_seen : null,
    registeredBy: textOrNull(device.via),
    maxRisk: device.max_risk,
  };
}

function mapVerdict(raw: unknown): ANetInboxVerdict | null {
  if (raw === undefined || raw === null) return null;
  const parsed = wireVerdictSchema.safeParse(raw);
  if (!parsed.success) return null;
  return {
    accepted: parsed.data.accepted ?? null,
    reason: textOrNull(parsed.data.reason),
    by: textOrNull(parsed.data.by),
    choice: parsed.data.choice ?? null,
    error: textOrNull(parsed.data.error),
  };
}

/** 面板中的请求；没有 ask 对象的条目不是请求，跳过。 */
export function mapAsk(item: WirePanelItem): ANetInboxAsk | null {
  const ask = item.message.ask;
  if (!ask) return null;
  return {
    id: item.id,
    inbox: item.inbox,
    inboxName: item.inbox_name,
    state: item.state,
    received: item.received,
    text: item.message.text ?? "",
    title: textOrNull(item.message.title),
    agent: textOrNull(item.message.agent),
    thread: textOrNull(item.message.thread),
    type: ask.type,
    risk: ask.risk,
    // 与 Inbox 的 contract.HighRisk 相同：风险 2 或原文外发（p0raw）。
    highRisk: ask.risk >= 2 || ask.kind === "p0raw",
    category: textOrNull(ask.category),
    expires: ask.expires,
    options: ask.options ?? [],
    deny: ask.deny,
    reason: textOrNull(ask.reason),
    detail: textOrNull(ask.detail),
    preview: textOrNull(ask.preview),
    verdict: mapVerdict(item.verdict),
  };
}

function mapProgress(message: WireMessage): ANetInboxMessage["progress"] {
  if (message.status) {
    return { state: message.status.state, step: textOrNull(message.status.step) };
  }
  if (message.result) return { state: message.result.state, step: null };
  return null;
}

function mapMessageBody(
  message: WireMessage,
): Omit<ANetInboxMessage, "direction" | "peer" | "inbox" | "inboxName" | "received"> {
  return {
    id: message.id,
    kind: message.kind,
    at: message.at,
    text: message.text ?? "",
    title: textOrNull(message.title),
    agent: textOrNull(message.agent),
    thread: textOrNull(message.thread),
    replyTo: textOrNull(message.reply_to),
    progress: mapProgress(message),
  };
}

/** 面板最近条目：上游 Inbox 发来的消息为 in；本机发出的通知、结果与本人向上游的提问为 out。 */
export function mapPanelItem(item: WirePanelItem): ANetInboxMessage {
  const fromUpstream = item.inbox !== "" && item.message.kind !== "sent";
  return {
    ...mapMessageBody(item.message),
    direction: fromUpstream ? "in" : "out",
    peer: fromUpstream ? item.inbox : null,
    inbox: item.inbox,
    inboxName: textOrNull(item.inbox_name),
    received: item.received,
  };
}

export function mapStoredMessage(stored: WireStoredMessage): ANetInboxMessage {
  return {
    ...mapMessageBody(stored.message),
    direction: stored.dir === "in" ? "in" : "out",
    peer: textOrNull(stored.peer),
    inbox: "",
    inboxName: null,
    received: stored.received,
  };
}

export function mapPanel(panel: WirePanel, messages: readonly WireStoredMessage[]): ANetInboxPanel {
  return {
    seq: panel.seq,
    inboxName: panel.name,
    asks: panel.asks.flatMap((item) => {
      const ask = mapAsk(item);
      return ask ? [ask] : [];
    }),
    recent: panel.recent.map(mapPanelItem),
    messages: messages.map(mapStoredMessage),
    upstreams: panel.inboxes.map((upstream) => ({ aid: upstream.aid, name: upstream.name })),
  };
}

/**
 * contract.Ack 到回答结果：本机请求返回仲裁结果（accepted 为真即已决定）；
 * 发往上游的回答返回 {state: "queued"}，结果稍后出现在面板中。
 */
export function mapAnswerAck(ack: WireAck): ANetInboxAnswerResult {
  if (ack.accepted === true) return { outcome: "accepted", reason: null, by: textOrNull(ack.by) };
  if (ack.accepted === undefined && ack.state === "queued") {
    return { outcome: "queued", reason: null, by: null };
  }
  return { outcome: "refused", reason: textOrNull(ack.reason), by: textOrNull(ack.by) };
}
