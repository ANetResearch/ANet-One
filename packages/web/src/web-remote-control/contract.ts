import type { WebRemoteControlFailure, WebRemoteControlV2QrParams } from "@anet-one/shared";
import type { WebRemoteControlRelayV2Device } from "@anet-one/shared/web-remote-relay";

export interface WebRemoteControlDeviceGroup {
  deviceMid: string;
  name?: string;
  /** relay meta.platform（darwin / win32 / linux 等），离线时回退到本机记住的平台。 */
  platform?: string;
  onlineConnections: WebRemoteControlRelayV2Device[];
}

/** 本机见过的在线设备展示信息；name / platform 至少一项非空。 */
export interface KnownDevice {
  name?: string;
  platform?: string;
}

export type WebRemoteControlDeviceListView = {
  kind: "devices";
  devices: WebRemoteControlDeviceGroup[];
  loading: boolean;
  error: boolean;
};

export type WebRemoteControlEntryView =
  | WebRemoteControlDeviceListView
  | { kind: "failure"; failure: WebRemoteControlFailure };

/**
 * 中继凭据端口：设备列表与中继 token 请求使用的凭据。
 * 本分发不内置配对方案（自托管中继的配对设计不在范围内），缺省实现返回 null，
 * 入口因此显示「无法配对」且不发出任何中继请求。
 */
export interface WebRemoteControlRelayCredentialPort {
  getCredential(): string | null;
}

export interface WebRemoteControlEntryConnection {
  params: WebRemoteControlV2QrParams & { deviceSid: string };
  signal: AbortSignal;
  getToken(signal: AbortSignal): Promise<string>;
  onPaired(): void;
  onFailure(failure: WebRemoteControlFailure): void;
}

export interface WebRemoteControlEntryOptions {
  // 浏览器 location/history/storage 经现有边界注入。
  credentials: WebRemoteControlRelayCredentialPort;
  getHref(): string;
  replaceHref(href: string): void;
  storage: Pick<Storage, "getItem" | "setItem">;
  locale: "zh-CN" | "en-US";
  devices(credential: string, signal: AbortSignal): Promise<WebRemoteControlRelayV2Device[]>;
  subscribeVisible(listener: () => void): () => void;
  token(credential: string, signal: AbortSignal): Promise<string>;
  connect(connection: WebRemoteControlEntryConnection): void;
  onView(view: WebRemoteControlEntryView): void;
}

export type * from "#src/web-remote-control/contracts/transport.js";
