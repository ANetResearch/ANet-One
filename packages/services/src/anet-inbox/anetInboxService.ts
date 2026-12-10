import { stat } from "node:fs/promises";
import { Event } from "@anet-one/rpc";
import { createServiceLogger, type ServiceLogger } from "../logger/serviceLogger.js";
import type {
  ANetInboxAnswerRequest,
  ANetInboxAnswerResult,
  ANetInboxFailure,
  ANetInboxOffline,
  ANetInboxPermissionAnswer,
  ANetInboxReply,
  ANetInboxSendRequest,
  ANetInboxSendResult,
  IANetInboxService,
} from "./contract.js";
import {
  ANetInboxApiError,
  ANetInboxTransportError,
  createANetInboxClient,
  type ANetInboxClient,
} from "./inboxClient.js";
import { mapAnswerAck, mapDevice, mapIdentity, mapPanel } from "./inboxMapping.js";
import { resolveANetInboxSocket, type ANetInboxSocketLocation } from "./inboxPaths.js";

/** 面板附带的本机最近消息条数（Inbox 上限 200）。 */
export const ANET_INBOX_PANEL_MESSAGE_LIMIT = 100;
/** 与 Inbox 的 contract.MaxTextRunes、MaxOptions 一致。 */
const MAX_TEXT_CHARACTERS = 4000;
const MAX_CHOICE = 7;
const MAX_ID_LENGTH = 64;
const MAX_INBOX_LENGTH = 128;

export interface ANetInboxServiceOptions {
  /** 测试注入；缺省按 $ANET_INBOX_DIR 与 ~/.anet-inbox 解析，Windows 报告不支持。 */
  resolveSocket?: () => ANetInboxSocketLocation;
  createClient?: (socketPath: string) => ANetInboxClient;
  /** 套接字是否存在；缺省用 fs.stat，ENOENT/ENOTDIR 为不存在。 */
  socketExists?: (socketPath: string) => Promise<boolean>;
  logger?: ServiceLogger;
  /** 权限桥的回答事件（createANetInboxPermissionBridge 的 onDidAnswer）；没有权限桥时不触发。 */
  permissionAnswers?: Event<ANetInboxPermissionAnswer>;
}

async function defaultSocketExists(socketPath: string): Promise<boolean> {
  try {
    await stat(socketPath);
    return true;
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    // 目录不可读等其他错误交给连接去报告具体原因，不当作未安装。
    return !(code === "ENOENT" || code === "ENOTDIR");
  }
}

function invalidRequest(field: string): Error {
  return Object.assign(new Error(`anet-inbox.invalid-request: ${field}`), {
    code: "anet-inbox.invalid-request",
  });
}

function checkId(value: unknown, field: string, maxLength: number, allowEmpty: boolean): string {
  if (typeof value !== "string" || value.length > maxLength || (!allowEmpty && value === "")) {
    throw invalidRequest(field);
  }
  return value;
}

function checkText(value: unknown): string {
  if (typeof value !== "string") throw invalidRequest("text");
  const text = value.trim();
  if (text === "" || [...text].length > MAX_TEXT_CHARACTERS) throw invalidRequest("text");
  return text;
}

function offlineOf(error: unknown): ANetInboxOffline {
  if (error instanceof ANetInboxTransportError) {
    if (error.reason === "socket-missing") return { state: "not-installed" };
    return { state: "unavailable", reason: error.reason, detail: error.message };
  }
  if (error instanceof ANetInboxApiError) {
    return { state: "unavailable", reason: "inbox-error", detail: error.message };
  }
  const detail = error instanceof Error ? error.message : String(error);
  return { state: "unavailable", reason: "connection-failed", detail };
}

/**
 * Host 侧 ANet Inbox 服务（specs/anet-inbox-link.md）。
 *
 * 每次调用先检查套接字：不存在时报告 not-installed，不连接、不记日志，也不自行重试——
 * 下一次调用（界面再次询问）时才重新检查。连接失败、超时、应答异常报告 unavailable，
 * 原因变化时记一条 warn，轮询不会重复刷日志。本服务不保存 Inbox 的任何数据。
 */
export function createANetInboxService(options: ANetInboxServiceOptions = {}): IANetInboxService {
  const resolveSocket = options.resolveSocket ?? (() => resolveANetInboxSocket());
  const createClient =
    options.createClient ?? ((socketPath: string) => createANetInboxClient({ socketPath }));
  const socketExists = options.socketExists ?? defaultSocketExists;
  const logger = options.logger ?? createServiceLogger("anet-inbox");
  let lastReported: "connected" | ANetInboxFailure | null = null;

  const noteConnected = () => {
    if (lastReported !== null && lastReported !== "connected") {
      logger.info(undefined, "ANet Inbox answers again");
    }
    lastReported = "connected";
  };
  const noteOffline = (offline: ANetInboxOffline) => {
    if (offline.state !== "unavailable") {
      // 未安装、不支持是正常状态，不记日志；恢复后也不补记「重新连接」。
      lastReported = null;
      return;
    }
    if (lastReported !== offline.reason) {
      logger.warn(undefined, `ANet Inbox unavailable (${offline.reason}): ${offline.detail}`);
    }
    lastReported = offline.reason;
  };

  async function withInbox<T extends object>(
    run: (client: ANetInboxClient) => Promise<T>,
  ): Promise<ANetInboxReply<T>> {
    const location = resolveSocket();
    if (!location.supported) return { state: "unsupported" };
    if (!(await socketExists(location.socketPath))) {
      const offline: ANetInboxOffline = { state: "not-installed" };
      noteOffline(offline);
      return offline;
    }
    try {
      const value = await run(createClient(location.socketPath));
      noteConnected();
      return { state: "connected", ...value };
    } catch (error) {
      const offline = offlineOf(error);
      noteOffline(offline);
      return offline;
    }
  }

  /** answer 与 send 的业务拒绝（HTTP 400/422）是结果，不是离线。 */
  async function refusalAware<T>(
    run: () => Promise<T>,
    refused: (error: ANetInboxApiError) => T,
  ): Promise<T> {
    try {
      return await run();
    } catch (error) {
      if (error instanceof ANetInboxApiError && error.httpStatus >= 400 && error.httpStatus < 500) {
        return refused(error);
      }
      throw error;
    }
  }

  return {
    getStatus: () => withInbox(async (client) => ({ inbox: mapIdentity(await client.status()) })),
    listDevices: () =>
      withInbox(async (client) => ({ devices: (await client.devices()).map(mapDevice) })),
    getPanel: () =>
      withInbox(async (client) => {
        const [panel, messages] = await Promise.all([
          client.panel(),
          client.messages({ limit: ANET_INBOX_PANEL_MESSAGE_LIMIT }),
        ]);
        return { panel: mapPanel(panel, messages) };
      }),
    answerAsk: async (request: ANetInboxAnswerRequest) => {
      const id = checkId(request?.id, "id", MAX_ID_LENGTH, false);
      const inbox = checkId(request?.inbox, "inbox", MAX_INBOX_LENGTH, true);
      const choice = request?.choice;
      if (typeof choice !== "number" || !Number.isInteger(choice) || choice < 0) {
        throw invalidRequest("choice");
      }
      if (choice > MAX_CHOICE) throw invalidRequest("choice");
      const hold = request?.hold === true;
      return withInbox(async (client) => ({
        answer: await refusalAware<ANetInboxAnswerResult>(
          async () => mapAnswerAck(await client.answer({ id, inbox, choice, hold })),
          (error) => ({ outcome: "refused" as const, reason: error.code, by: null }),
        ),
      }));
    },
    sendMessage: async (request: ANetInboxSendRequest) => {
      const text = checkText(request?.text);
      const to = request?.to;
      if (to?.kind === "devices") {
        return withInbox(async (client) => ({
          sent: await refusalAware<ANetInboxSendResult>(
            async () => {
              const notified = await client.notify({ text, kind: "text" });
              return {
                outcome: "sent" as const,
                id: notified.id,
                devices: notified.devices,
                reason: null,
              };
            },
            (error) => ({
              outcome: "refused" as const,
              id: null,
              devices: null,
              reason: error.code,
            }),
          ),
        }));
      }
      if (to?.kind !== "agent") throw invalidRequest("to");
      const inbox = checkId(to.inbox, "inbox", MAX_INBOX_LENGTH, true);
      return withInbox(async (client) => ({
        sent: await refusalAware<ANetInboxSendResult>(
          async () => {
            const sent = await client.send({ inbox, text });
            return { outcome: "sent" as const, id: sent.id, devices: null, reason: null };
          },
          (error) => ({ outcome: "refused" as const, id: null, devices: null, reason: error.code }),
        ),
      }));
    },
    onDidAnswerPermission: options.permissionAnswers ?? Event.None,
  };
}
