import { stat } from "node:fs/promises";
import { Emitter, Event } from "@anet-one/rpc";
import { createServiceLogger, type ServiceLogger } from "../logger/serviceLogger.js";
import {
  ANET_ROUTING_CLASSES,
  type ANetInboxAnswerRequest,
  type ANetInboxAnswerResult,
  type ANetInboxAskOutcome,
  type ANetInboxAttention,
  type ANetInboxFailure,
  type ANetInboxInteractionAnswer,
  type ANetInboxOffline,
  type ANetInboxPermissionAnswer,
  type ANetInboxReply,
  type ANetInboxRoutingChange,
  type ANetInboxRoutingResult,
  type ANetInboxSendRequest,
  type ANetInboxSendResult,
  type ANetInboxSessionRef,
  type ANetInboxTaskActionResult,
  type ANetInboxTaskMessageResult,
  type IANetInboxService,
} from "./contract.js";
import {
  ANetInboxApiError,
  ANetInboxTransportError,
  createANetInboxClient,
  type ANetInboxClient,
  type WirePanelAnswer,
} from "./inboxClient.js";
import {
  mapAnswerAck,
  mapAskOutcome,
  mapDevice,
  mapIdentity,
  mapPanel,
  mapRouting,
  mapTask,
  mapTaskDetail,
  routingPatchOf,
} from "./inboxMapping.js";
import { resolveANetInboxSocket, type ANetInboxSocketLocation } from "./inboxPaths.js";
import type { WirePanel, WirePanelItem } from "./inboxWire.js";
import { delayUnlessAborted } from "./routerSupport.js";

/** 面板附带的本机最近消息条数（Inbox 上限 200）。 */
export const ANET_INBOX_PANEL_MESSAGE_LIMIT = 100;
/** 与 Inbox 的 contract.MaxTextRunes、MaxOptions 一致。 */
const MAX_TEXT_CHARACTERS = 4000;
const MAX_CHOICE = 7;
const MAX_ID_LENGTH = 64;
const MAX_INBOX_LENGTH = 128;
/** contract.MaxFree、MaxQuestions、MaxOptions：回答中自由文本与每题取值的上限。 */
const MAX_FREE_BYTES = 2000;
const MAX_QUESTIONS = 4;
const MAX_VALUES_PER_QUESTION = 8;
/** 任务列表与详情中读取结局的请求个数上限。 */
const TASK_LIST_LIMIT = 50;
const TASK_ASK_OUTCOME_LIMIT = 16;
/** 通知摘要的字符上限（与卡片的请求摘要相同）。 */
const ATTENTION_SUMMARY_CHARACTERS = 120;
const ATTENTION_WAIT_SECONDS = 60;
const ATTENTION_RETRY_MS = 30_000;
const ROUTING_AGENT_RULES_LIMIT = 64;

export interface ANetInboxServiceOptions {
  /** 测试注入；缺省按 $ANET_INBOX_DIR 与 ~/.anet-inbox 解析，Windows 报告不支持。 */
  resolveSocket?: () => ANetInboxSocketLocation;
  createClient?: (socketPath: string) => ANetInboxClient;
  /** 套接字是否存在；缺省用 fs.stat，ENOENT/ENOTDIR 为不存在。 */
  socketExists?: (socketPath: string) => Promise<boolean>;
  logger?: ServiceLogger;
  /** 权限桥的回答事件（createANetInboxPermissionBridge 的 onDidAnswer）；没有权限桥时不触发。 */
  permissionAnswers?: Event<ANetInboxPermissionAnswer>;
  /** 任务路由的回答事件（createANetInboxTaskRouter 的 onDidAnswer）。 */
  interactionAnswers?: Event<ANetInboxInteractionAnswer>;
  /** 任务路由为本机会话建立的任务所属的会话。 */
  sessionOfTask?: (taskId: string) => ANetInboxSessionRef | null;
  /** 设置「其他 Agent 的请求显示系统通知」；每次有新事项时读取，缺省为开。 */
  notificationsEnabled?: () => Promise<boolean>;
  /** 通知的长轮询秒数与失败后的重试间隔（测试注入）。 */
  attentionWaitSeconds?: number;
  attentionRetryMs?: number;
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

function utf8Length(value: string): number {
  return Buffer.byteLength(value, "utf8");
}

function checkChoice(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value > MAX_CHOICE) {
    throw invalidRequest(field);
  }
  return value;
}

/** 合同 1.1 的回答：选项、多选、每题取值、自由文本与范围；至少给出其中之一。 */
function answerBodyOf(request: ANetInboxAnswerRequest): WirePanelAnswer {
  const id = checkId(request?.id, "id", MAX_ID_LENGTH, false);
  const inbox = checkId(request?.inbox, "inbox", MAX_INBOX_LENGTH, true);
  const hold = request?.hold === true;
  const body: { -readonly [K in keyof WirePanelAnswer]: WirePanelAnswer[K] } = { id, inbox, hold };
  if (request.choice !== undefined && request.choice !== null) {
    body.choice = checkChoice(request.choice, "choice");
  }
  if (request.choices !== undefined) {
    if (!Array.isArray(request.choices) || request.choices.length > MAX_CHOICE + 1) {
      throw invalidRequest("choices");
    }
    body.choices = request.choices.map((choice) => checkChoice(choice, "choices"));
  }
  if (request.values !== undefined) {
    if (!Array.isArray(request.values) || request.values.length > MAX_QUESTIONS) {
      throw invalidRequest("values");
    }
    body.values = request.values.map((entry) => {
      if (!Array.isArray(entry) || entry.length > MAX_VALUES_PER_QUESTION) {
        throw invalidRequest("values");
      }
      return entry.map((value) => {
        if (typeof value !== "string" || utf8Length(value) > MAX_FREE_BYTES) {
          throw invalidRequest("values");
        }
        return value;
      });
    });
  }
  if (request.text !== undefined) {
    if (typeof request.text !== "string" || utf8Length(request.text) > MAX_FREE_BYTES) {
      throw invalidRequest("text");
    }
    const text = request.text.trim();
    if (text) body.text = text;
  }
  if (request.scope !== undefined) {
    if (request.scope !== "once" && request.scope !== "task") throw invalidRequest("scope");
    if (request.scope === "task") body.scope = "task";
  }
  if (request.via !== undefined && request.via !== "panel" && request.via !== "remote-control") {
    throw invalidRequest("via");
  }
  body.via = request.via ?? "panel";
  if (
    body.choice === undefined &&
    !body.choices?.length &&
    !body.values?.length &&
    body.text === undefined
  ) {
    throw invalidRequest("choice");
  }
  return body;
}

/** 路由修改的结构检查；取值由 Inbox 校验（拒绝时策略不变）。 */
function checkRoutingChange(change: unknown): ANetInboxRoutingChange {
  if (change === null || typeof change !== "object" || Array.isArray(change)) {
    throw invalidRequest("change");
  }
  const value = change as ANetInboxRoutingChange;
  if (value.agents !== undefined) {
    if (!Array.isArray(value.agents) || value.agents.length > ROUTING_AGENT_RULES_LIMIT) {
      throw invalidRequest("agents");
    }
    for (const rule of value.agents) {
      if (rule === null || typeof rule !== "object" || typeof rule.thread !== "string") {
        throw invalidRequest("agents");
      }
    }
  }
  for (const key of ["classes", "quiet", "progressEvery"] as const) {
    const entry = value[key];
    if (entry === undefined) continue;
    if (entry === null || typeof entry !== "object") throw invalidRequest(key);
    for (const cls of Object.keys(entry)) {
      if (!(ANET_ROUTING_CLASSES as readonly string[]).includes(cls)) throw invalidRequest(key);
    }
  }
  return value;
}

/** Inbox 不认识这个请求：0.1.0 没有任务与路由的本机接口。 */
function isUnsupported(error: unknown): boolean {
  return (
    error instanceof ANetInboxApiError && (error.httpStatus === 404 || error.httpStatus === 405)
  );
}

function refusalReasonOf(error: ANetInboxApiError): string {
  // 路由策略的校验失败以 internal 加说明返回；说明比错误码更有用。
  return error.code === "internal" && error.detail ? error.detail : error.code;
}

function clipCharacters(value: string, max: number): string {
  const characters = [...value.replace(/\s+/g, " ").trim()];
  return characters.length <= max
    ? characters.join("")
    : `${characters.slice(0, max - 1).join("")}…`;
}

/** ANet One 自己的会话的请求与结果：已由 ANet One 通知，不再作为其他 Agent 的事项。 */
function isOwnItem(item: WirePanelItem): boolean {
  const thread = item.message.thread ?? "";
  return item.inbox === "" && (thread === "anet-one" || thread.startsWith("anet-one:"));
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

  const sessionOfTask = options.sessionOfTask ?? (() => null);

  // ---------------------------------------------------------------- attention
  // 其他 Agent 的新请求与失败的任务（系统通知）。只在有订阅者时长轮询面板；第一次读取只记下
  // 已有的事项，不为它们通知。Inbox 不存在时每 30 秒检查一次套接字，不连接、不记日志。
  const attentionRetryMs = options.attentionRetryMs ?? ATTENTION_RETRY_MS;
  const attentionWaitSeconds = options.attentionWaitSeconds ?? ATTENTION_WAIT_SECONDS;
  let attentionAbort: AbortController | null = null;
  const attention = new Emitter<ANetInboxAttention>({
    onWillAddFirstListener: () => {
      if (attentionAbort) return;
      const abort = new AbortController();
      attentionAbort = abort;
      void watchAttention(abort.signal).catch(() => undefined);
    },
    onDidRemoveLastListener: () => {
      attentionAbort?.abort();
      attentionAbort = null;
    },
  });

  async function notificationsOn(): Promise<boolean> {
    try {
      return options.notificationsEnabled ? await options.notificationsEnabled() : true;
    } catch {
      return false;
    }
  }

  async function watchAttention(signal: AbortSignal): Promise<void> {
    const knownAsks = new Set<string>();
    const knownResults = new Set<string>();
    let since: number | null = null;
    while (!signal.aborted) {
      const location = resolveSocket();
      if (!location.supported) return;
      if (!(await socketExists(location.socketPath))) {
        since = null;
        await delayUnlessAborted(attentionRetryMs, signal);
        continue;
      }
      const client = createClient(location.socketPath);
      let panel: WirePanel;
      try {
        panel =
          since === null
            ? await client.panel()
            : await client.waitPanel({ since, waitSeconds: attentionWaitSeconds }, { signal });
      } catch {
        if (signal.aborted) return;
        since = null;
        await delayUnlessAborted(attentionRetryMs, signal);
        continue;
      }
      const baseline = since === null;
      since = panel.seq;
      const fresh: ANetInboxAttention[] = [];
      const asksNow = new Set<string>();
      for (const item of panel.asks) {
        const key = `${item.inbox}\u0000${item.id}`;
        asksNow.add(key);
        if (item.state !== "waiting" || knownAsks.has(key)) continue;
        knownAsks.add(key);
        if (baseline || isOwnItem(item) || !item.message.ask) continue;
        fresh.push({
          kind: "decision",
          id: item.id,
          inbox: item.inbox,
          inboxName: item.inbox_name,
          agent: item.message.agent?.trim() || null,
          summary: clipCharacters(item.message.text ?? "", ATTENTION_SUMMARY_CHARACTERS),
          taskId: item.message.reply_to?.trim() || null,
        });
      }
      const resultsNow = new Set<string>();
      for (const item of panel.recent) {
        if (item.message.kind !== "result" || item.message.result?.state !== "failed") continue;
        const key = `${item.inbox}\u0000${item.message.id}`;
        resultsNow.add(key);
        if (knownResults.has(key)) continue;
        knownResults.add(key);
        if (baseline || isOwnItem(item)) continue;
        fresh.push({
          kind: "failed",
          id: item.message.id,
          inbox: item.inbox,
          inboxName: item.inbox_name,
          agent: item.message.agent?.trim() || null,
          summary: clipCharacters(item.message.text ?? "", ATTENTION_SUMMARY_CHARACTERS),
          taskId: item.message.reply_to?.trim() || null,
        });
      }
      // 只记仍在面板中的事项，集合不会无限增长。
      for (const key of [...knownAsks]) if (!asksNow.has(key)) knownAsks.delete(key);
      for (const key of [...knownResults]) if (!resultsNow.has(key)) knownResults.delete(key);
      if (fresh.length > 0 && !signal.aborted && (await notificationsOn())) {
        for (const item of fresh) attention.fire(item);
      }
    }
  }

  async function askOutcomes(
    client: ANetInboxClient,
    askIds: readonly string[],
  ): Promise<Map<string, ANetInboxAskOutcome>> {
    const outcomes = new Map<string, ANetInboxAskOutcome>();
    await Promise.all(
      askIds.slice(-TASK_ASK_OUTCOME_LIMIT).map(async (id) => {
        try {
          outcomes.set(id, mapAskOutcome(await client.readAsk({ id })));
        } catch {
          // 读不到的结局（请求已被清理）：详情中显示为未知。
        }
      }),
    );
    return outcomes;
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
      if (request === null || typeof request !== "object") throw invalidRequest("request");
      const body = answerBodyOf(request);
      return withInbox(async (client) => ({
        answer: await refusalAware<ANetInboxAnswerResult>(
          async () => mapAnswerAck(await client.answer(body)),
          (error) => ({ outcome: "refused" as const, reason: error.code, by: null }),
        ),
      }));
    },
    listTasks: async (request) => {
      const state = request?.state;
      if (state !== "open" && state !== "ended" && state !== "all") throw invalidRequest("state");
      return withInbox(async (client) => {
        try {
          const tasks = await client.tasks({ state, limit: TASK_LIST_LIMIT });
          return {
            supported: true,
            tasks: tasks.map((task) => mapTask(task, sessionOfTask(task.id))),
          };
        } catch (error) {
          if (isUnsupported(error)) return { supported: false, tasks: [] };
          throw error;
        }
      });
    },
    getTask: async (request) => {
      const id = checkId(request?.id, "id", MAX_ID_LENGTH, false);
      return withInbox(async (client) => {
        try {
          const [detail, status] = await Promise.all([client.task(id), client.status()]);
          const outcomes = await askOutcomes(
            client,
            detail.asks.map((ask) => ask.id),
          );
          return {
            detail: mapTaskDetail(detail, sessionOfTask(id), outcomes, status.name),
            reason: null,
          };
        } catch (error) {
          if (isUnsupported(error)) return { detail: null, reason: "unsupported" };
          if (
            error instanceof ANetInboxApiError &&
            error.httpStatus >= 400 &&
            error.httpStatus < 500
          ) {
            return { detail: null, reason: error.code };
          }
          throw error;
        }
      });
    },
    sendTaskMessage: async (request) => {
      const id = checkId(request?.id, "id", MAX_ID_LENGTH, false);
      const text = checkText(request?.text);
      return withInbox(async (client) => ({
        sent: await refusalAware<ANetInboxTaskMessageResult>(
          async () => {
            const sent = await client.taskMessage(id, { text });
            return {
              outcome: sent.task === "accepted" ? ("accepted" as const) : ("input" as const),
              id: sent.id,
              reason: null,
            };
          },
          (error) => ({ outcome: "refused" as const, id: null, reason: error.code }),
        ),
      }));
    },
    cancelTask: async (request) => {
      const id = checkId(request?.id, "id", MAX_ID_LENGTH, false);
      return withInbox(async (client) => ({
        action: await refusalAware<ANetInboxTaskActionResult>(
          async () => {
            await client.cancelTask(id);
            return { outcome: "done" as const, id, reason: null };
          },
          (error) => ({ outcome: "refused" as const, id: null, reason: error.code }),
        ),
      }));
    },
    startHeldMessages: async (request) => {
      const id = checkId(request?.id, "id", MAX_ID_LENGTH, false);
      return withInbox(async (client) => ({
        action: await refusalAware<ANetInboxTaskActionResult>(
          async () => {
            const started = await client.followupTask(id);
            return { outcome: "done" as const, id: started.id, reason: null };
          },
          (error) => ({ outcome: "refused" as const, id: null, reason: error.code }),
        ),
      }));
    },
    getRouting: () =>
      withInbox(async (client) => {
        try {
          return { routing: mapRouting(await client.routing()) };
        } catch (error) {
          if (isUnsupported(error)) return { routing: null };
          throw error;
        }
      }),
    updateRouting: async (request) => {
      const change = checkRoutingChange(request?.change);
      const patch = routingPatchOf(change);
      return withInbox(async (client) => ({
        update: await refusalAware<ANetInboxRoutingResult>(
          async () => ({
            outcome: "saved" as const,
            reason: null,
            routing: mapRouting(
              Object.keys(patch).length > 0
                ? await client.patchRouting(patch)
                : await client.routing(),
            ),
          }),
          (error) => ({
            outcome: "refused" as const,
            reason: refusalReasonOf(error),
            routing: null,
          }),
        ),
      }));
    },
    resetRouting: () =>
      withInbox(async (client) => ({
        update: await refusalAware<ANetInboxRoutingResult>(
          async () => ({
            outcome: "saved" as const,
            reason: null,
            routing: mapRouting(await client.resetRouting()),
          }),
          (error) => ({
            outcome: "refused" as const,
            reason: refusalReasonOf(error),
            routing: null,
          }),
        ),
      })),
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
    onDidAnswerInteraction: options.interactionAnswers ?? Event.None,
    onDidRequestAttention: attention.event,
  };
}
