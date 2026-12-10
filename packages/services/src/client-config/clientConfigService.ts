import {
  ANET_ONE_DYNAMIC_WORKFLOW_MODE_ENV,
  DYNAMIC_WORKFLOW_MODE_ON_FETCH_FAILURE,
  applyDynamicWorkflowUserMode,
  buildConfigServiceUrl,
  clientConfigReadOptionsSchema,
  createDynamicWorkflowClientConfig,
  normalizeDynamicWorkflowMode,
  parseClientConfigResponse,
  resolveDynamicWorkflowClientConfig,
  type ApiClient,
  type ClientConfigReadOptions,
  type ClientConfigResponse,
  type ClientConfigSnapshot,
  type DynamicWorkflowClientConfig,
} from "@anet-one/shared";
import { createServiceLogger } from "#src/logger/serviceLogger.js";
import type { IClientConfigService } from "./clientConfig.js";

const REQUEST_TIMEOUT_MS = 15_000;
// 过期快照仍可用时最多等待刷新这么久；接口挂起不能让草稿判定、插件商店等入口一直卡住。
const STALE_READ_WAIT_MS = 3_000;
// 有快照时刷新失败的重试间隔；接口故障期间每个上下文每分钟最多请求一次。
const FAILURE_RETRY_MS = 60_000;

const log = createServiceLogger("client-config");

interface RequestContext {
  /** 产品配置服务基址；为空时不发请求，返回默认快照。 */
  configServiceUrl: string;
  appVersion: string;
  platform: string;
}

/** 缓存的已裁剪配置：公开快照与只在 Host 内折叠的字段。 */
type CachedClientConfig = Omit<ClientConfigResponse, "refreshIntervalMs">;

interface CacheEntry {
  config?: CachedClientConfig;
  /** 快照在此之前视为最新；时长取响应下发的刷新间隔。 */
  freshUntil: number;
  /** 有快照时刷新失败，在此之前直接返回旧快照，不再发请求。 */
  retryAfter: number;
  pending?: Promise<CachedClientConfig>;
  /** 只在进入失败状态时记 warn，持续失败不刷屏。 */
  failing: boolean;
}

/** 配置服务未配置时的快照：与服务端未下发任何配置项时相同。 */
function createDefaultClientConfigSnapshot(): ClientConfigSnapshot {
  return parseClientConfigResponse({ code: 0, data: null }).snapshot;
}

/** 只返回已裁剪的配置；不同配置服务地址不共用快照或在飞请求。请求不带登录凭据。 */
export function createClientConfigService(dependencies: {
  apiClient: ApiClient;
  resolveRequestContext: () => RequestContext | Promise<RequestContext>;
  /**
   * 用户在设置里选的动态工作流模式（launch.md「The user's choice」）。只有拥有设置权威的装配
   * （desktop 本地 Host、web/standalone server）注入；缺省时快照只含服务端的「提供」。
   */
  resolveDynamicWorkflowUserMode?: () => Promise<unknown>;
}): IClientConfigService {
  const entries = new Map<string, CacheEntry>();

  async function fetchResponse(url: URL): Promise<ClientConfigResponse> {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timedOut = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(new Error("Public client config request timed out"));
      }, REQUEST_TIMEOUT_MS);
      timer.unref?.();
    });
    try {
      return await Promise.race([
        (async () => {
          const response = await dependencies.apiClient.request(url, {
            method: "GET",
            credentials: "omit",
            redirect: "error",
            signal: controller.signal,
          });
          if (!response.ok) throw new Error(`Public client config HTTP ${response.status}`);
          // 重定向后的响应不属于本次请求地址，不能缓存到该地址名下。
          if (response.url && response.url !== url.toString()) {
            throw new Error("Public client config request context changed");
          }
          return parseClientConfigResponse(await response.json());
        })(),
        timedOut,
      ]);
    } finally {
      if (timer !== undefined) clearTimeout(timer);
    }
  }

  function refresh(entry: CacheEntry, url: URL): Promise<CachedClientConfig> {
    const pending = fetchResponse(url)
      .then(
        ({ refreshIntervalMs, ...config }) => {
          entry.config = config;
          entry.freshUntil = Date.now() + refreshIntervalMs;
          entry.retryAfter = 0;
          if (entry.failing) {
            entry.failing = false;
            log.info(undefined, "公开客户端配置刷新已恢复", { refreshIntervalMs });
          }
          return config;
        },
        (error: unknown) => {
          if (entry.config) entry.retryAfter = Date.now() + FAILURE_RETRY_MS;
          const detail = {
            error: error instanceof Error ? error.message : String(error),
            hasSnapshot: Boolean(entry.config),
          };
          if (entry.failing) log.debug(undefined, "公开客户端配置刷新仍失败", detail);
          else {
            entry.failing = true;
            log.warn(undefined, "公开客户端配置刷新失败，有快照时沿用旧快照", detail);
          }
          throw error;
        },
      )
      .finally(() => {
        if (entry.pending === pending) entry.pending = undefined;
      });
    entry.pending = pending;
    return pending;
  }

  /** 配置服务未配置时返回 null，不发请求。 */
  async function read(options: ClientConfigReadOptions): Promise<CachedClientConfig | null> {
    const { forceRefresh } = clientConfigReadOptionsSchema.parse(options);
    const context = await dependencies.resolveRequestContext();
    const url = buildConfigServiceUrl("/api/v1/client/configs", context.configServiceUrl);
    if (!url) return null;
    url.searchParams.set("app_version", context.appVersion);
    url.searchParams.set("platform", context.platform);
    const key = url.toString();
    const now = Date.now();
    // 清理其他上下文的过期项，避免旧快照长期驻留。
    // 当前上下文的旧快照保留作失败兜底；在飞项保留，避免同身份并发读取重复请求。
    for (const [cacheKey, cached] of entries) {
      if (cacheKey !== key && !cached.pending && cached.freshUntil <= now) entries.delete(cacheKey);
    }
    const entry = entries.get(key) ?? { freshUntil: 0, retryAfter: 0, failing: false };
    entries.set(key, entry);
    const stale = entry.config;
    if (!forceRefresh && stale && (entry.freshUntil > now || entry.retryAfter > now)) {
      return stale;
    }
    const request = entry.pending ?? refresh(entry, url);
    if (forceRefresh || !stale) return request;
    // Bug 原因：旧实现过期即删除快照，接口一挂所有读取都拒绝，业务只能退回默认值。
    // 过期快照只等待刷新片刻；超时或失败返回旧快照，请求在后台继续并写回所属上下文。
    const refreshed = await settleWithin(request, STALE_READ_WAIT_MS);
    return refreshed ?? entry.config ?? stale;
  }

  /**
   * 动态工作流的「提供」。三条边界：
   *   1. 本地覆盖（ANET_ONE_DYNAMIC_WORKFLOW_MODE）在任何网络动作之前裁决，命中即返回；
   *   2. 配置服务未配置或读取失败时按需加载提供，入口保留；异常不抛给调用方——
   *      调用方在 session create/client 就绪路径上，配置读取失败不能阻断普通聊天；
   *   3. 读取成功但未下发该 key 视为关闭，规则在 shared 的 resolveDynamicWorkflowClientConfig。
   */
  async function readDynamicWorkflowOffer(
    options: ClientConfigReadOptions,
  ): Promise<DynamicWorkflowClientConfig> {
    if (normalizeDynamicWorkflowMode(process.env[ANET_ONE_DYNAMIC_WORKFLOW_MODE_ENV])) {
      return resolveDynamicWorkflowClientConfig({ remote: undefined, env: process.env });
    }
    // 读取失败已由 refresh 记录日志，这里只决定兜底的提供。
    const config = await read(options).catch(() => null);
    if (!config) {
      return createDynamicWorkflowClientConfig(DYNAMIC_WORKFLOW_MODE_ON_FETCH_FAILURE, "default");
    }
    return resolveDynamicWorkflowClientConfig({
      remote: { mode: config.dynamicWorkflowMode },
      env: process.env,
    });
  }

  return {
    async getSnapshot(options = {}) {
      const config = await read(options);
      return structuredClone(config?.snapshot ?? createDefaultClientConfigSnapshot());
    },
    async getDynamicWorkflowClientConfig(options = {}) {
      const offer = await readDynamicWorkflowOffer(options);
      const resolveUserMode = dependencies.resolveDynamicWorkflowUserMode;
      return resolveUserMode ? applyDynamicWorkflowUserMode(offer, await resolveUserMode()) : offer;
    },
  };
}

/** 在时限内取得结果；超时或失败返回 null，不取消原请求。 */
function settleWithin<T>(promise: Promise<T>, timeoutMs: number): Promise<T | null> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), timeoutMs);
    timer.unref?.();
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      () => {
        clearTimeout(timer);
        resolve(null);
      },
    );
  });
}
