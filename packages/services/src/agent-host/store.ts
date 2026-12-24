import { chmodSync, closeSync, existsSync, mkdirSync, openSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname } from "node:path";
import type { DatabaseSync } from "node:sqlite";
import {
  AGENT_HOST_HELD_MAX_AGE_MS,
  AGENT_HOST_MAX_TASK_LINKS,
  AGENT_HOST_SUBSCRIPTION_MAX_AGE_MS,
  AGENT_HOST_TASK_LINK_MAX_AGE_MS,
  agentHostSessionKey,
  type AgentHostCeiling,
  type AgentHostMailboxState,
  type AgentHostMessageBehaviour,
  type AgentHostNoticeEvent,
  type AgentHostSender,
  type AgentHostSessionRef,
} from "./contract.js";

/*
 * 协调器的 SQLite 存储：订阅、信箱与 Inbox 任务映射。注意（attention）不另建表：任务列表的
 * unread_at（只由本人有意的点击清除）与会话的 lastOutcome 已经给出「完成 / 失败、未读」两个事实。
 */

const SCHEMA_VERSION = "1";
const BUSY_TIMEOUT_MS = 3_000;

export interface SubscriptionRow {
  readonly id: string;
  readonly subscriber: AgentHostSessionRef;
  readonly target: AgentHostSessionRef;
  readonly events: readonly AgentHostNoticeEvent[];
  /** 已通知过的最后一个回合（回合结束时会话的 lastActivityAt，毫秒）；0 为从未通知。 */
  readonly lastNotifiedTurn: number;
  /** 已通知过的最后一个等待本人的请求。 */
  readonly lastNotifiedRequest: string | null;
  /** 由 subscriber 创建（CreateSession）：target 是它的子任务。 */
  readonly boundToParent: boolean;
  readonly created: number;
  readonly updated: number;
}

export interface MailboxRow {
  readonly id: string;
  readonly recipient: AgentHostSessionRef;
  readonly sender: AgentHostSender;
  readonly text: string;
  readonly attachments: readonly unknown[];
  readonly behaviour: AgentHostMessageBehaviour;
  readonly ceiling: AgentHostCeiling;
  readonly fingerprint: string;
  readonly state: AgentHostMailboxState;
  readonly seq: number;
  readonly at: number;
}

/** 超过工作上限、等待开始的创建（持久化只为重启后告诉创建者它丢失了；创建本身不重放）。 */
export interface CreationRow {
  readonly id: string;
  readonly creator: AgentHostSessionRef | undefined;
  readonly reason: "task" | "computer";
  readonly at: number;
}

/**
 * 交给本人另一台电脑的子任务（spec-base 5.3 的 delegations 表、6.6）。父子关系与通知仍是订阅：
 * subscriber 为创建者，target 为 delegationRef（带 computer 的引用）。
 */
export type DelegationState =
  /** 写在发出之前：Inbox 尚未确认（没有回答时结果未知）。 */
  "pending" | "sent" | "accepted" | "refused" | "done" | "failed" | "cancelled" | "unstarted";
export interface DelegationRow {
  readonly id: string;
  readonly creator: AgentHostSessionRef;
  /** 那台电脑的 AID 与名字。 */
  readonly computer: string;
  readonly computerName: string;
  readonly title: string;
  readonly state: DelegationState;
  /** 已告诉创建者的最近进展。 */
  readonly step: string | null;
  readonly remoteTask: string | null;
  readonly notify: boolean;
  readonly created: number;
  readonly updated: number;
}
export const isOpenDelegationState = (state: DelegationState) =>
  state === "pending" || state === "sent" || state === "accepted";

export interface TaskLinkRow {
  readonly inboxTask: string;
  readonly session: AgentHostSessionRef;
}

export interface AgentHostStore {
  /** 打开（或重建）数据库；把上一次运行留下的 queued / delivering 行改为 held（不自动重放）。 */
  open(): void;
  close(): void;

  upsertSubscription(
    row: Omit<SubscriptionRow, "created" | "updated" | "lastNotifiedTurn" | "lastNotifiedRequest">,
    now: number,
  ): SubscriptionRow;
  removeSubscription(id: string): void;
  subscriptionsOfTarget(target: AgentHostSessionRef): SubscriptionRow[];
  subscriptionsOfSubscriber(subscriber: AgentHostSessionRef): SubscriptionRow[];
  /** 父任务（把 session 建为子任务的会话）；没有则为 undefined。 */
  parentOf(session: AgentHostSessionRef): AgentHostSessionRef | undefined;
  /** 只在 turn 大于已记录值时推进并返回 true：同一回合只通知一次。 */
  claimTurn(id: string, turn: number, now: number): boolean;
  /** 只在请求不同于已记录值时记录并返回 true。 */
  claimRequest(id: string, requestId: string, now: number): boolean;

  insertMessage(row: Omit<MailboxRow, "seq">): MailboxRow;
  /** 按 id 读一行（同一请求的重试）。 */
  findMessage(id: string): MailboxRow | undefined;
  setMessageState(ids: readonly string[], state: AgentHostMailboxState, now?: number): void;
  deleteMessages(ids: readonly string[]): void;
  /** 收件人尚未投递的行（queued、delivering、held），按 seq。 */
  pendingMessages(recipient: AgentHostSessionRef): MailboxRow[];
  /** 有待投递行的收件人。 */
  recipientsWithPending(): AgentHostSessionRef[];
  /** 相同指纹且仍在去重窗口内的行。 */
  findFingerprint(fingerprint: string, since: number): MailboxRow | undefined;
  /** 删除早于 before 的 delivered 行。 */
  pruneDelivered(before: number): void;

  insertCreation(row: CreationRow): void;
  deleteCreations(ids: readonly string[]): void;
  /** 取出并删除上一次运行留下的排队创建。 */
  takeCreations(): CreationRow[];

  /** 保留期限：过期的 held 行、长期未更新的订阅与任务映射；任务映射至多 1,000 条。 */
  prune(now: number): void;

  insertDelegation(row: DelegationRow): void;
  delegation(id: string): DelegationRow | undefined;
  updateDelegation(
    id: string,
    change: Partial<Pick<DelegationRow, "state" | "step" | "remoteTask">>,
    now: number,
  ): void;
  openDelegations(): DelegationRow[];
  /** 发出被 Inbox 拒绝：去掉事先写下的行。 */
  deleteDelegation(id: string): void;
  /**
   * 继承了「运行着另一台电脑委托来的工作」的会话（这类会话的分叉与子会话）：一跳规则据此拒绝再委托。
   * 30 天未更新的删除，至多 1,000 条。
   */
  markDelegatedSession(session: AgentHostSessionRef, now: number): void;
  isDelegatedSession(session: AgentHostSessionRef): boolean;

  setTaskLink(inboxTask: string, session: AgentHostSessionRef, now: number): void;
  removeTaskLink(inboxTask: string): void;
  listTaskLinks(): TaskLinkRow[];
}

function loadSqlite(): typeof import("node:sqlite") {
  // 与其他本机存储一样在运行时解析 node:sqlite，避免构建器改写内置模块。
  return createRequire(import.meta.url)("node:sqlite");
}

/** 目录 0700、文件 0600：协作状态只有本人可读。 */
function prepareOwnedFile(path: string): void {
  if (path === ":memory:") return;
  const dir = dirname(path);
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  if (process.platform === "win32") return;
  try {
    chmodSync(dir, 0o700);
  } catch {
    // 目录不属于本人时保持原样；文件本身仍为 0600。
  }
  if (!existsSync(path)) closeSync(openSync(path, "a", 0o600));
  chmodSync(path, 0o600);
}

type Row = Record<string, unknown>;
const str = (value: unknown): string => (typeof value === "string" ? value : String(value ?? ""));
const num = (value: unknown): number =>
  typeof value === "number" ? value : typeof value === "bigint" ? Number(value) : 0;
function json<T>(value: unknown, fallback: T): T {
  if (typeof value !== "string") return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function subscriptionOf(row: Row): SubscriptionRow {
  return {
    id: str(row.id),
    subscriber: json<AgentHostSessionRef>(row.subscriber, { workspacePath: "", sessionId: "" }),
    target: json<AgentHostSessionRef>(row.target, { workspacePath: "", sessionId: "" }),
    events: str(row.events)
      .split(",")
      .filter(
        (event): event is AgentHostNoticeEvent =>
          event === "finished" || event === "failed" || event === "needs_you",
      ),
    lastNotifiedTurn: num(row.last_notified_turn),
    lastNotifiedRequest:
      typeof row.last_notified_request === "string" ? row.last_notified_request : null,
    boundToParent: num(row.bound_to_parent) === 1,
    created: num(row.created),
    updated: num(row.updated),
  };
}

function delegationOf(row: Row): DelegationRow {
  return {
    id: str(row.id),
    creator: json<AgentHostSessionRef>(row.creator, { workspacePath: "", sessionId: "" }),
    computer: str(row.computer),
    computerName: str(row.computer_name),
    title: str(row.title),
    state: str(row.state) as DelegationState,
    step: typeof row.step === "string" ? row.step : null,
    remoteTask: typeof row.remote_task === "string" ? row.remote_task : null,
    notify: num(row.notify) === 1,
    created: num(row.created),
    updated: num(row.updated),
  };
}

function messageOf(row: Row): MailboxRow {
  return {
    id: str(row.id),
    recipient: json<AgentHostSessionRef>(row.recipient, { workspacePath: "", sessionId: "" }),
    sender: json<AgentHostSender>(row.sender, { kind: "owner" }),
    text: str(row.text),
    attachments: json<unknown[]>(row.attachments, []),
    behaviour: str(row.behaviour) as AgentHostMessageBehaviour,
    ceiling: str(row.ceiling) as AgentHostCeiling,
    fingerprint: str(row.fingerprint),
    state: str(row.state) as AgentHostMailboxState,
    seq: num(row.seq),
    at: num(row.at),
  };
}

const cleanRef = (ref: AgentHostSessionRef): AgentHostSessionRef => ({
  workspacePath: ref.workspacePath,
  ...(ref.workspaceIdentity ? { workspaceIdentity: ref.workspaceIdentity } : {}),
  sessionId: ref.sessionId,
  ...(ref.computer ? { computer: ref.computer } : {}),
});

export function createAgentHostStore(path: string): AgentHostStore {
  let db: DatabaseSync | null = null;

  const handle = (): DatabaseSync => {
    if (!db) throw new Error("Agent host store is not open");
    return db;
  };
  const transaction = <T>(run: (database: DatabaseSync) => T): T => {
    const database = handle();
    database.exec("BEGIN IMMEDIATE");
    try {
      const result = run(database);
      database.exec("COMMIT");
      return result;
    } catch (error) {
      database.exec("ROLLBACK");
      throw error;
    }
  };

  const readDelegation = (id: string): DelegationRow | undefined => {
    const row = handle().prepare("SELECT * FROM delegations WHERE id = ?").get(id) as
      | Row
      | undefined;
    return row ? delegationOf(row) : undefined;
  };

  return {
    open() {
      if (db) return;
      prepareOwnedFile(path);
      const { DatabaseSync: Database } = loadSqlite();
      const database = new Database(path);
      try {
        database.exec(`PRAGMA busy_timeout = ${BUSY_TIMEOUT_MS}`);
        if (path !== ":memory:") database.exec("PRAGMA journal_mode = WAL");
        database.exec(`
          CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
          CREATE TABLE IF NOT EXISTS subscriptions (
            id TEXT PRIMARY KEY,
            subscriber TEXT NOT NULL,
            subscriber_key TEXT NOT NULL,
            target TEXT NOT NULL,
            target_key TEXT NOT NULL,
            events TEXT NOT NULL,
            last_notified_turn INTEGER NOT NULL DEFAULT 0,
            last_notified_request TEXT,
            bound_to_parent INTEGER NOT NULL DEFAULT 0,
            created INTEGER NOT NULL,
            updated INTEGER NOT NULL,
            UNIQUE (subscriber_key, target_key)
          );
          CREATE INDEX IF NOT EXISTS subscriptions_target ON subscriptions (target_key);
          CREATE TABLE IF NOT EXISTS mailbox (
            seq INTEGER PRIMARY KEY AUTOINCREMENT,
            id TEXT NOT NULL UNIQUE,
            recipient TEXT NOT NULL,
            recipient_key TEXT NOT NULL,
            sender TEXT NOT NULL,
            text TEXT NOT NULL,
            attachments TEXT NOT NULL DEFAULT '[]',
            behaviour TEXT NOT NULL,
            ceiling TEXT NOT NULL,
            fingerprint TEXT NOT NULL,
            state TEXT NOT NULL,
            at INTEGER NOT NULL,
            settled_at INTEGER
          );
          CREATE INDEX IF NOT EXISTS mailbox_recipient ON mailbox (recipient_key, state, seq);
          CREATE INDEX IF NOT EXISTS mailbox_fingerprint ON mailbox (fingerprint, at);
          CREATE TABLE IF NOT EXISTS creations (
            id TEXT PRIMARY KEY,
            creator TEXT,
            reason TEXT NOT NULL,
            at INTEGER NOT NULL
          );
          CREATE TABLE IF NOT EXISTS delegations (
            id TEXT PRIMARY KEY,
            creator TEXT NOT NULL,
            creator_key TEXT NOT NULL,
            computer TEXT NOT NULL,
            computer_name TEXT NOT NULL,
            title TEXT NOT NULL,
            state TEXT NOT NULL,
            step TEXT,
            remote_task TEXT,
            notify INTEGER NOT NULL DEFAULT 1,
            created INTEGER NOT NULL,
            updated INTEGER NOT NULL
          );
          CREATE INDEX IF NOT EXISTS delegations_state ON delegations (state, updated);
          CREATE TABLE IF NOT EXISTS delegated_sessions (
            session_key TEXT PRIMARY KEY,
            session TEXT NOT NULL,
            updated INTEGER NOT NULL
          );
          CREATE TABLE IF NOT EXISTS task_links (
            inbox_task TEXT PRIMARY KEY,
            session TEXT NOT NULL,
            session_key TEXT NOT NULL,
            updated INTEGER NOT NULL
          );
        `);
        database
          .prepare("INSERT OR IGNORE INTO meta (key, value) VALUES ('schema', ?)")
          .run(SCHEMA_VERSION);
        // 重启规则：不自动重放。上一次运行没有投递完的行改为 held，收件人下次运行时并入它的工作。
        database
          .prepare("UPDATE mailbox SET state = 'held' WHERE state IN ('queued', 'delivering')")
          .run();
      } catch (error) {
        database.close();
        throw error;
      }
      db = database;
    },
    close() {
      db?.close();
      db = null;
    },

    upsertSubscription(row, now) {
      return transaction((database) => {
        const subscriberKey = agentHostSessionKey(row.subscriber);
        const targetKey = agentHostSessionKey(row.target);
        database
          .prepare(
            `INSERT INTO subscriptions
               (id, subscriber, subscriber_key, target, target_key, events, bound_to_parent, created, updated)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT (subscriber_key, target_key) DO UPDATE SET
               events = excluded.events,
               bound_to_parent = MAX(subscriptions.bound_to_parent, excluded.bound_to_parent),
               updated = excluded.updated`,
          )
          .run(
            row.id,
            JSON.stringify(cleanRef(row.subscriber)),
            subscriberKey,
            JSON.stringify(cleanRef(row.target)),
            targetKey,
            row.events.join(","),
            row.boundToParent ? 1 : 0,
            now,
            now,
          );
        return subscriptionOf(
          database
            .prepare("SELECT * FROM subscriptions WHERE subscriber_key = ? AND target_key = ?")
            .get(subscriberKey, targetKey) as Row,
        );
      });
    },
    removeSubscription(id) {
      handle().prepare("DELETE FROM subscriptions WHERE id = ?").run(id);
    },
    subscriptionsOfTarget(target) {
      return (
        handle()
          .prepare("SELECT * FROM subscriptions WHERE target_key = ? ORDER BY created")
          .all(agentHostSessionKey(target)) as Row[]
      ).map(subscriptionOf);
    },
    subscriptionsOfSubscriber(subscriber) {
      return (
        handle()
          .prepare("SELECT * FROM subscriptions WHERE subscriber_key = ? ORDER BY created")
          .all(agentHostSessionKey(subscriber)) as Row[]
      ).map(subscriptionOf);
    },
    parentOf(session) {
      const row = handle()
        .prepare(
          "SELECT * FROM subscriptions WHERE target_key = ? AND bound_to_parent = 1 ORDER BY created LIMIT 1",
        )
        .get(agentHostSessionKey(session)) as Row | undefined;
      return row ? subscriptionOf(row).subscriber : undefined;
    },
    claimTurn(id, turn, now) {
      const result = handle()
        .prepare(
          "UPDATE subscriptions SET last_notified_turn = ?, updated = ? WHERE id = ? AND last_notified_turn < ?",
        )
        .run(turn, now, id, turn);
      return num(result.changes) > 0;
    },
    claimRequest(id, requestId, now) {
      const result = handle()
        .prepare(
          `UPDATE subscriptions SET last_notified_request = ?, updated = ?
           WHERE id = ? AND (last_notified_request IS NULL OR last_notified_request <> ?)`,
        )
        .run(requestId, now, id, requestId);
      return num(result.changes) > 0;
    },

    insertMessage(row) {
      return transaction((database) => {
        database
          .prepare(
            `INSERT INTO mailbox
               (id, recipient, recipient_key, sender, text, attachments, behaviour, ceiling, fingerprint, state, at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .run(
            row.id,
            JSON.stringify(cleanRef(row.recipient)),
            agentHostSessionKey(row.recipient),
            JSON.stringify(row.sender),
            row.text,
            JSON.stringify(row.attachments),
            row.behaviour,
            row.ceiling,
            row.fingerprint,
            row.state,
            row.at,
          );
        return messageOf(database.prepare("SELECT * FROM mailbox WHERE id = ?").get(row.id) as Row);
      });
    },
    setMessageState(ids, state, now) {
      if (ids.length === 0) return;
      transaction((database) => {
        const statement = database.prepare(
          "UPDATE mailbox SET state = ?, settled_at = COALESCE(?, settled_at) WHERE id = ?",
        );
        for (const id of ids)
          statement.run(state, state === "delivered" ? (now ?? Date.now()) : null, id);
      });
    },
    deleteMessages(ids) {
      if (ids.length === 0) return;
      transaction((database) => {
        const statement = database.prepare("DELETE FROM mailbox WHERE id = ?");
        for (const id of ids) statement.run(id);
      });
    },
    pendingMessages(recipient) {
      return (
        handle()
          .prepare(
            "SELECT * FROM mailbox WHERE recipient_key = ? AND state IN ('queued', 'delivering', 'held') ORDER BY seq",
          )
          .all(agentHostSessionKey(recipient)) as Row[]
      ).map(messageOf);
    },
    recipientsWithPending() {
      return (
        handle()
          .prepare(
            "SELECT recipient FROM mailbox WHERE state IN ('queued', 'delivering', 'held') GROUP BY recipient_key ORDER BY MIN(seq)",
          )
          .all() as Row[]
      ).map((row) =>
        json<AgentHostSessionRef>(row.recipient, { workspacePath: "", sessionId: "" }),
      );
    },
    findMessage(id) {
      const row = handle().prepare("SELECT * FROM mailbox WHERE id = ?").get(id) as Row | undefined;
      return row ? messageOf(row) : undefined;
    },
    findFingerprint(fingerprint, since) {
      const row = handle()
        .prepare(
          "SELECT * FROM mailbox WHERE fingerprint = ? AND at >= ? ORDER BY seq DESC LIMIT 1",
        )
        .get(fingerprint, since) as Row | undefined;
      return row ? messageOf(row) : undefined;
    },
    pruneDelivered(before) {
      handle()
        .prepare("DELETE FROM mailbox WHERE state = 'delivered' AND COALESCE(settled_at, at) < ?")
        .run(before);
    },

    insertCreation(row) {
      handle()
        .prepare("INSERT OR REPLACE INTO creations (id, creator, reason, at) VALUES (?, ?, ?, ?)")
        .run(
          row.id,
          row.creator ? JSON.stringify(cleanRef(row.creator)) : null,
          row.reason,
          row.at,
        );
    },
    deleteCreations(ids) {
      if (ids.length === 0) return;
      transaction((database) => {
        const statement = database.prepare("DELETE FROM creations WHERE id = ?");
        for (const id of ids) statement.run(id);
      });
    },
    takeCreations() {
      return transaction((database) => {
        const rows = (database.prepare("SELECT * FROM creations ORDER BY at").all() as Row[]).map(
          (row): CreationRow => ({
            id: str(row.id),
            creator:
              typeof row.creator === "string"
                ? json<AgentHostSessionRef | undefined>(row.creator, undefined)
                : undefined,
            reason: str(row.reason) === "computer" ? "computer" : "task",
            at: num(row.at),
          }),
        );
        database.prepare("DELETE FROM creations").run();
        return rows;
      });
    },

    prune(now) {
      transaction((database) => {
        database
          .prepare("DELETE FROM mailbox WHERE state = 'held' AND at < ?")
          .run(now - AGENT_HOST_HELD_MAX_AGE_MS);
        database
          .prepare("DELETE FROM subscriptions WHERE updated < ?")
          .run(now - AGENT_HOST_SUBSCRIPTION_MAX_AGE_MS);
        database
          .prepare("DELETE FROM task_links WHERE updated < ?")
          .run(now - AGENT_HOST_TASK_LINK_MAX_AGE_MS);
        // 子任务：结束的保留 7 天，仍未结束的 30 天（Inbox 24 小时后已放弃未开始的）。
        database
          .prepare(
            "DELETE FROM delegations WHERE (state NOT IN ('pending', 'sent', 'accepted') AND updated < ?) OR updated < ?",
          )
          .run(now - AGENT_HOST_HELD_MAX_AGE_MS, now - AGENT_HOST_SUBSCRIPTION_MAX_AGE_MS);
        database
          .prepare(
            `DELETE FROM delegated_sessions WHERE updated < ? OR session_key NOT IN
               (SELECT session_key FROM delegated_sessions ORDER BY updated DESC LIMIT ?)`,
          )
          .run(now - AGENT_HOST_TASK_LINK_MAX_AGE_MS, AGENT_HOST_MAX_TASK_LINKS);
        database
          .prepare(
            `DELETE FROM task_links WHERE inbox_task NOT IN
               (SELECT inbox_task FROM task_links ORDER BY updated DESC LIMIT ?)`,
          )
          .run(AGENT_HOST_MAX_TASK_LINKS);
      });
    },

    insertDelegation(row) {
      handle()
        .prepare(
          `INSERT OR IGNORE INTO delegations
             (id, creator, creator_key, computer, computer_name, title, state, step, remote_task, notify, created, updated)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          row.id,
          JSON.stringify(cleanRef(row.creator)),
          agentHostSessionKey(row.creator),
          row.computer,
          row.computerName,
          row.title,
          row.state,
          row.step,
          row.remoteTask,
          row.notify ? 1 : 0,
          row.created,
          row.updated,
        );
    },
    delegation: readDelegation,
    updateDelegation(id, change, now) {
      const current = readDelegation(id);
      if (!current) return;
      handle()
        .prepare(
          "UPDATE delegations SET state = ?, step = ?, remote_task = ?, updated = ? WHERE id = ?",
        )
        .run(
          change.state ?? current.state,
          change.step !== undefined ? change.step : current.step,
          change.remoteTask !== undefined ? change.remoteTask : current.remoteTask,
          now,
          id,
        );
    },
    openDelegations() {
      return (
        handle()
          .prepare(
            "SELECT * FROM delegations WHERE state IN ('pending', 'sent', 'accepted') ORDER BY created",
          )
          .all() as Row[]
      ).map(delegationOf);
    },
    deleteDelegation(id) {
      handle().prepare("DELETE FROM delegations WHERE id = ?").run(id);
    },
    markDelegatedSession(session, now) {
      handle()
        .prepare(
          `INSERT INTO delegated_sessions (session_key, session, updated) VALUES (?, ?, ?)
           ON CONFLICT (session_key) DO UPDATE SET updated = excluded.updated`,
        )
        .run(agentHostSessionKey(session), JSON.stringify(cleanRef(session)), now);
    },
    isDelegatedSession(session) {
      return (
        handle()
          .prepare("SELECT 1 FROM delegated_sessions WHERE session_key = ?")
          .get(agentHostSessionKey(session)) !== undefined
      );
    },

    setTaskLink(inboxTask, session, now) {
      handle()
        .prepare(
          `INSERT INTO task_links (inbox_task, session, session_key, updated) VALUES (?, ?, ?, ?)
           ON CONFLICT (inbox_task) DO UPDATE SET session = excluded.session,
             session_key = excluded.session_key, updated = excluded.updated`,
        )
        .run(inboxTask, JSON.stringify(cleanRef(session)), agentHostSessionKey(session), now);
    },
    removeTaskLink(inboxTask) {
      handle().prepare("DELETE FROM task_links WHERE inbox_task = ?").run(inboxTask);
    },
    listTaskLinks() {
      return (handle().prepare("SELECT * FROM task_links ORDER BY updated").all() as Row[]).map(
        (row) => ({
          inboxTask: str(row.inbox_task),
          session: json<AgentHostSessionRef>(row.session, { workspacePath: "", sessionId: "" }),
        }),
      );
    },
  };
}
