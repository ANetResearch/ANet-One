import type { SessionSummary } from "@anet-one/shared/anet-one-protocol-v4";
import type {
  AgentHostCeiling,
  AgentHostComputer,
  AgentHostMessageBehaviour,
  AgentHostNoticeEvent,
  AgentHostSender,
  AgentHostSessionRef,
  IAgentHostService,
} from "./contract.js";
import type { AgentHostComputerResolution, AgentHostInboxComputers } from "./computers.js";
import type {
  AgentHostDelegationOutcome,
  AgentHostDelegationRequest,
  AgentHostInboxDelegations,
} from "./delegationTypes.js";
import type { AgentHostStore } from "./store.js";

/* 协调器（coordinator.ts）的 Host 内部类型：投递端口、选项、消息与创建的接纳结果。 */

export interface AgentHostDelivery {
  /** 稳定 id：同一批行重试时 id 不变（只用自己的 id 重试）。 */
  readonly id: string;
  readonly text: string;
  /** join：并入收件人当前的工作（guide）；after：等当前一步结束（queue）。 */
  readonly behaviour: "join" | "after";
  /**
   * 会话作者的来源。一次投递只含一种来源：会话的行按会话分开投递，绝不与本人的行合并，
   * 所以 Agent 写的正文不会被当作本人的输入（spec-base 8「每条消息标明来源」）。
   */
  readonly source?: { readonly kind: "session"; readonly sessionId: string };
  /** 本人的输入（设备消息）：可以按本人的意思继续暂停的队列。只含本人的行。 */
  readonly ownerInput: boolean;
}

export type AgentHostDeliveryOutcome = "accepted" | "rejected" | "unavailable";

export interface AgentHostCoordinatorOptions {
  readonly store: AgentHostStore;
  deliver(
    recipient: AgentHostSessionRef,
    delivery: AgentHostDelivery,
  ): Promise<AgentHostDeliveryOutcome>;
  /** 通知正文：会话标题、最后回复与错误；读不到时为 null。 */
  readSessionDetail?(session: AgentHostSessionRef): Promise<{
    readonly title?: string;
    readonly lastReply?: string;
    readonly error?: string;
  } | null>;
  /** 收件人自己的会话队列长度；读不到时为 null。 */
  readQueueLength?(session: AgentHostSessionRef): Promise<number | null>;
  /**
   * 任务列表中的状态：archived 时会话的行保留（held），deleted 时删除；unknown（不在任务列表或读不到）
   * 照常投递。
   */
  readTaskState?(
    session: AgentHostSessionRef,
  ): Promise<"active" | "archived" | "deleted" | "unknown">;
  readonly inbox?: AgentHostInboxComputers;
  /** 交给本人其他电脑的子任务（Inbox 合同 1.3）；缺省时其他电脑不可用。 */
  readonly delegations?: AgentHostInboxDelegations;
  readonly now?: () => number;
  readonly setTimer?: (run: () => void, ms: number) => unknown;
  readonly clearTimer?: (handle: unknown) => void;
  readonly logger?: { warn(message: string): void; debug?(message: string): void };
}

export interface AgentHostMessageInput {
  readonly recipient: AgentHostSessionRef;
  readonly sender: AgentHostSender;
  readonly text: string;
  readonly behaviour: AgentHostMessageBehaviour;
  readonly ceiling: AgentHostCeiling;
  readonly attachments?: readonly unknown[];
  /**
   * 去重键：给出时与发件人、收件人一起组成指纹（设备消息的 Inbox 消息 id、通知的回合），
   * 缺省时用正文（会话之间的消息：10 分钟内相同正文只接收一次）。
   */
  readonly key?: string;
}

export type AgentHostAdmission =
  | {
      readonly status: "accepted";
      readonly id: string;
      readonly recipientWorking: boolean;
      readonly feedback: string;
    }
  | { readonly status: "retry"; readonly id: string; readonly feedback: string }
  | { readonly status: "duplicate" | "full"; readonly feedback: string };

export type AgentHostCreationAdmission =
  | { readonly kind: "start"; readonly reservation: string }
  | { readonly kind: "queue"; readonly reason: "task" | "computer" }
  | { readonly kind: "refused"; readonly feedback: string };

export interface AgentHostCoordinator {
  readonly service: IAgentHostService;
  sessionsChanged(
    workspace: { readonly workspacePath: string; readonly workspaceIdentity?: string },
    sessions: readonly SessionSummary[],
  ): void;
  /** 会话开始等待本人（权限、问题或计划）。 */
  needsYou(
    session: AgentHostSessionRef,
    request: { readonly requestId: string; readonly kind: string },
  ): void;
  subscribe(input: {
    readonly subscriber: AgentHostSessionRef;
    readonly target: AgentHostSessionRef;
    readonly events?: readonly AgentHostNoticeEvent[];
    readonly boundToParent: boolean;
  }): { readonly status: "subscribed" | "refused"; readonly feedback: string };
  /** 直接投递的消息（SendToSession）：登记、去重与深度检查；调用方随后投递并 settleMessage。 */
  admitMessage(input: AgentHostMessageInput & { readonly id: string }): Promise<AgentHostAdmission>;
  settleMessage(id: string, delivered: boolean): void;
  /** 经合并投递的消息（设备消息、通知）。 */
  enqueueMessage(input: AgentHostMessageInput): Promise<AgentHostAdmission>;
  /**
   * 本人取消了任务（Inbox 的 inbound.ended）：丢弃尚在合并窗口中的本人与设备消息，免得取消之后再
   * 开一轮。返回丢弃的条数。
   */
  discardOwnerMessages(recipient: AgentHostSessionRef): number;
  /** remote：交给另一台电脑的创建，只受任务上限（不占这台电脑的 Agent 名额）。 */
  admitCreation(
    creator: AgentHostSessionRef | undefined,
    remote?: boolean,
  ): AgentHostCreationAdmission;
  /** 创建已发出：预留绑定到会话（会话出现在 sessions-index 后释放），失败时释放。 */
  bindReservation(reservation: string, session: AgentHostSessionRef | undefined): void;
  /** 排队一个超过上限的创建；返回它在队列中的位置（从 1 起）与给创建者的一句话。 */
  queueCreation(input: {
    readonly creator: AgentHostSessionRef | undefined;
    readonly reason: "task" | "computer";
    readonly notify: boolean;
    readonly remote?: boolean;
    start(): Promise<AgentHostSessionRef | undefined>;
    /** 协调器取消这个排队的创建时调用（创建者被停止或删除）。 */
    dropped?(): void;
  }): { readonly position: number; readonly feedback: string };
  isWorking(session: AgentHostSessionRef): boolean;
  /** The parent task (the session that created this one as its subtask); undefined if none. */
  parentOf(session: AgentHostSessionRef): AgentHostSessionRef | undefined;
  resolveComputer(computer: string | undefined): Promise<AgentHostComputerResolution>;
  /**
   * CreateSession 到本人的另一台电脑（spec-base 6.6）：一跳、任务上限（D5）、经 Inbox 发出，进展与结果
   * 以通知送达创建者。
   */
  delegateCreation(request: AgentHostDelegationRequest): Promise<AgentHostDelegationOutcome>;
  /** 这个创建者已知的子任务（同一请求的重试，即使 Inbox 暂时不在）：那台电脑的 AID 与名字。 */
  knownDelegation(
    id: string,
    creator: AgentHostSessionRef,
  ): { readonly aid: string; readonly name: string } | undefined;
  /** 会话从 source 分叉或由它创建：继承「运行着委托来的工作」，一跳规则据此拒绝再委托。 */
  inheritOrigin(source: AgentHostSessionRef, child: AgentHostSessionRef): Promise<void>;
  listComputers(): Promise<AgentHostComputer[]>;
  readonly taskLinks: {
    load(): readonly { readonly taskId: string; readonly session: AgentHostSessionRef }[];
    save(taskId: string, session: AgentHostSessionRef): void;
  };
  dispose(): void;
}

/** 排队等待上限的创建（协调器内部）。 */
export interface QueuedCreation {
  readonly id: string;
  readonly creator: AgentHostSessionRef | undefined;
  readonly rootKey: string | undefined;
  readonly reason: "task" | "computer";
  readonly notify: boolean;
  /** 交给另一台电脑：不占这台电脑的 Agent 名额，通知由委托自己发出。 */
  readonly remote?: boolean;
  start(): Promise<AgentHostSessionRef | undefined>;
  /** 协调器取消了它（创建者被停止或删除）。 */
  dropped?(): void;
}
