import type { ANetInboxApiError } from "./inboxClient.js";
import {
  cleanInboxName,
  isComputerNameValid,
  isInboxAid,
  readInboxJoinText,
  type ANetInboxComputerActionResult,
  type ANetInboxComputerCheck,
  type IANetInboxComputerOperations,
} from "./remoteContract.js";
import { mapComputerCheck, mapComputers } from "./remoteMapping.js";
import {
  checkId,
  invalidRequest,
  isRefusal,
  isUnsupported,
  MAX_INBOX_LENGTH,
  type WithInbox,
} from "./serviceSupport.js";

/** 计数用的未结束任务个数上限（Inbox 的上限）。 */
const COMPUTER_TASK_COUNT_LIMIT = 200;
const MAX_JOIN_TEXT_LENGTH = 512;

/** Inbox 的拒绝到操作结果；较早的 Inbox 不认识这个请求时原因为 unsupported。 */
function refusalReason(error: ANetInboxApiError): { reason: string; detail: string | null } {
  if (error.httpStatus === 404 || error.httpStatus === 405) {
    return { reason: "unsupported", detail: null };
  }
  return { reason: error.code, detail: error.detail || null };
}

function refusedAction(error: ANetInboxApiError): ANetInboxComputerActionResult {
  return { outcome: "refused", ...refusalReason(error), computer: null, tasks: null };
}

/** 业务拒绝是结果；传输失败交给 withInbox 报告为离线。 */
async function orRefused<T>(run: () => Promise<T>, refused: (error: ANetInboxApiError) => T) {
  try {
    return await run();
  } catch (error) {
    if (isRefusal(error)) return refused(error);
    throw error;
  }
}

function checkAid(value: unknown): string {
  return checkId(value, "aid", MAX_INBOX_LENGTH, false);
}

/**
 * 其他电脑的操作（specs/anet-inbox-link.md「Other computers」）。只读的列表与刷新是本机读取
 * （刷新经 Inbox 的查询代理读那台电脑）；加入、添加、检查与移除改变本机与那台电脑的关系。
 * 对方不应答时 Inbox 至多等 20 秒，以 timeout 或 unreachable 拒绝；调用方从不因此被阻塞。
 */
export function createComputerOperations(withInbox: WithInbox): IANetInboxComputerOperations {
  return {
    listComputers: () =>
      withInbox(async (client) => {
        try {
          const [upstreams, open] = await Promise.all([
            client.upstreams(),
            client.upstreamTasks({ state: "open", limit: COMPUTER_TASK_COUNT_LIMIT }),
          ]);
          return { supported: true, computers: mapComputers(upstreams, open) };
        } catch (error) {
          // Inbox 0.2.0 有 /v1/upstreams 而没有镜像：其他电脑这一部分不提供。
          if (isUnsupported(error)) return { supported: false, computers: [] };
          throw error;
        }
      }),
    joinComputer: async (request) => {
      const raw = request?.text;
      if (typeof raw !== "string" || raw.trim().length > MAX_JOIN_TEXT_LENGTH) {
        throw invalidRequest("text");
      }
      const text = raw.trim();
      // 格式只在本机检查；过期与是否为本机自己的文字由 Inbox 判断（no_window、bad_pair）。
      const read = readInboxJoinText(text, { nowSeconds: 0 });
      if (!read.ok) throw invalidRequest("text");
      return withInbox(async (client) => ({
        action: await orRefused<ANetInboxComputerActionResult>(async () => {
          const joined = await client.joinUpstream({ text });
          const [computer] = mapComputers([joined], []);
          return { outcome: "done", reason: null, detail: null, computer: computer!, tasks: null };
        }, refusedAction),
      }));
    },
    addPeerComputer: async (request) => {
      const aid = typeof request?.aid === "string" ? request.aid.trim() : "";
      if (!isInboxAid(aid)) throw invalidRequest("aid");
      if (typeof request?.name !== "string" || !isComputerNameValid(request.name)) {
        throw invalidRequest("name");
      }
      const name = cleanInboxName(request.name);
      return withInbox(async (client) => ({
        action: await orRefused<ANetInboxComputerActionResult>(async () => {
          await client.addUpstream({ aid, name, peer: true });
          const added = (await client.upstreams()).find((entry) => entry.aid === aid);
          const [computer] = mapComputers([added ?? { aid, name, peer: true }], []);
          return { outcome: "done", reason: null, detail: null, computer: computer!, tasks: null };
        }, refusedAction),
      }));
    },
    checkComputer: async (request) => {
      const aid = checkAid(request?.aid);
      return withInbox(async (client) => ({
        check: await orRefused<ANetInboxComputerCheck>(
          async () => mapComputerCheck(await client.helloUpstream(aid)),
          (error) => ({
            outcome: "refused",
            ...refusalReason(error),
            name: null,
            version: null,
            contract: null,
            features: [],
            registeredContract: null,
          }),
        ),
      }));
    },
    refreshComputer: async (request) => {
      const aid = checkAid(request?.aid);
      return withInbox(async (client) => ({
        action: await orRefused<ANetInboxComputerActionResult>(async () => {
          const tasks = await client.refreshUpstreamTasks(aid);
          return { outcome: "done", reason: null, detail: null, computer: null, tasks };
        }, refusedAction),
      }));
    },
    removeComputer: async (request) => {
      const aid = checkAid(request?.aid);
      return withInbox(async (client) => ({
        action: await orRefused<ANetInboxComputerActionResult>(async () => {
          await client.removeUpstream({ aid });
          return { outcome: "done", reason: null, detail: null, computer: null, tasks: null };
        }, refusedAction),
      }));
    },
  };
}
