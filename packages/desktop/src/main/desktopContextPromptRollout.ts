import {
  buildConfigServiceUrl,
  ANET_ONE_DESKTOP_CONTEXT_PROMPT_ENABLED_ENV,
} from "@anet-one/shared";
import {
  createSingleFeatureRollout,
  type SingleFeatureRollout,
  type SingleFeatureRolloutLogger,
} from "./singleFeatureRollout.js";

export { ANET_ONE_DESKTOP_CONTEXT_PROMPT_ENABLED_ENV };

export type DesktopContextPromptRolloutLogger = SingleFeatureRolloutLogger;
export const DESKTOP_CONTEXT_PROMPT_REQUEST_TIMEOUT_MS = 3_000;
export const DESKTOP_CONTEXT_PROMPT_CACHE_TTL_MS = 60 * 60 * 1_000;
const DESKTOP_CONTEXT_PROMPT_MAX_RESPONSE_BYTES = 1024 * 1024;

export interface DesktopContextPromptConfig {
  enabled: boolean;
  configVersion?: string;
}

export type DesktopContextPromptRollout = SingleFeatureRollout<DesktopContextPromptConfig>;

export function resolveDesktopContextPromptConfig(
  payload: unknown,
): DesktopContextPromptConfig | null {
  if (typeof payload !== "object" || payload === null) {
    return null;
  }
  const envelope = payload as {
    code?: unknown;
    success?: unknown;
    data?: {
      configs?: {
        desktopContextPrompt?: {
          enabled?: unknown;
          config_version?: unknown;
        } | null;
      } | null;
    } | null;
  };
  if ((envelope.code !== undefined && envelope.code !== 0) || envelope.success === false) {
    return null;
  }
  const config = envelope.data?.configs?.desktopContextPrompt;
  if (config === undefined || config === null) {
    // 服务端成功响应但未下发该单功能配置，语义是未启用；不能继续沿用旧的开启快照。
    return { enabled: false };
  }
  if (typeof config?.enabled !== "boolean") {
    return null;
  }
  const configVersion =
    typeof config.config_version === "string" && config.config_version.trim().length > 0
      ? config.config_version.trim()
      : undefined;
  return {
    enabled: config.enabled,
    ...(configVersion ? { configVersion } : {}),
  };
}

export function createDesktopContextPromptRollout(options: {
  fetchConfig: ((signal: AbortSignal) => Promise<unknown>) | null;
  logger: DesktopContextPromptRolloutLogger;
  timeoutMs?: number;
  cacheTtlMs?: number;
}): DesktopContextPromptRollout {
  return createSingleFeatureRollout<DesktopContextPromptConfig>({
    resolveConfig: resolveDesktopContextPromptConfig,
    defaultValue: { enabled: false },
    logTag: "desktop-context-prompt",
    fetchConfig: options.fetchConfig,
    logger: options.logger,
    timeoutMs: options.timeoutMs,
    cacheTtlMs: options.cacheTtlMs,
  });
}

/**
 * 读取产品配置服务的 /api/v1/client/configs。配置服务未配置时返回 null，灰度沿用默认值、不发请求。
 * 请求不带登录凭据与设备标识，只带版本、平台与界面语言。
 */
export function createElectronDesktopContextPromptConfigFetcher(options: {
  appVersion: string;
  configServiceUrl: string;
  /** 当前界面语言，写入 X-Client-Language。 */
  getClientLanguage: () => string;
}): ((signal: AbortSignal) => Promise<unknown>) | null {
  const baseUrl = buildConfigServiceUrl("/api/v1/client/configs", options.configServiceUrl);
  if (!baseUrl) return null;
  return async (signal) => {
    const { net } = await import("electron");
    signal.throwIfAborted();
    const url = new URL(baseUrl);
    url.searchParams.set("app_version", options.appVersion);
    url.searchParams.set("platform", `${process.platform}-${process.arch}`);

    return await new Promise<unknown>((resolve, reject) => {
      const request = net.request(url.toString());
      // 不复用 Chromium 的 HTTP 缓存，每次向配置服务取最新灰度。
      request.setHeader("Cache-Control", "no-cache");
      request.setHeader("X-Client-Language", options.getClientLanguage() || "unknown");
      let responseBytes = 0;
      let body = "";
      let settled = false;

      function onAbort() {
        request.abort();
        settle(() => reject(new Error("desktop context prompt config aborted")));
      }

      const settle = (callback: () => void) => {
        if (settled) {
          return;
        }
        settled = true;
        signal.removeEventListener("abort", onAbort);
        callback();
      };
      signal.addEventListener("abort", onAbort, { once: true });

      request.on("redirect", () => {
        settle(() => reject(new Error("desktop context prompt config redirect rejected")));
        request.abort();
      });
      request.on("response", (response) => {
        const statusCode = response.statusCode ?? 0;
        if (statusCode < 200 || statusCode >= 300) {
          settle(() => reject(new Error(`desktop context prompt config failed: ${statusCode}`)));
          request.abort();
          return;
        }
        response.on("data", (chunk: Buffer | string) => {
          responseBytes += Buffer.byteLength(chunk);
          if (responseBytes > DESKTOP_CONTEXT_PROMPT_MAX_RESPONSE_BYTES) {
            settle(() => reject(new Error("desktop context prompt config response too large")));
            request.abort();
            return;
          }
          body += chunk.toString();
        });
        response.on("end", () => {
          try {
            const parsed = JSON.parse(body);
            settle(() => resolve(parsed));
          } catch (error) {
            settle(() => reject(error instanceof Error ? error : new Error(String(error))));
          }
        });
        response.on("error", (error) => {
          settle(() => reject(error instanceof Error ? error : new Error(String(error))));
        });
      });
      request.on("error", (error) => {
        settle(() => reject(error instanceof Error ? error : new Error(String(error))));
      });
      request.end();
    });
  };
}
