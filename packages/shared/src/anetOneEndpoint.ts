import type { ANetOneEnv } from "./env.js";

/**
 * 控制面服务端的缺省源。本分发不提供该服务，缺省值使用保留顶级域 `.invalid`（RFC 6761）下的地址：
 * 该域名不会解析到任何主机，未配置时请求不会到达任何外部服务。自建服务时通过 ANET_ONE_BASE_URL、
 * ANET_ONE_ENDPOINT_ORIGIN 或按环境区分的 ANET_ONE_TEST_BASE_URL / ANET_ONE_PRODUCTION_BASE_URL 指定。
 */
export const DEFAULT_ANET_ONE_ENDPOINT_ORIGIN = "https://anet-one.invalid";
export const TEST_ANET_ONE_ENDPOINT_ORIGIN = DEFAULT_ANET_ONE_ENDPOINT_ORIGIN;
export const WEB_REMOTE_CONTROL_V4_MIN_APP_VERSION = "3.4.0";

export interface BuildANetOneEndpointUrlsOptions {
  appVersion?: string;
}

function isWebRemoteControlV4AppVersion(appVersion: string | undefined): boolean {
  if (!appVersion) {
    return false;
  }

  // anetOneEndpoint 会被 Vite 配置在 Node 加载期直接导入，不能依赖源码态 `.js` runtime import。
  // 这里只比较固定的稳定版门槛；高于 3.4.0 的预发布版本仍满足门槛，3.4.0 自身的预发布版本不满足。
  const normalizedVersion = appVersion.trim().replace(/^v/i, "");
  const match = normalizedVersion.match(
    /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([^+]+))?(?:\+(.+))?$/,
  );
  if (!match) {
    return false;
  }

  const prereleaseIdentifiers = match[4]?.split(".");
  const hasValidPrerelease =
    prereleaseIdentifiers === undefined ||
    prereleaseIdentifiers.every(
      (identifier) =>
        /^[0-9A-Za-z-]+$/.test(identifier) &&
        (!/^\d+$/.test(identifier) || /^(0|[1-9]\d*)$/.test(identifier)),
    );
  const buildIdentifiers = match[5]?.split(".");
  const hasValidBuild =
    buildIdentifiers === undefined ||
    buildIdentifiers.every((identifier) => /^[0-9A-Za-z-]+$/.test(identifier));
  if (!hasValidPrerelease || !hasValidBuild) {
    return false;
  }

  const versionParts = [Number(match[1]), Number(match[2]), Number(match[3])];
  const floorParts = WEB_REMOTE_CONTROL_V4_MIN_APP_VERSION.split(".").map(Number);
  for (let index = 0; index < floorParts.length; index += 1) {
    if (versionParts[index]! !== floorParts[index]!) {
      return versionParts[index]! > floorParts[index]!;
    }
  }

  return prereleaseIdentifiers === undefined;
}

export interface ANetOneEndpointUrls {
  origin: string;
  apiBaseUrl: string;
  remoteUrl: string;
  webRemoteCallbackUrl: string;
  webShareCallbackUrl: string;
  relayWsUrl: string;
  anetOnePlanOpenAiBaseUrl: string;
  anetOnePlanAnthropicBaseUrl: string;
  anetOnePlanBillingCurrentUrl: string;
  anetOnePlanBillingBalanceUrl: string;
}

export interface RuntimeANetOneEndpointEnv {
  [key: string]: string | undefined;
  ANET_ONE_ENV?: string;
  ANET_ONE_BASE_URL?: string;
  ANET_ONE_ENDPOINT_ORIGIN?: string;
  ANET_ONE_TEST_BASE_URL?: string;
  ANET_ONE_PRODUCTION_BASE_URL?: string;
}

function readRuntimeEnvValue(
  env: Record<string, string | undefined>,
  key: string,
): string | undefined {
  const value = env[key]?.trim();
  return value ? value : undefined;
}

export function normalizeANetOneEndpointOrigin(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error("ANet One endpoint origin is empty");
  }

  const parsed = new URL(trimmed);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("ANet One endpoint origin must use http or https");
  }
  return parsed.origin;
}

export function resolveANetOneEndpointOrigin(options?: {
  env?: ANetOneEnv;
  envBaseOrigin?: string | null;
  overrideOrigin?: string | null;
}): string {
  const env = options?.env ?? "test";
  const envBaseOrigin = options?.envBaseOrigin?.trim();
  if (env === "production") {
    return envBaseOrigin
      ? normalizeANetOneEndpointOrigin(envBaseOrigin)
      : DEFAULT_ANET_ONE_ENDPOINT_ORIGIN;
  }

  const overrideOrigin = options?.overrideOrigin?.trim();
  if (overrideOrigin) {
    return normalizeANetOneEndpointOrigin(overrideOrigin);
  }

  return envBaseOrigin
    ? normalizeANetOneEndpointOrigin(envBaseOrigin)
    : TEST_ANET_ONE_ENDPOINT_ORIGIN;
}

export function resolveRuntimeANetOneEnv(env: RuntimeANetOneEndpointEnv = {}): ANetOneEnv {
  // 独立 CLI / 服务测试未注入 ANET_ONE_ENV 时默认生产域；桌面测试包会显式下发 ANET_ONE_ENV=test。
  return env.ANET_ONE_ENV?.trim().toLowerCase() === "test" ? "test" : "production";
}

export function resolveRuntimeANetOneEndpointOrigin(
  env: RuntimeANetOneEndpointEnv = {},
  options?: { overrideOrigin?: string | null },
): string {
  const anetOneEnv = resolveRuntimeANetOneEnv(env);
  const scopedBaseOrigin =
    anetOneEnv === "production"
      ? readRuntimeEnvValue(env, "ANET_ONE_PRODUCTION_BASE_URL")
      : readRuntimeEnvValue(env, "ANET_ONE_TEST_BASE_URL");

  return resolveANetOneEndpointOrigin({
    env: anetOneEnv,
    envBaseOrigin:
      readRuntimeEnvValue(env, "ANET_ONE_BASE_URL") ??
      readRuntimeEnvValue(env, "ANET_ONE_ENDPOINT_ORIGIN") ??
      scopedBaseOrigin,
    overrideOrigin: options?.overrideOrigin,
  });
}

export function buildRuntimeANetOneEndpointUrls(
  env: RuntimeANetOneEndpointEnv = {},
): ANetOneEndpointUrls {
  return buildANetOneEndpointUrls(resolveRuntimeANetOneEndpointOrigin(env));
}

export function buildRuntimeANetOneApiUrl(
  env: RuntimeANetOneEndpointEnv = {},
  path: string,
): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${resolveRuntimeANetOneEndpointOrigin(env)}${normalizedPath}`;
}

export function resolveWebRemoteControlRelayWsUrl(options?: {
  endpointOrigin?: string | null | undefined;
  overrideUrl?: string | null | undefined;
}): string {
  const overrideUrl = options?.overrideUrl?.trim();
  if (overrideUrl) {
    return overrideUrl;
  }

  const origin = new URL(
    normalizeANetOneEndpointOrigin(
      options?.endpointOrigin?.trim() || DEFAULT_ANET_ONE_ENDPOINT_ORIGIN,
    ),
  );
  origin.protocol = origin.protocol === "https:" ? "wss:" : "ws:";
  origin.pathname = "/api/v1/remote/ws2";
  return origin.toString();
}

export function buildANetOneEndpointUrls(
  origin: string,
  options: BuildANetOneEndpointUrlsOptions = {},
): ANetOneEndpointUrls {
  const normalizedOrigin = normalizeANetOneEndpointOrigin(origin);
  const parsed = new URL(normalizedOrigin);
  const wsProtocol = parsed.protocol === "https:" ? "wss:" : "ws:";
  const wsOrigin = `${wsProtocol}//${parsed.host}`;
  // 无法解析或低于分界版本时保守使用 v3，避免开发版本和旧客户端进入未兼容的 v4 页面。
  const remoteVersion = isWebRemoteControlV4AppVersion(options.appVersion) ? "v4" : "v3";

  return {
    origin: normalizedOrigin,
    apiBaseUrl: `${normalizedOrigin}/api/v1`,
    remoteUrl: `${normalizedOrigin}/remote/${remoteVersion}`,
    webRemoteCallbackUrl: `${normalizedOrigin}/remote/v4`,
    webShareCallbackUrl: `${normalizedOrigin}/cn/share/callback`,
    relayWsUrl: `${wsOrigin}/api/v1/remote/ws2`,
    anetOnePlanOpenAiBaseUrl: `${normalizedOrigin}/api/v1/anet-one-plan`,
    anetOnePlanAnthropicBaseUrl: `${normalizedOrigin}/api/v1/anet-one-plan/anthropic`,
    anetOnePlanBillingCurrentUrl: `${normalizedOrigin}/api/v1/anet-one-plan/billing/current`,
    anetOnePlanBillingBalanceUrl: `${normalizedOrigin}/api/v1/anet-one-plan/billing/balance`,
  };
}

export function rewriteANetOneEndpointUrl(
  input: string | URL,
  endpointOrigin: string,
): string | URL {
  const originalUrl = typeof input === "string" ? input : input.toString();
  let parsed: URL;
  try {
    parsed = new URL(originalUrl);
  } catch {
    return input;
  }
  const sourceOrigin = DEFAULT_ANET_ONE_ENDPOINT_ORIGIN;
  if (parsed.origin !== sourceOrigin) {
    return input;
  }

  const targetOrigin = normalizeANetOneEndpointOrigin(endpointOrigin);
  if (targetOrigin === sourceOrigin) {
    return input;
  }

  const target = new URL(targetOrigin);
  target.pathname = parsed.pathname;
  target.search = parsed.search;
  target.hash = parsed.hash;
  return target.toString();
}
