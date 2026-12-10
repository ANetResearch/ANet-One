import type { Event } from "@anet-one/rpc";
import { ServiceChannels } from "@anet-one/shared";
import { createServiceDescriptor } from "../descriptors.js";

/**
 * ANet Inbox 服务合同（specs/anet-inbox-link.md）。
 *
 * ANet One 不直接与 anet 守护进程或 hub 通信，只经本机常驻的 ANet Inbox。本服务在 Host 内
 * 经 Unix 套接字 `<Inbox 目录>/run/inbox.sock` 调用 Inbox 的本机接口。数据的唯一所有者是
 * Inbox：本服务不缓存、不持久化，每次调用都重新检查套接字。
 */

/** Inbox 不可用的情形。套接字不存在时为 not-installed，此时不连接、不记日志、不自行重试。 */
export type ANetInboxOffline =
  | { readonly state: "not-installed" }
  | { readonly state: "unsupported" }
  | {
      readonly state: "unavailable";
      readonly reason: ANetInboxFailure;
      /** 给界面显示的简短说明（错误码或系统错误），不含凭据。 */
      readonly detail: string;
    };

export type ANetInboxFailure = "connection-failed" | "timeout" | "bad-response" | "inbox-error";

/** 每个方法的返回：连接成功时带数据，否则为离线情形。 */
export type ANetInboxReply<T extends object> =
  | ({ readonly state: "connected" } & T)
  | ANetInboxOffline;

/** `GET /v1/status` 的摘要。 */
export interface ANetInboxIdentity {
  /** Inbox 所服务的 anet 节点 AID。 */
  readonly aid: string;
  readonly name: string;
  readonly version: string;
  /** anet 守护进程是否应答。 */
  readonly nodeUp: boolean;
  readonly nodeVersion: string | null;
  readonly pendingAsks: number;
  readonly devices: number;
}

/** 本人设备组中的一台设备（`GET /v1/devices`）。 */
export interface ANetInboxDevice {
  readonly aid: string;
  /** card、phone、desktop、registrar；未知类型原样保留。 */
  readonly kind: string;
  readonly name: string;
  /** 加入时间，Unix 秒。 */
  readonly added: number;
  /** 最近一次联系，Unix 秒；从未联系为 null。 */
  readonly lastSeen: number | null;
  /** 登记方："local"（Inbox 所在机器）或代为登记的设备 AID。 */
  readonly registeredBy: string | null;
  readonly maxRisk: number;
}

/** Inbox 对一次回答的确认或关闭说明（面板条目的 verdict）。 */
export interface ANetInboxVerdict {
  readonly accepted: boolean | null;
  readonly reason: string | null;
  readonly by: string | null;
  readonly choice: number | null;
  readonly error: string | null;
}

/** 面板中等待本人决定的请求，或最近一分钟内已决定的请求。 */
export interface ANetInboxAsk {
  readonly id: string;
  /** "" 为本机 Inbox 的请求；否则为上游 Inbox 的 AID。 */
  readonly inbox: string;
  readonly inboxName: string;
  /** waiting、answering、answered、closed、expired。 */
  readonly state: string;
  readonly received: number;
  readonly text: string;
  readonly title: string | null;
  readonly agent: string | null;
  readonly thread: string | null;
  /** approval、choice、context。 */
  readonly type: string;
  /** 0 低、1 中、2 高。 */
  readonly risk: number;
  /** 允许它需要本人再次确认（回答带 hold）。 */
  readonly highRisk: boolean;
  readonly category: string | null;
  /** 到期时间，Unix 秒；到期视同拒绝。 */
  readonly expires: number;
  readonly options: readonly string[];
  /** 表示拒绝的选项序号。 */
  readonly deny: number;
  readonly reason: string | null;
  readonly detail: string | null;
  readonly preview: string | null;
  readonly verdict: ANetInboxVerdict | null;
}

/** 一条消息：本机 Inbox 存储的消息，或上游 Inbox 发来的通知、结果与本机发出的提问。 */
export interface ANetInboxMessage {
  readonly id: string;
  /** text、voice、quick、notice、task、ask、status、result、answer、sent 等。 */
  readonly kind: string;
  /** in：来自设备或本人；out：发往设备（Agent 的通知、请求、结果）。 */
  readonly direction: "in" | "out";
  /** 发来该消息的设备 AID（仅 in）。 */
  readonly peer: string | null;
  /** "" 为本机 Inbox；否则为上游 Inbox 的 AID。 */
  readonly inbox: string;
  readonly inboxName: string | null;
  readonly at: number;
  readonly received: number;
  readonly text: string;
  readonly title: string | null;
  readonly agent: string | null;
  readonly thread: string | null;
  readonly replyTo: string | null;
  /** 任务进度（status）或结果（result）的状态。 */
  readonly progress: { readonly state: string; readonly step: string | null } | null;
}

/** 本机作为成员设备所属的上游 Inbox。 */
export interface ANetInboxUpstream {
  readonly aid: string;
  readonly name: string;
}

/** 面板：待决请求、最近条目与本机最近消息。 */
export interface ANetInboxPanel {
  readonly seq: number;
  readonly inboxName: string;
  readonly asks: readonly ANetInboxAsk[];
  /** 面板的最近条目（通知、结果、上游消息），新的在前。 */
  readonly recent: readonly ANetInboxMessage[];
  /** 本机 Inbox 的最近消息（所有会话），旧的在前。 */
  readonly messages: readonly ANetInboxMessage[];
  readonly upstreams: readonly ANetInboxUpstream[];
}

export interface ANetInboxAnswerRequest {
  readonly id: string;
  /** "" 为本机 Inbox 的请求；否则为上游 Inbox 的 AID。 */
  readonly inbox: string;
  /** 选项序号，0–7。 */
  readonly choice: number;
  /** 本人已再次确认；允许高风险请求时必须为 true。 */
  readonly hold: boolean;
}

export interface ANetInboxAnswerResult {
  /** accepted：本机请求已决定；queued：已发往上游 Inbox；refused：Inbox 拒绝了这次回答。 */
  readonly outcome: "accepted" | "queued" | "refused";
  readonly reason: string | null;
  /** 已被其他设备决定时，决定方的名称。 */
  readonly by: string | null;
}

/** 消息的接收方：某个 Inbox 上的 Agent（"" 为本机），或本人的全部设备。 */
export type ANetInboxRecipient =
  | { readonly kind: "agent"; readonly inbox: string }
  | { readonly kind: "devices" };

export interface ANetInboxSendRequest {
  readonly to: ANetInboxRecipient;
  /** 去掉首尾空白后 1–4000 个字符。 */
  readonly text: string;
}

export interface ANetInboxSendResult {
  readonly outcome: "sent" | "refused";
  readonly id: string | null;
  /** 发往全部设备时，Inbox 排队投递的设备数。 */
  readonly devices: number | null;
  readonly reason: string | null;
}

/**
 * 权限桥：ANet One 自己的 Agent 运行时的一次权限请求由本人的设备经 Inbox 决定，
 * 本机请求已按该决定回答，弹窗随之关闭。
 */
export interface ANetInboxPermissionAnswer {
  readonly workspacePath: string;
  readonly workspaceIdentity: string | null;
  readonly sessionId: string;
  /** 运行时的业务 requestId（≡ v4 interactionId）。 */
  readonly requestId: string;
  readonly toolName: string;
  /** allowed：允许一次；denied：拒绝。 */
  readonly decision: "allowed" | "denied";
  /** 作出决定的设备名称；Inbox 未给出时为 null。 */
  readonly device: string | null;
}

export interface IANetInboxService {
  getStatus(): Promise<ANetInboxReply<{ readonly inbox: ANetInboxIdentity }>>;
  listDevices(): Promise<ANetInboxReply<{ readonly devices: readonly ANetInboxDevice[] }>>;
  getPanel(): Promise<ANetInboxReply<{ readonly panel: ANetInboxPanel }>>;
  answerAsk(
    request: ANetInboxAnswerRequest,
  ): Promise<ANetInboxReply<{ readonly answer: ANetInboxAnswerResult }>>;
  sendMessage(
    request: ANetInboxSendRequest,
  ): Promise<ANetInboxReply<{ readonly sent: ANetInboxSendResult }>>;
  /** 权限桥：设备的回答已交给本机的权限请求（界面据此说明由哪台设备回答）。 */
  readonly onDidAnswerPermission: Event<ANetInboxPermissionAnswer>;
}

/** 手机远控经 Host 回答时 Host 给出的拒绝原因：高风险请求只能在电脑或本人设备上允许。 */
export const ANET_INBOX_REMOTE_HIGH_RISK_REFUSAL = "remote_high_risk";

export const IANetInboxService = createServiceDescriptor<IANetInboxService>(
  ServiceChannels.ANetInbox,
);
