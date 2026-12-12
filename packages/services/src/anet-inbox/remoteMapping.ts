import type { ANetInboxMessage } from "./contract.js";
import { mapAskMessage, mapMessageBody, mapTaskProgress, sessionFieldsOf } from "./inboxMapping.js";
import type {
  ANetInboxComputer,
  ANetInboxComputerCheck,
  ANetInboxComputerRef,
  ANetInboxRemoteAsk,
  ANetInboxRemoteSent,
  ANetInboxRemoteTask,
  ANetInboxRemoteTaskDetail,
} from "./remoteContract.js";
import type {
  WireHello,
  WireMirrorDetail,
  WireMirrorTask,
  WireRemoteRow,
  WireUpstreamEntry,
} from "./remoteWire.js";

/** Inbox 中其他电脑的应答到服务合同的纯映射；空字符串统一为 null。 */

const textOrNull = (value: string | undefined): string | null => (value ? value : null);

/** 本机加入的电脑，附镜像中未结束的任务与等待本人的请求个数。 */
export function mapComputers(
  upstreams: readonly WireUpstreamEntry[],
  openTasks: readonly WireMirrorTask[],
): ANetInboxComputer[] {
  return upstreams.map((upstream) => {
    const tasks = openTasks.filter((task) => task.inbox === upstream.aid);
    return {
      aid: upstream.aid,
      name: upstream.name || upstream.aid,
      added: upstream.added ?? 0,
      peer: upstream.peer === true,
      openTasks: tasks.length,
      waiting: tasks.reduce((sum, task) => sum + (task.waiting?.length ?? 0), 0),
    };
  });
}

/** 检查的应答：对方 Inbox 的描述与它为本机记录的合同版本。 */
export function mapComputerCheck(hello: WireHello): ANetInboxComputerCheck {
  return {
    outcome: "reachable",
    reason: null,
    detail: null,
    name: textOrNull(hello.inbox?.name),
    version: textOrNull(hello.inbox?.version),
    contract: textOrNull(hello.inbox?.contract),
    features: hello.inbox?.features ?? [],
    // 对方记录的合同版本为空表示 1.0（store.Device.Contract）。
    registeredContract: hello.device ? (textOrNull(hello.device.contract) ?? "1.0") : null,
  };
}

/** 电脑的引用：名称与 peer 取自 /v1/upstreams，缺少时取自任务本身。 */
export function computerRefOf(
  aid: string,
  computers: ReadonlyMap<string, ANetInboxComputerRef>,
  fallback: { readonly name?: string; readonly peer?: boolean } = {},
): ANetInboxComputerRef {
  return computers.get(aid) ?? { aid, name: fallback.name || aid, peer: fallback.peer === true };
}

export function computerRefsOf(upstreams: readonly WireUpstreamEntry[]): ANetInboxComputerRef[] {
  return upstreams.map((upstream) => ({
    aid: upstream.aid,
    name: upstream.name || upstream.aid,
    peer: upstream.peer === true,
  }));
}

/** 镜像中的任务到界面的任务：state 已是 queued、running、waiting 或结束状态。 */
export function mapRemoteTask(
  task: WireMirrorTask,
  computer: ANetInboxComputerRef,
): ANetInboxRemoteTask {
  return {
    id: task.id,
    thread: task.thread ?? "",
    title: task.title || task.thread || task.id,
    text: null,
    state: task.state,
    app: textOrNull(task.app),
    agent: textOrNull(task.agent),
    from: textOrNull(task.from),
    after: textOrNull(task.after),
    created: task.started && task.started > 0 ? task.started : task.created,
    updated: task.updated,
    progress: mapTaskProgress(task.progress),
    result: textOrNull(task.result),
    waiting: task.waiting ?? [],
    held: 0,
    session: null,
    ...sessionFieldsOf(task),
    computer,
    host: textOrNull(task.host),
  };
}

const SENT_STATES = new Set(["sent", "delivered", "refused", "failed"]);

/** verdict 是 JSON 文本；读不出时为 undefined。 */
function parseVerdict(raw: string | undefined): unknown {
  if (!raw) return undefined;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return undefined;
  }
}

function reasonOf(verdict: unknown): string | null {
  if (verdict === null || typeof verdict !== "object") return null;
  const record = verdict as Record<string, unknown>;
  for (const key of ["reason", "error"]) {
    const value = record[key];
    if (typeof value === "string" && value !== "") return value;
  }
  return null;
}

function mapSent(row: WireRemoteRow): ANetInboxRemoteSent {
  const kind = row.kind === "task" ? (row.message.reply_to ? "cancel" : "task") : ("text" as const);
  return {
    id: row.id,
    kind,
    text: row.message.text ?? "",
    at: row.message.at,
    state: row.state,
    reason:
      row.state === "refused" || row.state === "failed"
        ? reasonOf(parseVerdict(row.verdict))
        : null,
  };
}

/**
 * 镜像中的任务详情：请求（state 为镜像中的状态，verdict 为那台电脑的确认或关闭）、本机发出的内容
 * 与投递结果，其余为那台电脑发来的消息。没有 Agent 名称的文字是本人在其他设备上写的（Inbox 转发
 * 本人的文字时不带 Agent）。
 */
export function mapRemoteTaskDetail(
  detail: WireMirrorDetail,
  computer: ANetInboxComputerRef,
): ANetInboxRemoteTaskDetail {
  const messages: ANetInboxMessage[] = [];
  const asks: ANetInboxRemoteAsk[] = [];
  const sent: ANetInboxRemoteSent[] = [];
  for (const row of detail.messages) {
    if (row.message.ask) {
      const ask = mapAskMessage(row.message, {
        id: row.id,
        inbox: computer.aid,
        inboxName: computer.name,
        state: row.state,
        received: row.received,
        verdict: parseVerdict(row.verdict),
      });
      if (ask) asks.push({ ask });
      continue;
    }
    if (SENT_STATES.has(row.state) && (row.kind === "text" || row.kind === "task")) {
      sent.push(mapSent(row));
      continue;
    }
    const ownerText =
      (row.kind === "text" || row.kind === "voice" || row.kind === "quick") && !row.message.agent;
    messages.push({
      ...mapMessageBody(row.message),
      direction: ownerText ? "in" : "out",
      peer: null,
      inbox: computer.aid,
      inboxName: computer.name,
      received: row.received,
    });
  }
  return { task: mapRemoteTask(detail.task, computer), messages, asks, sent };
}
