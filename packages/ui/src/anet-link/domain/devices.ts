import type { ANetInboxDevice } from "@anet-one/services";

/** 设备类型：卡片、手机、电脑、登记方（代为登记卡片的电脑）；其他类型统一为 other。 */
export type ANetDeviceKind = "card" | "phone" | "desktop" | "registrar" | "other";

const KNOWN_KINDS = new Set<ANetDeviceKind>(["card", "phone", "desktop", "registrar"]);

export function deviceKindOf(kind: string): ANetDeviceKind {
  return KNOWN_KINDS.has(kind as ANetDeviceKind) ? (kind as ANetDeviceKind) : "other";
}

/** 最近联系过的在前；从未联系的排在最后；同时刻按名称。 */
export function sortDevicesForDisplay(devices: readonly ANetInboxDevice[]): ANetInboxDevice[] {
  return [...devices].sort(
    (a, b) =>
      (b.lastSeen ?? -1) - (a.lastSeen ?? -1) ||
      a.name.localeCompare(b.name) ||
      a.aid.localeCompare(b.aid),
  );
}

/** 一分钟内联系过显示为「刚刚」。 */
export const ANET_JUST_NOW_SECONDS = 60;

export type ANetLastSeen =
  | { readonly kind: "never" }
  | { readonly kind: "just-now" }
  | { readonly kind: "at"; readonly timestampMs: number };

export function lastSeenOf(lastSeen: number | null, nowSeconds: number): ANetLastSeen {
  if (lastSeen === null) return { kind: "never" };
  if (nowSeconds - lastSeen < ANET_JUST_NOW_SECONDS) return { kind: "just-now" };
  return { kind: "at", timestampMs: lastSeen * 1000 };
}

/** AID 的缩写：前 12 位与后 6 位。 */
export function shortAid(aid: string): string {
  return aid.length > 20 ? `${aid.slice(0, 12)}…${aid.slice(-6)}` : aid;
}
