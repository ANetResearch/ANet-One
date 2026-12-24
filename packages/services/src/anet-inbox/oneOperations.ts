import { Event } from "@anet-one/rpc";
import { oneCapabilityOf } from "./oneCapability.js";
import type {
  ANetInboxDelegateRequest,
  ANetInboxOneSessionRef,
  IANetInboxOneOperations,
} from "./oneContract.js";
import { mapDelegation, mapOwnerComputer, type ANetInboxOneLink } from "./oneLink.js";
import { checkId, invalidRequest, isRefusal, type WithInbox } from "./serviceSupport.js";

/**
 * The service's contract 1.3 operations (oneContract.ts). The link (oneLink.ts) holds what needs
 * state: copies of sessions for delegation, presence, origins of work. Without a link (a Host that
 * does not run one) delegation is refused as not_supported and presence is ignored.
 */

/** contract.MaxBriefBytes */
const MAX_BRIEF_BYTES = 12 * 1024;
const MAX_COMPUTER_LENGTH = 128;
const MAX_DELEGATION_ID = 23;

function checkSession(value: unknown): ANetInboxOneSessionRef {
  const session = value as ANetInboxOneSessionRef | null | undefined;
  if (
    !session ||
    typeof session.workspacePath !== "string" ||
    !session.workspacePath ||
    typeof session.sessionId !== "string" ||
    !session.sessionId
  ) {
    throw invalidRequest("session");
  }
  return session;
}

function checkDelegateRequest(request: ANetInboxDelegateRequest): ANetInboxDelegateRequest {
  const computer = checkId(request?.computer, "computer", MAX_COMPUTER_LENGTH, false).trim();
  if (!computer) throw invalidRequest("computer");
  if (typeof request.brief !== "string" || !request.brief.trim()) throw invalidRequest("brief");
  if (Buffer.byteLength(request.brief, "utf8") > MAX_BRIEF_BYTES) throw invalidRequest("brief");
  if (request.id !== undefined && !/^[A-Za-z0-9._:-]{1,23}$/u.test(request.id)) {
    throw invalidRequest("id");
  }
  for (const field of ["title", "project", "role"] as const) {
    const value = request[field];
    if (value !== undefined && (typeof value !== "string" || value.length > 256)) {
      throw invalidRequest(field);
    }
  }
  return { ...request, computer, session: checkSession(request.session) };
}

export function createOneOperations(
  withInbox: WithInbox,
  link: ANetInboxOneLink | null,
): IANetInboxOneOperations {
  return {
    getOneStatus: () =>
      withInbox(async (client) => {
        if (link) return { one: await link.statusOf(client) };
        const status = await client.status();
        const capability = oneCapabilityOf({
          contract: status.contract ?? null,
          features: status.features ?? [],
        });
        return {
          one: {
            supported: capability.one,
            active: false,
            contract: status.contract ?? null,
            transcripts: false,
            toolOutput: false,
            start: capability.start,
            delegate: capability.delegate,
          },
        };
      }),
    listOwnerComputers: () =>
      withInbox(async (client) => {
        const status = await client.status();
        if (
          !oneCapabilityOf({
            contract: status.contract ?? null,
            features: status.features ?? [],
          }).one
        ) {
          return { supported: false, computers: [] };
        }
        return {
          supported: true,
          computers: (await client.computers()).map(mapOwnerComputer),
        };
      }),
    setAcceptWork: async (request) => {
      const computer = checkId(request?.computer, "computer", MAX_COMPUTER_LENGTH, false).trim();
      if (!computer) throw invalidRequest("computer");
      if (typeof request.accept !== "boolean") throw invalidRequest("accept");
      return withInbox(async (client) => {
        try {
          const wire = await client.acceptWork({
            computer,
            accept: request.accept,
          });
          return {
            result: {
              outcome: "done" as const,
              computer: mapOwnerComputer(wire),
            },
          };
        } catch (error) {
          if (isRefusal(error)) {
            const reason = error.httpStatus === 404 ? "not_supported" : error.code;
            return {
              result: {
                outcome: "refused" as const,
                reason,
                detail: error.detail || null,
              },
            };
          }
          throw error;
        }
      });
    },
    delegateTask: async (request) => {
      const checked = checkDelegateRequest(request);
      return withInbox(async (client) => {
        if (!link) {
          return {
            result: {
              outcome: "refused" as const,
              reason: "not_supported",
              detail: null,
            },
          };
        }
        return { result: await link.delegate(client, checked) };
      });
    },
    getDelegation: async (request) => {
      const id = checkId(request?.id, "id", MAX_DELEGATION_ID, false);
      return withInbox(async (client) => {
        try {
          return { delegation: mapDelegation(await client.delegation(id)) };
        } catch (error) {
          if (isRefusal(error)) return { delegation: null };
          throw error;
        }
      });
    },
    cancelDelegation: async (request) => {
      const id = checkId(request?.id, "id", MAX_DELEGATION_ID, false);
      return withInbox(async (client) => {
        try {
          return {
            delegation: mapDelegation(await client.cancelDelegation(id)),
          };
        } catch (error) {
          if (isRefusal(error)) return { delegation: null };
          throw error;
        }
      });
    },
    reportPresence: async (report) => {
      link?.reportPresence(report);
      return { ok: link !== null };
    },
    getWorkOrigin: async (session) => {
      const checked = checkSession(session);
      return {
        origin:
          link?.originOf({
            workspacePath: checked.workspacePath,
            ...(checked.workspaceIdentity ? { workspaceIdentity: checked.workspaceIdentity } : {}),
            sessionId: checked.sessionId,
          }) ?? null,
      };
    },
    onDidChangeDelegation: link?.onDidChangeDelegation ?? Event.None,
  };
}
