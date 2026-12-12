import { chmodSync, closeSync, existsSync, mkdirSync, openSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname } from "node:path";
import type { DatabaseSync } from "node:sqlite";

/**
 * 会话记录存储（logStore.ts）的数据库与空间：打开前的文件权限、模式、事务，以及上限之内的淘汰与
 * 回收（specs/anet-inbox-link.md「Conversation log store」的 Location and format、Purge 与 Limit）。
 *
 * 上限约束磁盘上的实际占用：数据库在用的页（含索引）不超过上限减去 WAL 与共享内存文件的份额。超过时
 * 按会话的 updated 从旧到新淘汰整个会话（留下记账，会话不变就不再同步），只剩一个会话时删除它最旧的
 * 条目。删除后以 secure_delete、incremental_vacuum 与 wal_checkpoint(TRUNCATE) 交还空间，删除的文字
 * 不留在文件中。每次至多运行给定的时间，未完成时由调用方稍后继续。
 */

export type Row = Record<string, unknown>;

export const DATA_TABLES = ["turns", "entries", "details"] as const;
export const ALL_TABLES = ["meta", "sources", "sessions", ...DATA_TABLES] as const;

/** 一次 incremental_vacuum 至多交还的页数（约 0.5 MiB）。 */
const VACUUM_PAGES = 128;
/** 淘汰的一步每张表至多删除的行数。 */
const CHUNK_ROWS = 64;
/** 平常写入等待其他 Host 的时长；淘汰与回收不等待。 */
export const BUSY_TIMEOUT_MS = 3000;
/** WAL 的上限：上限的八分之一，至多 4 MiB，至少 64 KiB。 */
const WAL_MAX_BYTES = 4 * 1024 * 1024;
const WAL_MIN_BYTES = 64 * 1024;
/** 共享内存文件的大小（-shm）。 */
const SHM_BYTES = 32 * 1024;
/** 被淘汰会话的记账保留的时长。 */
const TOMBSTONE_SECONDS = 30 * 24 * 3600;

export function loadSqlite(): typeof import("node:sqlite") {
  // 与任务库一样在运行时解析 node:sqlite，避免构建器改写内置模块。
  return createRequire(import.meta.url)("node:sqlite");
}

export function numberOf(value: unknown): number | null {
  if (typeof value === "number") return value;
  if (typeof value === "bigint") return Number(value);
  return null;
}

export function parse<T>(value: unknown): T | null {
  if (typeof value !== "string") return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

export function fileSize(path: string): number {
  try {
    return statSync(path).size;
  } catch {
    return 0;
  }
}

/** 数据库、WAL 与共享内存文件在磁盘上的字节数。 */
export function diskUsage(path: string): number {
  return fileSize(path) + fileSize(`${path}-wal`) + fileSize(`${path}-shm`);
}

/** 目录 0700、文件 0600：会话记录只有本人可读（与任务库相同）；WAL 与 -shm 沿用文件的权限。 */
export function prepareOwnedFile(path: string): void {
  const dir = dirname(path);
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  if (process.platform === "win32") return;
  try {
    chmodSync(dir, 0o700);
  } catch {
    // 目录不属于本人时保持原样；文件本身仍为 0600。
  }
  if (!existsSync(path)) {
    closeSync(openSync(path, "a", 0o600));
  }
  chmodSync(path, 0o600);
  for (const suffix of ["-wal", "-shm"]) {
    if (existsSync(`${path}${suffix}`)) chmodSync(`${path}${suffix}`, 0o600);
  }
}

export function createLogStoreSchema(handle: DatabaseSync): void {
  handle.exec(`
    CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sources (inbox TEXT PRIMARY KEY, synced_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions (
      inbox TEXT NOT NULL,
      id TEXT NOT NULL,
      updated INTEGER NOT NULL DEFAULT 0,
      synced_at INTEGER,
      transcript_synced_at INTEGER,
      older_more INTEGER NOT NULL DEFAULT 0,
      turns_more INTEGER NOT NULL DEFAULT 0,
      sync_updated INTEGER,
      sync_final INTEGER NOT NULL DEFAULT 0,
      evicted INTEGER NOT NULL DEFAULT 0,
      data TEXT
    );
    CREATE UNIQUE INDEX IF NOT EXISTS sessions_key ON sessions (inbox, id);
    CREATE INDEX IF NOT EXISTS sessions_by_age ON sessions (evicted, updated);
    CREATE TABLE IF NOT EXISTS turns (
      inbox TEXT NOT NULL, session TEXT NOT NULL, n INTEGER NOT NULL, data TEXT NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS turns_key ON turns (inbox, session, n);
    CREATE TABLE IF NOT EXISTS entries (
      inbox TEXT NOT NULL, session TEXT NOT NULL, seq INTEGER NOT NULL, data TEXT NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS entries_key ON entries (inbox, session, seq);
    CREATE TABLE IF NOT EXISTS details (
      inbox TEXT NOT NULL, session TEXT NOT NULL, seq INTEGER NOT NULL, data TEXT NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS details_key ON details (inbox, session, seq);
  `);
}

export function transaction(handle: DatabaseSync, run: () => void): void {
  handle.exec("BEGIN IMMEDIATE");
  try {
    run();
    handle.exec("COMMIT");
  } catch (error) {
    try {
      handle.exec("ROLLBACK");
    } catch {
      // 回滚失败时连接已无事务可回滚。
    }
    throw error;
  }
}

/** WAL 的份额（字节）。 */
export function walBudgetOf(limitBytes: number): number {
  return Math.max(WAL_MIN_BYTES, Math.min(WAL_MAX_BYTES, Math.floor(limitBytes / 8)));
}

/** 数据库在用的页可占的字节数：上限减去 WAL 与共享内存文件的份额。 */
export function databaseBudgetOf(limitBytes: number): number {
  return Math.max(0, limitBytes - walBudgetOf(limitBytes) - SHM_BYTES);
}

/** 按上限设定 WAL：截断后的大小与自动检查点的页数。 */
export function applyWalLimits(handle: DatabaseSync, limitBytes: number, pageSize: number): void {
  const budget = walBudgetOf(limitBytes);
  handle.exec(`PRAGMA journal_size_limit = ${budget}`);
  handle.exec(`PRAGMA wal_autocheckpoint = ${Math.max(16, Math.floor(budget / pageSize))}`);
}

const freelistOf = (handle: DatabaseSync) =>
  numberOf((handle.prepare("PRAGMA freelist_count").get() as Row)?.freelist_count) ?? 0;

/** 数据库在用的页（含索引与模式）占用的字节数。 */
function pagesInUse(handle: DatabaseSync, pageSize: number): number {
  const total = numberOf((handle.prepare("PRAGMA page_count").get() as Row)?.page_count) ?? 0;
  return (total - freelistOf(handle)) * pageSize;
}

/**
 * 淘汰一个会话：内容（data）立即清空并标为 evicted，留下记账（当时的 updated），后台同步在会话变化
 * 之前不再读它。它的轮次、记录与工具条目由 deleteEvictedRows 分批删除。
 */
function evictSession(handle: DatabaseSync, inbox: string, id: string): void {
  handle
    .prepare(
      `UPDATE sessions SET evicted = 1, data = NULL, older_more = 1, turns_more = 1,
         transcript_synced_at = NULL, sync_updated = updated, sync_final = 1
       WHERE inbox = ? AND id = ?`,
    )
    .run(inbox, id);
}

/** 删除被淘汰会话的一批行（一张表，至多 CHUNK_ROWS 行）。返回删除的行数。 */
function deleteEvictedRows(handle: DatabaseSync): number {
  let changes = 0;
  for (const table of DATA_TABLES) {
    const result = handle
      .prepare(
        `DELETE FROM ${table} WHERE rowid IN (
           SELECT t.rowid FROM sessions s JOIN ${table} t ON t.inbox = s.inbox AND t.session = s.id
           WHERE s.evicted = 1 LIMIT ?)`,
      )
      .run(CHUNK_ROWS);
    changes += Number(result.changes);
    if (changes > 0) break;
  }
  return changes;
}

const countOf = (handle: DatabaseSync, table: string, inbox: string, id: string) =>
  numberOf(
    (
      handle
        .prepare(`SELECT COUNT(*) AS count FROM ${table} WHERE inbox = ? AND session = ?`)
        .get(inbox, id) as Row | undefined
    )?.count,
  ) ?? 0;

/**
 * 删去一个会话最旧的四分之一条目（至少一条，至多 CHUNK_ROWS 条）；没有条目时删去一半较早的轮次（同样
 * 至多 CHUNK_ROWS）。返回是否删了什么。
 */
function trimSession(handle: DatabaseSync, inbox: string, id: string): boolean {
  const count = countOf(handle, "entries", inbox, id);
  if (count > 0) {
    const drop = Math.min(CHUNK_ROWS, Math.max(1, Math.floor(count / 4)));
    const edge = handle
      .prepare(
        "SELECT seq FROM entries WHERE inbox = ? AND session = ? ORDER BY seq ASC LIMIT 1 OFFSET ?",
      )
      .get(inbox, id, drop - 1) as Row | undefined;
    const upTo = numberOf(edge?.seq);
    if (upTo === null) return false;
    for (const table of ["entries", "details"]) {
      handle
        .prepare(`DELETE FROM ${table} WHERE inbox = ? AND session = ? AND seq <= ?`)
        .run(inbox, id, upTo);
    }
    handle.prepare("UPDATE sessions SET older_more = 1 WHERE inbox = ? AND id = ?").run(inbox, id);
    return true;
  }
  const turns = countOf(handle, "turns", inbox, id);
  if (turns <= 1) return false;
  const edge = handle
    .prepare("SELECT n FROM turns WHERE inbox = ? AND session = ? ORDER BY n ASC LIMIT 1 OFFSET ?")
    .get(inbox, id, Math.min(CHUNK_ROWS, Math.floor(turns / 2)) - 1) as Row | undefined;
  const upTo = numberOf(edge?.n);
  if (upTo === null) return false;
  handle
    .prepare("DELETE FROM turns WHERE inbox = ? AND session = ? AND n <= ?")
    .run(inbox, id, upTo);
  handle.prepare("UPDATE sessions SET turns_more = 1 WHERE inbox = ? AND id = ?").run(inbox, id);
  return true;
}

/**
 * 淘汰一步，一个短事务：先删除已淘汰会话的一批行；没有时超过上限则淘汰最旧的会话（只剩一个时删去它
 * 最旧的一批）。返回是否删了什么。
 */
function evictStep(handle: DatabaseSync, overLimit: () => boolean): boolean {
  let removed = false;
  transaction(handle, () => {
    if (deleteEvictedRows(handle) > 0) {
      removed = true;
      return;
    }
    if (!overLimit()) return;
    const rows = handle
      .prepare(
        `SELECT inbox, id FROM sessions WHERE evicted = 0
         ORDER BY updated ASC, inbox ASC, id ASC LIMIT 2`,
      )
      .all() as Row[];
    const oldest = rows[0];
    if (!oldest) return;
    const inbox = String(oldest.inbox);
    const id = String(oldest.id);
    if (rows.length > 1 || !trimSession(handle, inbox, id)) evictSession(handle, inbox, id);
    removed = true;
  });
  return removed;
}

export interface LogStoreSpace {
  readonly path: string;
  readonly limitBytes: number;
  readonly pageSize: number;
  /** 当前时间（Unix 秒）。 */
  readonly nowSeconds: number;
  /** 删除过内容，回收尚未完成。 */
  readonly reclaimPending: boolean;
}

export interface LogStoreMaintenance {
  /** 淘汰与回收已完成。 */
  readonly done: boolean;
  readonly reclaimPending: boolean;
  /** 另一个 Host 正在使用数据库（锁或读事务），稍后再试。 */
  readonly busy: boolean;
}

const isBusyError = (error: unknown) =>
  error instanceof Error && /SQLITE_BUSY|SQLITE_LOCKED|database is locked/i.test(error.message);

/**
 * 淘汰与回收，至多运行约 budgetMs 毫秒，每一步都是一个短事务或一小段 vacuum：超过上限时淘汰最旧的
 * 数据；删除过内容（或文件因空闲页超过份额）时交还空闲页并截断 WAL，删除的文字因此不留在文件中。
 * 期间不等待其他连接（busy_timeout 0）：另一个 Host 持有锁或读事务时立即返回 busy，由调用方退避后再试，
 * Host 的事件循环不会被阻塞数秒。
 */
export function maintainLogStore(
  handle: DatabaseSync,
  space: LogStoreSpace,
  budgetMs: number,
): LogStoreMaintenance {
  const deadline = performance.now() + budgetMs;
  const late = () => performance.now() > deadline;
  let reclaimPending = space.reclaimPending;
  const budget = databaseBudgetOf(space.limitBytes);
  const overLimit = () => space.limitBytes > 0 && pagesInUse(handle, space.pageSize) > budget;
  const result = (done: boolean, busy = false): LogStoreMaintenance => ({
    done,
    reclaimPending,
    busy,
  });
  handle.exec("PRAGMA busy_timeout = 0");
  try {
    while (evictStep(handle, overLimit)) {
      reclaimPending = true;
      if (late()) return result(false);
    }
    // 更新留下的空闲页同样占用磁盘：文件超过份额时交还。
    if (space.limitBytes > 0 && fileSize(space.path) > budget && freelistOf(handle) > 0) {
      reclaimPending = true;
    }
    if (!reclaimPending) return result(true);
    handle
      .prepare(
        `DELETE FROM sessions WHERE evicted = 1 AND updated < ?
           AND NOT EXISTS (SELECT 1 FROM entries WHERE inbox = sessions.inbox AND session = sessions.id)
           AND NOT EXISTS (SELECT 1 FROM turns WHERE inbox = sessions.inbox AND session = sessions.id)
           AND NOT EXISTS (SELECT 1 FROM details WHERE inbox = sessions.inbox AND session = sessions.id)`,
      )
      .run(space.nowSeconds - TOMBSTONE_SECONDS);
    while (freelistOf(handle) !== 0) {
      if (late()) return result(false);
      handle.exec(`PRAGMA incremental_vacuum(${VACUUM_PAGES})`);
    }
    const checkpoint = handle.prepare("PRAGMA wal_checkpoint(TRUNCATE)").get() as Row | undefined;
    // 另一个 Host 正在读时不能截断：稍后再试。
    if (numberOf(checkpoint?.busy) === 1) return result(false, true);
    reclaimPending = false;
    return result(true);
  } catch (error) {
    if (isBusyError(error)) return result(false, true);
    throw error;
  } finally {
    handle.exec(`PRAGMA busy_timeout = ${BUSY_TIMEOUT_MS}`);
  }
}
