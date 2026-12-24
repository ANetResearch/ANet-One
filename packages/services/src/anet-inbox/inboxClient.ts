import { request } from "node:http";
import type { z } from "zod";
import {
  wireAckSchema,
  wireAgentTaskSchema,
  wireAskResultSchema,
  wireDevicesSchema,
  wireErrorSchema,
  wireInboundSchema,
  wireMessagesSchema,
  wireNotifiedSchema,
  wireOkSchema,
  wirePanelSchema,
  wireRoutingSchema,
  wireSentSchema,
  wireStatusSchema,
  wireTaskDetailSchema,
  wireTaskMessageSchema,
  wireTasksSchema,
  wireTurnSchema,
  type WireAck,
  type WireAgentTask,
  type WireAskRequest,
  type WireAskResult,
  type WireDevice,
  type WireInbound,
  type WirePanel,
  type WireRouting,
  type WireStatus,
  type WireStoredMessage,
  type WireTaskDetail,
  type WireTaskInfo,
} from "./inboxWire.js";
import type { ANetInboxGrantBody } from "./grantContract.js";
import { ANET_ONE_INBOX_CONTRACT, ANET_ONE_INBOX_FEATURES } from "./sessionContract.js";
import { createANetInboxOneApi, type ANetInboxOneApi } from "./oneClient.js";
import { wireResumeSentSchema, type WireResumeSent } from "./sessionWire.js";
import {
  wireComputerAcceptListSchema,
  wireComputerAcceptSchema,
  wirePairSchema,
  type WireComputerAccept,
  type WirePair,
} from "./pairingWire.js";
import {
  wireGrantSchema,
  wireGrantsSchema,
  wireHelloSchema,
  wireMirrorDetailSchema,
  wireMirrorTasksSchema,
  wireSentUpstreamSchema,
  wireRefreshedSchema,
  wireUpstreamEntrySchema,
  wireUpstreamsSchema,
  type WireGrant,
  type WireHello,
  type WireMirrorDetail,
  type WireMirrorTask,
  type WireUpstreamEntry,
} from "./remoteWire.js";

/** POST /v1/panel/answer 的回答（合同 1.1 的字段只在需要时出现）。 */
export interface WirePanelAnswer {
  readonly id: string;
  readonly inbox: string;
  readonly choice?: number;
  readonly hold: boolean;
  readonly choices?: readonly number[];
  readonly values?: readonly (readonly string[])[];
  readonly text?: string;
  readonly scope?: string;
  readonly via?: string;
}

/** POST /v1/agent/tasks：声明一个 Agent 任务（合同 1.1）。 */
export interface WireAgentTaskRequest {
  readonly thread: string;
  readonly agent: string;
  readonly app: string;
  readonly source: string;
  readonly title: string;
  readonly source_ref: string;
  readonly provisional?: boolean;
  readonly visible_after_s?: number;
}

/** POST /v1/turns：会话的事件；ANet One 只用于绑定任务的 plan 与 attention。 */
export interface WireTurnRequest {
  readonly event: "plan" | "attention";
  readonly task_id: string;
  readonly source?: string;
  readonly thread?: string;
  readonly agent?: string;
  readonly text?: string;
  readonly plan?: {
    readonly replace: boolean;
    readonly items: readonly {
      readonly id: string;
      readonly subject: string;
      readonly status: string;
    }[];
  };
}

/** 传输失败：套接字不存在、连接失败、超时或应答无法解析。 */
export type ANetInboxTransportReason =
  | "socket-missing"
  | "connection-failed"
  | "timeout"
  | "bad-response";

export class ANetInboxTransportError extends Error {
  readonly reason: ANetInboxTransportReason;
  constructor(reason: ANetInboxTransportReason, message: string) {
    super(message);
    this.name = "ANetInboxTransportError";
    this.reason = reason;
  }
}

/** Inbox 的拒绝：HTTP 状态非 200，带 Inbox 的错误码（closed、expired、bad_request 等）。 */
export class ANetInboxApiError extends Error {
  readonly code: string;
  readonly httpStatus: number;
  /** Inbox 给出的说明（message 字段），没有时为空字符串。 */
  readonly detail: string;
  constructor(code: string, message: string, httpStatus: number) {
    super(message ? `${code}: ${message}` : code);
    this.name = "ANetInboxApiError";
    this.code = code;
    this.httpStatus = httpStatus;
    this.detail = message;
  }
}

/** The local interface; contract 1.3 for ANet One in ANetInboxOneApi (oneClient.ts). */
export interface ANetInboxClient extends ANetInboxOneApi {
  /** GET /v1/status */
  status(): Promise<WireStatus>;
  /** GET /v1/devices */
  devices(): Promise<WireDevice[]>;
  /** GET /v1/panel（不等待变化） */
  panel(): Promise<WirePanel>;
  /** GET /v1/messages?limit=&thread=&after= */
  messages(query?: {
    thread?: string;
    after?: number;
    limit?: number;
  }): Promise<WireStoredMessage[]>;
  /** POST /v1/panel/answer */
  answer(body: WirePanelAnswer): Promise<WireAck>;
  /** GET /v1/panel?since=&wait=：面板变化（序号超过 since）或等满 wait 秒后应答；signal 可中止。 */
  waitPanel(
    query: { since: number; waitSeconds: number },
    options?: { signal?: AbortSignal },
  ): Promise<WirePanel>;
  /** POST /v1/panel/send：向某个 Inbox 上的 Agent 提问（inbox 为 "" 时是本机）。 */
  send(body: { inbox: string; text: string }): Promise<{ id: string }>;
  /** POST /v1/notify，kind text：发给本人的全部设备。 */
  notify(body: { text: string; kind: "text" }): Promise<{ id: string; devices: number }>;
  /** POST /v1/ask（不等待）：创建一个请求并发往本人的设备。 */
  createAsk(body: WireAskRequest): Promise<WireAskResult>;
  /**
   * GET /v1/ask?id=&wait=：读取请求的状态；waitSeconds 大于 0 时 Inbox 等到请求被决定或等满
   * 该秒数再应答，本次请求的截止时间相应延长。signal 中止时连接立即关闭。
   */
  readAsk(
    query: { id: string; waitSeconds?: number },
    options?: { signal?: AbortSignal },
  ): Promise<WireAskResult>;
  /** POST /v1/ask/cancel：撤回请求；已决定的请求由 Inbox 拒绝（closed）。 */
  cancelAsk(body: { id: string }): Promise<void>;
  /** GET /v1/tasks?state=&limit=（Inbox 0.2.0）。 */
  tasks(query: { state: string; limit?: number }): Promise<WireTaskInfo[]>;
  /** GET /v1/tasks/{id} */
  task(id: string): Promise<WireTaskDetail>;
  /** POST /v1/tasks/{id}/message */
  taskMessage(id: string, body: { text: string }): Promise<{ id: string; task?: string }>;
  /**
   * POST /v1/tasks/{id}/message 带 resume: true（合同 1.2）：继续会话。最新一轮未结束时文字照常交给它；
   * 应答带 resumed 与新一轮的 id。
   */
  resumeTask(id: string, body: { text: string }): Promise<WireResumeSent>;
  /** POST /v1/tasks/{id}/cancel */
  cancelTask(id: string): Promise<void>;
  /** POST /v1/tasks/{id}/followup */
  followupTask(id: string): Promise<{ id: string }>;
  /** GET /v1/routing */
  routing(): Promise<WireRouting>;
  /** POST /v1/routing：JSON 合并补丁。 */
  patchRouting(patch: Record<string, unknown>): Promise<WireRouting>;
  /** POST /v1/routing/reset */
  resetRouting(): Promise<WireRouting>;
  /** POST /v1/agent/tasks：声明任务；同一 source_ref 的未结束任务直接返回（fresh 为 false）。 */
  startAgentTask(body: WireAgentTaskRequest): Promise<WireAgentTask>;
  /** POST /v1/agent/tasks/{id}/finish */
  finishAgentTask(id: string, body: { state: string; text: string }): Promise<void>;
  /** GET /v1/agent/tasks/{id}/inbound?wait=：本人尚未取走的消息与任务是否已结束；signal 可中止。 */
  inbound(
    query: { id: string; waitSeconds: number },
    options?: { signal?: AbortSignal },
  ): Promise<WireInbound>;
  /** POST /v1/turns（绑定任务的 plan 与 attention）。 */
  turn(body: WireTurnRequest): Promise<void>;
  /** GET /v1/upstreams：本机加入的电脑。 */
  upstreams(): Promise<WireUpstreamEntry[]>;
  /** POST /v1/upstreams/join：以加入文字加入另一台电脑（Inbox 至多等对方 20 秒）。 */
  joinUpstream(body: { text: string }): Promise<WireUpstreamEntry>;
  /** POST /v1/upstreams：记录一台电脑（peer：另一个人的电脑）。 */
  addUpstream(body: { aid: string; name: string; peer: boolean }): Promise<void>;
  /** POST /v1/upstreams/remove */
  removeUpstream(body: { aid: string }): Promise<void>;
  /**
   * POST /v1/upstreams/{aid}/hello：向那台电脑声明本机为桌面设备。请求体给出 ANet One 声明的合同版本与
   * 特性（合同 1.2 的 session、transcript、resume）；较早的 Inbox 不读请求体，按合同 1.1 声明。
   */
  helloUpstream(aid: string): Promise<WireHello>;
  /**
   * inbox.query/1（合同 1.2 的 sessions、session、transcript、entry）：computer 为 null 时问本机 Inbox
   * （POST /v1/query），否则经查询代理问那台电脑（POST /v1/upstreams/{aid}/query，至多约 20 秒）。
   */
  query<S extends z.ZodType>(
    computer: string | null,
    body: Readonly<Record<string, unknown>>,
    schema: S,
  ): Promise<z.output<S>>;
  /** GET /v1/upstreams/tasks 或 /v1/upstreams/{aid}/tasks：镜像中的任务，新的在前。 */
  upstreamTasks(query: {
    computer?: string;
    state: string;
    limit?: number;
  }): Promise<WireMirrorTask[]>;
  /** POST /v1/upstreams/{aid}/tasks/refresh：经查询代理读入任务列表，返回读到的个数。 */
  refreshUpstreamTasks(aid: string): Promise<number>;
  /** GET /v1/upstreams/{aid}/tasks/{id}[?refresh=1]：镜像中的任务与对话；refresh 先从那台电脑读取。 */
  upstreamTask(aid: string, id: string, refresh: boolean): Promise<WireMirrorDetail>;
  /** POST /v1/upstreams/{aid}/tasks/{id}/message */
  upstreamTaskMessage(aid: string, id: string, body: { text: string }): Promise<{ id: string }>;
  /** POST /v1/upstreams/{aid}/tasks/{id}/message 带 resume: true（合同 1.2）：继续那台电脑上的会话。 */
  resumeUpstreamTask(aid: string, id: string, body: { text: string }): Promise<{ id: string }>;
  /** POST /v1/upstreams/{aid}/tasks/{id}/cancel */
  cancelUpstreamTask(aid: string, id: string): Promise<{ id: string }>;
  /** POST /v1/upstreams/{aid}/tasks：新任务。 */
  submitUpstreamTask(aid: string, body: { thread: string; text: string }): Promise<{ id: string }>;
  /** GET /v1/grants[?all=1]：授权，新的在前（至多 200 个）。 */
  grants(all: boolean): Promise<WireGrant[]>;
  /** POST /v1/grants：协作授权；返回创建的授权。 */
  createGrant(body: ANetInboxGrantBody): Promise<WireGrant>;
  /** POST /v1/grants/revoke */
  revokeGrant(body: { id: string }): Promise<void>;
  // ---- ANet page: pairing, device removal, accept switch (ia-spec 2.8.2, 2.8.3)
  /** POST /v1/pair: opens a pairing window of `minutes` (1–10). */
  openPair(body: { minutes: number }): Promise<WirePair>;
  /** POST /v1/devices/remove */
  removeDevice(body: { aid: string }): Promise<void>;
  /** GET /v1/computers (ANet Inbox 0.4) */
  computerAcceptList(): Promise<WireComputerAccept[]>;
  /** POST /v1/computers/accept (ANet Inbox 0.4) */
  setComputerAccept(body: { computer: string; accept: boolean }): Promise<WireComputerAccept>;
}

/** 单次请求的选项：截止时间与中止信号。 */
interface CallOptions {
  readonly timeoutMs?: number;
  readonly signal?: AbortSignal;
}

export const ANET_INBOX_REQUEST_TIMEOUT_MS = 5_000;
export const ANET_INBOX_MAX_RESPONSE_BYTES = 4 * 1024 * 1024;
/**
 * 经另一台电脑应答的请求（加入、检查、经查询代理读取）的截止时间：Inbox 至多等对方 20 秒，
 * 再加本机的余量。
 */
export const ANET_INBOX_REMOTE_TIMEOUT_MS = 25_000;

const SOCKET_MISSING_CODES = new Set(["ENOENT", "ENOTDIR"]);

function transportErrorOf(error: unknown): ANetInboxTransportError {
  if (error instanceof ANetInboxTransportError) return error;
  const code = (error as NodeJS.ErrnoException | undefined)?.code;
  if (code && SOCKET_MISSING_CODES.has(code)) {
    return new ANetInboxTransportError("socket-missing", code);
  }
  const message = error instanceof Error ? error.message : String(error);
  return new ANetInboxTransportError("connection-failed", code ?? message);
}

/**
 * Inbox 本机接口的客户端：HTTP/1.1 与 JSON，经 Unix 套接字。每次请求单独建立连接、
 * 用后关闭（不保留 keep-alive 连接，Host 退出时没有残留句柄）；整次请求有截止时间，
 * 应答有大小上限；应答经 inboxWire 校验后返回。
 */
export function createANetInboxClient(options: {
  socketPath: string;
  timeoutMs?: number;
  /** 经另一台电脑应答的请求的截止时间；缺省 ANET_INBOX_REMOTE_TIMEOUT_MS。 */
  remoteTimeoutMs?: number;
  maxResponseBytes?: number;
}): ANetInboxClient {
  const timeoutMs = options.timeoutMs ?? ANET_INBOX_REQUEST_TIMEOUT_MS;
  const remoteTimeoutMs = options.remoteTimeoutMs ?? ANET_INBOX_REMOTE_TIMEOUT_MS;
  const maxResponseBytes = options.maxResponseBytes ?? ANET_INBOX_MAX_RESPONSE_BYTES;

  function call<S extends z.ZodType>(
    method: "GET" | "POST",
    path: string,
    body: unknown,
    schema: S,
    callOptions: CallOptions = {},
  ): Promise<z.output<S>> {
    return new Promise((resolvePromise, rejectPromise) => {
      const signal = callOptions.signal;
      if (signal?.aborted) {
        rejectPromise(signal.reason ?? new Error("aborted"));
        return;
      }
      const payload = body === undefined ? undefined : Buffer.from(JSON.stringify(body), "utf8");
      const requestTimeoutMs = callOptions.timeoutMs ?? timeoutMs;
      let settled = false;
      let deadline: ReturnType<typeof setTimeout> | undefined;
      let onAbort: (() => void) | undefined;
      const settle = (outcome: () => void) => {
        if (settled) return;
        settled = true;
        clearTimeout(deadline);
        if (onAbort) signal?.removeEventListener("abort", onAbort);
        outcome();
      };
      const fail = (error: unknown) => settle(() => rejectPromise(transportErrorOf(error)));
      const req = request({
        socketPath: options.socketPath,
        method,
        path,
        agent: false,
        headers: {
          host: "inbox",
          accept: "application/json",
          connection: "close",
          ...(payload
            ? { "content-type": "application/json", "content-length": payload.length }
            : {}),
        },
      });
      deadline = setTimeout(() => {
        const error = new ANetInboxTransportError(
          "timeout",
          `no reply within ${requestTimeoutMs} ms`,
        );
        fail(error);
        req.destroy(error);
      }, requestTimeoutMs);
      if (signal) {
        // 中止不是传输失败：按调用方给出的原因拒绝，并关闭连接。
        onAbort = () => {
          const reason: unknown = signal.reason ?? new Error("aborted");
          settle(() => rejectPromise(reason));
          req.destroy();
        };
        signal.addEventListener("abort", onAbort, { once: true });
      }
      req.on("error", fail);
      req.on("response", (res) => {
        const chunks: Buffer[] = [];
        let size = 0;
        res.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > maxResponseBytes) {
            const error = new ANetInboxTransportError("bad-response", "reply too large");
            fail(error);
            res.destroy(error);
            return;
          }
          chunks.push(chunk);
        });
        res.on("error", fail);
        res.on("end", () => {
          const status = res.statusCode ?? 0;
          let json: unknown;
          try {
            json = JSON.parse(Buffer.concat(chunks).toString("utf8"));
          } catch {
            json = undefined;
          }
          if (status !== 200) {
            const refusal = wireErrorSchema.safeParse(json);
            settle(() =>
              rejectPromise(
                refusal.success
                  ? new ANetInboxApiError(refusal.data.error, refusal.data.message ?? "", status)
                  : new ANetInboxApiError(`http_${status}`, "", status),
              ),
            );
            return;
          }
          const parsed = schema.safeParse(json);
          if (!parsed.success) {
            fail(new ANetInboxTransportError("bad-response", `unexpected reply to ${path}`));
            return;
          }
          settle(() => resolvePromise(parsed.data as z.output<S>));
        });
      });
      req.end(payload);
    });
  }

  return {
    ...createANetInboxOneApi(call, timeoutMs, remoteTimeoutMs),
    status: () => call("GET", "/v1/status", undefined, wireStatusSchema),
    devices: async () => (await call("GET", "/v1/devices", undefined, wireDevicesSchema)).devices,
    panel: () => call("GET", "/v1/panel", undefined, wirePanelSchema),
    messages: async (query = {}) => {
      const params = new URLSearchParams();
      if (query.thread) params.set("thread", query.thread);
      if (query.after !== undefined) params.set("after", String(Math.trunc(query.after)));
      if (query.limit !== undefined) params.set("limit", String(Math.trunc(query.limit)));
      const search = params.toString();
      const path = search ? `/v1/messages?${search}` : "/v1/messages";
      return (await call("GET", path, undefined, wireMessagesSchema)).messages;
    },
    answer: (body) => call("POST", "/v1/panel/answer", body, wireAckSchema),
    waitPanel: (query, waitOptions = {}) => {
      const waitSeconds = Math.max(0, Math.min(60, Math.trunc(query.waitSeconds)));
      const params = new URLSearchParams({ since: String(Math.trunc(query.since)) });
      if (waitSeconds > 0) params.set("wait", String(waitSeconds));
      return call("GET", `/v1/panel?${params.toString()}`, undefined, wirePanelSchema, {
        timeoutMs: timeoutMs + waitSeconds * 1000,
        ...(waitOptions.signal ? { signal: waitOptions.signal } : {}),
      });
    },
    send: (body) => call("POST", "/v1/panel/send", body, wireSentSchema),
    notify: (body) => call("POST", "/v1/notify", body, wireNotifiedSchema),
    createAsk: (body) => call("POST", "/v1/ask", body, wireAskResultSchema),
    readAsk: (query, options = {}) => {
      const waitSeconds = Math.max(0, Math.trunc(query.waitSeconds ?? 0));
      const params = new URLSearchParams({ id: query.id });
      if (waitSeconds > 0) params.set("wait", String(waitSeconds));
      return call("GET", `/v1/ask?${params.toString()}`, undefined, wireAskResultSchema, {
        timeoutMs: timeoutMs + waitSeconds * 1000,
        ...(options.signal ? { signal: options.signal } : {}),
      });
    },
    cancelAsk: async (body) => {
      await call("POST", "/v1/ask/cancel", body, wireOkSchema);
    },
    tasks: async (query) => {
      const params = new URLSearchParams({ state: query.state });
      if (query.limit !== undefined) params.set("limit", String(Math.trunc(query.limit)));
      return (await call("GET", `/v1/tasks?${params.toString()}`, undefined, wireTasksSchema))
        .tasks;
    },
    task: (id) =>
      call("GET", `/v1/tasks/${encodeURIComponent(id)}`, undefined, wireTaskDetailSchema),
    taskMessage: (id, body) =>
      call("POST", `/v1/tasks/${encodeURIComponent(id)}/message`, body, wireTaskMessageSchema),
    resumeTask: (id, body) =>
      call(
        "POST",
        `/v1/tasks/${encodeURIComponent(id)}/message`,
        { text: body.text, resume: true },
        wireResumeSentSchema,
        // Inbox 至多等新一轮的 UserPromptSubmit 10 秒再应答。
        { timeoutMs: remoteTimeoutMs },
      ),
    cancelTask: async (id) => {
      await call("POST", `/v1/tasks/${encodeURIComponent(id)}/cancel`, {}, wireOkSchema);
    },
    followupTask: (id) =>
      call("POST", `/v1/tasks/${encodeURIComponent(id)}/followup`, {}, wireSentSchema),
    routing: () => call("GET", "/v1/routing", undefined, wireRoutingSchema),
    patchRouting: (patch) => call("POST", "/v1/routing", patch, wireRoutingSchema),
    resetRouting: () => call("POST", "/v1/routing/reset", {}, wireRoutingSchema),
    startAgentTask: (body) => call("POST", "/v1/agent/tasks", body, wireAgentTaskSchema),
    finishAgentTask: async (id, body) => {
      await call("POST", `/v1/agent/tasks/${encodeURIComponent(id)}/finish`, body, wireOkSchema);
    },
    inbound: (query, inboundOptions = {}) => {
      const waitSeconds = Math.max(0, Math.min(600, Math.trunc(query.waitSeconds)));
      const params = new URLSearchParams();
      if (waitSeconds > 0) params.set("wait", String(waitSeconds));
      const search = params.toString();
      return call(
        "GET",
        `/v1/agent/tasks/${encodeURIComponent(query.id)}/inbound${search ? `?${search}` : ""}`,
        undefined,
        wireInboundSchema,
        {
          timeoutMs: timeoutMs + waitSeconds * 1000,
          ...(inboundOptions.signal ? { signal: inboundOptions.signal } : {}),
        },
      );
    },
    turn: async (body) => {
      await call("POST", "/v1/turns", body, wireTurnSchema);
    },
    upstreams: async () =>
      (await call("GET", "/v1/upstreams", undefined, wireUpstreamsSchema)).inboxes,
    joinUpstream: (body) =>
      call("POST", "/v1/upstreams/join", body, wireUpstreamEntrySchema, {
        timeoutMs: remoteTimeoutMs,
      }),
    addUpstream: async (body) => {
      await call("POST", "/v1/upstreams", body, wireOkSchema);
    },
    removeUpstream: async (body) => {
      await call("POST", "/v1/upstreams/remove", body, wireOkSchema);
    },
    helloUpstream: (aid) =>
      call(
        "POST",
        `/v1/upstreams/${encodeURIComponent(aid)}/hello`,
        { contract: ANET_ONE_INBOX_CONTRACT, features: ANET_ONE_INBOX_FEATURES },
        wireHelloSchema,
        { timeoutMs: remoteTimeoutMs },
      ),
    query: (computer, body, schema) =>
      computer === null
        ? call("POST", "/v1/query", body, schema)
        : call("POST", `/v1/upstreams/${encodeURIComponent(computer)}/query`, body, schema, {
            timeoutMs: remoteTimeoutMs,
          }),
    upstreamTasks: async (query) => {
      const params = new URLSearchParams({ state: query.state });
      if (query.limit !== undefined) params.set("limit", String(Math.trunc(query.limit)));
      const base = query.computer
        ? `/v1/upstreams/${encodeURIComponent(query.computer)}/tasks`
        : "/v1/upstreams/tasks";
      return (await call("GET", `${base}?${params.toString()}`, undefined, wireMirrorTasksSchema))
        .tasks;
    },
    refreshUpstreamTasks: async (aid) =>
      (
        await call(
          "POST",
          `/v1/upstreams/${encodeURIComponent(aid)}/tasks/refresh`,
          {},
          wireRefreshedSchema,
          { timeoutMs: remoteTimeoutMs },
        )
      ).tasks,
    upstreamTask: (aid, id, refresh) =>
      call(
        "GET",
        `/v1/upstreams/${encodeURIComponent(aid)}/tasks/${encodeURIComponent(id)}${refresh ? "?refresh=1" : ""}`,
        undefined,
        wireMirrorDetailSchema,
        refresh ? { timeoutMs: remoteTimeoutMs } : {},
      ),
    upstreamTaskMessage: (aid, id, body) =>
      call(
        "POST",
        `/v1/upstreams/${encodeURIComponent(aid)}/tasks/${encodeURIComponent(id)}/message`,
        body,
        wireSentUpstreamSchema,
      ),
    resumeUpstreamTask: (aid, id, body) =>
      call(
        "POST",
        `/v1/upstreams/${encodeURIComponent(aid)}/tasks/${encodeURIComponent(id)}/message`,
        { text: body.text, resume: true },
        wireSentUpstreamSchema,
      ),
    cancelUpstreamTask: (aid, id) =>
      call(
        "POST",
        `/v1/upstreams/${encodeURIComponent(aid)}/tasks/${encodeURIComponent(id)}/cancel`,
        {},
        wireSentUpstreamSchema,
      ),
    submitUpstreamTask: (aid, body) =>
      call("POST", `/v1/upstreams/${encodeURIComponent(aid)}/tasks`, body, wireSentUpstreamSchema),
    grants: async (all) =>
      (await call("GET", all ? "/v1/grants?all=1" : "/v1/grants", undefined, wireGrantsSchema))
        .grants,
    createGrant: (body) => call("POST", "/v1/grants", body, wireGrantSchema),
    revokeGrant: async (body) => {
      await call("POST", "/v1/grants/revoke", body, wireOkSchema);
    },
    // ---- ANet page: pairing, device removal, accept switch (ia-spec 2.8.2, 2.8.3)
    openPair: (body) => call("POST", "/v1/pair", body, wirePairSchema),
    removeDevice: async (body) => {
      await call("POST", "/v1/devices/remove", body, wireOkSchema);
    },
    computerAcceptList: async () =>
      (await call("GET", "/v1/computers", undefined, wireComputerAcceptListSchema)).computers ?? [],
    setComputerAccept: (body) =>
      call("POST", "/v1/computers/accept", body, wireComputerAcceptSchema),
  };
}
