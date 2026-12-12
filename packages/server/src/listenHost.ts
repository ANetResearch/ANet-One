/**
 * 监听地址：未指定时只监听本机回环地址，不再交给 Node 的默认值（所有网络接口）。
 * 显式指定非回环地址且未配置令牌时，返回提示文本，由调用方写到标准错误。
 */
export const DEFAULT_LISTEN_HOST = "127.0.0.1";

const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "::1", "[::1]"]);

export function isLoopbackHost(host: string): boolean {
  const normalized = host.trim().toLowerCase();
  return LOOPBACK_HOSTS.has(normalized) || /^127(\.\d{1,3}){3}$/.test(normalized);
}

export interface ListenHostResolution {
  readonly host: string;
  readonly warning?: string;
}

export function resolveListenHost(
  host: string | undefined,
  authToken: string | undefined,
): ListenHostResolution {
  const requested = host?.trim();
  if (!requested) return { host: DEFAULT_LISTEN_HOST };
  if (isLoopbackHost(requested) || authToken?.trim()) return { host: requested };
  return {
    host: requested,
    warning:
      `[anet-one-server:http] listening on ${requested} without an access token: ` +
      "any computer that can reach this address can use this server. " +
      "Set ANET_ONE_SERVER_AUTH_TOKEN, or unset ANET_ONE_SERVER_HOST and HOST to listen on this computer only.",
  };
}
