import type {
  ANetInboxLogStoreClearResult,
  ANetInboxLogStoreStatus,
  ANetInboxStoredSessionDetail,
  ANetInboxStoredSessions,
  ANetInboxStoredTranscript,
  IANetInboxLogStoreOperations,
} from "./logStoreContract.js";
import type {
  ANetInboxSession,
  ANetInboxSessionDetail,
  ANetInboxTranscriptEntryDetail,
  ANetInboxTranscriptPage,
  IANetInboxSessionOperations,
} from "./sessionContract.js";
import { checkId, invalidRequest, MAX_ID_LENGTH, MAX_INBOX_LENGTH } from "./serviceSupport.js";

/** 一个会话的同步记账（后台同步据此决定是否再读）。 */
export interface ANetInboxLogSyncState {
  /** 上次同步时会话的 updated；从未同步时为 null。 */
  readonly syncedUpdated: number | null;
  /** 保存的最大 seq（after 的游标）；没有条目时为 null。 */
  readonly transcriptLast: number | null;
  /** 会话结束后已再同步过一次。 */
  readonly final: boolean;
  /** 会话因上限被淘汰：只留记账，updated 不变时不再同步。 */
  readonly evicted: boolean;
}

/**
 * 会话记录本机存储（实现见 logStore.ts，SQLite）。所有方法同步执行且不抛出：存储失败只记日志，
 * 实时的读取照常返回。inbox 为 "" 表示本机，否则为那台电脑的 AID。
 */
export interface ANetInboxLogStore {
  readonly path: string;
  /** 上限（字节）；0 关闭存储并删除保存的记录。 */
  setLimit(bytes: number): void;
  isEnabled(): boolean;

  putSessions(inbox: string, sessions: readonly ANetInboxSession[], syncedAt: number): void;
  putSessionDetail(
    inbox: string,
    detail: ANetInboxSessionDetail,
    before: number | null,
    syncedAt: number,
  ): void;
  putTranscriptPage(
    inbox: string,
    session: string,
    page: ANetInboxTranscriptPage,
    bounds: { readonly before: number | null; readonly after: number | null },
    syncedAt: number,
  ): void;
  putEntryDetail(inbox: string, session: string, detail: ANetInboxTranscriptEntryDetail): void;
  /** 删除一台电脑保存的工具输出（Inbox 不再给出输出时）。 */
  stripToolOutput(inbox: string): void;
  /** 删除一台电脑（或其中一个会话）的精简记录与工具条目；会话与轮次保留。 */
  purgeTranscripts(inbox: string, session?: string): void;
  /** 删除一台电脑的全部数据。 */
  purgeComputer(inbox: string): void;
  /**
   * 一个保存了精简记录、但不在给出的会话之列的会话，及其保存的最后一条；没有时为 null。后台同步据此
   * 探查 transcripts 开关是否已关闭。
   */
  storedTranscriptOutside(
    inbox: string,
    listed: readonly string[],
  ): { readonly session: string; readonly last: number } | null;
  clear(): void;

  readSessions(inbox: string): ANetInboxStoredSessions;
  readSession(
    inbox: string,
    id: string,
    before: number | null,
    limit: number,
  ): ANetInboxStoredSessionDetail | null;
  readTranscript(
    inbox: string,
    session: string,
    before: number | null,
    limit: number,
  ): ANetInboxStoredTranscript | null;
  readEntryDetail(
    inbox: string,
    session: string,
    seq: number,
  ): ANetInboxTranscriptEntryDetail | null;
  /** 有数据的电脑（"" 为本机）。 */
  storedInboxes(): string[];

  syncStateOf(inbox: string, session: string): ANetInboxLogSyncState;
  markSynced(
    inbox: string,
    session: string,
    state: { readonly updated: number; readonly final: boolean },
  ): void;
  /**
   * 后台同步的租约：同一数据目录的多个 Host 中只有持有者同步。持有者在每台电脑与每个会话之前续约；
   * 剩余超过一半时不写入。
   */
  tryLease(owner: string, ttlSeconds: number): boolean;
  /** 放弃自己持有的租约（Host 退出时）。 */
  releaseLease(owner: string): void;
  /** 立即完成淘汰与回收（关闭、清除与测试）。 */
  settle(): void;

  status(): ANetInboxLogStoreStatus;
  close(): void;
}

const STORED_TURNS_LIMIT = 50;
const STORED_TRANSCRIPT_LIMIT = 200;

const nowSeconds = () => Math.floor(Date.now() / 1000);

function inboxOf(computer: unknown): string {
  if (computer === undefined || computer === null) return "";
  return checkId(computer, "computer", MAX_INBOX_LENGTH, false);
}

function boundOf(value: unknown, field: string): number | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    throw invalidRequest(field);
  }
  return value > 0 ? value : null;
}

function limitOf(value: unknown, max: number): number {
  if (value === undefined || value === null) return max;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1) {
    throw invalidRequest("limit");
  }
  return Math.min(value, max);
}

/** 本 Host 没有存储（远端 Host、测试、存储打不开）时的现状。 */
export const ANET_INBOX_LOG_STORE_UNAVAILABLE: ANetInboxLogStoreStatus = {
  enabled: false,
  limitBytes: 0,
  usedBytes: 0,
  sessions: 0,
  computers: 0,
  path: null,
  failure: "unavailable",
  readOnly: false,
};

/** 存储的读取、现状与清除；没有存储时读取为空、现状为 unavailable。 */
export function createLogStoreOperations(
  store: ANetInboxLogStore | null,
): IANetInboxLogStoreOperations {
  return {
    readStoredSessions: async (request) => {
      const inbox = inboxOf(request?.computer);
      if (!store?.isEnabled()) return { sessions: [], syncedAt: null };
      return store.readSessions(inbox);
    },
    readStoredSession: async (request) => {
      const inbox = inboxOf(request?.computer);
      const id = checkId(request?.id, "id", MAX_ID_LENGTH, false);
      const before = boundOf(request?.before, "before");
      const limit = limitOf(request?.limit, STORED_TURNS_LIMIT);
      if (!store?.isEnabled()) return { detail: null };
      return { detail: store.readSession(inbox, id, before, limit) };
    },
    readStoredTranscript: async (request) => {
      const inbox = inboxOf(request?.computer);
      const session = checkId(request?.session, "session", MAX_ID_LENGTH, false);
      const before = boundOf(request?.before, "before");
      const limit = limitOf(request?.limit, STORED_TRANSCRIPT_LIMIT);
      if (!store?.isEnabled()) return { transcript: null };
      return { transcript: store.readTranscript(inbox, session, before, limit) };
    },
    readStoredTranscriptEntry: async (request) => {
      const inbox = inboxOf(request?.computer);
      const session = checkId(request?.session, "session", MAX_ID_LENGTH, false);
      const seq = request?.seq;
      if (typeof seq !== "number" || !Number.isInteger(seq) || seq < 0) {
        throw invalidRequest("seq");
      }
      if (!store?.isEnabled()) return { entry: null };
      return { entry: store.readEntryDetail(inbox, session, seq) };
    },
    getLogStoreStatus: async () => store?.status() ?? ANET_INBOX_LOG_STORE_UNAVAILABLE,
    clearLogStore: async (): Promise<ANetInboxLogStoreClearResult> => {
      if (!store) {
        return { outcome: "cleared", reason: null, status: ANET_INBOX_LOG_STORE_UNAVAILABLE };
      }
      store.clear();
      return { outcome: "cleared", reason: null, status: store.status() };
    },
  };
}

/** 读取失败的原因中表示开关关闭的两个：精简记录与会话。 */
const TRANSCRIPT_OFF = "transcript_off";
const SESSIONS_OFF = "sessions_off";

/**
 * 实时读取顺带写入存储：会话列表、会话与轮次、精简记录的页、本人展开的工具条目。Inbox 报告
 * transcript_off 时删除那台电脑的全部精简记录与工具条目，sessions_off 时删除那台电脑的全部数据。
 * 会话的 transcript 标志由 Inbox 按会话计算（开关之外还要求记录文件可读，anet-inbox
 * internal/core/session.go），所以 transcript: false 只删除该会话的记录；开关关闭时更早会话的记录由
 * 后台同步的探查（logSync.ts）得到 transcript_off 后删除。工具条目的输出不再给出
 * （transcripts_tool_output 关闭）而保存的同一条目有输出时，删除那台电脑保存的全部工具输出。写入失败
 * 不影响读取的结果。
 */
export function recordingSessionOperations(
  operations: IANetInboxSessionOperations,
  store: ANetInboxLogStore,
): IANetInboxSessionOperations {
  const inboxFor = (computer: string | undefined) => computer ?? "";
  const onRefusal = (inbox: string, reason: string | null) => {
    if (reason === SESSIONS_OFF) store.purgeComputer(inbox);
    else if (reason === TRANSCRIPT_OFF) store.purgeTranscripts(inbox);
  };
  return {
    ...operations,
    listSessions: async (request) => {
      const reply = await operations.listSessions(request);
      if (reply.state === "connected" && store.isEnabled()) {
        const inbox = inboxFor(request?.computer);
        if (reply.supported && reply.reason === null) {
          store.putSessions(inbox, reply.sessions, nowSeconds());
          for (const session of reply.sessions) {
            if (!session.transcript) store.purgeTranscripts(inbox, session.id);
          }
        } else {
          onRefusal(inbox, reply.reason);
        }
      }
      return reply;
    },
    getSession: async (request) => {
      const reply = await operations.getSession(request);
      if (reply.state === "connected" && store.isEnabled()) {
        const inbox = inboxFor(request?.computer);
        if (reply.detail) {
          store.putSessionDetail(inbox, reply.detail, request.before ?? null, nowSeconds());
          if (!reply.detail.session.transcript) {
            store.purgeTranscripts(inbox, reply.detail.session.id);
          }
        } else {
          onRefusal(inbox, reply.reason);
        }
      }
      return reply;
    },
    getTranscript: async (request) => {
      const reply = await operations.getTranscript(request);
      if (reply.state === "connected" && store.isEnabled()) {
        const inbox = inboxFor(request?.computer);
        if (reply.page) {
          store.putTranscriptPage(
            inbox,
            request.session,
            reply.page,
            { before: request.before ?? null, after: request.after ?? null },
            nowSeconds(),
          );
        } else if (reply.reason === "transcript_gone" || reply.reason === "unknown_session") {
          store.purgeTranscripts(inbox, request.session);
        } else {
          onRefusal(inbox, reply.reason);
        }
      }
      return reply;
    },
    getTranscriptEntry: async (request) => {
      const reply = await operations.getTranscriptEntry(request);
      if (reply.state === "connected" && store.isEnabled()) {
        const inbox = inboxFor(request?.computer);
        if (reply.entry) {
          if (reply.entry.output === null) {
            const stored = store.readEntryDetail(inbox, request.session, reply.entry.seq);
            if (stored?.output != null) store.stripToolOutput(inbox);
          }
          store.putEntryDetail(inbox, request.session, reply.entry);
        } else {
          onRefusal(inbox, reply.reason);
        }
      }
      return reply;
    },
  };
}
