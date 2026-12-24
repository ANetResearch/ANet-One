import type { ANetInboxApiError } from "./inboxClient.js";
import {
  ANET_INBOX_PAIRING_MAX_MINUTES,
  type ANetInboxDeviceRemoveResult,
  type ANetInboxPairingResult,
} from "./pairingContract.js";
import type { WirePair } from "./pairingWire.js";
import {
  checkId,
  invalidRequest,
  isRefusal,
  isUnsupported,
  MAX_INBOX_LENGTH,
  type WithInbox,
} from "./serviceSupport.js";

/** A device is named by its AID. */
const MAX_COMPUTER_LENGTH = MAX_INBOX_LENGTH;

function refusalOf(error: ANetInboxApiError): {
  readonly outcome: "refused";
  readonly reason: string;
  readonly detail: string | null;
} {
  if (isUnsupported(error)) return { outcome: "refused", reason: "unsupported", detail: null };
  return { outcome: "refused", reason: error.code, detail: error.detail || null };
}

export function mapPairing(wire: WirePair) {
  return { text: wire.text, code: wire.code, expires: wire.expires, aid: wire.aid } as const;
}

function checkMinutes(value: unknown): number {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 1 ||
    value > ANET_INBOX_PAIRING_MAX_MINUTES
  ) {
    throw invalidRequest("minutes");
  }
  return value;
}

/**
 * The ANet page's pairing and device operations (ia-spec 2.8.2, 2.8.3). Transport failures become
 * the offline states of withInbox; refusals of the Inbox (HTTP 4xx) are results. The switch
 * "Accept subtasks from {name}" uses listOwnerComputers and setAcceptWork (oneContract.ts).
 */
export function createPairingOperations(withInbox: WithInbox) {
  return {
    openPairing: async (minutes: number) => {
      const body = { minutes: checkMinutes(minutes) };
      return withInbox(async (client) => {
        let result: ANetInboxPairingResult;
        try {
          result = { outcome: "open", pairing: mapPairing(await client.openPair(body)) };
        } catch (error) {
          if (!isRefusal(error)) throw error;
          result = refusalOf(error);
        }
        return { result };
      });
    },
    removeDevice: async (id: string) => {
      const aid = checkId(id, "id", MAX_COMPUTER_LENGTH, false).trim();
      if (!aid) throw invalidRequest("id");
      return withInbox(async (client) => {
        let result: ANetInboxDeviceRemoveResult;
        try {
          await client.removeDevice({ aid });
          result = { outcome: "removed" };
        } catch (error) {
          if (!isRefusal(error)) throw error;
          result = refusalOf(error);
        }
        return { result };
      });
    },
  };
}
