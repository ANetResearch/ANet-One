import type { ANetInboxAsk, ANetInboxMessage, ANetInboxReply } from "./types.js";

/**
 * ANet Inbox 服务合同（contract.ts 的 IANetInboxService）中任务与路由策略的部分（Inbox 0.2.0 起，
 * 合同 1.1；specs/anet-inbox-link.md「Tasks destination」「Routing tab」）。IANetInboxService 继承
 * IANetInboxTaskOperations，对外只经 contract.ts 导出。
 */

/** 任务的最新进度（合同 1.1 的 status）。 */
export interface ANetInboxTaskProgress {
  /** queued、running、waiting、done、failed、cancelled。 */
  readonly state: string;
  /** started、step、milestone、waiting、resumed；1.0 的进度为 null。 */
  readonly event: string | null;
  readonly step: string | null;
  readonly n: number | null;
  readonly of: number | null;
  readonly percent: number | null;
}

/** 本机 ANet One 会话：任务路由为本机会话建立的任务指向它，界面据此打开对话而不是重复显示。 */
export interface ANetInboxSessionRef {
  readonly workspacePath: string;
  readonly workspaceIdentity: string | null;
  readonly sessionId: string;
}

/** 本人看到的一个任务（GET /v1/tasks）：本机 Inbox 的全部 Agent 的任务。 */
export interface ANetInboxTask {
  readonly id: string;
  readonly thread: string;
  readonly title: string;
  /** 设备提交的任务的原文（与标题不同时）。 */
  readonly text: string | null;
  /** open、claimed、done、failed、cancelled。 */
  readonly state: string;
  /** claude-code、anet-one、mcp、cli、scheduler；设备提交的任务为 null。 */
  readonly app: string | null;
  readonly agent: string | null;
  /** 提交任务的设备名称。 */
  readonly from: string | null;
  /** 本任务跟进的已结束任务。 */
  readonly after: string | null;
  readonly created: number;
  readonly updated: number;
  readonly progress: ANetInboxTaskProgress | null;
  readonly result: string | null;
  /** 任务正在等待的请求 id。 */
  readonly waiting: readonly string[];
  /** 已结束的一轮会话中等待下一轮的本人消息数。 */
  readonly held: number;
  /** 本机 ANet One 会话的任务：所属会话；其他任务为 null。 */
  readonly session: ANetInboxSessionRef | null;
  /**
   * 合同 1.2：所属 Agent 会话（Claude Code 等）的不透明键（s-…），界面据此把各轮归入会话；没有会话的
   * 应用与较早的 Inbox 为 null 或缺省。与 session（本机 ANet One 会话）无关。
   */
  readonly sessionKey?: string | null;
  /** 合同 1.2：本轮在会话中的轮次，从 1 起。 */
  readonly turn?: number | null;
  /** 合同 1.2：本轮的提示（按 redact 规则遮盖，至多 1000 字节）；策略 prompts 关闭时没有。 */
  readonly prompt?: string | null;
  /** 合同 1.2：owner（本人输入）或 system（运行环境注入）。 */
  readonly origin?: "owner" | "system" | null;
}

/** 本人发给任务的一条消息（来自任一设备或本机）。 */
export interface ANetInboxTaskInput {
  readonly id: string;
  readonly text: string;
  readonly at: number;
  /** 发出的设备名称；本机为 null。 */
  readonly from: string | null;
  /** Agent 已经取走。 */
  readonly taken: boolean;
}

/** 一个请求的结局（GET /v1/ask）。 */
export interface ANetInboxAskOutcome {
  /** waiting、allowed、denied、chosen、expired、cancelled。 */
  readonly state: string;
  readonly choice: number | null;
  readonly option: string | null;
  readonly choices: readonly number[];
  /** 问题类表单：每题所选的标签或自由文本。 */
  readonly values: readonly (readonly string[])[];
  readonly text: string | null;
  readonly by: string | null;
  /** 回答的表面（app、notification、card、panel、remote-control 等）。 */
  readonly via: string | null;
  /** 不经询问而允许它的授权 id。 */
  readonly grant: string | null;
  readonly scope: string | null;
}

export interface ANetInboxTaskAsk {
  readonly ask: ANetInboxAsk;
  /** 读不到时为 null。 */
  readonly outcome: ANetInboxAskOutcome | null;
}

/** 一个任务的详情：对话（Agent 与本人的文字、进度与结果）、请求与本人的消息。 */
export interface ANetInboxTaskDetail {
  readonly task: ANetInboxTask;
  /** 与任务有关的消息，旧的在前。 */
  readonly messages: readonly ANetInboxMessage[];
  readonly asks: readonly ANetInboxTaskAsk[];
  readonly inputs: readonly ANetInboxTaskInput[];
}

export type ANetInboxTaskListState = "open" | "ended" | "all";

export interface ANetInboxTaskMessageResult {
  /** input：交给任务；accepted：任务已结束，开始了一个后续任务；refused：Inbox 拒绝。 */
  readonly outcome: "input" | "accepted" | "refused";
  readonly id: string | null;
  readonly reason: string | null;
}

export interface ANetInboxTaskActionResult {
  /** done：已取消或已开始后续任务；refused：Inbox 拒绝（原因见 reason）。 */
  readonly outcome: "done" | "refused";
  readonly id: string | null;
  readonly reason: string | null;
}

/** 路由策略中的设备类别。 */
export type ANetRoutingClass = "card" | "phone" | "desktop";
export const ANET_ROUTING_CLASSES: readonly ANetRoutingClass[] = ["card", "phone", "desktop"];

/** 一类设备接收的消息类别。 */
export interface ANetInboxRoutingSwitches {
  readonly decisions: boolean;
  readonly lifecycle: boolean;
  readonly progress: boolean;
  readonly conversation: boolean;
}

export type ANetRoutingDecisionMode = "always" | "away" | "never";
export type ANetRoutingProgressMode = "milestones" | "all" | "off";
export type ANetRoutingQuietAsks = "hold" | "quiet" | "deliver";

/** 按 thread 匹配的 Agent 规则；第一条匹配的规则生效。 */
export interface ANetInboxRoutingAgentRule {
  /** thread 或带 * 的模式（claude:*）。 */
  readonly thread: string;
  readonly routing: boolean;
  readonly approvals: ANetRoutingDecisionMode;
  readonly questions: ANetRoutingDecisionMode;
  readonly progress: ANetRoutingProgressMode;
  readonly cardTitles: boolean;
}

export interface ANetInboxRoutingQuiet {
  readonly on: boolean;
  /** HH:MM，本机时区。 */
  readonly from: string;
  readonly to: string;
  readonly asks: ANetRoutingQuietAsks;
}

/**
 * 本人的路由策略（GET /v1/routing，Inbox 0.2.0 起）。每项都是本人的开关；策略保存在 Inbox，
 * 对所有 Agent 同样适用。缺少的字段按 Inbox 的缺省值补齐。
 */
export interface ANetInboxRouting {
  readonly classes: Readonly<Record<ANetRoutingClass, ANetInboxRoutingSwitches>>;
  /** 单台设备覆盖其类别的开关（只显示，不在本页修改）。 */
  readonly deviceOverrides: number;
  readonly agents: readonly ANetInboxRoutingAgentRule[];
  /** 按应用开关（claude-code、anet-one、mcp、cli、scheduler）；缺省为开。 */
  readonly apps: Readonly<Record<string, boolean>>;
  readonly quiet: Readonly<Record<ANetRoutingClass, ANetInboxRoutingQuiet>>;
  readonly cardBudget: { readonly alerting: number; readonly silent: number };
  readonly progressEvery: Readonly<Record<ANetRoutingClass, number>>;
  readonly redact: boolean;
  readonly retention: { readonly contentDays: number; readonly auditDays: number };
  readonly phoneWake: boolean;
  readonly followups: boolean;
  readonly visibleAfter: number;
  readonly longTask: number;
  readonly awayAfter: number;
}

/** 对路由策略的修改：只含要改变的字段；agents 给出完整的新列表。 */
export interface ANetInboxRoutingChange {
  readonly classes?: Partial<Record<ANetRoutingClass, Partial<ANetInboxRoutingSwitches>>>;
  readonly agents?: readonly ANetInboxRoutingAgentRule[];
  readonly apps?: Readonly<Record<string, boolean>>;
  readonly quiet?: Partial<Record<ANetRoutingClass, Partial<ANetInboxRoutingQuiet>>>;
  readonly cardBudget?: Partial<{ readonly alerting: number; readonly silent: number }>;
  readonly progressEvery?: Partial<Record<ANetRoutingClass, number>>;
  readonly redact?: boolean;
  readonly retention?: Partial<{ readonly contentDays: number; readonly auditDays: number }>;
  readonly phoneWake?: boolean;
  readonly followups?: boolean;
  readonly visibleAfter?: number;
  readonly longTask?: number;
  readonly awayAfter?: number;
}

export interface ANetInboxRoutingResult {
  /** saved：已保存；refused：Inbox 拒绝了修改，策略不变。 */
  readonly outcome: "saved" | "refused";
  readonly reason: string | null;
  readonly routing: ANetInboxRouting | null;
}

/** 任务与路由策略的操作。Inbox 0.1.0 没有这些本机接口：读取报告不支持，修改由 Inbox 拒绝。 */
export interface IANetInboxTaskOperations {
  /** 任务（Inbox 0.2.0 起）；Inbox 不提供任务时 supported 为 false、列表为空。 */
  listTasks(request: {
    readonly state: ANetInboxTaskListState;
  }): Promise<
    ANetInboxReply<{ readonly supported: boolean; readonly tasks: readonly ANetInboxTask[] }>
  >;
  /** 一个任务的详情；任务不存在（或不提供任务）时 detail 为 null，reason 说明原因。 */
  getTask(request: { readonly id: string }): Promise<
    ANetInboxReply<{
      readonly detail: ANetInboxTaskDetail | null;
      readonly reason: string | null;
    }>
  >;
  /** 本人发给任务的消息（POST /v1/tasks/{id}/message）。 */
  sendTaskMessage(request: {
    readonly id: string;
    readonly text: string;
  }): Promise<ANetInboxReply<{ readonly sent: ANetInboxTaskMessageResult }>>;
  /** 取消任务（POST /v1/tasks/{id}/cancel）。 */
  cancelTask(request: {
    readonly id: string;
  }): Promise<ANetInboxReply<{ readonly action: ANetInboxTaskActionResult }>>;
  /** 把等待会话下一轮的本人消息作为新任务开始（POST /v1/tasks/{id}/followup）。 */
  startHeldMessages(request: {
    readonly id: string;
  }): Promise<ANetInboxReply<{ readonly action: ANetInboxTaskActionResult }>>;
  /** 路由策略；Inbox 不提供路由策略（0.1.0）时为 null。 */
  getRouting(): Promise<ANetInboxReply<{ readonly routing: ANetInboxRouting | null }>>;
  /** 修改路由策略（合并补丁）。手机远控的受限实例拒绝（remote_read_only）。 */
  updateRouting(request: {
    readonly change: ANetInboxRoutingChange;
  }): Promise<ANetInboxReply<{ readonly update: ANetInboxRoutingResult }>>;
  /** 恢复路由策略的缺省值。手机远控的受限实例拒绝（remote_read_only）。 */
  resetRouting(): Promise<ANetInboxReply<{ readonly update: ANetInboxRoutingResult }>>;
}
