import { request } from "node:http";
import type { z } from "zod";
import {
  CORE_ROUTES,
  wireAnySchema,
  wireCardStateSchema,
  wireCoreSchema,
  wireCreatedOfferSchema,
  wireDevicesSchema,
  wireEngineExtrasSchema,
  wireEnginesSchema,
  wireErrorSchema,
  wireLoginItemSchema,
  wireNodeDetailsSchema,
  wireNodeInfoSchema,
  wireNodeSetupSchema,
  wireOneServiceSchema,
  wirePermissionsSchema,
  wireChangesSchema,
  type WireChanges,
  wireProviderSettingsSchema,
  wireProviderTestSchema,
  wireRecallSchema,
  wireServiceUsageSchema,
  wireServicesSchema,
  wireSettingsSchema,
  wireStatusSchema,
  wireStorageSchema,
  wireTrySchema,
  wireUsageReportSchema,
  type WireCardState,
  type WireCore,
  type WireCreatedOffer,
  type WireDevices,
  type WireEngineExtras,
  type WireEngines,
  type WireNodeDetails,
  type WireNodeInfo,
  type WireNodeSetup,
  type WirePermissions,
  type WireProviderSettings,
  type WireProviderTest,
  type WireRecall,
  type WireService,
  type WireServiceUsage,
  type WireSettings,
  type WireStatus,
  type WireStorage,
  type WireTry,
  type WireUsageReport,
} from "./coreWire.js";

/** 传输失败：套接字不存在、连接失败、超时或应答无法解析。 */
export type ANetLocalTransportReason =
  | "socket-missing"
  | "connection-failed"
  | "timeout"
  | "bad-response";

export class ANetLocalTransportError extends Error {
  readonly reason: ANetLocalTransportReason;
  constructor(reason: ANetLocalTransportReason, message: string) {
    super(message);
    this.name = "ANetLocalTransportError";
    this.reason = reason;
  }
}

/** 核心的拒绝：HTTP 状态非 200，带核心的错误码（not_found、bad_scope、rate_limited 等）。 */
export class ANetLocalApiError extends Error {
  readonly code: string;
  readonly detail: string | null;
  readonly httpStatus: number;
  /** 429 rate_limited：可再次调用前须等待的秒数。 */
  readonly retryAfter: number | null;
  constructor(
    code: string,
    detail: string | null,
    httpStatus: number,
    retryAfter: number | null = null,
  ) {
    super(detail ? `${code}: ${detail}` : code);
    this.name = "ANetLocalApiError";
    this.code = code;
    this.detail = detail;
    this.httpStatus = httpStatus;
    this.retryAfter = retryAfter;
  }
}

export interface ANetLocalClient {
  /** GET /api/core（1.0）；较早的核心没有该路由，返回 null。 */
  core(): Promise<WireCore | null>;
  /** GET /api/settings */
  settings(): Promise<WireSettings>;
  /** POST /api/settings */
  updateSettings(body: Record<string, unknown>): Promise<WireSettings>;
  /** GET /api/services */
  services(): Promise<WireService[]>;
  /** GET /api/services/{key}（1.0） */
  service(key: string): Promise<WireService>;
  /** POST /api/services/{key}；返回修改后的服务列表。 */
  updateService(key: string, body: Record<string, unknown>): Promise<WireService[]>;
  /** POST /api/services/{key}/grants（1.0）；返回修改后的服务。 */
  putGrant(key: string, body: Record<string, unknown>): Promise<WireService>;
  /** POST /api/services/{key}/grants/{aid}/revoke（1.0）；返回修改后的服务。 */
  revokeGrant(key: string, aid: string): Promise<WireService>;
  /** GET /api/services/{key}/usage?hours=（1.0） */
  serviceUsage(key: string, hours: number): Promise<WireServiceUsage>;
  /** GET /api/engines */
  engines(): Promise<WireEngines>;
  /** POST /api/engines/mlx/{action}；返回 engines。 */
  localModel(
    action: "install" | "select" | "start" | "stop",
    body: Record<string, unknown>,
  ): Promise<WireEngines>;
  /** GET /api/providers（密钥不在应答中）。 */
  providers(): Promise<WireProviderSettings>;
  /**
   * POST /api/providers/{id}；正文可能含密钥，只发送，不记录。返回服务商的当前设置。
   */
  updateProvider(id: string, body: Record<string, unknown>): Promise<WireProviderSettings>;
  /** POST /api/providers/{id}/test */
  testProvider(id: string): Promise<WireProviderTest>;
  /** GET /api/engines 中大模型之外的部分。 */
  engineExtras(): Promise<WireEngineExtras>;
  /** POST /api/engines/{id}/{action}；返回 engines。 */
  engineAction(id: string, action: string): Promise<WireEngineExtras>;
  /** GET /api/cards（与 /api/devices 相同）：设备、配对窗口与配对码。 */
  devices(): Promise<WireDevices>;
  /** 修改设备或配对（POST 配对与设备路由）；应答同 GET，读回由调用方另行进行。 */
  devicePost(path: string, body: Record<string, unknown>): Promise<void>;
  /** POST /api/devices/pair-offer */
  createPairOffer(body: Record<string, unknown>): Promise<WireCreatedOffer>;
  /** GET /api/cards/{id}/state */
  cardState(id: string): Promise<WireCardState>;
  /** POST /api/cards/{id}/state */
  updateCardState(id: string, body: Record<string, unknown>): Promise<WireCardState>;
  /** GET /api/storage */
  storage(): Promise<WireStorage>;
  /** POST /api/storage/memory 与删除路由；返回 storage。 */
  storagePost(path: string, body: Record<string, unknown>): Promise<WireStorage>;
  /** POST /api/storage/recall */
  recall(query: string): Promise<WireRecall>;
  /** GET /api/status */
  status(): Promise<WireStatus>;
  /** GET /api/node 的全部字段。 */
  nodeDetails(): Promise<WireNodeDetails>;
  /** POST /api/node/{start|stop|restart|sync}；返回 node。 */
  nodeAction(action: "start" | "stop" | "restart" | "sync"): Promise<WireNodeDetails>;
  /** GET /api/usage?hours= */
  usage(hours: number): Promise<WireUsageReport>;
  /** 0.3.0：GET /api/permissions；较早的核心没有该路由，返回 null。 */
  permissions(): Promise<WirePermissions | null>;
  /**
   * 0.3.0：GET /api/changes 的长轮询。since 为 null 时立即应答当前计数；否则计数大于 since 即应答，
   * 至多等待 waitSeconds 秒。较早的核心没有该路由，返回 null。
   */
  changes(since: number | null, waitSeconds: number): Promise<WireChanges | null>;
  /** POST /api/app/quit：核心释放端口、套接字与锁之后退出。 */
  quit(): Promise<void>;
  /**
   * 登录项：0.3.0 的 GET /api/app/login-item，较早的核心取 GET /api/settings 的 launchAtLogin；
   * 都没有（后台核心或无界面运行）时为 null。
   */
  loginItem(): Promise<boolean | null>;
  /** 修改登录项：POST /api/app/login-item `{enabled}`，较早的核心为 POST /api/settings `{launchAtLogin}`。 */
  setLoginItem(enabled: boolean): Promise<boolean | null>;
  /** GET /api/node */
  node(): Promise<WireNodeInfo>;
  /** POST /api/node/setup（1.0） */
  nodeSetup(body: Record<string, unknown>): Promise<WireNodeSetup>;
  /** POST /api/try */
  tryCapability(body: Record<string, unknown>): Promise<WireTry>;
}

/** 读取的截止时间。节点状态由核心调用 anet 命令读取，最长 15 秒，单独放宽。 */
export const ANET_LOCAL_REQUEST_TIMEOUT_MS = 10_000;
export const ANET_LOCAL_NODE_TIMEOUT_MS = 25_000;
/**
 * 节点初始化依次运行 anet up（每次至多 60 秒）与 hub-register（至多 120 秒），最坏时 anet up 运行三次；
 * 试用可能要先载入本机大模型（核心最多等 120 秒）。
 */
export const ANET_LOCAL_SETUP_TIMEOUT_MS = 360_000;
export const ANET_LOCAL_TRY_TIMEOUT_MS = 150_000;
/** 节点的启动、停止与重启：核心运行 anet stop 与 anet up（各至多 60 秒）。 */
export const ANET_LOCAL_NODE_ACTION_TIMEOUT_MS = 150_000;
export const ANET_LOCAL_MAX_RESPONSE_BYTES = 4 * 1024 * 1024;

const SOCKET_MISSING_CODES = new Set(["ENOENT", "ENOTDIR"]);

function transportErrorOf(error: unknown): ANetLocalTransportError {
  if (error instanceof ANetLocalTransportError) return error;
  const code = (error as NodeJS.ErrnoException | undefined)?.code;
  if (code && SOCKET_MISSING_CODES.has(code)) {
    return new ANetLocalTransportError("socket-missing", code);
  }
  const message = error instanceof Error ? error.message : String(error);
  return new ANetLocalTransportError("connection-failed", code ?? message);
}

/**
 * 本机核心接口的客户端：HTTP/1.1 与 JSON，经 Unix 套接字。每次请求单独建立连接、
 * 用后关闭；整次请求有截止时间，应答有大小上限；应答经 coreWire 校验后返回。
 */
export function createANetLocalClient(options: {
  socketPath: string;
  timeoutMs?: number;
  nodeTimeoutMs?: number;
  longTimeoutMs?: number;
  maxResponseBytes?: number;
}): ANetLocalClient {
  const timeoutMs = options.timeoutMs ?? ANET_LOCAL_REQUEST_TIMEOUT_MS;
  const nodeTimeoutMs = options.nodeTimeoutMs ?? ANET_LOCAL_NODE_TIMEOUT_MS;
  const maxResponseBytes = options.maxResponseBytes ?? ANET_LOCAL_MAX_RESPONSE_BYTES;

  function call<S extends z.ZodType>(
    method: "GET" | "POST",
    path: string,
    body: unknown,
    schema: S,
    deadlineMs: number = timeoutMs,
  ): Promise<z.output<S>> {
    return new Promise((resolvePromise, rejectPromise) => {
      const payload = body === undefined ? undefined : Buffer.from(JSON.stringify(body), "utf8");
      let settled = false;
      let deadline: ReturnType<typeof setTimeout> | undefined;
      const settle = (outcome: () => void) => {
        if (settled) return;
        settled = true;
        clearTimeout(deadline);
        outcome();
      };
      const fail = (error: unknown) => settle(() => rejectPromise(transportErrorOf(error)));
      const req = request({
        socketPath: options.socketPath,
        method,
        path,
        agent: false,
        headers: {
          host: "anet-local",
          accept: "application/json",
          connection: "close",
          ...(payload
            ? { "content-type": "application/json", "content-length": payload.length }
            : {}),
        },
      });
      deadline = setTimeout(() => {
        const error = new ANetLocalTransportError("timeout", `no reply within ${deadlineMs} ms`);
        fail(error);
        req.destroy(error);
      }, deadlineMs);
      req.on("error", fail);
      req.on("response", (res) => {
        const chunks: Buffer[] = [];
        let size = 0;
        res.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > maxResponseBytes) {
            const error = new ANetLocalTransportError("bad-response", "reply too large");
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
                  ? new ANetLocalApiError(
                      refusal.data.error,
                      refusal.data.detail || null,
                      status,
                      refusal.data.retry_after ?? null,
                    )
                  : new ANetLocalApiError(`http_${status}`, null, status),
              ),
            );
            return;
          }
          const parsed = schema.safeParse(json);
          if (!parsed.success) {
            fail(new ANetLocalTransportError("bad-response", `unexpected reply to ${path}`));
            return;
          }
          settle(() => resolvePromise(parsed.data as z.output<S>));
        });
      });
      req.end(payload);
    });
  }

  const client: ANetLocalClient = {
    core: async () => {
      try {
        return await call("GET", CORE_ROUTES.core, undefined, wireCoreSchema);
      } catch (error) {
        // 较早的核心：未知路由回答 404 not_found。
        if (error instanceof ANetLocalApiError && error.httpStatus === 404) return null;
        throw error;
      }
    },
    settings: () => call("GET", CORE_ROUTES.settings, undefined, wireSettingsSchema),
    updateSettings: (body) => call("POST", CORE_ROUTES.settings, body, wireSettingsSchema),
    services: async () =>
      (await call("GET", CORE_ROUTES.services, undefined, wireServicesSchema)).services,
    service: async (key) =>
      (await call("GET", CORE_ROUTES.service(key), undefined, wireOneServiceSchema)).service,
    updateService: async (key, body) =>
      (await call("POST", CORE_ROUTES.service(key), body, wireServicesSchema)).services,
    putGrant: async (key, body) =>
      (await call("POST", CORE_ROUTES.grants(key), body, wireOneServiceSchema)).service,
    revokeGrant: async (key, aid) =>
      (await call("POST", CORE_ROUTES.revokeGrant(key, aid), {}, wireOneServiceSchema)).service,
    serviceUsage: (key, hours) =>
      call("GET", CORE_ROUTES.serviceUsage(key, hours), undefined, wireServiceUsageSchema),
    engines: () => call("GET", CORE_ROUTES.engines, undefined, wireEnginesSchema),
    localModel: (action, body) =>
      call("POST", CORE_ROUTES.localModel(action), body, wireEnginesSchema),
    providers: () => call("GET", CORE_ROUTES.providers, undefined, wireProviderSettingsSchema),
    updateProvider: (id, body) =>
      call("POST", CORE_ROUTES.provider(id), body, wireProviderSettingsSchema),
    testProvider: (id) =>
      call(
        "POST",
        CORE_ROUTES.providerTest(id),
        {},
        wireProviderTestSchema,
        options.longTimeoutMs ?? ANET_LOCAL_TRY_TIMEOUT_MS,
      ),
    engineExtras: () => call("GET", CORE_ROUTES.engines, undefined, wireEngineExtrasSchema),
    engineAction: (id, action) =>
      call(
        "POST",
        CORE_ROUTES.engineAction(id, action),
        {},
        wireEngineExtrasSchema,
        // 安装语音识别资源与载入模型可能较慢。
        options.longTimeoutMs ?? ANET_LOCAL_TRY_TIMEOUT_MS,
      ),
    devices: () => call("GET", CORE_ROUTES.devices, undefined, wireDevicesSchema),
    devicePost: async (path, body) => {
      await call("POST", path, body, wireAnySchema);
    },
    createPairOffer: (body) => call("POST", CORE_ROUTES.pairOffer, body, wireCreatedOfferSchema),
    cardState: (id) => call("GET", CORE_ROUTES.cardState(id), undefined, wireCardStateSchema),
    updateCardState: (id, body) =>
      call("POST", CORE_ROUTES.cardState(id), body, wireCardStateSchema),
    storage: () => call("GET", CORE_ROUTES.storage, undefined, wireStorageSchema),
    storagePost: (path, body) => call("POST", path, body, wireStorageSchema),
    recall: (query) => call("POST", CORE_ROUTES.recall, { query }, wireRecallSchema),
    status: () => call("GET", CORE_ROUTES.status, undefined, wireStatusSchema, nodeTimeoutMs),
    nodeDetails: () =>
      call("GET", CORE_ROUTES.node, undefined, wireNodeDetailsSchema, nodeTimeoutMs),
    nodeAction: (action) =>
      call(
        "POST",
        CORE_ROUTES.nodeAction(action),
        {},
        wireNodeDetailsSchema,
        // anet up 至多 60 秒，restart 为 stop 加 up。
        options.longTimeoutMs ?? ANET_LOCAL_NODE_ACTION_TIMEOUT_MS,
      ),
    usage: (hours) => call("GET", CORE_ROUTES.usage(hours), undefined, wireUsageReportSchema),
    permissions: async () => {
      try {
        return await call("GET", CORE_ROUTES.permissions, undefined, wirePermissionsSchema);
      } catch (error) {
        if (error instanceof ANetLocalApiError && error.httpStatus === 404) return null;
        throw error;
      }
    },
    changes: async (since, waitSeconds) => {
      try {
        return await call(
          "GET",
          CORE_ROUTES.changes(since, waitSeconds),
          undefined,
          wireChangesSchema,
          // 长轮询：核心至多等待 waitSeconds 秒再应答。
          (since === null ? 0 : waitSeconds * 1_000) + timeoutMs,
        );
      } catch (error) {
        if (error instanceof ANetLocalApiError && error.httpStatus === 404) return null;
        throw error;
      }
    },
    quit: async () => {
      await call("POST", CORE_ROUTES.quit, {}, wireAnySchema);
    },
    loginItem: async () => {
      try {
        return (await call("GET", CORE_ROUTES.loginItem, undefined, wireLoginItemSchema)).enabled;
      } catch (error) {
        if (!(error instanceof ANetLocalApiError && error.httpStatus === 404)) throw error;
      }
      return (
        (await call("GET", CORE_ROUTES.settings, undefined, wireSettingsSchema)).launchAtLogin ??
        null
      );
    },
    setLoginItem: async (enabled) => {
      try {
        // 0.2.x 的应答形状不一，只看状态码，随后读回。
        await call("POST", CORE_ROUTES.loginItem, { enabled }, wireAnySchema);
      } catch (error) {
        if (!(error instanceof ANetLocalApiError && error.httpStatus === 404)) throw error;
        await call("POST", CORE_ROUTES.settings, { launchAtLogin: enabled }, wireSettingsSchema);
      }
      return client.loginItem();
    },
    node: () => call("GET", CORE_ROUTES.node, undefined, wireNodeInfoSchema, nodeTimeoutMs),
    nodeSetup: (body) =>
      call(
        "POST",
        CORE_ROUTES.nodeSetup,
        body,
        wireNodeSetupSchema,
        options.longTimeoutMs ?? ANET_LOCAL_SETUP_TIMEOUT_MS,
      ),
    tryCapability: (body) =>
      call(
        "POST",
        CORE_ROUTES.tryCapability,
        body,
        wireTrySchema,
        options.longTimeoutMs ?? ANET_LOCAL_TRY_TIMEOUT_MS,
      ),
  };
  return client;
}
