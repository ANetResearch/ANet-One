/**
 * ANet Inbox 服务合同的数据类型（contract.ts 的 IANetInboxService 使用；specs/anet-inbox-link.md）。
 * 对外只经 contract.ts 导出。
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
  /** 合同版本（Inbox 0.2.0 起为 "1.1"）；Inbox 0.1.0 不报告，为 null。 */
  readonly contract: string | null;
  /** Inbox 实现的特性（task、question、multi 等）；0.1.0 为空。 */
  readonly features: readonly string[];
}

/** 合同 1.1 的一道问题（form questions）。 */
export interface ANetInboxQuestion {
  readonly text: string;
  readonly header: string | null;
  readonly options: readonly { readonly label: string; readonly description: string | null }[];
  readonly multi: boolean;
  /** 自由文本回答的最大字节数；0 为不接受自由文本。 */
  readonly free: number;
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
  /** 允许时可取的范围（once、task、timed，合同 1.2 起还有 session）；未给出时只有 once。 */
  readonly scopes: readonly string[];
  /**
   * 合同 1.1 的表单：confirm、plan、question、multi、questions、elicitation；1.0 的请求为 null，
   * 按 type 呈现（审批或单选）。
   */
  readonly form: string | null;
  /** 自由文本回答的最大字节数（question、multi、elicitation）；0 为不接受。 */
  readonly free: number;
  /** form multi：可选的个数。 */
  readonly multi: { readonly min: number; readonly max: number } | null;
  /** form questions：各题。 */
  readonly questions: readonly ANetInboxQuestion[];
  /** 请求所属的任务（reply_to）；不属于任务时为 null。 */
  readonly taskId: string | null;
  /** 请求的来源（hook:claude、anet-one、mcp、cli）。 */
  readonly src: string | null;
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
  /** 优先级：0 静默、1 普通、2 紧急；未给出为 null。 */
  readonly priority: number | null;
}

/** 本机作为成员设备所属的上游 Inbox。 */
export interface ANetInboxUpstream {
  readonly aid: string;
  readonly name: string;
  /** 另一个人的电脑（协作授权）：只能允许低风险请求，且只一次。 */
  readonly peer: boolean;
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
  /** 选项序号，0–7。合同 1.1 的回答可以不带选项而带 choices、values 或 text。 */
  readonly choice?: number | null;
  /** 本人已再次确认；允许高风险请求时必须为 true。 */
  readonly hold: boolean;
  /** form multi：所选的选项序号。 */
  readonly choices?: readonly number[];
  /** form questions：每题所选的标签或自由文本。 */
  readonly values?: readonly (readonly string[])[];
  /** 自由文本（question、multi、elicitation），不超过请求的 free 字节。 */
  readonly text?: string;
  /**
   * 允许的范围：once（缺省）、task（本任务中同类操作）或 session（合同 1.2：本会话中同一工具，Bash 为同一
   * 命令；风险至多为中）。
   */
  readonly scope?: "once" | "task" | "session";
  /**
   * 回答的表面：panel（本机窗口，缺省）或 remote-control（手机远控）。手机远控的受限实例
   * 总是自行设定，不采用调用方给出的值。
   */
  readonly via?: "panel" | "remote-control";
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

/**
 * 其他 Agent 需要本人的事项，供窗口没有焦点时的系统通知：新的请求，或失败的任务。内容只有
 * Agent 名称与不超过 120 个字符的摘要，不含详情、预览、计划正文或选项。ANet One 自己的会话的
 * 请求不在其中（ANet One 已为它们通知）。
 */
export interface ANetInboxAttention {
  readonly kind: "decision" | "failed";
  /** 请求 id 或结果消息 id。 */
  readonly id: string;
  /** "" 为本机 Inbox；否则为上游 Inbox 的 AID。 */
  readonly inbox: string;
  readonly inboxName: string;
  readonly agent: string | null;
  readonly summary: string;
  readonly taskId: string | null;
}

/** 任务路由：设备经 Inbox 回答了本机会话的问题或计划审批，回答已交给会话。 */
export interface ANetInboxInteractionAnswer {
  readonly workspacePath: string;
  readonly workspaceIdentity: string | null;
  readonly sessionId: string;
  readonly requestId: string;
  readonly kind: "question" | "plan";
  readonly outcome: "answered" | "skipped" | "approved" | "kept-planning";
  readonly device: string | null;
}
