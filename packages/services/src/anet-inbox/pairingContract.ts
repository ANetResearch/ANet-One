/**
 * Pairing, device removal and the switch "Accept subtasks from {computer}" of the ANet page
 * (ia-spec 2.8.2, 2.8.3). The Inbox endpoints are `POST /v1/pair`, `POST /v1/devices/remove`,
 * `GET /v1/computers` and `POST /v1/computers/accept` (the last two from ANet Inbox 0.4).
 * Exported only through contract.ts.
 */

/** The longest pairing window the Inbox opens (core.OpenPair). */
export const ANET_INBOX_PAIRING_MAX_MINUTES = 10;

/** An open pairing window: the text a phone scans, and when it closes. */
export interface ANetInboxPairing {
  /** `anet-inbox:1;aid=…;code=…;name=…;exp=…`: the content of the QR code. */
  readonly text: string;
  /** The pairing code; part of the text. Shown only inside the text, never logged. */
  readonly code: string;
  /** When the window closes, Unix seconds. */
  readonly expires: number;
  /** This Inbox's node AID. */
  readonly aid: string;
}

/** open: the window is open; refused: the Inbox refused (for example not_writer). */
export type ANetInboxPairingResult =
  | { readonly outcome: "open"; readonly pairing: ANetInboxPairing }
  | { readonly outcome: "refused"; readonly reason: string; readonly detail: string | null };

/** removed: the device left the owner's group; refused: for example unknown_device. */
export type ANetInboxDeviceRemoveResult =
  | { readonly outcome: "removed" }
  | { readonly outcome: "refused"; readonly reason: string; readonly detail: string | null };

/** One of the owner's other computers with the accept switch (`GET /v1/computers`). */
export interface ANetInboxComputerAccept {
  readonly aid: string;
  readonly name: string;
  /** upstream: an Inbox this one joined; device: a desktop of this Inbox's group. */
  readonly via: "upstream" | "device" | "other";
  /** Agents on that computer may start subtasks on this computer. Off by default. */
  readonly accept: boolean;
  /** That computer takes subtasks from this one. */
  readonly takes: boolean;
  /** Last contact, Unix seconds; null when the Inbox does not know it. */
  readonly lastSeen: number | null;
}

export type ANetInboxComputerAcceptResult =
  | { readonly outcome: "done"; readonly computer: ANetInboxComputerAccept }
  | { readonly outcome: "refused"; readonly reason: string; readonly detail: string | null };
