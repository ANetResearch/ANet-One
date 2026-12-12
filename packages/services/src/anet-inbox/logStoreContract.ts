import type {
  ANetInboxSession,
  ANetInboxSessionTurn,
  ANetInboxTranscriptEntryDetail,
  ANetInboxTranscriptPage,
} from "./sessionContract.js";

/**
 * 会话记录本机存储（specs/anet-inbox-link.md「Conversation log store」）的服务合同。
 *
 * Host 在 ANet One 的数据目录保存本机与本人其他电脑的会话、轮次、精简记录与本人展开过的工具条目，
 * 后台按计划从 ANet Inbox 拉取新的内容（只在 Inbox 对本机开放精简记录时）。界面先读本存储（即时，
 * 离线时也可读），再合并实时的读取。总量超过设置的上限时先删最旧的数据。存储不离开这台电脑；
 * Inbox 的 transcripts 开关仍然适用：Inbox 报告 transcript_off 时删除那台电脑的记录，sessions_off
 * 或移除电脑时删除那台电脑的全部数据。设置 anetInboxLogStoreLimitMb 为 0 时存储与后台同步关闭。
 */

/** 缺省上限（MB）：本人明确要求缺省开启。 */
export const ANET_INBOX_LOG_STORE_DEFAULT_LIMIT_MB = 100;
/** 可设置的最大上限（MB）。 */
export const ANET_INBOX_LOG_STORE_MAX_LIMIT_MB = 10_240;
/** 设置页提供的选择（MB）；0 为关闭。其他取值照样有效，并作为一项显示。 */
export const ANET_INBOX_LOG_STORE_LIMIT_CHOICES_MB: readonly number[] = [
  0, 50, 100, 250, 500, 1024,
];

/** 设置值到上限（MB）：缺省、非整数或越界时取缺省。 */
export function logStoreLimitMbOf(value: unknown): number {
  if (typeof value !== "number" || !Number.isInteger(value)) {
    return ANET_INBOX_LOG_STORE_DEFAULT_LIMIT_MB;
  }
  if (value < 0 || value > ANET_INBOX_LOG_STORE_MAX_LIMIT_MB) {
    return ANET_INBOX_LOG_STORE_DEFAULT_LIMIT_MB;
  }
  return value;
}

/** 存储的现状（设置页显示）。 */
export interface ANetInboxLogStoreStatus {
  /** 上限大于 0 且存储可以打开。 */
  readonly enabled: boolean;
  readonly limitBytes: number;
  /** 存储在磁盘上实际占用的字节数（数据库文件及其 WAL、共享内存文件）。 */
  readonly usedBytes: number;
  readonly sessions: number;
  /** 有记录的电脑数（本机计为一台）。 */
  readonly computers: number;
  /** 数据库文件；本连接不提供存储时为 null。 */
  readonly path: string | null;
  /** 存储不能使用的原因（unavailable：本 Host 没有存储；failed：打开或写入失败）。 */
  readonly failure: "unavailable" | "failed" | null;
  /** 本连接不能改变上限或清除存储（手机远控）；界面只显示现状。 */
  readonly readOnly: boolean;
}

/** 一台电脑保存的会话列表。 */
export interface ANetInboxStoredSessions {
  /** 新的在前。 */
  readonly sessions: readonly ANetInboxSession[];
  /** 最后一次成功从那台电脑读到会话列表的时间（Unix 秒）；从未读到时为 null。 */
  readonly syncedAt: number | null;
}

/** 保存的一个会话与它的轮次。 */
export interface ANetInboxStoredSessionDetail {
  readonly session: ANetInboxSession;
  /** 新的在前。 */
  readonly turns: readonly ANetInboxSessionTurn[];
  /** 存储或 Inbox 中还有更早的轮次。 */
  readonly more: boolean;
  /** 会话最后一次读到的时间（Unix 秒）。 */
  readonly syncedAt: number | null;
}

/** 保存的精简记录的一页。 */
export interface ANetInboxStoredTranscript {
  /** 页内旧的在前；more 为存储或 Inbox 中还有更早的条目。 */
  readonly page: ANetInboxTranscriptPage;
  /** 最后一次读到这个会话的记录的时间（Unix 秒）。 */
  readonly syncedAt: number | null;
}

/** 清除的结果：手机远控的受限实例拒绝（remote_read_only）。 */
export interface ANetInboxLogStoreClearResult {
  readonly outcome: "cleared" | "refused";
  readonly reason: string | null;
  readonly status: ANetInboxLogStoreStatus;
}

interface StoredTarget {
  /** 缺省为本机；其他电脑为它的 AID。 */
  readonly computer?: string;
}

/** 会话记录本机存储的读取、现状与清除（不经 Inbox，Inbox 不可用时照样回答）。 */
export interface IANetInboxLogStoreOperations {
  readStoredSessions(request: StoredTarget): Promise<ANetInboxStoredSessions>;
  /** 一个会话与它的一页轮次（新的在前）；before 为轮次的上界（不含）。没有保存时 detail 为 null。 */
  readStoredSession(
    request: StoredTarget & {
      readonly id: string;
      readonly before?: number;
      readonly limit?: number;
    },
  ): Promise<{ readonly detail: ANetInboxStoredSessionDetail | null }>;
  /** 保存的最新一页（缺省）或 before 之前的一页（seq 的上界，不含）。没有保存时 transcript 为 null。 */
  readStoredTranscript(
    request: StoredTarget & {
      readonly session: string;
      readonly before?: number;
      readonly limit?: number;
    },
  ): Promise<{ readonly transcript: ANetInboxStoredTranscript | null }>;
  /** 本人展开过的工具条目。 */
  readStoredTranscriptEntry(
    request: StoredTarget & { readonly session: string; readonly seq: number },
  ): Promise<{ readonly entry: ANetInboxTranscriptEntryDetail | null }>;
  getLogStoreStatus(): Promise<ANetInboxLogStoreStatus>;
  /** 删除全部保存的记录；上限不变，后台同步照常继续。 */
  clearLogStore(): Promise<ANetInboxLogStoreClearResult>;
}
