import type {
  ANetLocalCardSettingsValues,
  ANetLocalDevice,
  ANetLocalDevices,
  ANetLocalPairOfferItem,
} from "@/anet-services/contract.js";
import type { ANetStatusShape } from "@/anet-services/domain/inference.js";

/**
 * 「设备」分区的纯逻辑（specs/anet-local-core-link.md「Devices section」）：设备行、配对窗口与手机配对码的
 * 剩余时间、二维码的安全显示、名称与卡片设置的校验。
 */

/** 卡片配对窗口开放的秒数（核心接受 30–600）。 */
export const ANET_LOCAL_PAIRING_WINDOW_SECONDS = 180;
/** 手机配对码的有效秒数（核心接受 60–600）。 */
export const ANET_LOCAL_OFFER_SECONDS = 300;
/** 这台 Mac 上的设备名称：1–40 个字符。 */
export const ANET_LOCAL_DEVICE_NAME_MAX = 40;
/** 卡片显示的名称：至多 16 个字符。 */
export const ANET_LOCAL_CARD_NAME_MAX = 16;

export type ANetLocalDeviceKindView = "card" | "phone" | "other";

export interface ANetLocalDeviceRow {
  readonly id: string;
  readonly kind: ANetLocalDeviceKindView;
  readonly name: string;
  /** 卡片自己显示的名称，与这台 Mac 上的名称不同时给出。 */
  readonly displayName: string | null;
  readonly shape: ANetStatusShape;
  /** anetServices.devices.state.* */
  readonly stateId: string;
  readonly lastSeen: number | null;
  readonly address: string;
  readonly calls24h: number;
  /** 卡片有设置（名称、熄屏、音量等）；手机没有。 */
  readonly hasSettings: boolean;
  readonly pendingSync: boolean;
}

export function deviceRowOf(device: ANetLocalDevice): ANetLocalDeviceRow {
  const kind: ANetLocalDeviceKindView =
    device.kind === "card" ? "card" : device.kind === "phone" ? "phone" : "other";
  const never = device.lastSeen === null;
  return {
    id: device.id,
    kind,
    name: device.name || device.id,
    displayName:
      device.displayName && device.displayName !== device.name ? device.displayName : null,
    shape: device.online ? "solid" : never ? "hollow" : "secondary",
    stateId: device.online
      ? "anetServices.devices.state.online"
      : never
        ? "anetServices.devices.state.never"
        : "anetServices.devices.state.offline",
    lastSeen: device.lastSeen,
    address: device.address,
    calls24h: device.calls24h,
    hasSettings: kind === "card",
    pendingSync: device.pendingSync,
  };
}

/** 卡片在前，手机其次，其余在后；同类按名称。 */
export function deviceRowsOf(devices: ANetLocalDevices): readonly ANetLocalDeviceRow[] {
  const order: Record<ANetLocalDeviceKindView, number> = { card: 0, phone: 1, other: 2 };
  return devices.devices
    .map(deviceRowOf)
    .sort((a, b) => order[a.kind] - order[b.kind] || a.name.localeCompare(b.name));
}

/** 剩余秒数（不小于 0）；没有截止时间为 null。 */
export function secondsLeft(until: number | null, nowSeconds: number): number | null {
  if (until === null) return null;
  return Math.max(0, Math.floor(until - nowSeconds));
}

/** 「2:05」形式的倒计时。 */
export function countdownText(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

/** 配对码当前的状态：核心仍记为 open 但已过期的，按过期显示。 */
export function offerStateOf(
  offer: Pick<ANetLocalPairOfferItem, "state" | "expiresAt">,
  nowSeconds: number,
): ANetLocalPairOfferItem["state"] {
  if (offer.state === "open" && offer.expiresAt !== null && offer.expiresAt <= nowSeconds) {
    return "expired";
  }
  return offer.state;
}

const QR_MAX_BYTES = 256 * 1024;
const QR_ELEMENTS = new Set(["svg", "rect", "path", "g", "title", "desc"]);

/**
 * 二维码的图片来源：只接受纯图形的 SVG（Host 已检查一次，这里再检查一次），作为 data: 图片交给
 * <img> 显示——图片中的 SVG 不执行脚本、不加载外部资源，也从不作为标记插入页面。不合格时为 null。
 */
export function qrImageSourceOf(svg: string): string | null {
  const text = svg.trim();
  if (text.length === 0 || new TextEncoder().encode(text).length > QR_MAX_BYTES) return null;
  if (!/^<svg[\s>]/.test(text) || !text.endsWith("</svg>")) return null;
  if (/<[!?]|\son[a-z]+\s*=|href|javascript:|url\s*\(|style\s*=|&/i.test(text)) return null;
  for (const match of text.matchAll(/<\/?\s*([^\s/>]+)/g)) {
    if (!QR_ELEMENTS.has(match[1] ?? "")) return null;
  }
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`;
}

function isControl(code: number): boolean {
  return code < 0x20 || code === 0x7f;
}

/** 名称的校验（这台 Mac 上的设备名称，或卡片显示的名称）。 */
export function nameError(name: string, max: number): "empty" | "tooLong" | "control" | null {
  const trimmed = name.trim();
  if (trimmed.length === 0) return "empty";
  if ([...trimmed].length > max) return "tooLong";
  if ([...trimmed].some((char) => isControl(char.codePointAt(0) ?? 0))) return "control";
  return null;
}

/** 卡片设置的可选值（与核心的校验一致）。 */
export const CARD_READOUT_CHOICES = ["always", "screen_off", "never"] as const;
export const CARD_NETWORK_CHOICES = ["ask", "allow", "deny"] as const;
export const CARD_SCREEN_OFF_CHOICES = [0, 15, 30, 60, 120, 300, 600] as const;
export const CARD_AUTO_LOCK_CHOICES = [0, 60, 300, 900, 3600] as const;
export const CARD_VOLUME_MIN = 1;
export const CARD_VOLUME_MAX = 10;

/** 只发送改动的设置项。 */
export function cardSettingsChangeOf(
  before: ANetLocalCardSettingsValues,
  draft: ANetLocalCardSettingsValues,
): Partial<ANetLocalCardSettingsValues> {
  const change: Partial<Record<keyof ANetLocalCardSettingsValues, unknown>> = {};
  for (const key of Object.keys(draft) as (keyof ANetLocalCardSettingsValues)[]) {
    if (draft[key] !== before[key]) change[key] = draft[key];
  }
  return change as Partial<ANetLocalCardSettingsValues>;
}

/** 秒数的显示：0 为「从不」，其余为分钟或秒。 */
export function durationChoiceOf(seconds: number): {
  readonly id: string;
  readonly values?: Record<string, number>;
} {
  if (seconds === 0) return { id: "anetServices.cardSettings.never" };
  if (seconds % 3600 === 0) {
    return { id: "anetServices.cardSettings.hours", values: { count: seconds / 3600 } };
  }
  if (seconds % 60 === 0) {
    return { id: "anetServices.cardSettings.minutes", values: { count: seconds / 60 } };
  }
  return { id: "anetServices.cardSettings.seconds", values: { count: seconds } };
}
