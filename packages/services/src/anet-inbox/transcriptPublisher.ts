import { randomBytes } from "node:crypto";
import type { ConversationRow, SessionSummary } from "@anet-one/shared/anet-one-protocol-v4";
import { ANetInboxApiError } from "./inboxClient.js";
import type { ANetInboxOneApi } from "./oneClient.js";
import type { WireOneEntry, WireOneSession, WireOneSessionReply } from "./oneWire.js";
import { sessionKeyOf, workspaceKeyOf, type ANetInboxSessionTarget } from "./routerSupport.js";
import { lifecycleOf } from "./taskMapping.js";
import {
  copyEpochOf,
  entryFingerprint,
  entryOfRow,
  tokenOf,
  TurnOrdinals,
  type MappedEntry,
} from "./transcriptMapping.js";

/**
 * Copies of ANet One's sessions in the Inbox (spec-base 5.5, decision D2, contract 1.3
 * `POST /v1/one/sessions` and `/entries`).
 *
 * - A session is published (title, project, state, outcome, the task of its latest turn) when it
 *   changes while a device may read transcripts, when work from a device or another computer is
 *   linked to it, and before it delegates a subtask.
 * - Entries are sent only while the Inbox reports `transcripts`: the first time and after a new
 *   log epoch all entries of the tail of the conversation (at most FULL_ROWS rows, with `full`),
 *   then the entries that changed, each with a new revision, and the row ids that were removed.
 *   The Inbox ignores entries whose revision or content it already holds, so a repetition is
 *   harmless.
 * - Absence from the sessions index is not deletion (a runtime that stops publishes an empty
 *   index). A session absent for the grace period is looked up by id (`confirmGone`, which reads
 *   the persisted facts of a running runtime); only a session confirmed deleted loses its copy.
 *   The Inbox keys of published sessions are kept apart from the copies (KNOWN_KEYS), so that a
 *   session deleted after its copy was forgotten (trim, reset) still loses its copy.
 * - An incremental copy that finds a gap before the conversation's tail (more rows than the tail
 *   holds were added between two copies) reads back to the last row it sent, or copies in full.
 * - Everything is bounded: at most MAX_SESSIONS sessions are tracked, the most recently active
 *   first; when transcripts are switched on, the BACKFILL most recent sessions active within
 *   RECENT_MS are copied, the others when they next change.
 */

export interface ANetInboxConversationTail {
  readonly logEpoch: string;
  /** The tail of the conversation, rows in ascending row id. */
  readonly rows: readonly ConversationRow[];
  /** The first row id of the whole conversation, or null when it is empty. */
  readonly firstRowId: number | null;
}

export interface TranscriptPublisherOptions {
  /** The Inbox client while the link is active (contract 1.3), otherwise null. */
  client(): ANetInboxOneApi | null;
  /** The tail of a conversation (a snapshot of the conversation topic). */
  readTail(target: ANetInboxSessionTarget): Promise<ANetInboxConversationTail>;
  /** Rows before a row id, ascending (rows/range); empty at the start of the conversation. */
  readRowsBefore(
    target: ANetInboxSessionTarget,
    beforeRowId: number,
    limit: number,
  ): Promise<readonly ConversationRow[]>;
  /** The name of the session's project, shown instead of a folder. */
  labelOf?(target: ANetInboxSessionTarget): string | null;
  /** The Inbox task of the session's latest turn (task routing), when there is one. */
  taskOf?(target: ANetInboxSessionTarget): string | null;
  /**
   * The session's parent task on this computer (the session that created it as a subtask), sent
   * as `parent` so that the copy nests under it; null for a top-level session.
   */
  parentOf?(target: ANetInboxSessionTarget): ANetInboxSessionTarget | null;
  /**
   * The sessions of a workspace that are confirmed deleted (missing, or marked deleted, in the
   * persisted facts). Throws, or returns null, when the facts cannot be read (no runtime): then
   * nothing is deleted.
   */
  confirmGone?(
    workspace: { readonly workspacePath: string; readonly workspaceIdentity?: string },
    sessionIds: readonly string[],
  ): Promise<ReadonlySet<string> | null>;
  /** The session runs a subtask delegated by another computer: its first input is an agent's. */
  delegatedOf?(target: ANetInboxSessionTarget): boolean;
  /** The language of the few texts the copy adds (the origin of messages from other sessions). */
  localeOf?(): "en" | "zh";
  /** The Inbox reported a change of `transcripts` or `tool_output` in a session reply. */
  onWanted?(transcripts: boolean, toolOutput: boolean): void;
  /** A failure, for the link's once-per-reason log. */
  onFailure?(what: string, error: unknown): void;
  now?: () => number;
  /** Milliseconds between two copies of a changing session. */
  intervalMs?: number;
  /** Milliseconds a session may be absent from the index before its deletion is looked up. */
  missingGraceMs?: number;
  /** Milliseconds before a failed copy is tried again. */
  retryMs?: number;
}

export interface TranscriptPublisher {
  /** The sessions index of a workspace changed (the Host's passive observer). */
  sessionsChanged(
    workspace: {
      readonly workspacePath: string;
      readonly workspaceIdentity?: string;
    },
    sessions: readonly SessionSummary[],
  ): void;
  /** What the Inbox wants: copies with entries, and tools' output in them. */
  setWanted(transcripts: boolean, toolOutput: boolean): void;
  /**
   * Publishes the session now (title and state; entries only while wanted) and returns the
   * Inbox's session key, or null when the Inbox did not take it.
   */
  ensurePublished(target: ANetInboxSessionTarget): Promise<string | null>;
  /** Work taken from the Inbox runs in this session: it is published with that task. */
  linkTask(target: ANetInboxSessionTarget, taskId: string, inboxKey: string | null): void;
  /** The work linked to the session is finished: later turns follow the task routing again. */
  unlinkTask(target: ANetInboxSessionTarget): void;
  /** The Inbox's session key of a published session. */
  inboxKeyOf(target: ANetInboxSessionTarget): string | null;
  /** The Inbox's tokens for a session (workspace and session). */
  tokensOf(target: ANetInboxSessionTarget): {
    workspace: string;
    session: string;
  };
  /**
   * The link stopped (switched off, or an Inbox without contract 1.3): forget every copy. The
   * Inbox keys of published sessions are kept, so that their deletion is still reported.
   */
  reset(): void;
  dispose(): void;
}

export const FULL_ROWS = 400;
export const MAX_SESSIONS = 100;
export const BACKFILL = 10;
export const RECENT_MS = 7 * 24 * 60 * 60 * 1000;
/** Inbox keys of published sessions kept for deletion, the least recently published go first. */
export const KNOWN_KEYS = 2000;
/** sessions/reconcile takes at most this many ids. */
const CONFIRM_BATCH = 256;
const MAX_BATCH = 200;
const ROWS_PAGE = 200;
const DEFAULT_INTERVAL_MS = 2_000;
const DEFAULT_MISSING_GRACE_MS = 60_000;
const DEFAULT_RETRY_MS = 15_000;

interface Copy {
  readonly key: string;
  readonly target: ANetInboxSessionTarget;
  readonly workspace: string;
  readonly session: string;
  summary: SessionSummary | null;
  taskId: string | null;
  inboxKey: string | null;
  metaSignature: string | null;
  logEpoch: string | null;
  epoch: string | null;
  entries: Map<number, { fingerprint: string; rev: number }>;
  turns: TurnOrdinals;
  /** The conversation changed since the last copy of its entries. */
  dirty: boolean;
  /** The entries must be sent again from the start (first copy, new epoch, Inbox asked). */
  full: boolean;
  /** The session took part in entries copying (backfill or a change while wanted). */
  copying: boolean;
  /** The highest row id of the last copy of the entries (gap detection). */
  lastRowId: number | null;
  /** The row of the first input of the conversation, once the copy has seen the start. */
  firstInputRowId: number | null;
  lastSyncAt: number;
  timer: ReturnType<typeof setTimeout> | null;
  running: Promise<void> | null;
}

function stateOf(summary: SessionSummary | null): Pick<WireOneSession, "state" | "outcome"> {
  if (!summary) return { state: "idle" };
  if (summary.pendingInteraction || (summary.pendingInteractionSummary?.userInputCount ?? 0) > 0) {
    return { state: "waiting" };
  }
  switch (lifecycleOf(summary)) {
    case "running":
      return { state: "working" };
    case "failed":
      return { state: "idle", outcome: "failed" };
    case "interrupted":
      return { state: "idle", outcome: "cancelled" };
    case "done":
      return { state: "idle", outcome: "done" };
    default:
      return { state: "idle" };
  }
}

export function createTranscriptPublisher(
  options: TranscriptPublisherOptions,
): TranscriptPublisher {
  const now = options.now ?? Date.now;
  const intervalMs = options.intervalMs ?? DEFAULT_INTERVAL_MS;
  const missingGraceMs = options.missingGraceMs ?? DEFAULT_MISSING_GRACE_MS;
  const retryMs = options.retryMs ?? DEFAULT_RETRY_MS;
  const copies = new Map<string, Copy>();
  // Published sessions by local key: survive trim() and reset(), used for deletion.
  const known = new Map<string, { inboxKey: string; target: ANetInboxSessionTarget }>();
  // Sessions absent from their workspace's index, waiting for the lookup of their deletion.
  const missing = new Map<string, ANetInboxSessionTarget>();
  // Sessions found to exist although absent from the index: not looked up again until seen.
  const retained = new Set<string>();
  const missingTimers = new Map<string, ReturnType<typeof setTimeout>>();
  const workspaces = new Map<string, { workspacePath: string; workspaceIdentity?: string }>();
  // A new start of the publisher numbers its revisions again: it is part of every copy's epoch.
  const start = randomBytes(6).toString("hex");
  let rev = 0;
  let transcripts = false;
  let toolOutput = false;
  let disposed = false;
  // Workspaces whose recent sessions were copied since transcripts were switched on.
  const backfilled = new Set<string>();

  const fail = (what: string, error: unknown) => options.onFailure?.(what, error);

  function remember(copy: Copy): void {
    if (!copy.inboxKey) return;
    known.delete(copy.key);
    known.set(copy.key, { inboxKey: copy.inboxKey, target: copy.target });
    while (known.size > KNOWN_KEYS) {
      const oldest = known.keys().next().value;
      if (oldest === undefined) break;
      known.delete(oldest);
    }
  }

  function copyOf(target: ANetInboxSessionTarget): Copy {
    const key = sessionKeyOf(target);
    let copy = copies.get(key);
    if (!copy) {
      copy = {
        key,
        target: {
          workspacePath: target.workspacePath,
          ...(target.workspaceIdentity ? { workspaceIdentity: target.workspaceIdentity } : {}),
          sessionId: target.sessionId,
        },
        workspace: tokenOf(workspaceKeyOf(target), 128, "w"),
        session: tokenOf(target.sessionId, 128, "s"),
        summary: null,
        taskId: null,
        // A copy forgotten earlier continues the Inbox's session.
        inboxKey: known.get(key)?.inboxKey ?? null,
        metaSignature: null,
        logEpoch: null,
        epoch: null,
        entries: new Map(),
        turns: new TurnOrdinals(),
        dirty: true,
        full: true,
        copying: false,
        lastRowId: null,
        firstInputRowId: null,
        lastSyncAt: 0,
        timer: null,
        running: null,
      };
      copies.set(key, copy);
      trim();
    }
    return copy;
  }

  /** Keeps at most MAX_SESSIONS copies: the least recently active go first. */
  function trim(): void {
    if (copies.size <= MAX_SESSIONS) return;
    const ordered = [...copies.values()]
      .filter((copy) => !copy.taskId && !copy.running)
      .sort((a, b) => (a.summary?.lastActivityAt ?? 0) - (b.summary?.lastActivityAt ?? 0));
    for (const copy of ordered.slice(0, copies.size - MAX_SESSIONS)) drop(copy);
  }

  function drop(copy: Copy): void {
    if (copy.timer) clearTimeout(copy.timer);
    copy.timer = null;
    copies.delete(copy.key);
  }

  function schedule(copy: Copy, delayMs?: number): void {
    if (disposed || copy.timer || copy.running) return;
    const wait = delayMs ?? Math.max(0, copy.lastSyncAt + intervalMs - now());
    copy.timer = setTimeout(() => {
      copy.timer = null;
      copy.running = sync(copy).finally(() => {
        copy.running = null;
        if (
          !disposed &&
          copies.get(copy.key) === copy &&
          copy.copying &&
          copy.dirty &&
          transcripts
        ) {
          schedule(copy);
        }
      });
    }, wait);
    copy.timer.unref?.();
  }

  function tokensOfTarget(target: ANetInboxSessionTarget): { workspace: string; session: string } {
    return {
      workspace: tokenOf(workspaceKeyOf(target), 128, "w"),
      session: tokenOf(target.sessionId, 128, "s"),
    };
  }

  function metaOf(copy: Copy): WireOneSession {
    const title = copy.summary?.title?.trim();
    const label = options.labelOf?.(copy.target)?.trim();
    const task = copy.taskId ?? options.taskOf?.(copy.target) ?? null;
    const parent = options.parentOf?.(copy.target) ?? null;
    return {
      workspace: copy.workspace,
      session: copy.session,
      ...(title ? { title } : {}),
      ...(label ? { label } : {}),
      ...stateOf(copy.summary),
      ...(parent ? { parent: tokensOfTarget(parent) } : {}),
      ...(task ? { task } : {}),
    };
  }

  function noteReply(copy: Copy, reply: WireOneSessionReply): void {
    copy.inboxKey = reply.session;
    remember(copy);
    if (reply.full) copy.full = true;
    if (reply.transcripts !== transcripts || reply.tool_output !== toolOutput) {
      options.onWanted?.(reply.transcripts, reply.tool_output);
    }
  }

  async function publishMeta(copy: Copy, client: ANetInboxOneApi, force: boolean): Promise<void> {
    const meta = metaOf(copy);
    const signature = JSON.stringify(meta);
    if (!force && copy.inboxKey && signature === copy.metaSignature) return;
    const reply = await client.onePublishSession(meta);
    copy.metaSignature = signature;
    noteReply(copy, reply);
  }

  function nextRev(): number {
    rev += 1;
    return rev;
  }

  /** Reads rows before the tail until `enough` says so, at most FULL_ROWS rows in all. */
  async function readBack(
    copy: Copy,
    tail: ANetInboxConversationTail,
    enough: (firstRowId: number) => boolean,
  ): Promise<ConversationRow[]> {
    const rows = [...tail.rows];
    while (rows.length > 0 && rows.length < FULL_ROWS) {
      const first = rows[0]!.rowId;
      if (tail.firstRowId === null || first <= tail.firstRowId || enough(first)) break;
      const older = await options.readRowsBefore(
        copy.target,
        first,
        Math.min(ROWS_PAGE, FULL_ROWS - rows.length),
      );
      const before = older.filter((row) => row.rowId < first);
      if (before.length === 0) break;
      rows.unshift(...before);
    }
    return rows;
  }

  async function readRows(copy: Copy): Promise<ANetInboxConversationTail> {
    const tail = await options.readTail(copy.target);
    if (!copy.full && tail.logEpoch === copy.logEpoch) {
      const last = copy.lastRowId;
      const first = tail.rows[0]?.rowId;
      if (last === null || first === undefined || first <= last) return tail;
      // More rows were added than the tail holds: read back to the last row sent.
      const rows = await readBack(copy, tail, (rowId) => rowId <= last);
      const reached =
        (rows[0]?.rowId ?? Number.POSITIVE_INFINITY) <= last ||
        (tail.firstRowId !== null && (rows[0]?.rowId ?? 0) <= tail.firstRowId);
      if (reached) return { ...tail, rows };
      // Too far behind: everything again, from the FULL_ROWS rows already read.
      copy.full = true;
      return { ...tail, rows };
    }
    // A full copy reaches back up to FULL_ROWS rows.
    return { ...tail, rows: await readBack(copy, tail, () => false) };
  }

  async function sendEntries(copy: Copy, client: ANetInboxOneApi): Promise<void> {
    const tail = await readRows(copy);
    if (tail.logEpoch !== copy.logEpoch) {
      copy.full = true;
      copy.logEpoch = tail.logEpoch;
    }
    if (copy.full) {
      copy.entries = new Map();
      copy.turns = new TurnOrdinals();
      copy.epoch = copyEpochOf(tail.logEpoch, start);
      copy.firstInputRowId = null;
    }
    const lastRowId = tail.rows.at(-1)?.rowId ?? copy.lastRowId;
    if (
      copy.firstInputRowId === null &&
      tail.firstRowId !== null &&
      tail.rows[0]?.rowId === tail.firstRowId
    ) {
      copy.firstInputRowId = tail.rows.find((row) => row.kind === "userInput")?.rowId ?? null;
    }
    const context = {
      toolOutput,
      agentInputRowId: options.delegatedOf?.(copy.target) ? copy.firstInputRowId : null,
      locale: options.localeOf?.() ?? "en",
    };
    const mapped: MappedEntry[] = [];
    for (const row of tail.rows) {
      const entry = entryOfRow(row, copy.turns, context);
      if (entry) mapped.push(entry);
    }
    const changed: WireOneEntry[] = [];
    const fingerprints = new Map<number, string>();
    for (const entry of mapped) {
      const fingerprint = entryFingerprint(entry);
      fingerprints.set(entry.seq, fingerprint);
      const known = copy.entries.get(entry.seq);
      if (known && known.fingerprint === fingerprint) continue;
      changed.push({ ...entry, rev: nextRev() });
    }
    // Rows from the start of the tail on that are gone were removed (an edit or a retry).
    const from = tail.rows[0]?.rowId ?? Number.POSITIVE_INFINITY;
    const removed = copy.full
      ? []
      : [...copy.entries.keys()].filter((seq) => seq >= from && !fingerprints.has(seq));
    if (!copy.full && changed.length === 0 && removed.length === 0) {
      copy.lastRowId = lastRowId;
      return;
    }
    const epoch = copy.epoch!;
    let first = copy.full;
    let offset = 0;
    let removedOffset = 0;
    do {
      const entries = changed.slice(offset, offset + MAX_BATCH);
      offset += entries.length;
      const room = MAX_BATCH - entries.length;
      const gone = removed.slice(removedOffset, removedOffset + room);
      removedOffset += gone.length;
      const reply = await client.onePublishEntries(copy.inboxKey!, {
        epoch,
        ...(first ? { full: true } : {}),
        entries,
        ...(gone.length ? { removed: gone } : {}),
      });
      first = false;
      if (!reply.transcripts) {
        noteReply(copy, reply);
        return;
      }
      if (reply.full) {
        // The Inbox holds no copy these entries continue: everything again, with full.
        copy.full = true;
        copy.dirty = true;
        noteReply(copy, reply);
        return;
      }
      for (const entry of entries) {
        copy.entries.set(entry.seq, {
          fingerprint: fingerprints.get(entry.seq)!,
          rev: entry.rev,
        });
      }
      for (const seq of gone) copy.entries.delete(seq);
    } while (offset < changed.length || removedOffset < removed.length);
    copy.full = false;
    copy.lastRowId = lastRowId;
  }

  async function sync(copy: Copy): Promise<void> {
    const client = options.client();
    if (!client || disposed) return;
    copy.lastSyncAt = now();
    const wasDirty = copy.dirty;
    copy.dirty = false;
    try {
      await publishMeta(copy, client, false);
      if (!transcripts || !copy.copying || !copy.inboxKey) return;
      if (!wasDirty && !copy.full) return;
      await sendEntries(copy, client);
    } catch (error) {
      copy.dirty = copy.dirty || wasDirty;
      if (error instanceof ANetInboxApiError && error.code === "unknown_session") {
        // The Inbox lost the session (deleted on a device, or its store was reset).
        copy.inboxKey = null;
        known.delete(copy.key);
        copy.metaSignature = null;
        copy.full = true;
        copy.dirty = true;
      }
      fail("copy", error);
      if (!disposed && copies.get(copy.key) === copy && !copy.timer) {
        copy.timer = setTimeout(() => {
          copy.timer = null;
          schedule(copy, 0);
        }, retryMs);
        copy.timer.unref?.();
      }
    }
  }

  /** Deletes the copy of a session confirmed deleted. */
  async function deleteCopy(key: string): Promise<void> {
    const copy = copies.get(key);
    if (copy) drop(copy);
    missing.delete(key);
    const inboxKey = copy?.inboxKey ?? known.get(key)?.inboxKey ?? null;
    if (!inboxKey) {
      known.delete(key);
      return;
    }
    const client = options.client();
    // Without the Inbox the key stays known: the next lookup deletes it.
    if (!client) return;
    try {
      await client.oneDeleteSession(inboxKey);
      known.delete(key);
    } catch (error) {
      if (error instanceof ANetInboxApiError) known.delete(key);
      else fail("delete", error);
    }
  }

  /** Looks up the deletion of the sessions of a workspace that are still absent. */
  async function confirmMissing(workspaceKey: string): Promise<void> {
    const workspace = workspaces.get(workspaceKey);
    const keys = [...missing.entries()]
      .filter(([, target]) => workspaceKeyOf(target) === workspaceKey)
      .map(([key, target]) => ({ key, sessionId: target.sessionId }));
    if (!workspace || keys.length === 0 || !options.confirmGone) return;
    for (let index = 0; index < keys.length; index += CONFIRM_BATCH) {
      const batch = keys.slice(index, index + CONFIRM_BATCH);
      let gone: ReadonlySet<string> | null;
      try {
        gone = await options.confirmGone(
          workspace,
          batch.map((entry) => entry.sessionId),
        );
      } catch (error) {
        // No runtime to read the facts (it stopped): absence proves nothing.
        fail("confirm", error);
        return;
      }
      if (!gone || disposed) return;
      for (const { key, sessionId } of batch) {
        // Seen again meanwhile.
        if (!missing.has(key)) continue;
        if (gone.has(sessionId)) {
          await deleteCopy(key);
        } else {
          missing.delete(key);
          retained.add(key);
        }
      }
    }
  }

  function armMissing(workspaceKey: string): void {
    if (disposed || missingTimers.has(workspaceKey)) return;
    // No wall-clock comparison when it fires: a timer may fire a little early.
    const timer = setTimeout(() => {
      missingTimers.delete(workspaceKey);
      void confirmMissing(workspaceKey).catch((error: unknown) => fail("confirm", error));
    }, missingGraceMs);
    timer.unref?.();
    missingTimers.set(workspaceKey, timer);
  }

  function clearMissingTimers(): void {
    for (const timer of missingTimers.values()) clearTimeout(timer);
    missingTimers.clear();
  }

  /** Copies the BACKFILL most recent sessions of a workspace (all workspaces without one). */
  function backfill(workspaceKey?: string): void {
    const cutoff = now() - RECENT_MS;
    const recent = [...copies.values()]
      .filter(
        (copy) =>
          (workspaceKey === undefined || workspaceKeyOf(copy.target) === workspaceKey) &&
          (copy.summary?.lastActivityAt ?? 0) >= cutoff,
      )
      .sort((a, b) => (b.summary?.lastActivityAt ?? 0) - (a.summary?.lastActivityAt ?? 0))
      .slice(0, BACKFILL);
    for (const copy of recent) {
      copy.copying = true;
      copy.dirty = true;
      schedule(copy, 0);
    }
  }

  return {
    sessionsChanged(workspace, sessions) {
      if (disposed) return;
      try {
        const workspaceKey = workspaceKeyOf(workspace);
        workspaces.set(workspaceKey, {
          workspacePath: workspace.workspacePath,
          ...(workspace.workspaceIdentity
            ? { workspaceIdentity: workspace.workspaceIdentity }
            : {}),
        });
        const seen = new Set<string>();
        const cutoff = now() - RECENT_MS;
        for (const summary of sessions) {
          const target = { ...workspace, sessionId: summary.sessionId };
          const key = sessionKeyOf(target);
          seen.add(key);
          missing.delete(key);
          retained.delete(key);
          const tracked = copies.get(key);
          if (!tracked && summary.lastActivityAt < cutoff) continue;
          const copy = tracked ?? copyOf(target);
          const previous = copy.summary;
          copy.summary = summary;
          const changed =
            !previous ||
            previous.lastActivityAt !== summary.lastActivityAt ||
            previous.phase !== summary.phase ||
            previous.title !== summary.title;
          if (!changed) continue;
          // A session that changes now, or that is running, is copied while wanted.
          if (transcripts && (previous || lifecycleOf(summary) === "running")) copy.copying = true;
          copy.dirty = true;
          if (transcripts || copy.taskId) schedule(copy);
        }
        // Absent sessions (tracked copies and published sessions) wait for the lookup.
        const absent = [
          ...[...copies.values()].map((copy) => [copy.key, copy.target] as const),
          ...[...known.entries()].map(([key, entry]) => [key, entry.target] as const),
        ];
        for (const [key, target] of absent) {
          if (workspaceKeyOf(target) !== workspaceKey || seen.has(key) || retained.has(key)) {
            continue;
          }
          missing.set(key, target);
        }
        const waiting = [...missing.values()].some(
          (target) => workspaceKeyOf(target) === workspaceKey,
        );
        if (waiting) armMissing(workspaceKey);
        else {
          const timer = missingTimers.get(workspaceKey);
          if (timer) clearTimeout(timer);
          missingTimers.delete(workspaceKey);
        }
        if (transcripts && !backfilled.has(workspaceKey)) {
          backfilled.add(workspaceKey);
          backfill(workspaceKey);
        }
      } catch (error) {
        fail("sessions", error);
      }
    },
    setWanted(nextTranscripts, nextToolOutput) {
      const was = transcripts;
      const outputChanged = toolOutput !== nextToolOutput;
      transcripts = nextTranscripts;
      toolOutput = nextToolOutput;
      if (!transcripts) {
        // The Inbox deleted the copies itself: start again when it wants them.
        backfilled.clear();
        for (const copy of copies.values()) {
          copy.full = true;
          copy.copying = false;
          copy.entries = new Map();
        }
        return;
      }
      if (!was) {
        const workspaces = new Set([...copies.values()].map((copy) => workspaceKeyOf(copy.target)));
        for (const workspaceKey of workspaces) {
          backfilled.add(workspaceKey);
          backfill(workspaceKey);
        }
      } else if (outputChanged) {
        for (const copy of copies.values()) {
          if (!copy.copying) continue;
          copy.full = true;
          copy.dirty = true;
          schedule(copy, 0);
        }
      }
    },
    async ensurePublished(target) {
      const copy = copyOf(target);
      const client = options.client();
      if (!client) return null;
      if (copy.running) await copy.running.catch(() => undefined);
      try {
        await publishMeta(copy, client, !copy.inboxKey);
        return copy.inboxKey;
      } catch (error) {
        fail("publish", error);
        return null;
      }
    },
    linkTask(target, taskId, inboxKey) {
      const copy = copyOf(target);
      copy.taskId = taskId;
      if (inboxKey) {
        copy.inboxKey = inboxKey;
        remember(copy);
      }
      copy.metaSignature = null;
      if (transcripts) copy.copying = true;
      copy.dirty = true;
      schedule(copy, 0);
    },
    unlinkTask(target) {
      const copy = copies.get(sessionKeyOf(target));
      if (!copy || copy.taskId === null) return;
      copy.taskId = null;
      copy.metaSignature = null;
      if (copy.inboxKey) schedule(copy, 0);
    },
    inboxKeyOf(target) {
      const key = sessionKeyOf(target);
      return copies.get(key)?.inboxKey ?? known.get(key)?.inboxKey ?? null;
    },
    tokensOf: tokensOfTarget,
    reset() {
      for (const copy of [...copies.values()]) drop(copy);
      // Absences are looked up again after the next index of their workspace.
      clearMissingTimers();
      missing.clear();
      backfilled.clear();
      transcripts = false;
      toolOutput = false;
    },
    dispose() {
      disposed = true;
      for (const copy of [...copies.values()]) drop(copy);
      clearMissingTimers();
    },
  };
}
