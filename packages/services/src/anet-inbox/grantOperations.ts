import {
  grantRequestProblems,
  type ANetInboxGrant,
  type ANetInboxGrantRequest,
  type ANetInboxGrantResult,
  type ANetInboxGrantRevokeResult,
  type IANetInboxGrantOperations,
} from "./grantContract.js";
import type { ANetInboxApiError } from "./inboxClient.js";
import type { WireGrant } from "./remoteWire.js";
import {
  checkId,
  invalidRequest,
  isRefusal,
  isUnsupported,
  MAX_ID_LENGTH,
  type WithInbox,
} from "./serviceSupport.js";

function reasonOf(error: ANetInboxApiError): { reason: string; detail: string | null } {
  if (isUnsupported(error)) return { reason: "unsupported", detail: null };
  return { reason: error.code, detail: error.detail || null };
}

/** store.Grant（peer）到合同；state 按 Inbox 的 InForce 判断。 */
export function mapGrant(grant: WireGrant, nowSeconds: number): ANetInboxGrant {
  const until = grant.until ?? 0;
  const revoked = grant.revoked && grant.revoked > 0 ? grant.revoked : null;
  return {
    id: grant.id,
    aid: grant.aid ?? "",
    label: grant.label || grant.aid || grant.id,
    threads: grant.threads ?? [],
    may: grant.may ?? [],
    until,
    created: grant.created,
    revoked,
    state: revoked !== null ? "revoked" : until !== 0 && until <= nowSeconds ? "expired" : "active",
  };
}

const nowSeconds = () => Math.floor(Date.now() / 1000);

/**
 * 协作授权（specs/anet-inbox-link.md「Collaborators」）。列表只列 peer 类授权（回答创建的范围授权
 * 不在其中）。Inbox 0.2.0 有 GET /v1/grants 而没有协作授权：以其他电脑的镜像（0.3.0 起）是否存在
 * 判断，不提供时 supported 为 false；POST /v1/grants 在 0.2.0 上为 405，结果为 unsupported。
 */
export function createGrantOperations(withInbox: WithInbox): IANetInboxGrantOperations {
  return {
    listGrants: async (request) => {
      const all = request?.all === true;
      return withInbox(async (client) => {
        try {
          const [grants] = await Promise.all([
            client.grants(all),
            client.upstreamTasks({ state: "open", limit: 1 }),
          ]);
          const now = nowSeconds();
          return {
            supported: true,
            grants: grants
              .filter((grant) => grant.kind === "peer")
              .map((grant) => mapGrant(grant, now)),
          };
        } catch (error) {
          if (isUnsupported(error)) return { supported: false, grants: [] };
          throw error;
        }
      });
    },
    createGrant: async (request: ANetInboxGrantRequest) => {
      if (request === null || typeof request !== "object") throw invalidRequest("request");
      return withInbox(async (client) => {
        // 本机节点与本人设备组的设备不需要授权；Inbox 同样拒绝。
        const status = await client.status();
        const { problems, body } = grantRequestProblems(request, {
          nowSeconds: nowSeconds(),
          ownAid: status.aid,
          deviceAids: status.devices.map((device) => device.aid),
        });
        if (!body) {
          const result: ANetInboxGrantResult = {
            outcome: "refused",
            reason: "bad_grant",
            detail: null,
            problems,
            grant: null,
          };
          return { result };
        }
        try {
          const grant = mapGrant(await client.createGrant(body), nowSeconds());
          const result: ANetInboxGrantResult = {
            outcome: "created",
            reason: null,
            detail: null,
            problems: [],
            grant,
          };
          return { result };
        } catch (error) {
          if (!isRefusal(error)) throw error;
          const result: ANetInboxGrantResult = {
            outcome: "refused",
            ...reasonOf(error),
            problems: [],
            grant: null,
          };
          return { result };
        }
      });
    },
    revokeGrant: async (request) => {
      const id = checkId(request?.id, "id", MAX_ID_LENGTH, false);
      return withInbox(async (client) => {
        try {
          await client.revokeGrant({ id });
          const result: ANetInboxGrantRevokeResult = { outcome: "revoked", reason: null };
          return { result };
        } catch (error) {
          if (!isRefusal(error)) throw error;
          const result: ANetInboxGrantRevokeResult = {
            outcome: "refused",
            reason: reasonOf(error).reason,
          };
          return { result };
        }
      });
    },
  };
}
