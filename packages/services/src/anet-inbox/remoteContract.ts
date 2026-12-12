import type { Event } from "@anet-one/rpc";
import type { ANetInboxTask } from "./taskContract.js";
import type { ANetInboxAsk, ANetInboxMessage, ANetInboxReply } from "./types.js";

/**
 * ANet Inbox 服务合同（contract.ts 的 IANetInboxService）中其他电脑的部分（Inbox 0.3.0 起；
 * specs/anet-inbox-link.md「Other computers」）：本机作为成员加入的其他电脑（上游 Inbox）。
 * IANetInboxService 继承 IANetInboxComputerOperations，对外只经 contract.ts 导出。
 *
 * Inbox 0.2.0 没有这些本机接口：读取报告 supported 为 false（Inbox 的 404 或 405），修改以
 * unsupported 拒绝。本服务不保存任何电脑的数据；检查与刷新的结果只返回给调用方。
 */

/** 本机加入的一台电脑（GET /v1/upstreams），附镜像中的任务计数。 */
export interface ANetInboxComputer {
  /** 那台电脑上 anet 节点的 AID。 */
  readonly aid: string;
  readonly name: string;
  /** 加入时间，Unix 秒。 */
  readonly added: number;
  /** 另一个人的电脑（经对方的协作授权）；本人的电脑为 false。 */
  readonly peer: boolean;
  /** 镜像中未结束的任务数（至多读 200 个）。 */
  readonly openTasks: number;
  /** 这些任务中等待本人回答的请求数。 */
  readonly waiting: number;
}

/** 任务与请求所属的电脑。 */
export interface ANetInboxComputerRef {
  readonly aid: string;
  readonly name: string;
  readonly peer: boolean;
}

/** 对电脑的一次操作（加入、添加、移除、刷新）的结果。 */
export interface ANetInboxComputerActionResult {
  /** done：已完成；refused：Inbox 拒绝（原因见 reason，Inbox 的说明见 detail）。 */
  readonly outcome: "done" | "refused";
  /** Inbox 的错误码（bad_pair、no_window、node_unavailable、timeout、unreachable、refused 等）。 */
  readonly reason: string | null;
  /** Inbox 给出的说明（英文，可能含对方 Inbox 的原话），只用于显示。 */
  readonly detail: string | null;
  /** 加入或添加后的电脑；其他操作为 null。 */
  readonly computer: ANetInboxComputer | null;
  /** 刷新时读到的任务数；其他操作为 null。 */
  readonly tasks: number | null;
}

/** 「检查」（POST /v1/upstreams/{aid}/hello）的结果：对方 Inbox 的版本与本机登记的合同版本。 */
export interface ANetInboxComputerCheck {
  /** reachable：对方应答；refused：检查失败（原因见 reason）。 */
  readonly outcome: "reachable" | "refused";
  readonly reason: string | null;
  readonly detail: string | null;
  /** 对方 Inbox 的名称、版本、合同版本与特性。 */
  readonly name: string | null;
  readonly version: string | null;
  readonly contract: string | null;
  readonly features: readonly string[];
  /** 对方为本机记录的合同版本（"1.1" 等）；对方未给出时为 null。 */
  readonly registeredContract: string | null;
}

/** 加入文字的问题：格式不对、已过期、是本机自己的文字。 */
export type ANetInboxJoinTextProblem = "format" | "expired" | "own";

/** 加入文字（另一台电脑上 `anet-inbox pair` 显示的文字）中给本人确认的部分；配对码不在其中。 */
export type ANetInboxJoinText =
  | {
      readonly ok: true;
      readonly aid: string;
      /** 文字中的电脑名称；没有时为 null。 */
      readonly name: string | null;
      /** 配对窗口关闭的时间，Unix 秒；没有时为 null。 */
      readonly expires: number | null;
    }
  | { readonly ok: false; readonly problem: ANetInboxJoinTextProblem };

const JOIN_TEXT_PREFIX = "anet-inbox:1;";
const MAX_JOIN_TEXT_LENGTH = 512;
const MAX_NAME_BYTES = 32;

function utf8Bytes(value: string): number {
  return new TextEncoder().encode(value).length;
}

/** 按 UTF-8 字节截断，不拆开字符（与 Inbox 的 contract.Clip 一致）。 */
export function clipUtf8(value: string, maxBytes: number): string {
  let out = "";
  for (const character of value) {
    if (utf8Bytes(out + character) > maxBytes) break;
    out += character;
  }
  return out;
}

/** 去掉控制字符并合并空白（Inbox 对名称与标签的清理）。 */
export function cleanInboxName(value: string): string {
  const visible = Array.from(value, (character) => {
    const code = character.codePointAt(0) ?? 0;
    return code < 0x20 || (code >= 0x7f && code <= 0x9f) ? " " : character;
  }).join("");
  return visible.replace(/\s+/g, " ").trim();
}

/**
 * 读取加入文字（与 Inbox 的 contract.ParsePairText 相同的规则：前缀 `anet-inbox:1;`，aid 以 b 开头
 * 且至少 40 个字符，配对码去掉空格与连字符后为 10 个字符）。只返回给本人确认的部分。
 */
export function readInboxJoinText(
  text: string,
  context: { readonly nowSeconds: number; readonly ownAid?: string | null },
): ANetInboxJoinText {
  const trimmed = typeof text === "string" ? text.trim() : "";
  if (!trimmed.startsWith(JOIN_TEXT_PREFIX) || trimmed.length > MAX_JOIN_TEXT_LENGTH) {
    return { ok: false, problem: "format" };
  }
  let aid = "";
  let code = "";
  let name = "";
  let expires: number | null = null;
  for (const field of trimmed.slice(JOIN_TEXT_PREFIX.length).split(";")) {
    const at = field.indexOf("=");
    const key = at < 0 ? field : field.slice(0, at);
    const value = at < 0 ? "" : field.slice(at + 1);
    if (key === "aid") aid = value;
    else if (key === "code") code = value.toUpperCase().replace(/[ -]/g, "");
    else if (key === "name") name = value;
    else if (key === "exp") {
      const parsed = Number.parseInt(value, 10);
      expires = Number.isFinite(parsed) && parsed > 0 ? parsed : null;
    }
  }
  if (!aid.startsWith("b") || aid.length < 40 || [...code].length !== 10) {
    return { ok: false, problem: "format" };
  }
  if (context.ownAid && aid === context.ownAid) return { ok: false, problem: "own" };
  if (expires !== null && context.nowSeconds > expires) return { ok: false, problem: "expired" };
  const shown = clipUtf8(cleanInboxName(name), MAX_NAME_BYTES);
  return { ok: true, aid, name: shown || null, expires };
}

/** anet 节点的 AID（与 Inbox 的 contract.ValidAID 相同：59 个字符，bafy 开头，base32 小写）。 */
export function isInboxAid(value: string): boolean {
  return /^bafy[a-z2-7]{55}$/.test(value);
}

/** 另一个人的电脑的名称：清理后 1–32 字节。 */
export function isComputerNameValid(value: string): boolean {
  const name = cleanInboxName(value);
  return name.length > 0 && utf8Bytes(name) <= MAX_NAME_BYTES;
}

/** 会话线程名（与 Inbox 的 contract.ValidToken 相同：1–32 个 [A-Za-z0-9._:-]，不是模式）。 */
export function isThreadName(value: string): boolean {
  return /^[A-Za-z0-9._:-]{1,32}$/.test(value);
}

/**
 * 另一台电脑的一个任务（Inbox 的镜像，GET /v1/upstreams/tasks）。字段与本机任务相同：state 为
 * queued、running、waiting、done、failed、cancelled；held 总为 0，session 总为 null。
 */
export interface ANetInboxRemoteTask extends ANetInboxTask {
  readonly computer: ANetInboxComputerRef;
  /** 任务对象给出的电脑名称；没有时为 null。 */
  readonly host: string | null;
}

/** 另一台电脑的一个请求及其在本机镜像中的状态。 */
export interface ANetInboxRemoteAsk {
  /** inbox 为那台电脑的 AID；state 为 waiting、answering、answered、closed、expired、refused。 */
  readonly ask: ANetInboxAsk;
}

/** 本机发给那台电脑的内容（本人的消息、取消请求、新任务）及其投递结果。 */
export interface ANetInboxRemoteSent {
  readonly id: string;
  readonly kind: "text" | "cancel" | "task";
  readonly text: string;
  readonly at: number;
  /** sent、delivered、refused、failed。 */
  readonly state: string;
  /** 被拒绝或投递失败的原因；其他为 null。 */
  readonly reason: string | null;
}

/** 另一台电脑的任务详情：那台电脑发来的消息、请求，以及本机发出的内容；旧的在前。 */
export interface ANetInboxRemoteTaskDetail {
  readonly task: ANetInboxRemoteTask;
  /** Agent 的文字、通知、结果与最新进度，以及本人在其他设备上写的文字（direction in）。 */
  readonly messages: readonly ANetInboxMessage[];
  readonly asks: readonly ANetInboxRemoteAsk[];
  readonly sent: readonly ANetInboxRemoteSent[];
}

/** 发往另一台电脑的消息、取消或新任务：已排队（结果稍后出现在镜像中）或被 Inbox 拒绝。 */
export interface ANetInboxRemoteSendResult {
  readonly outcome: "sent" | "refused";
  readonly id: string | null;
  readonly reason: string | null;
  readonly detail: string | null;
}

/** 面板的变化信号：序号改变（新的请求、镜像中任务的变化、回答的确认等）；不含内容。 */
export interface ANetInboxPanelChange {
  readonly seq: number;
}

/** 另一台电脑的任务：列表、详情、消息、取消与新任务（Inbox 0.3.0 起）。 */
export interface IANetInboxRemoteTaskOperations {
  /** 镜像中的任务，新的在前；Inbox 不提供时 supported 为 false、列表为空。computers 为全部电脑。 */
  listRemoteTasks(request: {
    readonly state: "open" | "ended" | "all";
    /** 只列一台电脑的任务；缺省为全部。 */
    readonly computer?: string;
  }): Promise<
    ANetInboxReply<{
      readonly supported: boolean;
      readonly computers: readonly ANetInboxComputerRef[];
      readonly tasks: readonly ANetInboxRemoteTask[];
    }>
  >;
  /**
   * 一个任务的详情。refresh 为 true 时先经查询代理从那台电脑读取（至多约 20 秒）；读不到时
   * detail 为 null，reason 给出原因（timeout、unreachable、unknown_request 等）。
   */
  getRemoteTask(request: {
    readonly computer: string;
    readonly id: string;
    readonly refresh?: boolean;
  }): Promise<
    ANetInboxReply<{
      readonly detail: ANetInboxRemoteTaskDetail | null;
      readonly reason: string | null;
      /** Inbox 对 reason 的说明（英文），只用于显示。 */
      readonly explanation: string | null;
    }>
  >;
  /** 本人发给那台电脑上任务的文字（POST /v1/upstreams/{aid}/tasks/{id}/message）。 */
  sendRemoteTaskMessage(request: {
    readonly computer: string;
    readonly id: string;
    readonly text: string;
  }): Promise<ANetInboxReply<{ readonly sent: ANetInboxRemoteSendResult }>>;
  /** 请那台电脑取消任务（POST /v1/upstreams/{aid}/tasks/{id}/cancel）。 */
  cancelRemoteTask(request: {
    readonly computer: string;
    readonly id: string;
  }): Promise<ANetInboxReply<{ readonly sent: ANetInboxRemoteSendResult }>>;
  /** 给那台电脑一个新任务（POST /v1/upstreams/{aid}/tasks）；thread 为空时用其缺省线程。 */
  submitRemoteTask(request: {
    readonly computer: string;
    readonly thread: string;
    readonly text: string;
  }): Promise<ANetInboxReply<{ readonly sent: ANetInboxRemoteSendResult }>>;
  /**
   * 面板变化的信号（Host 以 GET /v1/panel?since&wait=60 长轮询，只在有订阅者时进行）。界面据此
   * 立即重读其他电脑的任务；Inbox 停止时不连接，30 秒后再检查套接字。
   */
  readonly onDidChangePanel: Event<ANetInboxPanelChange>;
}

/** 其他电脑：列表、加入、添加、检查、刷新与移除。 */
export interface IANetInboxComputerOperations {
  /** 本机加入的电脑（Inbox 0.3.0 起）；Inbox 不提供时 supported 为 false、列表为空。 */
  listComputers(): Promise<
    ANetInboxReply<{
      readonly supported: boolean;
      readonly computers: readonly ANetInboxComputer[];
    }>
  >;
  /**
   * 以另一台电脑的加入文字加入它的设备组（POST /v1/upstreams/join）：本机成为那台电脑的合同 1.1
   * 桌面设备。手机远控的受限实例拒绝（remote_read_only）。
   */
  joinComputer(request: {
    readonly text: string;
  }): Promise<ANetInboxReply<{ readonly action: ANetInboxComputerActionResult }>>;
  /**
   * 添加另一个人的电脑（POST /v1/upstreams，peer）：对方已为本机的 AID 做了协作授权。
   * 手机远控的受限实例拒绝（remote_read_only）。
   */
  addPeerComputer(request: {
    readonly aid: string;
    readonly name: string;
  }): Promise<ANetInboxReply<{ readonly action: ANetInboxComputerActionResult }>>;
  /**
   * 检查一台电脑并向它声明本机为合同 1.1 的桌面设备（POST /v1/upstreams/{aid}/hello，至多约
   * 20 秒）。手机远控的受限实例拒绝（remote_read_only）。
   */
  checkComputer(request: {
    readonly aid: string;
  }): Promise<ANetInboxReply<{ readonly check: ANetInboxComputerCheck }>>;
  /** 经查询代理把那台电脑的任务列表读入镜像（POST /v1/upstreams/{aid}/tasks/refresh）。 */
  refreshComputer(request: {
    readonly aid: string;
  }): Promise<ANetInboxReply<{ readonly action: ANetInboxComputerActionResult }>>;
  /**
   * 离开一台电脑（POST /v1/upstreams/remove）：镜像删除，待发送的内容撤回。手机远控的受限实例
   * 拒绝（remote_read_only）。
   */
  removeComputer(request: {
    readonly aid: string;
  }): Promise<ANetInboxReply<{ readonly action: ANetInboxComputerActionResult }>>;
}
