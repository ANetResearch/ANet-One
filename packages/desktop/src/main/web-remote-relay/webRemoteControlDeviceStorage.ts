import { randomUUID } from "node:crypto";
import type { AppSettings } from "@anet-one/shared";

import type {
  WebRemoteControlDeviceStorage,
  WebRemoteControlRegisteredDevice,
  WebRemoteControlRelayDeviceIdentity,
} from "#src/main/web-remote-relay/contract.js";

/**
 * 已保存的注册能否沿用：账号与 relay 地址都一致，且带有注册时生成的 relay 范围标识。
 * 旧记录缺少该标识（当时复用了本机安装标识），返回 null，调用方重新注册。
 */
export function reusableRelayDeviceIdentity(
  stored: WebRemoteControlRegisteredDevice | undefined,
  userId: string,
  endpointOrigin: string,
): WebRemoteControlRelayDeviceIdentity | null {
  if (!stored?.deviceMid || stored.userId !== userId || stored.endpointOrigin !== endpointOrigin)
    return null;
  return { deviceSid: stored.deviceSid, deviceMid: stored.deviceMid };
}

/** relay 设备标识只在注册时随机生成，并随该 relay 注册记录一起保存。 */
export function createRelayDeviceMid(): string {
  return randomUUID();
}

export function createWebRemoteControlDeviceStorage(dependencies: {
  loadSettings(): Promise<AppSettings>;
  patchSettings(patch: Partial<AppSettings>): Promise<void>;
  deleteLegacyCredential(): Promise<void>;
}): WebRemoteControlDeviceStorage {
  let migration: Promise<void> | undefined;
  return {
    load: async () => (await dependencies.loadSettings()).webRemoteControlRelayV2Device,
    save: (device) => dependencies.patchSettings({ webRemoteControlRelayV2Device: device }),
    clearLegacy: () => {
      migration ??= (async () => {
        await dependencies.deleteLegacyCredential();
        await dependencies.patchSettings({ webRemoteControlExternalRelayDevice: undefined });
      })().catch((error) => {
        migration = undefined;
        throw error;
      });
      return migration;
    },
  };
}
