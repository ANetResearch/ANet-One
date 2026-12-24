import type {
  ANetInboxResumeResult,
  ANetInboxSession,
  ANetInboxSessionChildren,
  ANetInboxSessionDetail,
  ANetInboxSessionState,
  ANetInboxSessionStep,
  ANetInboxSessionTurn,
  ANetInboxTranscriptEntry,
  ANetInboxTranscriptEntryDetail,
  ANetInboxTranscriptPage,
  ANetInboxTranscriptRole,
  ANetInboxTranscriptToolState,
} from "./sessionContract.js";
import type {
  WireResumeSent,
  WireSession,
  WireSessionDetail,
  WireSessionStep,
  WireSessionTurn,
  WireTranscript,
  WireTranscriptEntry,
  WireTranscriptEntryDetail,
} from "./sessionWire.js";

/** 合同 1.2 会话应答到服务合同的纯映射；空字符串统一为 null。 */

const textOrNull = (value: string | null | undefined): string | null => (value ? value : null);
const numberOrNull = (value: number | null | undefined): number | null =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

const SESSION_STATES: readonly ANetInboxSessionState[] = ["working", "waiting", "idle", "ended"];

export function mapSessionState(value: string | null | undefined): ANetInboxSessionState {
  return SESSION_STATES.includes(value as ANetInboxSessionState)
    ? (value as ANetInboxSessionState)
    : "idle";
}

export function mapSession(session: WireSession): ANetInboxSession {
  const last = session.last;
  const lastMapped =
    last && (last.prompt || last.reply || last.step || last.tool || numberOrNull(last.at) !== null)
      ? {
          prompt: textOrNull(last.prompt),
          reply: textOrNull(last.reply),
          step: textOrNull(last.step),
          tool: textOrNull(last.tool),
          at: numberOrNull(last.at),
        }
      : null;
  const started = numberOrNull(session.started) ?? 0;
  return {
    id: session.id,
    thread: session.thread ?? "",
    app: textOrNull(session.app),
    agent: textOrNull(session.agent),
    host: textOrNull(session.host),
    label: textOrNull(session.label),
    title: session.title || session.label || session.thread || session.id,
    state: mapSessionState(session.state),
    started,
    updated: numberOrNull(session.updated) ?? started,
    turns: Math.max(0, Math.trunc(numberOrNull(session.turns) ?? 0)),
    task: textOrNull(session.task),
    waiting: session.waiting ?? [],
    last: lastMapped,
    transcript: session.transcript === true,
    resumable: session.resumable === true,
    // 合同 1.3 subtasks：只在 Inbox 给出时出现，界面以此判断该电脑是否报告子任务。
    ...(session.parent ? { parent: session.parent } : {}),
    ...(session.children ? { children: mapSessionChildren(session.children) } : {}),
  };
}

function countOf(value: number | null | undefined): number {
  const number = numberOrNull(value);
  return number !== null && number > 0 ? Math.trunc(number) : 0;
}

function mapSessionChildren(
  children: NonNullable<WireSession["children"]>,
): ANetInboxSessionChildren {
  return {
    working: countOf(children.working),
    waiting: countOf(children.waiting),
    done: countOf(children.done),
    failed: countOf(children.failed),
    askIds: [...new Set(children.asks)],
  };
}

function mapStep(step: WireSessionStep): ANetInboxSessionStep | null {
  if (typeof step === "string") {
    return step ? { text: step, at: null, n: null, of: null } : null;
  }
  const text = step.step || step.text;
  if (!text) return null;
  return {
    text,
    at: numberOrNull(step.at),
    n: numberOrNull(step.n),
    of: numberOrNull(step.of),
  };
}

export function mapSessionTurn(turn: WireSessionTurn): ANetInboxSessionTurn {
  const origin = turn.origin === "owner" || turn.origin === "system" ? turn.origin : null;
  return {
    task: turn.task,
    n: turn.n,
    title: turn.title || turn.task,
    // A system turn's prompt is never sent; the title says what happened.
    prompt: origin === "system" ? null : textOrNull(turn.prompt),
    origin,
    state: turn.state || "done",
    started: numberOrNull(turn.started) ?? 0,
    ended: numberOrNull(turn.ended),
    result: textOrNull(turn.result),
    steps: turn.steps.flatMap((step) => {
      const mapped = mapStep(step);
      return mapped ? [mapped] : [];
    }),
    waiting: turn.waiting ?? [],
  };
}

export function mapSessionDetail(detail: WireSessionDetail): ANetInboxSessionDetail {
  const session = mapSession(detail.session);
  const highest = Math.max(0, ...detail.turns.map((turn) => turn.n));
  return {
    session: highest > session.turns ? { ...session, turns: highest } : session,
    // Newest first, as the Inbox answers; repeated turn numbers keep the first.
    turns: dedupeTurns(detail.turns.map(mapSessionTurn)).sort((a, b) => b.n - a.n),
    more: detail.more === true,
  };
}

function dedupeTurns(turns: readonly ANetInboxSessionTurn[]): ANetInboxSessionTurn[] {
  const seen = new Set<string>();
  return turns.filter((turn) => {
    if (seen.has(turn.task)) return false;
    seen.add(turn.task);
    return true;
  });
}

const ROLES: readonly ANetInboxTranscriptRole[] = ["user", "agent", "tool", "event"];
const TOOL_STATES: readonly ANetInboxTranscriptToolState[] = ["running", "done", "error", "denied"];

function mapEntry(entry: WireTranscriptEntry): ANetInboxTranscriptEntry | null {
  if (!ROLES.includes(entry.role as ANetInboxTranscriptRole)) return null;
  const role = entry.role as ANetInboxTranscriptRole;
  const tool = entry.tool
    ? {
        id: textOrNull(entry.tool.id),
        name: entry.tool.name,
        label: textOrNull(entry.tool.label),
        state: TOOL_STATES.includes(entry.tool.state as ANetInboxTranscriptToolState)
          ? (entry.tool.state as ANetInboxTranscriptToolState)
          : ("done" as const),
      }
    : null;
  if (role === "tool" && !tool) return null;
  const turn = numberOrNull(entry.turn);
  return {
    seq: entry.seq,
    at: numberOrNull(entry.at) ?? 0,
    turn: turn !== null && turn > 0 ? Math.trunc(turn) : null,
    role,
    text: entry.text ?? "",
    cut: entry.cut === true,
    tool,
    sub: entry.sub === true,
  };
}

/** 一页条目：页内按 seq 由旧到新，重复的 seq 只留一条；first、last 缺省按条目推出。 */
export function mapTranscriptPage(page: WireTranscript): ANetInboxTranscriptPage {
  const bySeq = new Map<number, ANetInboxTranscriptEntry>();
  for (const raw of page.entries) {
    const entry = mapEntry(raw);
    if (entry && !bySeq.has(entry.seq)) bySeq.set(entry.seq, entry);
  }
  const entries = [...bySeq.values()].sort((a, b) => a.seq - b.seq);
  return {
    entries,
    first: numberOrNull(page.first) ?? entries[0]?.seq ?? null,
    last: numberOrNull(page.last) ?? entries.at(-1)?.seq ?? null,
    more: page.more === true,
  };
}

function inputText(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value === "string") return value || null;
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return null;
  }
}

export function mapTranscriptEntryDetail(
  detail: WireTranscriptEntryDetail,
  seq: number,
): ANetInboxTranscriptEntryDetail {
  return {
    seq: numberOrNull(detail.seq) ?? seq,
    input: inputText(detail.input),
    inputCut: detail.cut === true,
    diff: textOrNull(detail.diff),
    output: textOrNull(detail.output),
  };
}

/** POST /v1/tasks/{id}/message 的应答（resume: true）到继续会话的结果。 */
export function mapResumeSent(sent: WireResumeSent): ANetInboxResumeResult {
  const task = textOrNull(sent.task);
  const turn = textOrNull(sent.turn) ?? (task && task.startsWith("t-") ? task : null);
  if (sent.resumed === true) {
    return { outcome: "resumed", id: sent.id, turn, reason: null, detail: null };
  }
  return {
    outcome: task === "accepted" ? "accepted" : "input",
    id: sent.id,
    turn: null,
    reason: null,
    detail: null,
  };
}
