import type { ANetInboxReply } from "./types.js";

/**
 * ANet Inbox 服务合同（contract.ts 的 IANetInboxService）中合同 1.2 的会话部分（specs/anet-inbox-link.md
 * 「Sessions」；设计见 anet-research notes/inbox-contract-1.2.md）：一个 Claude Code 会话把它的各轮
 * （任务）归为一组，每轮的提示、精简记录（按需读取）与继续已结束的会话。IANetInboxService 继承
 * IANetInboxSessionOperations，对外只经 contract.ts 导出。
 *
 * 读取是 inbox.query/1 的 sessions、session、transcript 与 entry：本机经 POST /v1/query，其他电脑经
 * 本机 Inbox 的查询代理 POST /v1/upstreams/{aid}/query（问题与应答同合同）。继续会话是给会话最新一轮
 * 的消息带 resume: true（本机 POST /v1/tasks/{id}/message，其他电脑 POST /v1/upstreams/{aid}/tasks/
 * {id}/message）。较早的 Inbox 不认识这些请求：读取报告 supported 为 false（404、405 或 bad_op）。
 */

/** ANet One 声明的合同版本与特性（向其他电脑声明本机时带上；ANet Hi 与 ANet One 声明全部三项）。 */
export const ANET_ONE_INBOX_CONTRACT = "1.2";
export const ANET_ONE_INBOX_FEATURES: readonly string[] = ["session", "transcript", "resume"];

/** 合同 1.2 的拒绝原因。 */
export const ANET_INBOX_SESSION_REFUSALS = {
  unknownSession: "unknown_session",
  sessionsOff: "sessions_off",
  transcriptOff: "transcript_off",
  transcriptGone: "transcript_gone",
  resumeOff: "resume_off",
  sessionBusy: "session_busy",
} as const;

/** working：有未结束的一轮；waiting：有待决请求；idle：最后一轮已结束，会话未结束；ended：会话已结束。 */
export type ANetInboxSessionState = "working" | "waiting" | "idle" | "ended";

/** 会话的最新情况（sessions 的 last）。 */
export interface ANetInboxSessionLast {
  /** 最后一轮提示的预览（至多 300 字节）。 */
  readonly prompt: string | null;
  /** 最后一次回答的预览（至多 300 字节）。 */
  readonly reply: string | null;
  /** 当前步骤（"n/of 文字"）。 */
  readonly step: string | null;
  /** 未结束的一轮中最近运行的工具（"Name: label"，至多 120 字节）。 */
  readonly tool: string | null;
  readonly at: number | null;
}

/** 一个会话（inbox.query/1 sessions 的一项）。 */
export interface ANetInboxSession {
  /** 不透明的会话键（s- 加 16 个 base32 字符）。 */
  readonly id: string;
  readonly thread: string;
  readonly app: string | null;
  readonly agent: string | null;
  /** Agent 所在的主机描述（"Claude Code (Linux)"）。 */
  readonly host: string | null;
  /** 目录标签（工作目录的名称）。 */
  readonly label: string | null;
  readonly title: string;
  /** working、waiting、idle、ended；不认识的状态按 idle。 */
  readonly state: ANetInboxSessionState;
  readonly started: number;
  readonly updated: number;
  /** 轮数。 */
  readonly turns: number;
  /** 最新一轮的任务 id。 */
  readonly task: string | null;
  /** 待决请求的 id。 */
  readonly waiting: readonly string[];
  readonly last: ANetInboxSessionLast | null;
  /** 本机现在可以读取它的精简记录（Inbox 的 transcripts 开关对本机开启）。 */
  readonly transcript: boolean;
  /** 可以从本机继续：resume 开关开启、本机声明了 resume，会话 idle 或 ended 且没有交互进程占用。 */
  readonly resumable: boolean;
  /** 合同 1.3 特性 subtasks：父会话的键；本会话是子任务时出现。 */
  readonly parent?: string;
  /** 合同 1.3 特性 subtasks：子任务计数；该电脑的 Inbox 报告子任务时出现。 */
  readonly children?: ANetInboxSessionChildren;
}

/** 一个会话的子任务计数（合同 1.3 sessions 的 children）。 */
export interface ANetInboxSessionChildren {
  readonly working: number;
  readonly waiting: number;
  readonly done: number;
  readonly failed: number;
  /** 子任务中等待本人回答的请求的 id（合同的 children.asks）；个数即子任务的待决请求数。 */
  readonly askIds: readonly string[];
}

/** 一轮的里程碑。 */
export interface ANetInboxSessionStep {
  readonly text: string;
  readonly at: number | null;
  readonly n: number | null;
  readonly of: number | null;
}

/** 会话中的一轮（session 的 turns）。 */
export interface ANetInboxSessionTurn {
  /** 这一轮的任务 id。 */
  readonly task: string;
  /** 轮次，从 1 起。 */
  readonly n: number;
  readonly title: string;
  /** 本轮的提示（按 redact 规则遮盖，至多 1000 字节）；策略 prompts 关闭或系统注入时为 null。 */
  readonly prompt: string | null;
  /** owner：本人输入；system：Agent 的运行环境注入（后台任务完成等）。 */
  readonly origin: "owner" | "system" | null;
  /** 任务的状态（open、claimed、done、failed、cancelled 或镜像的 running、waiting 等）。 */
  readonly state: string;
  readonly started: number;
  readonly ended: number | null;
  /** 结果（至多 1500 字节）。 */
  readonly result: string | null;
  readonly steps: readonly ANetInboxSessionStep[];
  readonly waiting: readonly string[];
}

/** session 的应答：会话与它的一页轮次（新的在前）。 */
export interface ANetInboxSessionDetail {
  readonly session: ANetInboxSession;
  readonly turns: readonly ANetInboxSessionTurn[];
  /** 还有更早的轮次。 */
  readonly more: boolean;
}

export type ANetInboxTranscriptRole = "user" | "agent" | "tool" | "event";
export type ANetInboxTranscriptToolState = "running" | "done" | "error" | "denied";

/** 精简记录中的一条（transcript 的 entries）。 */
export interface ANetInboxTranscriptEntry {
  readonly seq: number;
  readonly at: number;
  readonly turn: number | null;
  readonly role: ANetInboxTranscriptRole;
  /** 至多 4000 个字符。 */
  readonly text: string;
  /** 文字被截短。 */
  readonly cut: boolean;
  readonly tool: {
    readonly id: string | null;
    readonly name: string;
    readonly label: string | null;
    readonly state: ANetInboxTranscriptToolState;
  } | null;
  /** 子 Agent 的记录：由查看方折叠在它的 Task/Agent 条目之下。 */
  readonly sub: boolean;
}

/** transcript 的应答：一页条目（页内旧的在前）。 */
export interface ANetInboxTranscriptPage {
  readonly entries: readonly ANetInboxTranscriptEntry[];
  /** 本页的 seq 范围；空页为 null。 */
  readonly first: number | null;
  readonly last: number | null;
  /** before 翻页时还有更早的条目；after 翻页时还有更新的条目。 */
  readonly more: boolean;
}

/** entry 的应答：一个工具条目的完整内容。 */
export interface ANetInboxTranscriptEntryDetail {
  readonly seq: number;
  /** 工具的输入（遮盖，至多 16 KiB）。 */
  readonly input: string | null;
  readonly inputCut: boolean;
  /** Edit、MultiEdit、Write 的统一差异（由参数生成，至多 16 KiB）。 */
  readonly diff: string | null;
  /** 工具的输出：只在 Inbox 的 transcripts_tool_output 开启时给出。 */
  readonly output: string | null;
}

/** 继续会话（或给会话发消息）的结果。 */
export interface ANetInboxResumeResult {
  /**
   * resumed：会话在那台电脑上继续（headless 运行已开始）；input：最新一轮仍未结束，文字交给它；
   * accepted：文字开始了一个后续任务（不认识 resume 的 Inbox）；sent：已发往另一台电脑（结果稍后出现在
   * 镜像中）；refused：被拒绝（resume_off、session_busy、unknown_session 等，见 reason）。
   */
  readonly outcome: "resumed" | "input" | "accepted" | "sent" | "refused";
  /** 消息 id。 */
  readonly id: string | null;
  /** 继续后新一轮的任务 id；Inbox 在 10 秒内没有收到新一轮时为 null。 */
  readonly turn: string | null;
  readonly reason: string | null;
  /** Inbox 的说明（英文），只用于显示。 */
  readonly detail: string | null;
}

/** 读取的共同结果：读不到时 reason 给出原因（unknown_session、transcript_off、timeout 等）。 */
interface SessionReadFailure {
  readonly reason: string | null;
  /** Inbox 对 reason 的说明（英文），只用于显示。 */
  readonly explanation: string | null;
}

/** 本机（computer 缺省）或一台其他电脑（computer 为它的 AID，经查询代理）。 */
interface SessionTarget {
  readonly computer?: string;
}

/** 合同 1.2 的会话操作。 */
export interface IANetInboxSessionOperations {
  /**
   * 会话（sessions）：open 为有未结束的一轮或待决请求的，recent（缺省）为 7 天内更新的，all 为全部；
   * 新的在前。Inbox 不提供会话时 supported 为 false、列表为空；那台电脑不应答时 reason 为 timeout 或
   * unreachable。
   */
  listSessions(
    request: SessionTarget & {
      readonly state: "open" | "recent" | "all";
      readonly since?: number;
      readonly limit?: number;
    },
  ): Promise<
    ANetInboxReply<
      {
        readonly supported: boolean;
        readonly sessions: readonly ANetInboxSession[];
        readonly more: boolean;
      } & SessionReadFailure
    >
  >;
  /** 一个会话与它的一页轮次（session），新的在前；before 为轮次的上界（不含），缺省为最新。 */
  getSession(
    request: SessionTarget & {
      readonly id: string;
      readonly before?: number;
      readonly limit?: number;
    },
  ): Promise<
    ANetInboxReply<{ readonly detail: ANetInboxSessionDetail | null } & SessionReadFailure>
  >;
  /**
   * 精简记录的一页（transcript）：缺省为最新一页；before 与 after 是 seq 的界（不含），只能给一个。
   * 本人打开对话视图时才读取；开关关闭时 reason 为 transcript_off。
   */
  getTranscript(
    request: SessionTarget & {
      readonly session: string;
      readonly before?: number;
      readonly after?: number;
      readonly limit?: number;
    },
  ): Promise<
    ANetInboxReply<{ readonly page: ANetInboxTranscriptPage | null } & SessionReadFailure>
  >;
  /** 一个工具条目的完整内容（entry）：输入、差异与（开关开启时的）输出。 */
  getTranscriptEntry(
    request: SessionTarget & { readonly session: string; readonly seq: number },
  ): Promise<
    ANetInboxReply<{ readonly entry: ANetInboxTranscriptEntryDetail | null } & SessionReadFailure>
  >;
  /**
   * 继续会话：给会话的最新一轮（task）发文字并带 resume: true。最新一轮未结束时文字照常交给它；否则
   * Inbox 在那台电脑上以 claude -p --resume 开始新一轮（resume 开关关闭时拒绝 resume_off，交互进程占用时
   * session_busy）。
   */
  resumeSession(
    request: SessionTarget & { readonly task: string; readonly text: string },
  ): Promise<ANetInboxReply<{ readonly sent: ANetInboxResumeResult }>>;
}
