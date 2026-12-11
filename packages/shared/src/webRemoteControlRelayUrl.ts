const WEB_REMOTE_CONTROL_RELAY_WS_PATH = "/api/v1/remote/ws2";

/**
 * 手机网页连接的中继地址。构建期产品配置的 remoteRelayWsUrl 优先；未配置时中继与页面同源部署，
 * 地址为页面源的 ws/wss 形式加上 /api/v1/remote/ws2。
 */
export function resolveWebRemoteControlRelayWsUrl(options: {
  pageOrigin: string;
  overrideUrl?: string | null | undefined;
}): string {
  const overrideUrl = options.overrideUrl?.trim();
  if (overrideUrl) {
    return overrideUrl;
  }

  const origin = new URL(new URL(options.pageOrigin).origin);
  origin.protocol = origin.protocol === "https:" ? "wss:" : "ws:";
  origin.pathname = WEB_REMOTE_CONTROL_RELAY_WS_PATH;
  return origin.toString();
}
