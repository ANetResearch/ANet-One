import type {
  ANetInboxComputer,
  ANetInboxComputerAccept,
  ANetInboxComputerCheck,
  ANetInboxDevice,
  ANetInboxGrant,
  ANetInboxRouting,
} from "@anet-one/services";
import type { ANetConnection } from "@/anet-link/domain/polling.js";
import { isComputerDevice, type ANetPageDeviceKind } from "@/anet-link/domain/devices.js";

/**
 * The ANet page (ia-spec 2.8): rows of Computers, the summary of This computer, what a device
 * receives and may read, the setup states and the pairing code's countdown. Pure functions.
 */

// ---------------------------------------------------------------- Computers

/** One row of Computers: an Inbox this computer joined, a desktop of its group, or both. */
export interface ANetPageComputerRow {
  readonly aid: string;
  readonly name: string;
  /** Another person's computer (through their grant). */
  readonly peer: boolean;
  /** The Inbox this computer joined (today's Computers rows); null for a desktop of the group. */
  readonly upstream: ANetInboxComputer | null;
  /** The desktop of this Inbox's group; null for a joined Inbox. */
  readonly device: ANetInboxDevice | null;
  /** The switch "Accept subtasks from {name}" (ANet Inbox 0.4); null where it does not exist. */
  readonly accept: ANetInboxComputerAccept | null;
  /** Unix seconds; null when unknown. */
  readonly lastSeen: number | null;
  /** Unfinished tasks of that computer (shown as "N tasks working"). */
  readonly working: number;
}

/**
 * The owner's computers first, then other people's, by name: the Inboxes this computer joined,
 * the desktops of this Inbox's group, and the accept switch of Inbox 0.4 for each of them. Only
 * desktops count (no registrars), and never this computer itself (`selfAid`, the AID of this
 * computer's Inbox), as in the Inbox's own list of computers.
 */
export function mergeComputers(
  upstreams: readonly ANetInboxComputer[],
  devices: readonly ANetInboxDevice[] | null,
  accept: readonly ANetInboxComputerAccept[] | null,
  selfAid: string | null = null,
): ANetPageComputerRow[] {
  const switches = new Map((accept ?? []).map((entry) => [entry.aid, entry]));
  const rows = new Map<string, ANetPageComputerRow>();
  for (const computer of upstreams) {
    if (rows.has(computer.aid) || computer.aid === selfAid) continue;
    const entry = computer.peer ? null : (switches.get(computer.aid) ?? null);
    rows.set(computer.aid, {
      aid: computer.aid,
      name: computer.name || computer.aid,
      peer: computer.peer,
      upstream: computer,
      device: null,
      accept: entry,
      lastSeen: entry?.lastSeen ?? null,
      working: computer.openTasks,
    });
  }
  for (const device of devices ?? []) {
    if (!isComputerDevice(device) || device.aid === selfAid) continue;
    const known = rows.get(device.aid);
    if (known) {
      rows.set(device.aid, {
        ...known,
        device,
        lastSeen: laterOf(known.lastSeen, device.lastSeen),
      });
      continue;
    }
    const entry = switches.get(device.aid) ?? null;
    rows.set(device.aid, {
      aid: device.aid,
      name: device.name || device.aid,
      peer: false,
      upstream: null,
      device,
      accept: entry,
      lastSeen: laterOf(entry?.lastSeen ?? null, device.lastSeen),
      working: 0,
    });
  }
  return [...rows.values()].sort(
    (a, b) =>
      Number(a.peer) - Number(b.peer) || a.name.localeCompare(b.name) || a.aid.localeCompare(b.aid),
  );
}

function laterOf(a: number | null, b: number | null): number | null {
  if (a === null) return b;
  if (b === null) return a;
  return Math.max(a, b);
}

/** The state word of a computer, shown only when it is known. */
export type ANetComputerStateView =
  | { readonly kind: "connected" }
  | { readonly kind: "not-responding"; readonly since: number | null }
  | { readonly kind: "last-seen"; readonly at: number }
  | null;

/**
 * A check during this page's life decides Connected or Not responding; otherwise the last contact
 * is shown when the Inbox knows it, and nothing when it does not.
 */
export function computerStateOf(
  row: Pick<ANetPageComputerRow, "lastSeen">,
  check: ANetInboxComputerCheck | null,
): ANetComputerStateView {
  if (check?.outcome === "reachable") return { kind: "connected" };
  if (check?.outcome === "refused") return { kind: "not-responding", since: row.lastSeen };
  if (row.lastSeen !== null) return { kind: "last-seen", at: row.lastSeen };
  return null;
}

// ---------------------------------------------------------------- This computer

export interface ANetThisComputerSummary {
  readonly devices: number;
  readonly collaborators: number;
}

/** Devices count the merged list; collaborators count the grants in force. */
export function thisComputerSummaryOf(
  devices: number,
  grants: readonly Pick<ANetInboxGrant, "state">[] | null,
): ANetThisComputerSummary {
  return {
    devices,
    collaborators: (grants ?? []).filter((grant) => grant.state === "active").length,
  };
}

// ---------------------------------------------------------------- Devices

export type ANetDeviceReceives = "requests" | "results" | "notices";
export type ANetDeviceReads = "taskList" | "conversations";

export interface ANetDeviceAccess {
  readonly receives: readonly ANetDeviceReceives[];
  readonly canRead: readonly ANetDeviceReads[];
}

/**
 * What a device receives and may read, from the routing access of its class (ia-spec 2.8.2):
 * decisions are requests, lifecycle messages are results, progress messages are notices. A phone
 * may read the task list, and conversations when its class receives them. Without the routing
 * (an Inbox without routing, or not read yet) the defaults of the Inbox apply.
 */
export function deviceAccessOf(
  kind: ANetPageDeviceKind,
  routing: Pick<ANetInboxRouting, "classes"> | null,
): ANetDeviceAccess {
  if (kind === "other") return { receives: [], canRead: [] };
  const switches = routing?.classes[kind] ?? null;
  if (!switches) {
    return kind === "phone"
      ? { receives: ["requests", "results"], canRead: ["taskList"] }
      : { receives: ["requests"], canRead: [] };
  }
  const receives: ANetDeviceReceives[] = [];
  if (switches.decisions) receives.push("requests");
  if (switches.lifecycle) receives.push("results");
  if (switches.progress) receives.push("notices");
  const canRead: ANetDeviceReads[] = [];
  if (kind === "phone") {
    canRead.push("taskList");
    if (switches.conversation) canRead.push("conversations");
  }
  return { receives, canRead };
}

// ---------------------------------------------------------------- Setup states (ia-spec 2.8.4)

/**
 * ready: ANet answers; not-set-up: no Inbox on macOS or Linux; unavailable: Windows; not-responding:
 * the Inbox is installed and does not answer; checking: not known yet.
 */
export type ANetSetupState = "ready" | "checking" | "not-set-up" | "unavailable" | "not-responding";

export function anetSetupStateOf(connection: ANetConnection): ANetSetupState {
  switch (connection) {
    case "connected":
      return "ready";
    case "checking":
      return "checking";
    case "not-installed":
      return "not-set-up";
    case "unsupported":
      return "unavailable";
    case "unavailable":
      return "not-responding";
  }
}

// ---------------------------------------------------------------- Pair a device (ia-spec 2.8.3)

/** The pairing window ANet One asks for: the longest the Inbox opens. */
export const ANET_PAIRING_MINUTES = 10;

/** Whole minutes left, rounded up ("expires in 1 minute" during the last minute); 0 when expired. */
export function pairingMinutesLeft(expires: number, nowSeconds: number): number {
  const seconds = expires - nowSeconds;
  return seconds <= 0 ? 0 : Math.ceil(seconds / 60);
}

// ---------------------------------------------------------------- Refusals of the page's changes

/**
 * Reasons ANet Inbox gives for refusing a change made on this page (Pair a device, Remove, Accept
 * subtasks from {name}) that the page explains in words. Every other reason gets one general
 * sentence; the Inbox's own codes and English details are never shown in everyday copy.
 */
const DETAIL_REFUSALS = new Set([
  "unknown_device",
  "unknown_computer",
  "not_writer",
  "remote_read_only",
  "unsupported",
  "node_unavailable",
  "node_refused",
]);

/** The message key of a refusal of a change made on the ANet page. */
export function anetDetailRefusalMessageId(reason: string | null): string {
  return reason !== null && DETAIL_REFUSALS.has(reason)
    ? `anetDetail.refusal.${reason}`
    : "anetDetail.refusal.other";
}
