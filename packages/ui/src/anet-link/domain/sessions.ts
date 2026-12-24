import type {
  ANetInboxComputerRef,
  ANetInboxRemoteTask,
  ANetInboxResumeResult,
  ANetInboxSession,
  ANetInboxSessionState,
  ANetInboxSessionTurn,
  ANetInboxTask,
  ANetInboxTranscriptEntry,
  ANetInboxTranscriptPage,
} from "@anet-one/services";
import {
  ANET_TASKS_ALL_COMPUTERS,
  ANET_TASKS_THIS_COMPUTER,
  remoteTaskKey,
  type ANetTaskComputerFilter,
} from "@/anet-link/domain/remoteTasks.js";
import { isTaskEnded, taskStatusOf, type ANetTaskStatus } from "@/anet-link/domain/tasks.js";

/**
 * Sessions of contract 1.2 (pure functions; specs/anet-inbox-link.md, "Sessions"): a Claude Code
 * session groups its turns in the Tasks destination, its status in the owner's vocabulary, the compact
 * transcript's pages and polling rules, and the feedback of continuing a session.
 */

// ---------------------------------------------------------------- polling

/** Sessions of this computer: a local read of ANet Inbox, as often as the open tasks. */
export const ANET_SESSIONS_POLL_MS = 5_000;
/** Sessions of another computer: each read is a query through that computer's ANet Inbox. */
export const ANET_REMOTE_SESSIONS_POLL_MS = 30_000;
/** A change signal of the panel reads other computers' sessions again, at most this often. */
export const ANET_REMOTE_SESSIONS_MIN_GAP_MS = 10_000;
/** An Inbox without sessions is asked again after this long (it may have been updated). */
export const ANET_SESSIONS_UNSUPPORTED_RECHECK_MS = 300_000;
/** The open session's turns. */
export const ANET_SESSION_DETAIL_POLL_MS = 4_000;
export const ANET_REMOTE_SESSION_DETAIL_POLL_MS = 10_000;
/** `after=last` while the session works and its conversation is on screen. */
export const ANET_TRANSCRIPT_POLL_MS = 3_000;
/** For another computer, the foreground tick of ANet Hi. */
export const ANET_TRANSCRIPT_REMOTE_POLL_MS = 6_000;
/** Entries per transcript page (the contract's maximum). */
export const ANET_TRANSCRIPT_PAGE_LIMIT = 100;
/** Newer pages read in a row before the next tick, when the Inbox reports more. */
export const ANET_TRANSCRIPT_CATCH_UP_PAGES = 5;

/** How often the sessions of a computer are read; an Inbox without sessions is asked rarely. */
export function sessionsPollIntervalOf(input: {
  readonly remote: boolean;
  readonly supported: boolean | null;
}): number {
  if (input.supported === false) return ANET_SESSIONS_UNSUPPORTED_RECHECK_MS;
  return input.remote ? ANET_REMOTE_SESSIONS_POLL_MS : ANET_SESSIONS_POLL_MS;
}

export function sessionDetailPollIntervalOf(input: { readonly remote: boolean }): number {
  return input.remote ? ANET_REMOTE_SESSION_DETAIL_POLL_MS : ANET_SESSION_DETAIL_POLL_MS;
}

/**
 * Whether, and how often, the open conversation asks for newer entries (`after=last`): only while
 * the conversation view is open and on screen, the session works, and the transcript can be read.
 * Never otherwise; the newest page is read when the owner opens the view.
 */
export function transcriptPollIntervalOf(input: {
  readonly open: boolean;
  readonly visible: boolean;
  readonly status: ANetSessionStatus;
  readonly remote: boolean;
  /** The transcript cannot be read (switched off, gone, unknown session, unsupported). */
  readonly blocked: boolean;
}): number | null {
  if (!input.open || !input.visible || input.blocked || input.status !== "working") return null;
  return input.remote ? ANET_TRANSCRIPT_REMOTE_POLL_MS : ANET_TRANSCRIPT_POLL_MS;
}

// ---------------------------------------------------------------- status

/** The owner's status vocabulary: Working, Waiting for you, Idle, Ended, or not reachable. */
export type ANetSessionStatus = ANetInboxSessionState | "unreachable";

/** What the page knows about the computer of a session from its last reads of the sessions. */
export interface ANetComputerReach {
  /** Unix seconds of the last successful read; null before the first. */
  readonly lastOkAt: number | null;
  /** Why the latest read failed (timeout, unreachable, offline); null after a success. */
  readonly failing: string | null;
}

const UNREACHABLE_REASONS = new Set(["timeout", "unreachable", "offline", "node_unavailable"]);

export function isUnreachableReason(reason: string | null | undefined): boolean {
  return reason !== null && reason !== undefined && UNREACHABLE_REASONS.has(reason);
}

export function sessionStatusOf(
  session: Pick<ANetInboxSession, "state">,
  reach?: ANetComputerReach | null,
): ANetSessionStatus {
  if (reach && isUnreachableReason(reach.failing)) return "unreachable";
  return session.state;
}

// ---------------------------------------------------------------- rows

/** A row of the Tasks destination: a session with its turns, or a task outside any session. */
export type ANetTaskAreaRow =
  | {
      readonly kind: "task";
      readonly key: string;
      readonly task: ANetInboxTask;
      /** The other computer the task runs on; null for this computer. */
      readonly computer: ANetInboxComputerRef | null;
    }
  | {
      readonly kind: "session";
      readonly key: string;
      readonly session: ANetInboxSession;
      readonly computer: ANetInboxComputerRef | null;
      /** Built from the turns the task lists carry; the Inbox has not listed the session. */
      readonly derived: boolean;
      /**
       * Its turns that the task lists carry, oldest first: the turns a derived session was built
       * from, and for a listed session the turns the lists hold (its latest turn's result decides
       * Done or Failed, 4.2).
       */
      readonly tasks: readonly ANetInboxTask[];
    };

/** The sessions one computer listed; sessions is null when that computer lists none. */
export interface ANetSessionSource {
  /** null for this computer. */
  readonly computer: ANetInboxComputerRef | null;
  readonly sessions: readonly ANetInboxSession[] | null;
}

export function sessionRowKey(computer: string | null, id: string): string {
  return `${computer ?? "this"}~${id}`;
}

/** The directory label of a thread (`claude:anet-card` gives `anet-card`). */
export function labelOfThread(thread: string): string | null {
  const at = thread.indexOf(":");
  const label = at >= 0 ? thread.slice(at + 1) : thread;
  return label.trim() || null;
}

/** Where a session runs: its directory label, else the label of its thread. */
export function sessionPlaceOf(session: Pick<ANetInboxSession, "label" | "thread">): string | null {
  return session.label ?? labelOfThread(session.thread);
}

/**
 * A session built from the turns that the task lists carry, for a session the Inbox has not listed
 * (yet): the title of the first turn the owner typed, the state from the open turns and requests,
 * and the latest turn's prompt and result as the last activity.
 */
export function sessionFromTurns(
  id: string,
  turns: readonly (ANetInboxTask & { readonly host?: string | null })[],
): ANetInboxSession {
  const sorted = [...turns].sort(
    (a, b) => (a.turn ?? 0) - (b.turn ?? 0) || a.created - b.created || a.id.localeCompare(b.id),
  );
  const first = sorted.find((turn) => turn.origin !== "system") ?? sorted[0]!;
  const latest = sorted.at(-1)!;
  const open = sorted.filter((turn) => !isTaskEnded(turn));
  const waiting = open.flatMap((turn) => turn.waiting);
  const state: ANetInboxSessionState =
    waiting.length > 0 ? "waiting" : open.length > 0 ? "working" : "idle";
  const updated = Math.max(...sorted.map((turn) => turn.updated));
  return {
    id,
    thread: latest.thread,
    app: latest.app,
    agent: latest.agent,
    host: latest.host ?? null,
    label: labelOfThread(latest.thread),
    title: first.title,
    state,
    started: Math.min(...sorted.map((turn) => turn.created)),
    updated,
    turns: Math.max(sorted.length, ...sorted.map((turn) => turn.turn ?? 0)),
    task: latest.id,
    waiting,
    last: {
      prompt: latest.prompt ?? null,
      reply: latest.result,
      step: latest.progress?.step ?? null,
      tool: null,
      at: updated,
    },
    transcript: false,
    resumable: false,
  };
}

/** Rank in the list: what waits for the owner, then what runs, then idle, then what has ended. */
const TASK_RANK: Record<ANetTaskStatus, number> = {
  waiting: 0,
  running: 1,
  queued: 2,
  failed: 3,
  done: 4,
  cancelled: 4,
};
const SESSION_RANK: Record<ANetInboxSessionState, number> = {
  waiting: 0,
  working: 1,
  idle: 3,
  ended: 4,
};

function rankOf(row: ANetTaskAreaRow): number {
  return row.kind === "task" ? TASK_RANK[taskStatusOf(row.task)] : SESSION_RANK[row.session.state];
}

function updatedOf(row: ANetTaskAreaRow): number {
  return row.kind === "task" ? row.task.updated : row.session.updated;
}

function includes(filter: ANetTaskComputerFilter, computer: string | null): boolean {
  if (filter === ANET_TASKS_ALL_COMPUTERS) return true;
  if (filter === ANET_TASKS_THIS_COMPUTER) return computer === null;
  return computer === filter;
}

/**
 * The Tasks destination's rows (specs/anet-inbox-link.md, "Sessions"): the turns of a session appear as
 * one session row, everything else as before. A task is a turn of a listed session when it carries
 * the session's key, is the session's latest turn, or (an Inbox mirror without session keys) is a
 * Claude Code task in the thread of a session that its computer listed. Turns of a session the Inbox
 * has not listed are grouped into a session built from them. Rows that wait for the owner come
 * first, then running ones, idle sessions, and ended ones; recent first.
 */
export function taskAreaRowsOf(input: {
  readonly local: readonly ANetInboxTask[];
  readonly remote: readonly ANetInboxRemoteTask[];
  readonly sources: readonly ANetSessionSource[];
  readonly filter: ANetTaskComputerFilter;
}): ANetTaskAreaRow[] {
  const rows: ANetTaskAreaRow[] = [];
  const listed = new Map<string, readonly ANetInboxSession[] | null>();
  const refs = new Map<string, ANetInboxComputerRef | null>();
  for (const source of input.sources) {
    const aid = source.computer?.aid ?? null;
    if (!includes(input.filter, aid)) continue;
    listed.set(aid ?? "", source.sessions);
    refs.set(aid ?? "", source.computer);
    for (const session of source.sessions ?? []) {
      rows.push({
        kind: "session",
        key: sessionRowKey(aid, session.id),
        session,
        computer: source.computer,
        derived: false,
        tasks: [],
      });
    }
  }

  const derived = new Map<
    string,
    { computer: ANetInboxComputerRef | null; turns: (ANetInboxTask & { host?: string | null })[] }
  >();
  // The turns of listed sessions that the task lists carry (M2: turns of the session's row).
  const listedTurns = new Map<string, ANetInboxTask[]>();
  const noteListedTurn = (aid: string | null, sessionId: string, task: ANetInboxTask) => {
    const key = sessionRowKey(aid, sessionId);
    const turns = listedTurns.get(key) ?? [];
    turns.push(task);
    listedTurns.set(key, turns);
  };
  const place = (
    task: ANetInboxTask & { host?: string | null },
    computer: ANetInboxComputerRef | null,
    key: string,
  ) => {
    const aid = computer?.aid ?? null;
    const sessions = listed.get(aid ?? "") ?? null;
    if (task.sessionKey) {
      if (sessions?.some((session) => session.id === task.sessionKey)) {
        noteListedTurn(aid, task.sessionKey, task);
        return;
      }
      const groupKey = sessionRowKey(aid, task.sessionKey);
      const group = derived.get(groupKey) ?? { computer, turns: [] };
      group.turns.push(task);
      derived.set(groupKey, group);
      return;
    }
    if (sessions) {
      const latestOf = sessions.find((session) => session.task === task.id);
      if (latestOf) {
        noteListedTurn(aid, latestOf.id, task);
        return;
      }
      if (
        task.app === "claude-code" &&
        sessions.some((session) => session.thread !== "" && session.thread === task.thread)
      ) {
        return;
      }
    }
    rows.push({ kind: "task", key, task, computer });
  };
  if (includes(input.filter, null)) {
    for (const task of input.local) place(task, refs.get("") ?? null, `this:${task.id}`);
  }
  for (const task of input.remote) {
    if (!includes(input.filter, task.computer.aid)) continue;
    place(task, task.computer, remoteTaskKey(task));
  }
  for (let index = 0; index < rows.length; index += 1) {
    const row = rows[index]!;
    const turns = row.kind === "session" ? listedTurns.get(row.key) : undefined;
    if (row.kind === "session" && turns) {
      rows[index] = { ...row, tasks: [...turns].sort(byTurnOrder) };
    }
  }
  for (const [key, group] of derived) {
    const id = key.slice(key.indexOf("~") + 1);
    rows.push({
      kind: "session",
      key,
      session: sessionFromTurns(id, group.turns),
      computer: group.computer,
      derived: true,
      tasks: [...group.turns].sort(byTurnOrder),
    });
  }
  return rows.sort(
    (a, b) => rankOf(a) - rankOf(b) || updatedOf(b) - updatedOf(a) || a.key.localeCompare(b.key),
  );
}

/** Turns oldest first: by turn number, then by creation. */
function byTurnOrder(a: ANetInboxTask, b: ANetInboxTask): number {
  return (a.turn ?? 0) - (b.turn ?? 0) || a.created - b.created;
}

/** Rows that wait for the owner: tasks waiting for a decision and sessions waiting for the owner. */
export function waitingRowCount(rows: readonly ANetTaskAreaRow[]): number {
  return rows.filter((row) =>
    row.kind === "task" ? taskStatusOf(row.task) === "waiting" : row.session.state === "waiting",
  ).length;
}

// ---------------------------------------------------------------- turns

/** Turns of the open session: the newest page merged with older pages, newest first. */
export function mergeSessionTurns(
  current: readonly ANetInboxSessionTurn[],
  page: readonly ANetInboxSessionTurn[],
): ANetInboxSessionTurn[] {
  const byTask = new Map(current.map((turn) => [turn.task, turn]));
  for (const turn of page) byTask.set(turn.task, turn);
  return [...byTask.values()].sort((a, b) => b.n - a.n);
}

/**
 * Turns of a session built from its tasks (newest first), shown when the Inbox does not answer the
 * session query: the task's title, prompt, state and result; steps are not known.
 */
export function turnsFromTasks(tasks: readonly ANetInboxTask[]): ANetInboxSessionTurn[] {
  return tasks
    .map(
      (task, index): ANetInboxSessionTurn => ({
        task: task.id,
        n: task.turn ?? index + 1,
        title: task.title,
        prompt: task.prompt ?? null,
        origin: task.origin ?? null,
        state: task.state,
        started: task.created,
        ended: isTaskEnded(task) ? task.updated : null,
        result: task.result,
        steps: task.progress?.step
          ? [{ text: task.progress.step, at: null, n: task.progress.n, of: task.progress.of }]
          : [],
        waiting: task.waiting,
      }),
    )
    .sort((a, b) => b.n - a.n);
}

/** The turn number below which older turns are read (`before`); null when no turn is loaded. */
export function olderTurnsBound(turns: readonly ANetInboxSessionTurn[]): number | null {
  if (turns.length === 0) return null;
  return Math.min(...turns.map((turn) => turn.n));
}

// ---------------------------------------------------------------- transcript

/** The fetched part of a compact transcript, oldest first, kept while the page is open. */
export interface ANetTranscriptState {
  readonly entries: readonly ANetInboxTranscriptEntry[];
  readonly first: number | null;
  readonly last: number | null;
  /** Older entries exist before `first`. */
  readonly olderMore: boolean;
  /** Unix seconds of the last successful read; null before the first. */
  readonly fetchedAt: number | null;
}

export const EMPTY_TRANSCRIPT: ANetTranscriptState = {
  entries: [],
  first: null,
  last: null,
  olderMore: false,
  fetchedAt: null,
};

/** newest: the default page; older: `before=first`; newer: `after=last`. */
export type ANetTranscriptPageKind = "newest" | "older" | "newer";

/** The bounds of the next read of a kind; null when there is nothing to read. */
export function transcriptQueryOf(
  state: ANetTranscriptState,
  kind: ANetTranscriptPageKind,
): { readonly before?: number; readonly after?: number } | null {
  switch (kind) {
    case "newest":
      return {};
    case "older":
      return state.olderMore && state.first !== null ? { before: state.first } : null;
    case "newer":
      return state.last !== null ? { after: state.last } : {};
  }
}

function unionBySeq(
  a: readonly ANetInboxTranscriptEntry[],
  b: readonly ANetInboxTranscriptEntry[],
): ANetInboxTranscriptEntry[] {
  const bySeq = new Map(a.map((entry) => [entry.seq, entry]));
  // The later read wins: a tool entry's state moves from running to done.
  for (const entry of b) bySeq.set(entry.seq, entry);
  return [...bySeq.values()].sort((x, y) => x.seq - y.seq);
}

function boundsOf(entries: readonly ANetInboxTranscriptEntry[]) {
  return { first: entries[0]?.seq ?? null, last: entries.at(-1)?.seq ?? null };
}

/**
 * A page added to the fetched transcript. The newest page replaces what was fetched unless the two
 * overlap (an entry seq at or below the last fetched one), since entries between them may be
 * missing; an older page goes before, a newer one after.
 */
export function applyTranscriptPage(
  state: ANetTranscriptState,
  page: ANetInboxTranscriptPage,
  kind: ANetTranscriptPageKind,
  fetchedAt: number,
): ANetTranscriptState {
  if (kind === "newest") {
    const overlaps =
      state.entries.length > 0 &&
      page.first !== null &&
      state.last !== null &&
      page.first <= state.last;
    if (!overlaps) {
      return {
        entries: page.entries,
        ...boundsOf(page.entries),
        olderMore: page.more,
        fetchedAt,
      };
    }
    const entries = unionBySeq(state.entries, page.entries);
    const olderFromPage = state.first === null || (page.first !== null && page.first < state.first);
    return {
      entries,
      ...boundsOf(entries),
      olderMore: olderFromPage ? page.more : state.olderMore,
      fetchedAt,
    };
  }
  const entries = unionBySeq(state.entries, page.entries);
  return {
    entries,
    ...boundsOf(entries),
    olderMore: kind === "older" ? page.more : state.olderMore,
    fetchedAt,
  };
}

/** Why the conversation view shows a line instead of the transcript. */
export type ANetTranscriptNotice = "off" | "gone" | "missing" | "unsupported";

/**
 * The line shown instead of the transcript: the Inbox's refusal, or the session saying that this
 * computer may not read its transcript now (the switch is off), in which case nothing is fetched.
 */
export function transcriptNoticeOf(
  reason: string | null,
  session: Pick<ANetInboxSession, "transcript"> & { readonly derived?: boolean },
): ANetTranscriptNotice | null {
  switch (reason) {
    case "transcript_off":
      return "off";
    case "transcript_gone":
      return "gone";
    case "unknown_session":
      return "missing";
    case "unsupported":
      return "unsupported";
  }
  if (!session.transcript) return session.derived ? "unsupported" : "off";
  return null;
}

/** The command that turns compact transcripts on in ANet Inbox (run on that computer). */
export const ANET_INBOX_TRANSCRIPTS_COMMAND = "anet-inbox policy set transcripts compact";

/** A shown item of the conversation: a turn divider, an entry, or folded subagent work. */
export type ANetTranscriptItem =
  | { readonly kind: "turn"; readonly key: string; readonly turn: number }
  | {
      readonly kind: "entry";
      readonly key: string;
      readonly entry: ANetInboxTranscriptEntry;
      /** Subagent entries folded under this Task or Agent entry. */
      readonly sub: readonly ANetInboxTranscriptEntry[];
    }
  | {
      /** Subagent entries whose Task or Agent entry is not among the fetched ones. */
      readonly kind: "sub";
      readonly key: string;
      readonly entries: readonly ANetInboxTranscriptEntry[];
    };

const SUBAGENT_TOOLS = new Set(["task", "agent"]);

export function isSubagentTool(entry: Pick<ANetInboxTranscriptEntry, "role" | "tool">): boolean {
  return entry.role === "tool" && SUBAGENT_TOOLS.has(entry.tool?.name.toLowerCase() ?? "");
}

/**
 * The conversation as shown: a divider where a new turn begins, and subagent entries (`sub`) folded
 * under the latest Task or Agent entry before them; subagent entries before any such entry are
 * folded together.
 */
export function transcriptItemsOf(
  entries: readonly ANetInboxTranscriptEntry[],
): ANetTranscriptItem[] {
  const items: ANetTranscriptItem[] = [];
  let turn: number | null = null;
  let parent: { entry: ANetInboxTranscriptEntry; sub: ANetInboxTranscriptEntry[] } | null = null;
  let orphans: ANetInboxTranscriptEntry[] | null = null;
  for (const entry of entries) {
    if (entry.sub) {
      if (parent) {
        parent.sub.push(entry);
        continue;
      }
      if (!orphans) {
        orphans = [];
        items.push({ kind: "sub", key: `sub:${entry.seq}`, entries: orphans });
      }
      orphans.push(entry);
      continue;
    }
    orphans = null;
    if (entry.turn !== null && entry.turn !== turn) {
      turn = entry.turn;
      items.push({ kind: "turn", key: `turn:${entry.seq}`, turn: entry.turn });
    }
    const item = { kind: "entry" as const, key: `entry:${entry.seq}`, entry, sub: [] };
    items.push(item);
    if (isSubagentTool(entry)) parent = item;
  }
  return items;
}

/**
 * The lines of a unified diff for display: file headers are dropped, hunk headers are kept as
 * context lines.
 */
export function diffLinesOf(diff: string): string[] {
  const lines = diff.replace(/\r\n/g, "\n").replace(/\n$/, "").split("\n");
  return lines
    .filter(
      (line) =>
        !line.startsWith("--- ") &&
        !line.startsWith("+++ ") &&
        !line.startsWith("diff ") &&
        !line.startsWith("index "),
    )
    .map((line) => (line.startsWith("@@") ? ` ${line}` : line));
}

// ---------------------------------------------------------------- sending

/**
 * What the session's message box does: a message to the open turn while the session works or
 * waits; continuing the session on its computer when the Inbox reports it resumable; otherwise a
 * message to the latest turn, which ANet Inbox holds for the next turn or starts as a follow-up.
 */
export type ANetSessionComposer =
  | { readonly kind: "message"; readonly task: string }
  | { readonly kind: "resume"; readonly task: string }
  | { readonly kind: "none" };

export function sessionComposerOf(
  session: Pick<ANetInboxSession, "state" | "task" | "resumable">,
): ANetSessionComposer {
  if (!session.task) return { kind: "none" };
  if (session.state === "working" || session.state === "waiting") {
    return { kind: "message", task: session.task };
  }
  return session.resumable
    ? { kind: "resume", task: session.task }
    : { kind: "message", task: session.task };
}

/** The one-line feedback of continuing a session, as a message key and its values. */
export function resumeFeedbackOf(
  result: ANetInboxResumeResult,
  computer: string,
): { readonly id: string; readonly values?: Record<string, string> } {
  switch (result.outcome) {
    case "resumed":
      return { id: "anetLink.sessions.resume.resumed", values: { computer } };
    case "input":
      return { id: "anetLink.sessions.resume.input" };
    case "accepted":
      return { id: "anetLink.tasks.message.followup" };
    case "sent":
      return { id: "anetLink.sessions.resume.sent", values: { computer } };
    case "refused":
      switch (result.reason) {
        case "resume_off":
          return { id: "anetLink.sessions.resume.off", values: { computer } };
        case "session_busy":
          return { id: "anetLink.sessions.resume.busy", values: { computer } };
        case "unknown_session":
          return { id: "anetLink.sessions.resume.unknown", values: { computer } };
        default:
          return {
            id: "anetLink.sessions.resume.refused",
            values: { reason: result.reason ?? "unknown" },
          };
      }
  }
}

/** The first line of a text, for one-line previews. */
export function firstLineOf(text: string | null | undefined): string | null {
  if (!text) return null;
  const line = text.split(/\r?\n/).find((part) => part.trim() !== "");
  return line ? line.trim() : null;
}
