import { existsSync } from "node:fs";
import type { DatabaseSync } from "node:sqlite";
import { createServiceLogger, type ServiceLogger } from "../logger/serviceLogger.js";
import type {
  ANetInboxLogStoreStatus,
  ANetInboxStoredSessionDetail,
  ANetInboxStoredSessions,
  ANetInboxStoredTranscript,
} from "./logStoreContract.js";
import type { ANetInboxLogStore, ANetInboxLogSyncState } from "./logStoreOperations.js";
import {
  ALL_TABLES,
  applyWalLimits,
  BUSY_TIMEOUT_MS,
  createLogStoreSchema,
  DATA_TABLES,
  diskUsage,
  loadSqlite,
  maintainLogStore,
  numberOf,
  parse,
  prepareOwnedFile,
  transaction,
  type Row,
} from "./logStoreSpace.js";
import type {
  ANetInboxSession,
  ANetInboxSessionDetail,
  ANetInboxSessionTurn,
  ANetInboxTranscriptEntry,
  ANetInboxTranscriptEntryDetail,
  ANetInboxTranscriptPage,
} from "./sessionContract.js";

/**
 * 会话记录本机存储的 SQLite 实现（specs/anet-inbox-link.md「Conversation log store」）。
 *
 * 一个数据库文件（缺省 `<数据目录>/v2/anet-inbox/conversation-logs.sqlite`，只有本人可读写）：sessions
 * （每台电脑的会话与同步记账；被淘汰的会话只留记账，内容为空）、turns、entries（精简记录，按 seq）、
 * details（本人展开过的工具条目）、sources（每台电脑最后一次读到会话列表的时间）与 meta（模式版本、
 * 后台同步的租约）。每条记录以 JSON 保存服务合同的类型。
 *
 * 上限、淘汰与回收见 logStoreSpace.ts：上限约束磁盘上的实际占用，删除的文字不留在文件中；淘汰与回收
 * 在每次调用中至多运行一小段时间，余下的工作稍后在事件循环中继续，不长时间占用 Host。
 *
 * 所有公开方法同步执行且不抛出：失败按消息记一条 warn，读取返回空结果。
 */

const SCHEMA_VERSION = "2";
const LEASE_KEY = "sync_lease";
/** 一次淘汰与回收至多占用的时间；超过时让出事件循环，稍后继续。 */
const MAINTENANCE_STEP_MS = 25;
const MAINTENANCE_RETRY_MS = 50;
/** 另一个 Host 正在使用数据库时，下次回收前等待的时间：1 秒起加倍，至多 1 分钟。 */
const BUSY_BACKOFF_MS = 1_000;
const BUSY_BACKOFF_MAX_MS = 60_000;
/** 打开失败后再试的间隔。 */
const OPEN_RETRY_MS = 60_000;

export interface ANetInboxLogStoreOptions {
  /** 数据库文件。 */
  readonly path: string;
  /** 上限（字节）；0 为关闭。 */
  readonly limitBytes: number;
  readonly logger?: ServiceLogger;
  /** 当前时间（Unix 秒），测试注入。 */
  readonly now?: () => number;
}

export function createANetInboxLogStore(options: ANetInboxLogStoreOptions): ANetInboxLogStore {
  const logger = options.logger ?? createServiceLogger("anet-inbox-log-store");
  const now = options.now ?? (() => Math.floor(Date.now() / 1000));
  let limitBytes = Math.max(0, Math.floor(options.limitBytes));
  let db: DatabaseSync | null = null;
  let openFailedAt: number | null = null;
  let pageSize = 4096;
  let lastWarning: string | null = null;
  /** 删除过内容，回收（vacuum、checkpoint）尚未完成。 */
  let reclaimPending = false;
  let maintenanceTimer: ReturnType<typeof setTimeout> | null = null;
  let busyBackoffMs = 0;
  /** 存储已关闭（上限 0）：回收完成后关闭连接。 */
  let closeWhenSettled = false;

  const warn = (what: string, error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    const key = `${what}:${message}`;
    if (key === lastWarning) return;
    lastWarning = key;
    logger.warn(undefined, `Conversation log store: ${what} failed: ${message}`);
  };

  const failing = () => openFailedAt !== null && Date.now() - openFailedAt < OPEN_RETRY_MS;

  function open(): DatabaseSync | null {
    if (db) return db;
    if (failing()) return null;
    try {
      prepareOwnedFile(options.path);
      const { DatabaseSync: Database } = loadSqlite();
      const handle = new Database(options.path);
      try {
        handle.exec(`PRAGMA busy_timeout = ${BUSY_TIMEOUT_MS}`);
        // 删除的内容（含溢出页与空闲页）立即以零覆盖；交还的页由 incremental_vacuum 截去。
        handle.exec("PRAGMA secure_delete = ON");
        // auto_vacuum 只能在建表之前设定；已有文件上不起作用，也不报错。
        handle.exec("PRAGMA auto_vacuum = INCREMENTAL");
        handle.exec("PRAGMA journal_mode = WAL");
        // 存储是可以重建的副本：WAL 下 NORMAL 只在断电时可能丢失最后的写入，提交时不等待磁盘同步。
        handle.exec("PRAGMA synchronous = NORMAL");
        pageSize = numberOf((handle.prepare("PRAGMA page_size").get() as Row)?.page_size) ?? 4096;
        applyWalLimits(handle, limitBytes, pageSize);
        const schema = (() => {
          try {
            return (
              handle.prepare("SELECT value FROM meta WHERE key = 'schema'").get() as Row | undefined
            )?.value;
          } catch {
            return undefined;
          }
        })();
        if (schema !== undefined && schema !== SCHEMA_VERSION) {
          // 早期版本的格式：存储只是可以重建的副本，删除后重建。
          transaction(handle, () => {
            for (const table of ALL_TABLES) handle.exec(`DROP TABLE IF EXISTS ${table}`);
          });
          reclaimPending = true;
        }
        createLogStoreSchema(handle);
        handle
          .prepare("INSERT OR IGNORE INTO meta (key, value) VALUES ('schema', ?)")
          .run(SCHEMA_VERSION);
        // 上次退出时回收未完成：空闲页仍待交还。
        if (
          (numberOf((handle.prepare("PRAGMA freelist_count").get() as Row)?.freelist_count) ?? 0) >
          0
        ) {
          reclaimPending = true;
        }
      } catch (error) {
        handle.close();
        throw error;
      }
      db = handle;
      openFailedAt = null;
      if (reclaimPending) scheduleMaintenance(0);
      return db;
    } catch (error) {
      openFailedAt = Date.now();
      warn("open", error);
      return null;
    }
  }

  function runMaintenance(budgetMs: number): void {
    if (maintenanceTimer) {
      clearTimeout(maintenanceTimer);
      maintenanceTimer = null;
    }
    const handle = db;
    if (!handle) return;
    let done = true;
    let busy = false;
    try {
      const result = maintainLogStore(
        handle,
        { path: options.path, limitBytes, pageSize, nowSeconds: now(), reclaimPending },
        budgetMs,
      );
      done = result.done;
      busy = result.busy;
      reclaimPending = result.reclaimPending;
    } catch (error) {
      warn("maintenance", error);
      busy = true;
      done = false;
    }
    if (done) {
      busyBackoffMs = 0;
      if (closeWhenSettled) closeDatabase();
      return;
    }
    // 另一个 Host 正在使用数据库：退避后再试；否则只是本次的时间用完，稍后继续。
    if (busy)
      busyBackoffMs = Math.min(BUSY_BACKOFF_MAX_MS, Math.max(BUSY_BACKOFF_MS, busyBackoffMs * 2));
    scheduleMaintenance(busy ? busyBackoffMs : MAINTENANCE_RETRY_MS);
  }

  function closeDatabase(): void {
    closeWhenSettled = false;
    if (maintenanceTimer) clearTimeout(maintenanceTimer);
    maintenanceTimer = null;
    try {
      db?.close();
    } catch (error) {
      warn("close", error);
    }
    db = null;
  }

  function scheduleMaintenance(delay: number): void {
    if (maintenanceTimer) return;
    maintenanceTimer = setTimeout(() => {
      maintenanceTimer = null;
      runMaintenance(MAINTENANCE_STEP_MS);
    }, delay);
    (maintenanceTimer as { unref?: () => void }).unref?.();
  }

  /** 存储开启时执行写入；失败只记日志。 */
  function write(what: string, run: (handle: DatabaseSync) => void): void {
    if (limitBytes <= 0) return;
    const handle = open();
    if (!handle) return;
    try {
      transaction(handle, () => run(handle));
    } catch (error) {
      warn(what, error);
      return;
    }
    runMaintenance(MAINTENANCE_STEP_MS);
  }

  /**
   * 删除内容（run 返回删除或改动的行数）；确有删除时回收空间，删除的文字不留在文件中。没有删除任何行时
   * 不回收，也不截断 WAL。
   */
  function remove(what: string, run: (handle: DatabaseSync) => number): void {
    const handle = db ?? (limitBytes > 0 || existsSync(options.path) ? open() : null);
    if (!handle) return;
    let changes = 0;
    try {
      transaction(handle, () => {
        changes = run(handle);
      });
    } catch (error) {
      warn(what, error);
      return;
    }
    if (changes > 0) reclaimPending = true;
    runMaintenance(MAINTENANCE_STEP_MS);
  }

  /** 一条删除或改动语句改变的行数。 */
  const changed = (result: { changes: number | bigint }) => Number(result.changes);

  function read<T>(what: string, fallback: T, run: (handle: DatabaseSync) => T): T {
    if (limitBytes <= 0) return fallback;
    // 读取不创建文件：还没有保存过任何内容时没有可读的。
    if (!db && !existsSync(options.path)) return fallback;
    const handle = open();
    if (!handle) return fallback;
    try {
      return run(handle);
    } catch (error) {
      warn(what, error);
      return fallback;
    }
  }

  /**
   * 被淘汰的会话恢复之前，删掉分批删除尚未删到的旧行：它们只剩一部分，留下来会被当作连续的记录显示。
   */
  function dropEvictedLeftovers(handle: DatabaseSync, inbox: string, id: string): void {
    const row = handle
      .prepare("SELECT evicted FROM sessions WHERE inbox = ? AND id = ?")
      .get(inbox, id) as Row | undefined;
    if (numberOf(row?.evicted) !== 1) return;
    for (const table of DATA_TABLES) {
      handle.prepare(`DELETE FROM ${table} WHERE inbox = ? AND session = ?`).run(inbox, id);
    }
  }

  /** 会话的记账行；被淘汰的会话再次收到内容时恢复。 */
  function ensureSession(handle: DatabaseSync, inbox: string, id: string): void {
    handle.prepare("INSERT OR IGNORE INTO sessions (inbox, id) VALUES (?, ?)").run(inbox, id);
    dropEvictedLeftovers(handle, inbox, id);
    handle
      .prepare("UPDATE sessions SET evicted = 0 WHERE inbox = ? AND id = ? AND evicted = 1")
      .run(inbox, id);
  }

  function storedBounds(
    handle: DatabaseSync,
    inbox: string,
    session: string,
  ): { first: number | null; last: number | null } {
    const row = handle
      .prepare(
        "SELECT MIN(seq) AS first, MAX(seq) AS last FROM entries WHERE inbox = ? AND session = ?",
      )
      .get(inbox, session) as Row | undefined;
    return { first: numberOf(row?.first), last: numberOf(row?.last) };
  }

  function insertEntries(
    handle: DatabaseSync,
    inbox: string,
    session: string,
    entries: readonly ANetInboxTranscriptEntry[],
  ): void {
    const insert = handle.prepare(
      "INSERT OR REPLACE INTO entries (inbox, session, seq, data) VALUES (?, ?, ?, ?)",
    );
    for (const entry of entries) {
      insert.run(inbox, session, entry.seq, JSON.stringify(entry));
    }
  }

  function sessionRow(handle: DatabaseSync, inbox: string, id: string): Row | undefined {
    return handle.prepare("SELECT * FROM sessions WHERE inbox = ? AND id = ?").get(inbox, id) as
      | Row
      | undefined;
  }

  const upsertSession = (handle: DatabaseSync) =>
    handle.prepare(
      `INSERT INTO sessions (inbox, id, data, updated, synced_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (inbox, id) DO UPDATE SET
         data = excluded.data, updated = excluded.updated, synced_at = excluded.synced_at,
         evicted = 0
       WHERE sessions.evicted = 0 OR excluded.updated > sessions.updated`,
    );

  function clearAll(): void {
    remove("clear", (handle) => {
      let changes = 0;
      for (const table of ["sessions", "sources", ...DATA_TABLES]) {
        changes += changed(handle.prepare(`DELETE FROM ${table}`).run());
      }
      handle.prepare("DELETE FROM meta WHERE key = ?").run(LEASE_KEY);
      return changes;
    });
  }

  return {
    path: options.path,

    setLimit(bytes) {
      const next = Math.max(0, Math.floor(bytes));
      if (next <= 0) {
        // 关闭：删除已保存的记录并交还空间（分段进行），完成后关闭连接。文件不存在时不创建。
        clearAll();
        limitBytes = 0;
        if (maintenanceTimer) closeWhenSettled = true;
        else closeDatabase();
        return;
      }
      closeWhenSettled = false;
      limitBytes = next;
      if (db) {
        try {
          applyWalLimits(db, limitBytes, pageSize);
        } catch (error) {
          warn("limit", error);
        }
        runMaintenance(MAINTENANCE_STEP_MS);
      }
    },

    isEnabled: () => limitBytes > 0 && !failing(),

    putSessions(inbox, sessions, syncedAt) {
      write("write sessions", (handle) => {
        const upsert = upsertSession(handle);
        const evictedBefore = handle.prepare(
          "SELECT updated FROM sessions WHERE inbox = ? AND id = ? AND evicted = 1",
        );
        for (const session of sessions) {
          // 列表中更新过的被淘汰会话由 upsert 恢复：先删掉它残留的旧行。
          const before = evictedBefore.get(inbox, session.id) as Row | undefined;
          const updatedBefore = numberOf(before?.updated);
          if (before && (updatedBefore === null || session.updated > updatedBefore)) {
            dropEvictedLeftovers(handle, inbox, session.id);
          }
          upsert.run(inbox, session.id, JSON.stringify(session), session.updated, syncedAt);
        }
        handle
          .prepare(
            `INSERT INTO sources (inbox, synced_at) VALUES (?, ?)
             ON CONFLICT (inbox) DO UPDATE SET synced_at = excluded.synced_at`,
          )
          .run(inbox, syncedAt);
      });
    },

    putSessionDetail(inbox, detail: ANetInboxSessionDetail, before, syncedAt) {
      write("write session", (handle) => {
        const session = detail.session;
        ensureSession(handle, inbox, session.id);
        upsertSession(handle).run(
          inbox,
          session.id,
          JSON.stringify(session),
          session.updated,
          syncedAt,
        );
        const stored = handle
          .prepare("SELECT MIN(n) AS first FROM turns WHERE inbox = ? AND session = ?")
          .get(inbox, session.id) as Row | undefined;
        const storedFirst = numberOf(stored?.first);
        const insert = handle.prepare(
          "INSERT OR REPLACE INTO turns (inbox, session, n, data) VALUES (?, ?, ?, ?)",
        );
        for (const turn of detail.turns) {
          insert.run(inbox, session.id, turn.n, JSON.stringify(turn));
        }
        const pageFirst = detail.turns.length
          ? Math.min(...detail.turns.map((turn) => turn.n))
          : null;
        // 页到达了保存的最早一轮（或更早）时，这一页说明是否还有更早的轮次。
        if (
          (before !== null && before > 0) ||
          storedFirst === null ||
          (pageFirst !== null && pageFirst <= storedFirst)
        ) {
          handle
            .prepare("UPDATE sessions SET turns_more = ? WHERE inbox = ? AND id = ?")
            .run(detail.more ? 1 : 0, inbox, session.id);
        }
      });
    },

    putTranscriptPage(inbox, session, page: ANetInboxTranscriptPage, bounds, syncedAt) {
      write("write transcript", (handle) => {
        ensureSession(handle, inbox, session);
        const { first, last } = storedBounds(handle, inbox, session);
        const setOlderMore = (more: boolean) =>
          handle
            .prepare("UPDATE sessions SET older_more = ? WHERE inbox = ? AND id = ?")
            .run(more ? 1 : 0, inbox, session);
        const replace = () => {
          handle.prepare("DELETE FROM entries WHERE inbox = ? AND session = ?").run(inbox, session);
        };
        const touchesFrom = (page.first ?? Number.MAX_SAFE_INTEGER) < (first ?? 0);
        if (bounds.before !== null && bounds.before > 0) {
          // 更早的一页：只在与保存的相接（before 为保存的第一条）或重叠时保存，否则会留下空缺。
          if (first === null || last === null || bounds.before === first) {
            insertEntries(handle, inbox, session, page.entries);
            setOlderMore(page.more);
          } else if (bounds.before > first && bounds.before <= last) {
            insertEntries(handle, inbox, session, page.entries);
            if (touchesFrom) setOlderMore(page.more);
          }
        } else if (bounds.after !== null && bounds.after > 0) {
          // 更新的一页：after 不在保存的范围内时中间可能有空缺，以这一页取代保存的条目。
          if (first === null || last === null || bounds.after < first || bounds.after > last) {
            replace();
            setOlderMore(true);
          }
          insertEntries(handle, inbox, session, page.entries);
        } else if (page.entries.length > 0) {
          // 最新的一页：与保存的重叠时合并，否则取代（两者之间可能缺条目）。
          const overlaps = last !== null && page.first !== null && page.first <= last;
          if (!overlaps) {
            replace();
            setOlderMore(page.more);
          } else if (touchesFrom) {
            setOlderMore(page.more);
          }
          insertEntries(handle, inbox, session, page.entries);
        }
        handle
          .prepare("UPDATE sessions SET transcript_synced_at = ? WHERE inbox = ? AND id = ?")
          .run(syncedAt, inbox, session);
      });
    },

    putEntryDetail(inbox, session, detail) {
      write("write entry", (handle) => {
        ensureSession(handle, inbox, session);
        handle
          .prepare("INSERT OR REPLACE INTO details (inbox, session, seq, data) VALUES (?, ?, ?, ?)")
          .run(inbox, session, detail.seq, JSON.stringify(detail));
      });
    },

    stripToolOutput(inbox) {
      remove("delete tool output", (handle) =>
        changed(
          handle
            .prepare(
              `UPDATE details SET data = json_set(data, '$.output', json('null'))
               WHERE inbox = ? AND json_extract(data, '$.output') IS NOT NULL`,
            )
            .run(inbox),
        ),
      );
    },

    purgeTranscripts(inbox, session) {
      remove("delete transcripts", (handle) => {
        const where = session === undefined ? "inbox = ?" : "inbox = ? AND session = ?";
        const args = session === undefined ? [inbox] : [inbox, session];
        const changes =
          changed(handle.prepare(`DELETE FROM entries WHERE ${where}`).run(...args)) +
          changed(handle.prepare(`DELETE FROM details WHERE ${where}`).run(...args));
        if (changes > 0) {
          handle
            .prepare(
              `UPDATE sessions SET older_more = 0, transcript_synced_at = NULL
               WHERE ${session === undefined ? "inbox = ?" : "inbox = ? AND id = ?"}`,
            )
            .run(...args);
        }
        return changes;
      });
    },

    purgeComputer(inbox) {
      remove("delete computer", (handle) => {
        let changes = 0;
        for (const table of [...DATA_TABLES, "sessions", "sources"]) {
          changes += changed(handle.prepare(`DELETE FROM ${table} WHERE inbox = ?`).run(inbox));
        }
        return changes;
      });
    },

    clear: clearAll,

    storedTranscriptOutside(inbox, listed) {
      return read("read stored transcripts", null, (handle) => {
        const row = handle
          .prepare(
            `SELECT session FROM entries WHERE inbox = ?
               AND session NOT IN (SELECT value FROM json_each(?)) LIMIT 1`,
          )
          .get(inbox, JSON.stringify(listed)) as Row | undefined;
        if (!row) return null;
        const session = String(row.session);
        const last = storedBounds(handle, inbox, session).last;
        return last === null ? null : { session, last };
      });
    },

    readSessions(inbox): ANetInboxStoredSessions {
      return read("read sessions", { sessions: [], syncedAt: null }, (handle) => {
        const rows = handle
          .prepare(
            `SELECT data FROM sessions WHERE inbox = ? AND evicted = 0 AND data IS NOT NULL
             ORDER BY updated DESC`,
          )
          .all(inbox) as Row[];
        const source = handle.prepare("SELECT synced_at FROM sources WHERE inbox = ?").get(inbox) as
          | Row
          | undefined;
        return {
          sessions: rows
            .map((row) => parse<ANetInboxSession>(row.data))
            .filter((session): session is ANetInboxSession => session !== null),
          syncedAt: numberOf(source?.synced_at),
        };
      });
    },

    readSession(inbox, id, before, limit): ANetInboxStoredSessionDetail | null {
      return read("read session", null, (handle) => {
        const row = sessionRow(handle, inbox, id);
        const session = parse<ANetInboxSession>(row?.data);
        if (!row || !session || numberOf(row.evicted) === 1) return null;
        const turns = (
          handle
            .prepare(
              `SELECT data FROM turns WHERE inbox = ? AND session = ? AND n < ?
               ORDER BY n DESC LIMIT ?`,
            )
            .all(inbox, id, before ?? Number.MAX_SAFE_INTEGER, limit + 1) as Row[]
        )
          .map((turn) => parse<ANetInboxSessionTurn>(turn.data))
          .filter((turn): turn is ANetInboxSessionTurn => turn !== null);
        const storedOlder = turns.length > limit;
        return {
          session,
          turns: turns.slice(0, limit),
          more: storedOlder || numberOf(row.turns_more) === 1,
          syncedAt: numberOf(row.synced_at),
        };
      });
    },

    readTranscript(inbox, session, before, limit): ANetInboxStoredTranscript | null {
      return read("read transcript", null, (handle) => {
        const row = sessionRow(handle, inbox, session);
        if (!row || numberOf(row.evicted) === 1) return null;
        const rows = handle
          .prepare(
            `SELECT data FROM entries WHERE inbox = ? AND session = ? AND seq < ?
             ORDER BY seq DESC LIMIT ?`,
          )
          .all(inbox, session, before ?? Number.MAX_SAFE_INTEGER, limit + 1) as Row[];
        if (rows.length === 0 && before === null) return null;
        const storedOlder = rows.length > limit;
        const entries = rows
          .slice(0, limit)
          .map((entry) => parse<ANetInboxTranscriptEntry>(entry.data))
          .filter((entry): entry is ANetInboxTranscriptEntry => entry !== null)
          .reverse();
        return {
          page: {
            entries,
            first: entries[0]?.seq ?? null,
            last: entries.at(-1)?.seq ?? null,
            more: storedOlder || numberOf(row.older_more) === 1,
          },
          syncedAt: numberOf(row.transcript_synced_at),
        };
      });
    },

    readEntryDetail(inbox, session, seq) {
      return read("read entry", null, (handle) => {
        const row = handle
          .prepare("SELECT data FROM details WHERE inbox = ? AND session = ? AND seq = ?")
          .get(inbox, session, seq) as Row | undefined;
        return parse<ANetInboxTranscriptEntryDetail>(row?.data);
      });
    },

    storedInboxes() {
      return read("read computers", [] as string[], (handle) =>
        (
          handle
            .prepare("SELECT inbox FROM sessions UNION SELECT inbox FROM sources")
            .all() as Row[]
        ).map((row) => String(row.inbox)),
      );
    },

    syncStateOf(inbox, session): ANetInboxLogSyncState {
      return read(
        "read sync state",
        { syncedUpdated: null, transcriptLast: null, final: false, evicted: false },
        (handle) => {
          const row = sessionRow(handle, inbox, session);
          return {
            syncedUpdated: numberOf(row?.sync_updated),
            transcriptLast: storedBounds(handle, inbox, session).last,
            final: numberOf(row?.sync_final) === 1,
            evicted: numberOf(row?.evicted) === 1,
          };
        },
      );
    },

    markSynced(inbox, session, state) {
      write("write sync state", (handle) => {
        handle
          .prepare("INSERT OR IGNORE INTO sessions (inbox, id) VALUES (?, ?)")
          .run(inbox, session);
        handle
          .prepare(
            "UPDATE sessions SET sync_updated = ?, sync_final = ? WHERE inbox = ? AND id = ?",
          )
          .run(state.updated, state.final ? 1 : 0, inbox, session);
      });
    },

    tryLease(owner, ttlSeconds) {
      if (limitBytes <= 0) return false;
      const handle = open();
      if (!handle) return false;
      try {
        const at = now();
        const current = parse<{ owner: string; until: number }>(
          (handle.prepare("SELECT value FROM meta WHERE key = ?").get(LEASE_KEY) as Row | undefined)
            ?.value,
        );
        // 自己持有且剩余超过一半时不再写入。
        if (current?.owner === owner && current.until - at > ttlSeconds / 2) return true;
        let held = false;
        transaction(handle, () => {
          const row = handle.prepare("SELECT value FROM meta WHERE key = ?").get(LEASE_KEY) as
            | Row
            | undefined;
          const lease = parse<{ owner: string; until: number }>(row?.value);
          if (lease && lease.owner !== owner && lease.until > at) return;
          handle
            .prepare("INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)")
            .run(LEASE_KEY, JSON.stringify({ owner, until: at + ttlSeconds }));
          held = true;
        });
        return held;
      } catch (error) {
        warn("lease", error);
        return false;
      }
    },

    releaseLease(owner) {
      if (!db) return;
      try {
        transaction(db, () => {
          const lease = parse<{ owner: string }>(
            (db!.prepare("SELECT value FROM meta WHERE key = ?").get(LEASE_KEY) as Row | undefined)
              ?.value,
          );
          if (lease?.owner === owner) db!.prepare("DELETE FROM meta WHERE key = ?").run(LEASE_KEY);
        });
      } catch (error) {
        warn("lease", error);
      }
    },

    settle() {
      if (db) runMaintenance(Number.POSITIVE_INFINITY);
    },

    status(): ANetInboxLogStoreStatus {
      const base = {
        limitBytes,
        path: options.path,
        failure: failing() ? ("failed" as const) : null,
        readOnly: false,
      };
      if (limitBytes <= 0 || failing()) {
        return { ...base, enabled: false, usedBytes: 0, sessions: 0, computers: 0 };
      }
      return read(
        "read status",
        { ...base, enabled: true, usedBytes: 0, sessions: 0, computers: 0 },
        (handle) => {
          const counts = handle
            .prepare(
              `SELECT
                 (SELECT COUNT(*) FROM sessions WHERE evicted = 0 AND data IS NOT NULL) AS sessions,
                 (SELECT COUNT(DISTINCT inbox) FROM sessions WHERE evicted = 0) AS computers`,
            )
            .get() as Row | undefined;
          return {
            ...base,
            enabled: true,
            // 磁盘上的实际占用：数据库、WAL 与共享内存文件。
            usedBytes: diskUsage(options.path),
            sessions: numberOf(counts?.sessions) ?? 0,
            computers: numberOf(counts?.computers) ?? 0,
          };
        },
      );
    },

    close() {
      closeDatabase();
    },
  };
}
