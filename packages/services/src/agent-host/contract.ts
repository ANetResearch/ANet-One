import type { Event } from "@anet-one/rpc";
import { ServiceChannels } from "@anet-one/shared";
import { createServiceDescriptor } from "../descriptors.js";

/*
 * 本机 Agent 协调器（agent-host）的公共合同：会话之间的订阅与通知、消息信箱、Inbox 任务映射的持久化、
 * 创建排队与工作上限。协调器只属于这台电脑（desktop-local 与 standalone-server 的 Host），状态存在
 * {appConfigDir}/agent-host/coordinator.sqlite。窗口经 IAgentHostService 只读取状态。
 */

/**
 * 会话的引用；computer 缺省即这台电脑。带 computer 的引用是交给本人另一台电脑的子任务（sessionId 为
 * 子任务的 id，workspacePath 为空）。
 */
export interface AgentHostSessionRef {
  readonly workspacePath: string;
  readonly workspaceIdentity?: string;
  readonly sessionId: string;
  /** 会话所在电脑的 AID；缺省为这台电脑。 */
  readonly computer?: string;
}

/** 订阅关心的事件：完成、失败（含被停止）、等待本人。 */
export type AgentHostNoticeEvent = "finished" | "failed" | "needs_you";
export const AGENT_HOST_NOTICE_EVENTS: readonly AgentHostNoticeEvent[] = [
  "finished",
  "failed",
  "needs_you",
];

/** 收件人正在工作时消息的处理方式：并入当前工作（下一步读到）或等当前一步结束。 */
export type AgentHostMessageBehaviour = "join" | "after" | "interrupt";

/** 信箱行的状态。delivered 只为去重保留一段时间（AGENT_HOST_DEDUP_WINDOW_MS），随后删除。 */
export type AgentHostMailboxState = "queued" | "delivering" | "held" | "delivered";

/** 发件人：会话、本人的设备、本人，或协调器自己（关于排队创建的说明，不含任何 Agent 的正文）。 */
export type AgentHostSender =
  | { readonly kind: "session"; readonly session: AgentHostSessionRef }
  | { readonly kind: "device"; readonly deviceId: string; readonly name?: string }
  | { readonly kind: "owner" }
  | { readonly kind: "host" };

/** 发件时发件人的权限上限（会话模式）；入队时固定，之后不放宽。 */
export type AgentHostCeiling = "plan" | "build" | "edit" | "guarded" | "yolo" | "unknown";

/** 权限上限的次序：plan 最窄，yolo 最宽；unknown 无法比较。 */
export const AGENT_HOST_CEILING_RANK: Readonly<
  Record<Exclude<AgentHostCeiling, "unknown">, number>
> = { plan: 0, build: 1, edit: 2, guarded: 2, yolo: 3 };

/* ── 规则与起始值（spec-base 5.3、决定 D5）──────────────────────────────────────── */

/** 每个收件人最多排队的消息。 */
export const MAX_AGENT_QUEUE_DEPTH = 100;
/** 一阵消息的合并：安静 2 秒后投递，从第一条起最多等 10 秒。 */
export const AGENT_HOST_COALESCE_QUIET_MS = 2_000;
export const AGENT_HOST_COALESCE_MAX_MS = 10_000;
/** 带去重键的消息（设备消息的 Inbox 消息 id、通知的回合）在这段时间内只接收一次。 */
export const AGENT_HOST_DEDUP_WINDOW_MS = 10 * 60_000;
/**
 * 不带键的消息（会话之间）只在很短的时间内按正文去重：只挡住同一句话的连发，不挡住隔一会儿再说的
 * 「继续」。同一请求的重试按自己的 id 识别，不靠正文。
 */
export const AGENT_HOST_TEXT_DEDUP_WINDOW_MS = 5_000;
/** 保留期限（spec-base 4.2 第 8 条）：held 行 7 天；订阅与任务映射 30 天未更新即删除，映射至多 1,000 条。 */
export const AGENT_HOST_HELD_MAX_AGE_MS = 7 * 24 * 60 * 60_000;
export const AGENT_HOST_SUBSCRIPTION_MAX_AGE_MS = 30 * 24 * 60 * 60_000;
export const AGENT_HOST_TASK_LINK_MAX_AGE_MS = 30 * 24 * 60 * 60_000;
export const AGENT_HOST_MAX_TASK_LINKS = 1_000;
/** 通知正文：最后回复与错误的字符上限。 */
export const AGENT_HOST_NOTICE_REPLY_CHARS = 4_000;
export const AGENT_HOST_NOTICE_ERROR_CHARS = 2_000;
/** 回环保护：记住的回合数与会话数上限。 */
export const AGENT_HOST_LOOP_REMEMBERED_TURNS = 50;
export const AGENT_HOST_LOOP_MAX_AGENTS = 200;
/** 工作上限（D5）：每个任务同时工作的子任务数、这台电脑同时工作的 Agent 数。 */
export const MAX_WORKING_SUBTASKS_PER_TASK = 4;
export const MAX_WORKING_AGENTS_PER_COMPUTER = 8;
/** 超过上限时最多排队的创建请求。 */
export const MAX_QUEUED_CREATIONS = 32;
/** 交接说明（brief）的字节上限。 */
export const AGENT_HOST_BRIEF_MAX_BYTES = 12 * 1024;

/* ── 发件人看到的一句话（英文为模型可见文本；界面另行本地化）──────────────────────── */

export const AGENT_HOST_FEEDBACK = {
  joined: "Joined the current work; it will be read at the next step.",
  after: "Will be read after the current step.",
  started: "Delivered; the session starts working on it now.",
  duplicate: "This message was already received. Do not send it again.",
  full: `The session already has ${MAX_AGENT_QUEUE_DEPTH} messages waiting; this one was not queued. Wait for its reply before you send more.`,
  creationQueued: (position: number, reason: "task" | "computer") =>
    reason === "task"
      ? `Queued as number ${position}: this task already has ${MAX_WORKING_SUBTASKS_PER_TASK} subtasks working. It starts when one finishes, and you will be notified. Do not create it again.`
      : `Queued as number ${position}: this computer already has ${MAX_WORKING_AGENTS_PER_COMPUTER} agents working. It starts when one finishes, and you will be notified. Do not create it again.`,
  creationRefused: `Not created: ${MAX_QUEUED_CREATIONS} creations are already waiting. Wait for a subtask to finish before you create another.`,
  subscribed: "You will be notified when it finishes, fails or needs the owner.",
  alreadySettled:
    "It has already finished; its result is in operations. Later turns of that session will be notified.",
  ceilingNarrower: (sender: string, recipient: string) =>
    `Not delivered: this session works in ${sender} mode and the recipient in ${recipient} mode, which allows more. A message cannot gain permissions; ask the owner to send it.`,
  ceilingUnknown:
    "Not delivered: the permissions of this session or of the recipient could not be confirmed. Ask the owner to send it.",
  subscriptionRefused:
    "Not subscribed: a session cannot follow itself or a session that started it.",
  subscriptionLimit: `Not subscribed: this session already follows ${AGENT_HOST_LOOP_MAX_AGENTS} sessions.`,
} as const;

/* ── 窗口读取的状态 ─────────────────────────────────────────────────────────────── */

/** 一个任务的协作状态：子任务、等待中的消息与排队的创建。 */
export interface AgentHostTaskActivity {
  readonly session: AgentHostSessionRef;
  /** 这个会话启动并跟随的会话（CreateSession 建立的子任务）。 */
  readonly subtasks: readonly {
    readonly session: AgentHostSessionRef;
    readonly working: boolean;
    readonly notify: boolean;
  }[];
  /** 正在工作的子任务数：界面在「进行中」下显示「等待子任务」。 */
  readonly workingSubtasks: number;
  /** 发给这个会话、尚未投递的消息与通知。 */
  readonly mailbox: { readonly queued: number; readonly held: number };
  /** 这个任务排队等待上限的创建请求。 */
  readonly queuedCreations: number;
}

/** 这台电脑的工作量与上限。 */
export interface AgentHostComputerLoad {
  readonly workingAgents: number;
  readonly maxWorkingAgents: number;
  readonly maxWorkingSubtasksPerTask: number;
  readonly queuedCreations: number;
}

/** 本人的电脑（ListComputers 与界面共用）。 */
export interface AgentHostComputer {
  /** 电脑的 AID；这台电脑在 Inbox 不可用时缺省。 */
  readonly aid?: string;
  readonly name: string;
  readonly thisComputer: boolean;
  /** 现在是否可达：这台电脑恒为 true；其他电脑的在线状态 Inbox 尚未提供，为 null。 */
  readonly available: boolean | null;
  /**
   * 现在能否把子任务交给它：这台电脑恒为 true；其他电脑要求这台电脑与 Inbox 的链接就绪（Inbox 0.4、
   * 任务路由开启）且那台电脑能接收子任务。那台电脑上为这台电脑设的开关在这里看不到，发出时才检查。
   */
  readonly acceptsWork: boolean;
}

export interface AgentHostChange {
  /** 状态变化的会话；缺省表示全局（工作量、电脑）变化。 */
  readonly session?: AgentHostSessionRef;
}

/** 窗口经 RPC 读取的只读服务。 */
export interface IAgentHostService {
  getTaskActivity(session: AgentHostSessionRef): Promise<AgentHostTaskActivity>;
  getComputerLoad(): Promise<AgentHostComputerLoad>;
  listComputers(): Promise<readonly AgentHostComputer[]>;
  readonly onDidChange: Event<AgentHostChange>;
}

export const IAgentHostService = createServiceDescriptor<IAgentHostService>(
  ServiceChannels.AgentHost,
);

/** 两个引用是否指向同一个会话（workspaceIdentity 优先于路径）。 */
export function agentHostSessionKey(ref: AgentHostSessionRef): string {
  return `${ref.computer ?? ""}\u0000${ref.workspaceIdentity?.trim() || ref.workspacePath}\u0000${ref.sessionId}`;
}
