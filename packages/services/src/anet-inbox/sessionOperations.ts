import type { ANetInboxApiError } from "./inboxClient.js";
import type {
  ANetInboxResumeResult,
  ANetInboxSession,
  ANetInboxSessionDetail,
  ANetInboxTranscriptEntryDetail,
  ANetInboxTranscriptPage,
  IANetInboxSessionOperations,
} from "./sessionContract.js";
import {
  mapResumeSent,
  mapSession,
  mapSessionDetail,
  mapTranscriptEntryDetail,
  mapTranscriptPage,
} from "./sessionMapping.js";
import {
  wireSessionDetailSchema,
  wireSessionsSchema,
  wireTranscriptEntryDetailSchema,
  wireTranscriptSchema,
} from "./sessionWire.js";
import {
  checkId,
  checkText,
  invalidRequest,
  isRefusal,
  MAX_ID_LENGTH,
  MAX_INBOX_LENGTH,
  type WithInbox,
} from "./serviceSupport.js";

/** 合同 1.2 的上限：sessions 至多 50 个，session 的轮次至多 50 个（缺省 20），transcript 至多 100 条。 */
const SESSIONS_LIMIT = 50;
const TURNS_LIMIT = 50;
const TRANSCRIPT_LIMIT = 100;

/**
 * 经查询代理返回的那台电脑的拒绝是 refused 加对方的原因；这些原因代替 refused 报告给界面。
 * bad_op（不认识的操作）说明那台电脑或本机的代理不提供合同 1.2，报告为 unsupported。
 */
const PASSED_THROUGH = new Set([
  "unknown_session",
  "sessions_off",
  "transcript_off",
  "transcript_gone",
  "resume_off",
  "session_busy",
  "bad_op",
  "not_owner",
  "unknown_request",
  "task_ended",
  "timeout",
  "unreachable",
]);

/** Inbox 的拒绝到会话读取的原因：404、405 与 bad_op 为 unsupported。 */
export function sessionRefusalOf(error: ANetInboxApiError): {
  readonly reason: string;
  readonly explanation: string | null;
} {
  if (error.httpStatus === 404 || error.httpStatus === 405) {
    return { reason: "unsupported", explanation: null };
  }
  let reason = error.code;
  if (reason === "refused" && error.detail) {
    // 查询代理把对方的原因原样作为说明（internal/core/upstream.go 的 call）；只认开头的代码，说明文字
    // 中出现的词（例如 sessions_off）不会被当作原因而删除那台电脑的记录。
    const leading = /^\s*([a-z][a-z_]*[a-z])\b/.exec(error.detail)?.[1];
    if (leading && PASSED_THROUGH.has(leading)) reason = leading;
  }
  if (reason === "bad_op") reason = "unsupported";
  return { reason, explanation: error.detail || null };
}

interface ReadFailure {
  readonly reason: string | null;
  readonly explanation: string | null;
}
type SessionsRead = {
  readonly supported: boolean;
  readonly sessions: readonly ANetInboxSession[];
  readonly more: boolean;
} & ReadFailure;

/** 业务拒绝是结果；传输失败交给 withInbox 报告为离线。 */
async function orRefused<T>(run: () => Promise<T>, refused: (error: ANetInboxApiError) => T) {
  try {
    return await run();
  } catch (error) {
    if (isRefusal(error)) return refused(error);
    throw error;
  }
}

function checkComputer(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  return checkId(value, "computer", MAX_INBOX_LENGTH, false);
}

/** 非负整数，0 与缺省都表示「没有」。 */
function checkBound(value: unknown, field: string): number | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    throw invalidRequest(field);
  }
  return value > 0 ? value : undefined;
}

function checkLimit(value: unknown, max: number): number | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1) {
    throw invalidRequest("limit");
  }
  return Math.min(value, max);
}

/** 只带给出的字段：省略的字段由 Inbox 取缺省。 */
function bodyOf(fields: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined));
}

/**
 * 合同 1.2 的会话操作（specs/anet-inbox-link.md「Sessions」）。读取是 inbox.query/1：本机经
 * POST /v1/query，其他电脑经本机 Inbox 的查询代理（至多约 20 秒）。继续会话经任务消息带 resume。
 * 本服务不保存任何应答。
 */
export function createSessionOperations(withInbox: WithInbox): IANetInboxSessionOperations {
  return {
    listSessions: async (request) => {
      const computer = checkComputer(request?.computer);
      const state = request?.state;
      if (state !== "open" && state !== "recent" && state !== "all") {
        throw invalidRequest("state");
      }
      const body = bodyOf({
        op: "sessions",
        state,
        since: checkBound(request?.since, "since"),
        limit: checkLimit(request?.limit, SESSIONS_LIMIT),
      });
      return withInbox(async (client) =>
        orRefused<SessionsRead>(
          async () => {
            const answer = await client.query(computer, body, wireSessionsSchema);
            return {
              supported: true,
              sessions: answer.sessions.map(mapSession).sort((a, b) => b.updated - a.updated),
              more: answer.more === true,
              reason: null,
              explanation: null,
            };
          },
          (error) => {
            const refusal = sessionRefusalOf(error);
            return {
              supported: refusal.reason !== "unsupported",
              sessions: [],
              more: false,
              ...refusal,
            };
          },
        ),
      );
    },
    getSession: async (request) => {
      const computer = checkComputer(request?.computer);
      const id = checkId(request?.id, "id", MAX_ID_LENGTH, false);
      const body = bodyOf({
        op: "session",
        id,
        before: checkBound(request?.before, "before"),
        limit: checkLimit(request?.limit, TURNS_LIMIT),
      });
      return withInbox(async (client) =>
        orRefused<{ readonly detail: ANetInboxSessionDetail | null } & ReadFailure>(
          async () => ({
            detail: mapSessionDetail(await client.query(computer, body, wireSessionDetailSchema)),
            reason: null,
            explanation: null,
          }),
          (error) => ({ detail: null, ...sessionRefusalOf(error) }),
        ),
      );
    },
    getTranscript: async (request) => {
      const computer = checkComputer(request?.computer);
      const session = checkId(request?.session, "session", MAX_ID_LENGTH, false);
      const before = checkBound(request?.before, "before");
      const after = checkBound(request?.after, "after");
      if (before !== undefined && after !== undefined) throw invalidRequest("after");
      const body = bodyOf({
        op: "transcript",
        session,
        before,
        after,
        limit: checkLimit(request?.limit, TRANSCRIPT_LIMIT),
      });
      return withInbox(async (client) =>
        orRefused<{ readonly page: ANetInboxTranscriptPage | null } & ReadFailure>(
          async () => ({
            page: mapTranscriptPage(await client.query(computer, body, wireTranscriptSchema)),
            reason: null,
            explanation: null,
          }),
          (error) => ({ page: null, ...sessionRefusalOf(error) }),
        ),
      );
    },
    getTranscriptEntry: async (request) => {
      const computer = checkComputer(request?.computer);
      const session = checkId(request?.session, "session", MAX_ID_LENGTH, false);
      const seq = request?.seq;
      if (typeof seq !== "number" || !Number.isInteger(seq) || seq < 0) {
        throw invalidRequest("seq");
      }
      return withInbox(async (client) =>
        orRefused<{ readonly entry: ANetInboxTranscriptEntryDetail | null } & ReadFailure>(
          async () => ({
            entry: mapTranscriptEntryDetail(
              await client.query(
                computer,
                { op: "entry", session, seq },
                wireTranscriptEntryDetailSchema,
              ),
              seq,
            ),
            reason: null,
            explanation: null,
          }),
          (error) => ({ entry: null, ...sessionRefusalOf(error) }),
        ),
      );
    },
    resumeSession: async (request) => {
      const computer = checkComputer(request?.computer);
      const task = checkId(request?.task, "task", MAX_ID_LENGTH, false);
      const text = checkText(request?.text);
      return withInbox(async (client) => ({
        sent: await orRefused<ANetInboxResumeResult>(
          async () => {
            if (computer === null) return mapResumeSent(await client.resumeTask(task, { text }));
            const sent = await client.resumeUpstreamTask(computer, task, { text });
            return { outcome: "sent", id: sent.id, turn: null, reason: null, detail: null };
          },
          (error) => {
            const refusal = sessionRefusalOf(error);
            return {
              outcome: "refused",
              id: null,
              turn: null,
              reason: refusal.reason,
              detail: refusal.explanation,
            };
          },
        ),
      }));
    },
  };
}
