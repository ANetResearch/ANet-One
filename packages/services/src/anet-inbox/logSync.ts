import { randomUUID } from "node:crypto";
import { createServiceLogger, type ServiceLogger } from "../logger/serviceLogger.js";
import type { ANetInboxLogStore } from "./logStoreOperations.js";
import type { IANetInboxComputerOperations } from "./remoteContract.js";
import type { ANetInboxSession, IANetInboxSessionOperations } from "./sessionContract.js";

/**
 * 会话记录的后台同步（specs/anet-inbox-link.md「Conversation log store」）。Host 进程中运行，不需要
 * 窗口或任务页打开。每台电脑（本机与本人的其他电脑；另一个人的电脑不读）读 sessions（state recent），
 * 再按会话的情况读 session 与新的精简记录（after = 保存的最大 seq）：
 *
 * - 正在运行一轮的会话（working）：本机每 10 秒，其他电脑每 30 秒；
 * - 自上次同步后变化过的会话（含等待本人的会话）：本机每 30 秒，其他电脑每 120 秒；
 * - 已结束的会话在结束后再同步一次（精简记录完整读到或 Inbox 明确拒绝后），之后不再读；
 * - 因上限被淘汰的会话在它变化之前不再读；
 * - 电脑不应答时按失败次数加倍间隔，至多 10 分钟；ANet Inbox 未安装时不打开存储。
 *
 * 合同 1.2 的「Device behaviour」原本只在本人打开对话时读精简记录。本人明确要求桌面支持异步拉取沟通
 * 日志，所以开启了会话记录存储的桌面在上述计划内后台读取；手机仍从不在后台读取精简记录。
 *
 * 读取经写入存储的会话操作进行（logStoreOperations.ts 的 recordingSessionOperations），结果与本人打开
 * 页面时读到的同样保存；Inbox 不对本机开放精简记录（会话的 transcript 为 false）时不读记录，Inbox
 * 报告 transcript_off 或 sessions_off 时由同一层删除那台电脑的记录。不再属于本人的其他电脑（已移除或
 * 为另一个人的电脑）的记录在读到电脑列表后删除。同一数据目录的多个 Host 中只有持有租约的一个同步。
 */

/** 有未结束一轮的会话。 */
export const ANET_LOG_SYNC_OPEN_MS = 10_000;
export const ANET_LOG_SYNC_REMOTE_OPEN_MS = 30_000;
/** 变化过的会话与没有未结束一轮时的会话列表。 */
export const ANET_LOG_SYNC_CHANGED_MS = 30_000;
export const ANET_LOG_SYNC_REMOTE_CHANGED_MS = 120_000;
/** 不提供会话的 Inbox 再问的间隔。 */
export const ANET_LOG_SYNC_UNSUPPORTED_MS = 300_000;
/** 电脑列表（删除已移除电脑的记录）。 */
export const ANET_LOG_SYNC_COMPUTERS_MS = 60_000;
/** 不应答时的最长间隔。 */
export const ANET_LOG_SYNC_MAX_BACKOFF_MS = 600_000;
/** 存储关闭或未持有租约时再检查的间隔。 */
export const ANET_LOG_SYNC_IDLE_MS = 30_000;
/** 每次每台电脑至多同步的会话数与每个会话至多连续读的记录页数。 */
const SESSIONS_PER_PASS = 8;
const PAGES_PER_SESSION = 5;
const PAGE_LIMIT = 100;
const LEASE_SECONDS = 90;
/** 明确的拒绝：精简记录不会再出现，已结束的会话可以视为同步完成。 */
const DEFINITE_REFUSALS = new Set(["transcript_off", "transcript_gone", "unknown_session"]);

export interface ANetInboxLogSyncOptions {
  readonly store: ANetInboxLogStore;
  /** 写入存储的会话操作与电脑列表（同一个 Inbox 服务实例）。 */
  readonly inbox: Pick<
    IANetInboxSessionOperations,
    "listSessions" | "getSession" | "getTranscript"
  > &
    Pick<IANetInboxComputerOperations, "listComputers">;
  /** ANet Inbox 已安装（套接字存在）；未安装时不打开存储、不取租约。缺省视为已安装。 */
  readonly available?: () => Promise<boolean>;
  /** 当前时间（毫秒），测试注入。 */
  readonly now?: () => number;
  readonly logger?: ServiceLogger;
  /** 租约持有者标识；缺省为随机值。 */
  readonly owner?: string;
}

export interface ANetInboxLogSync {
  /** 开始后台循环。 */
  start(): void;
  /** 尽快再同步一次（上限从 0 改为正数后）。 */
  kick(): void;
  /** 执行一次同步，返回距下一次的毫秒数（测试直接调用）。 */
  tick(): Promise<number>;
  dispose(): void;
}

interface ComputerState {
  nextAt: number;
  failures: number;
}

const OPEN_STATES = new Set(["working", "waiting"]);
const UNREACHABLE = new Set(["timeout", "unreachable", "node_unavailable", "offline"]);
/** 探查一台电脑的 transcripts 开关的间隔（见 probeTranscripts）。 */
export const ANET_LOG_SYNC_PROBE_MS = 10 * 60_000;

export function createANetInboxLogSync(options: ANetInboxLogSyncOptions): ANetInboxLogSync {
  const { store, inbox } = options;
  const now = options.now ?? Date.now;
  const logger = options.logger ?? createServiceLogger("anet-inbox-log-sync");
  const owner = options.owner ?? randomUUID();
  const computers = new Map<string, ComputerState>();
  const sessionsDue = new Map<string, number>();
  const probesDue = new Map<string, number>();
  let ownComputers: string[] = [];
  let computersCheckedAt = Number.NEGATIVE_INFINITY;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let running = false;
  let disposed = false;
  let lastFailure: string | null = null;

  const noteFailure = (what: string, error: unknown) => {
    const message = `${what}: ${error instanceof Error ? error.message : String(error)}`;
    if (message === lastFailure) return;
    lastFailure = message;
    logger.debug(undefined, `Conversation log sync ${message}`);
  };

  const backoff = (base: number, failures: number) =>
    Math.min(ANET_LOG_SYNC_MAX_BACKOFF_MS, base * 2 ** Math.min(failures, 10));

  /** 本人的其他电脑；读不到列表时保持上次的结果，不删除任何记录。 */
  async function refreshComputers(at: number): Promise<void> {
    if (at - computersCheckedAt < ANET_LOG_SYNC_COMPUTERS_MS) return;
    computersCheckedAt = at;
    const reply = await inbox.listComputers();
    if (reply.state !== "connected") return;
    ownComputers = reply.supported
      ? reply.computers.filter((computer) => !computer.peer).map((computer) => computer.aid)
      : [];
    const keep = new Set(["", ...ownComputers]);
    for (const stored of store.storedInboxes()) {
      if (!keep.has(stored)) store.purgeComputer(stored);
    }
    for (const key of computers.keys()) {
      if (!keep.has(key)) computers.delete(key);
    }
  }

  /** 续约；失败时（另一个 Host 持有）本次同步停止。 */
  const holdLease = () => !disposed && store.isEnabled() && store.tryLease(owner, LEASE_SECONDS);

  /**
   * 一个会话：轮次与新的精简记录。返回 false 表示那台电脑不应答；null 表示租约已失去。会话结束后只有
   * 读完精简记录（或 Inbox 明确拒绝）才记为最后一次同步，暂时的拒绝下次再读。
   */
  async function syncSession(key: string, session: ANetInboxSession): Promise<boolean | null> {
    const computer = key === "" ? {} : { computer: key };
    const detail = await inbox.getSession({ ...computer, id: session.id });
    if (detail.state !== "connected") return false;
    if (!detail.detail) return !UNREACHABLE.has(detail.reason ?? "");
    let complete = true;
    if (detail.detail.session.transcript) {
      let after = store.syncStateOf(key, session.id).transcriptLast;
      complete = false;
      for (let page = 0; page < PAGES_PER_SESSION; page += 1) {
        if (!holdLease()) return null;
        const reply = await inbox.getTranscript({
          ...computer,
          session: session.id,
          ...(after !== null ? { after } : {}),
          limit: PAGE_LIMIT,
        });
        if (reply.state !== "connected") return false;
        if (!reply.page) {
          if (UNREACHABLE.has(reply.reason ?? "")) return false;
          complete = DEFINITE_REFUSALS.has(reply.reason ?? "");
          break;
        }
        // 第一次只读最新的一页；之后按 after 续读，Inbox 报告还有更新的条目时连续读。
        if (after === null || !reply.page.more || reply.page.last === null) {
          complete = true;
          break;
        }
        after = reply.page.last;
      }
    }
    if (!holdLease()) return null;
    store.markSynced(key, session.id, {
      updated: session.updated,
      final: session.state === "ended" && complete,
    });
    return true;
  }

  /**
   * 列表中有会话不让本机读记录（transcript: false，按会话计算）而存储中还有不在列表中的会话的记录时，
   * 至多每 10 分钟从其中一个会话读其后的一条：Inbox 以 transcript_off 拒绝说明开关已关闭，记录操作随即
   * 删除那台电脑的全部记录；能读到则开关仍开着，记录保留。
   */
  async function probeTranscripts(
    key: string,
    sessions: readonly ANetInboxSession[],
    at: number,
  ): Promise<void> {
    if (!sessions.some((session) => !session.transcript)) return;
    if (at < (probesDue.get(key) ?? 0)) return;
    const stored = store.storedTranscriptOutside(
      key,
      sessions.filter((session) => session.transcript).map((session) => session.id),
    );
    if (!stored || !holdLease()) return;
    probesDue.set(key, at + ANET_LOG_SYNC_PROBE_MS);
    await inbox.getTranscript({
      ...(key === "" ? {} : { computer: key }),
      session: stored.session,
      after: stored.last,
      limit: 1,
    });
  }

  /** 一台电脑：会话列表与到期的会话。返回下一次读这台电脑的时间。 */
  async function syncComputer(key: string, at: number): Promise<number> {
    const remote = key !== "";
    const state = computers.get(key) ?? { nextAt: 0, failures: 0 };
    computers.set(key, state);
    if (at < state.nextAt) return state.nextAt;
    const openMs = remote ? ANET_LOG_SYNC_REMOTE_OPEN_MS : ANET_LOG_SYNC_OPEN_MS;
    const changedMs = remote ? ANET_LOG_SYNC_REMOTE_CHANGED_MS : ANET_LOG_SYNC_CHANGED_MS;
    const fail = () => {
      state.failures += 1;
      state.nextAt = at + backoff(openMs, state.failures);
      return state.nextAt;
    };
    const reply = await inbox.listSessions({
      ...(remote ? { computer: key } : {}),
      state: "recent",
    });
    if (reply.state !== "connected") return fail();
    if (!reply.supported) {
      state.failures = 0;
      state.nextAt = at + ANET_LOG_SYNC_UNSUPPORTED_MS;
      return state.nextAt;
    }
    if (reply.reason) return fail();
    await probeTranscripts(key, reply.sessions, at);
    let anyOpen = false;
    let synced = 0;
    for (const session of reply.sessions) {
      const open = OPEN_STATES.has(session.state);
      anyOpen ||= open;
      const sessionKey = `${key}~${session.id}`;
      const sync = store.syncStateOf(key, session.id);
      const changed = sync.syncedUpdated === null || session.updated > sync.syncedUpdated;
      // 被淘汰的会话在变化之前不再读，否则每次都会重新下载再被淘汰。
      if (sync.evicted && !changed) continue;
      const working = session.state === "working";
      const finalPending = session.state === "ended" && !sync.final;
      // 等待本人或空闲的会话不变时没有新的记录；只有正在运行的一轮需要定期读。
      if (!working && !changed && !finalPending) continue;
      if (at < (sessionsDue.get(sessionKey) ?? 0)) continue;
      if (synced >= SESSIONS_PER_PASS) break;
      if (!holdLease()) return Number.POSITIVE_INFINITY;
      synced += 1;
      const result = await syncSession(key, session);
      if (result === null) return Number.POSITIVE_INFINITY;
      if (!result) return fail();
      sessionsDue.set(sessionKey, at + (working ? openMs : changedMs));
    }
    state.failures = 0;
    state.nextAt = at + (anyOpen ? openMs : changedMs);
    return state.nextAt;
  }

  async function tick(): Promise<number> {
    const at = now();
    if (!store.isEnabled()) return ANET_LOG_SYNC_IDLE_MS;
    if (options.available && !(await options.available().catch(() => false))) {
      return ANET_LOG_SYNC_IDLE_MS;
    }
    if (!holdLease()) return ANET_LOG_SYNC_IDLE_MS;
    try {
      await refreshComputers(at);
    } catch (error) {
      noteFailure("computers", error);
    }
    let next = at + ANET_LOG_SYNC_IDLE_MS;
    for (const key of ["", ...ownComputers]) {
      if (disposed || !store.isEnabled()) break;
      // 每台电脑之前续约：另一个 Host 取得租约后本 Host 不再继续。
      if (!holdLease()) break;
      try {
        next = Math.min(next, await syncComputer(key, at));
      } catch (error) {
        noteFailure(key === "" ? "this computer" : "another computer", error);
        const state = computers.get(key);
        if (state) {
          state.failures += 1;
          state.nextAt = at + backoff(ANET_LOG_SYNC_OPEN_MS, state.failures);
          next = Math.min(next, state.nextAt);
        }
      }
    }
    return Math.max(1_000, next - now());
  }

  const schedule = (delay: number) => {
    if (disposed) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void loop(), delay);
    // 后台同步不应使进程保持运行。
    (timer as { unref?: () => void }).unref?.();
  };

  async function loop(): Promise<void> {
    timer = null;
    if (disposed || running) return;
    running = true;
    let delay = ANET_LOG_SYNC_IDLE_MS;
    try {
      delay = await tick();
    } catch (error) {
      noteFailure("pass", error);
    } finally {
      running = false;
    }
    schedule(delay);
  }

  return {
    start: () => schedule(5_000),
    kick: () => {
      computersCheckedAt = Number.NEGATIVE_INFINITY;
      for (const state of computers.values()) state.nextAt = 0;
      if (!running) schedule(1_000);
    },
    tick,
    dispose: () => {
      disposed = true;
      if (timer) clearTimeout(timer);
      timer = null;
      // 退出时放弃租约，另一个 Host 不必等它过期。
      store.releaseLease(owner);
    },
  };
}
