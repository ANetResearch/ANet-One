import { request } from "node:http";
import type { z } from "zod";
import {
  wireAckSchema,
  wireAskResultSchema,
  wireDevicesSchema,
  wireErrorSchema,
  wireMessagesSchema,
  wireNotifiedSchema,
  wireOkSchema,
  wirePanelSchema,
  wireSentSchema,
  wireStatusSchema,
  type WireAck,
  type WireAskRequest,
  type WireAskResult,
  type WireDevice,
  type WirePanel,
  type WireStatus,
  type WireStoredMessage,
} from "./inboxWire.js";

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
  constructor(code: string, message: string, httpStatus: number) {
    super(message ? `${code}: ${message}` : code);
    this.name = "ANetInboxApiError";
    this.code = code;
    this.httpStatus = httpStatus;
  }
}

export interface ANetInboxClient {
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
  answer(body: { id: string; inbox: string; choice: number; hold: boolean }): Promise<WireAck>;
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
}

/** 单次请求的选项：截止时间与中止信号。 */
interface CallOptions {
  readonly timeoutMs?: number;
  readonly signal?: AbortSignal;
}

export const ANET_INBOX_REQUEST_TIMEOUT_MS = 5_000;
export const ANET_INBOX_MAX_RESPONSE_BYTES = 4 * 1024 * 1024;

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
  maxResponseBytes?: number;
}): ANetInboxClient {
  const timeoutMs = options.timeoutMs ?? ANET_INBOX_REQUEST_TIMEOUT_MS;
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
  };
}
