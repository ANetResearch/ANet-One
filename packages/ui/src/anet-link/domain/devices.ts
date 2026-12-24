import type { ANetInboxDevice } from "@anet-one/services";
import type { ANetLocalDeviceSummary } from "@/anet-link/contract.js";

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

// ---------------------------------------------------------------- ANet page: Devices (ia-spec 2.8.1)

/** Kinds of the Devices section: ANet Hi phones and ANet Cards; desktops are computers. */
export type ANetPageDeviceKind = "phone" | "card" | "other";

/** One row of Devices: a device of ANet Inbox, of the ANet local core, or of both. */
export interface ANetPageDeviceRow {
  /** The device id: its node AID, or `local:<id>` for a local-core device without an AID. */
  readonly key: string;
  readonly kind: ANetPageDeviceKind;
  readonly name: string;
  readonly inbox: ANetInboxDevice | null;
  readonly local: ANetLocalDeviceSummary | null;
  /** Unix seconds; the later of the two sources. */
  readonly lastSeen: number | null;
  /** When it was paired, Unix seconds. */
  readonly pairedAt: number | null;
}

/**
 * Whether an Inbox device is one of the owner's computers (listed under Computers, not Devices).
 * Only desktops are, as the Inbox's own list of computers has it: a registrar (ANet Local on a
 * Mac, which registers its cards) receives nothing and takes no tasks.
 */
export function isComputerDevice(device: Pick<ANetInboxDevice, "kind">): boolean {
  return device.kind === "desktop";
}

/** A registrar only registers other devices; it is listed neither under Computers nor Devices. */
export function isRegistrarDevice(device: Pick<ANetInboxDevice, "kind">): boolean {
  return device.kind === "registrar";
}

/**
 * A device the owner paired with this computer (a phone or a card, as the Devices section lists
 * them): neither one of the owner's computers nor a registrar.
 */
export function isPairedDevice(device: Pick<ANetInboxDevice, "kind">): boolean {
  return !isComputerDevice(device) && !isRegistrarDevice(device);
}

function pageKindOf(kind: string): ANetPageDeviceKind {
  return kind === "phone" ? "phone" : kind === "card" ? "card" : "other";
}

function laterOf(a: number | null, b: number | null): number | null {
  if (a === null) return b;
  if (b === null) return a;
  return Math.max(a, b);
}

const KIND_ORDER: Readonly<Record<ANetPageDeviceKind, number>> = { phone: 0, card: 1, other: 2 };

/**
 * Merges the devices of ANet Inbox and of the ANet local core into one list keyed by device id
 * (ia-spec 2.8.1): a device known to both shows once, with both sources. Desktops of the Inbox
 * group are computers and registrars are no devices; both are left out. Phones first, then cards,
 * then others; by name.
 */
export function mergeDevices(
  inbox: readonly ANetInboxDevice[] | null,
  local: readonly ANetLocalDeviceSummary[] | null,
): ANetPageDeviceRow[] {
  const rows = new Map<string, ANetPageDeviceRow>();
  for (const device of inbox ?? []) {
    if (isComputerDevice(device) || isRegistrarDevice(device) || rows.has(device.aid)) continue;
    rows.set(device.aid, {
      key: device.aid,
      kind: pageKindOf(device.kind),
      name: device.name || device.aid,
      inbox: device,
      local: null,
      lastSeen: device.lastSeen,
      pairedAt: device.added > 0 ? device.added : null,
    });
  }
  for (const device of local ?? []) {
    const key = device.aid || `local:${device.id}`;
    const known = rows.get(key);
    if (known?.local) continue;
    rows.set(key, {
      key,
      kind: known && known.kind !== "other" ? known.kind : device.kind,
      // The local core's name is the one the owner gave on this computer.
      name: device.name || known?.name || device.id,
      inbox: known?.inbox ?? null,
      local: device,
      lastSeen: laterOf(known?.lastSeen ?? null, device.lastSeen),
      pairedAt: known?.pairedAt ?? device.pairedAt,
    });
  }
  return [...rows.values()].sort(
    (a, b) =>
      KIND_ORDER[a.kind] - KIND_ORDER[b.kind] ||
      a.name.localeCompare(b.name) ||
      a.key.localeCompare(b.key),
  );
}

/**
 * The phone that paired while Pair a device was open: a phone of the Inbox whose AID was not in
 * the list when the dialog opened.
 */
export function newlyPairedPhoneOf(
  before: ReadonlySet<string>,
  devices: readonly ANetInboxDevice[],
): ANetInboxDevice | null {
  return devices.find((device) => device.kind === "phone" && !before.has(device.aid)) ?? null;
}
