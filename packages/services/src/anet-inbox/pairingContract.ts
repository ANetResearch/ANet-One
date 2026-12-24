/**
 * Pairing and device removal of the ANet page (ia-spec 2.8.2, 2.8.3). The Inbox endpoints are
 * `POST /v1/pair` and `POST /v1/devices/remove`. The switch "Accept subtasks from {computer}"
 * (`GET /v1/computers`, `POST /v1/computers/accept`, ANet Inbox 0.4) is listOwnerComputers and
 * setAcceptWork of oneContract.ts. Exported only through contract.ts.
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
