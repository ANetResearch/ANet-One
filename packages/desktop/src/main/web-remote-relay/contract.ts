import type { AppSettings, WebRemoteControlAppPayload } from "@anet-one/shared";
import type { WebRemoteControlRelayV2Meta } from "@anet-one/shared/web-remote-relay";

export type WebRemoteControlRegisteredDevice = NonNullable<
  AppSettings["webRemoteControlRelayV2Device"]
>;
export interface WebRemoteControlDeviceStorage {
  load(): Promise<WebRemoteControlRegisteredDevice | undefined>;
  save(device: WebRemoteControlRegisteredDevice): Promise<void>;
  clearLegacy(): Promise<void>;
}

/** 在 relay 注册的设备身份：deviceMid 是注册时生成的 relay 范围随机标识，不复用本机其他标识。 */
export interface WebRemoteControlRelayDeviceIdentity {
  deviceSid: string;
  deviceMid: string;
}

export interface WebRemoteControlLogin {
  userId: string;
  jwt: string;
}

export type WebRemoteControlDeviceTransportState =
  | "idle"
  | "connecting"
  | "authenticating"
  | "waiting_terminal"
  | "paired"
  | "kicked"
  | "error";

export interface WebRemoteControlDeviceTransportOptions {
  relayWsUrl: string;
  meta: WebRemoteControlRelayV2Meta;
  getToken(signal: AbortSignal): Promise<string>;
  resolveDevice(
    signal: AbortSignal,
    forceRegistration: boolean,
  ): Promise<WebRemoteControlRelayDeviceIdentity>;
  logger: {
    info: (...args: unknown[]) => void;
    warn: (...args: unknown[]) => void;
    error: (...args: unknown[]) => void;
  };
  onStateChange(state: WebRemoteControlDeviceTransportState): void;
  onPayload(payload: WebRemoteControlAppPayload): void;
  /** schema 不认识的 payload；由上层决定是否回 unsupported-action，transport 不理解业务语义。 */
  onUnrecognizedPayload?(payload: unknown): void;
  onRawTransportPayload?(payload: unknown): boolean;
  onRawTransportFault?(reasonCode: string): void;
  onError(error: Error): void;
  onSendReady?(event: { kind: "same-socket" | "reconnected-socket" }): void;
}
