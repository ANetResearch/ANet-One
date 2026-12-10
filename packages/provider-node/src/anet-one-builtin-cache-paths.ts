import { createHash } from "node:crypto";
import { join } from "node:path";

export function resolveANetOneBuiltinClientPlatform(): string {
  const target = process.platform === "win32" ? "windows" : process.platform;
  const arch =
    process.arch === "arm64" ? "aarch64" : process.arch === "x64" ? "x86_64" : process.arch;
  return `${target}-${arch}`;
}

export interface ANetOneBuiltinCachePathOptions {
  readonly environmentConfigRoot: string;
  readonly platform: string;
  readonly appVersion: string;
  /** 产品配置服务基址；为空表示未配置，落在固定的未配置缓存段。 */
  readonly configServiceUrl: string;
}

export interface ANetOneBuiltinCachePaths {
  readonly activeFilePath: string;
  readonly controlFilePath: string;
}

/** 按平台与 App 版本隔离 Active/LKG；路径本身就是兼容范围。 */
export function resolveANetOneBuiltinCachePaths(
  options: ANetOneBuiltinCachePathOptions,
): ANetOneBuiltinCachePaths {
  const platform = normalizeSegment(options.platform, "platform");
  const appVersion = normalizeSegment(options.appVersion, "appVersion");
  const endpointKey = createANetOneBuiltinEndpointKey(options.configServiceUrl);
  const directory = join(
    options.environmentConfigRoot,
    "runtime",
    "provider",
    platform,
    appVersion,
    endpointKey,
  );
  return {
    activeFilePath: join(directory, "anet-one-builtin.json"),
    controlFilePath: join(directory, "anet-one-builtin-refresh.json"),
  };
}

function endpointDigestKey(normalizedUrl: string): string {
  const digest = createHash("sha256").update(normalizedUrl).digest("hex").slice(0, 32);
  return `endpoint-${digest}`;
}

/**
 * 未配置配置服务时的缓存段。取空串的摘要而不是可读字面量，保持 `endpoint-<32 位十六进制>`
 * 的既有形状；合法地址规范化后必带协议，不会与空串相撞。
 */
export const UNCONFIGURED_ANET_ONE_BUILTIN_ENDPOINT_KEY = endpointDigestKey("");

/** 将配置服务基址规范化后映射为安全、稳定且碰撞风险可忽略的缓存路径段；空值落在未配置段。 */
export function createANetOneBuiltinEndpointKey(configServiceUrl: string): string {
  if (!configServiceUrl.trim()) return UNCONFIGURED_ANET_ONE_BUILTIN_ENDPOINT_KEY;
  return endpointDigestKey(normalizeANetOneBuiltinConfigServiceUrl(configServiceUrl));
}

/** 规范化配置服务基址：保留协议、主机与路径前缀，去掉查询、片段和末尾斜杠。 */
export function normalizeANetOneBuiltinConfigServiceUrl(value: string): string {
  const normalized = value.trim();
  if (!normalized) throw new Error("ANet One Built-in 配置服务地址不能为空");
  const url = new URL(normalized);
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("ANet One Built-in 配置服务地址只支持 HTTP(S)");
  }
  return `${url.origin}${url.pathname.replace(/\/+$/, "")}`;
}

function normalizeSegment(value: string, name: string): string {
  const normalized = value.trim();
  if (!normalized || normalized === "." || normalized === ".." || /[\\/]/u.test(normalized)) {
    throw new Error(`ANet One Built-in ${name} 不是合法路径段`);
  }
  return normalized;
}
