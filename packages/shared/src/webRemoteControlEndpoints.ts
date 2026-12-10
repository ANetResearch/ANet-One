import type { ANetOneProductServices } from "./anetOneProduct.js";

/**
 * 远程控制的中继与手机网页地址（产品配置 remoteRelayWsUrl / remoteWebUrl）。
 * 两项都配置时功能可用；任一为空或格式不符时返回 null，桌面端关闭远程控制入口且不发起连接。
 */
export interface WebRemoteControlEndpoints {
  /** 中继 WebSocket 地址（ws/wss），桌面端设备连接使用。 */
  readonly relayWsUrl: string;
  /** 手机网页地址（http/https），二维码以它为基址；设备注册与中继 token 接口位于它的源。 */
  readonly remoteWebUrl: string;
}

function readEndpoint(value: string, protocols: readonly string[]): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    return protocols.includes(new URL(trimmed).protocol) ? trimmed.replace(/\/+$/u, "") : null;
  } catch {
    return null;
  }
}

export function resolveWebRemoteControlEndpoints(
  services: Pick<ANetOneProductServices, "remoteRelayWsUrl" | "remoteWebUrl">,
): WebRemoteControlEndpoints | null {
  const relayWsUrl = readEndpoint(services.remoteRelayWsUrl, ["wss:", "ws:"]);
  const remoteWebUrl = readEndpoint(services.remoteWebUrl, ["https:", "http:"]);
  return relayWsUrl && remoteWebUrl ? { relayWsUrl, remoteWebUrl } : null;
}
