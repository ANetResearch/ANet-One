import type { ANetInboxApiError } from "./inboxClient.js";
import {
  ANET_INBOX_PAIRING_MAX_MINUTES,
  type ANetInboxComputerAccept,
  type ANetInboxComputerAcceptResult,
  type ANetInboxDeviceRemoveResult,
  type ANetInboxPairingResult,
} from "./pairingContract.js";
import type { WireComputerAccept, WirePair } from "./pairingWire.js";
import {
  checkId,
  invalidRequest,
  isRefusal,
  isUnsupported,
  MAX_INBOX_LENGTH,
  type WithInbox,
} from "./serviceSupport.js";

/** A device or computer is named by its AID or, for the accept switch, by its name. */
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

export function mapComputerAccept(wire: WireComputerAccept): ANetInboxComputerAccept {
  return {
    aid: wire.aid,
    name: wire.name || wire.aid,
    via: wire.via === "upstream" || wire.via === "device" ? wire.via : "other",
    accept: wire.accept,
    takes: wire.takes,
    lastSeen: wire.last_seen && wire.last_seen > 0 ? wire.last_seen : null,
  };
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
 * the offline states of withInbox; refusals of the Inbox (HTTP 4xx) are results. An Inbox older
 * than 0.4 has no `GET /v1/computers`: the list is then `supported: false`, and the switch
 * "Accept subtasks from {name}" is not shown.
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
    listComputerAccept: async () =>
      withInbox(async (client) => {
        try {
          return {
            supported: true,
            computers: (await client.computerAcceptList()).map(mapComputerAccept),
          };
        } catch (error) {
          if (isUnsupported(error)) {
            return { supported: false, computers: [] as readonly ANetInboxComputerAccept[] };
          }
          throw error;
        }
      }),
    setComputerAccept: async (computer: string, accept: boolean) => {
      const name = checkId(computer, "computer", MAX_COMPUTER_LENGTH, false).trim();
      if (!name) throw invalidRequest("computer");
      if (typeof accept !== "boolean") throw invalidRequest("accept");
      return withInbox(async (client) => {
        let result: ANetInboxComputerAcceptResult;
        try {
          result = {
            outcome: "done",
            computer: mapComputerAccept(await client.setComputerAccept({ computer: name, accept })),
          };
        } catch (error) {
          if (!isRefusal(error)) throw error;
          result = refusalOf(error);
        }
        return { result };
      });
    },
  };
}
