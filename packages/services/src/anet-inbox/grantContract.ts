import { clipUtf8, cleanInboxName, isInboxAid, isThreadName } from "./remoteContract.js";
import type { ANetInboxReply } from "./types.js";

/**
 * 协作授权（ANet Inbox 0.3.0，core/peer.go）：允许另一个人的电脑在本机指定的线程中查看任务、
 * 回答低风险请求（只一次）、给任务发消息或提交新任务。授权只能在本机上创建；规则与 Inbox 相同，
 * 界面与服务在发送前检查，Inbox 仍会再检查一次。
 */

/** 授权可给的权限。 */
export const ANET_INBOX_PEER_MAYS = ["view", "answer", "message", "submit"] as const;
export type ANetInboxPeerMay = (typeof ANET_INBOX_PEER_MAYS)[number];

/** 授权的上限：至多 30 天、缺省 7 天、1–16 个线程；协作者只能允许风险 0。 */
export const ANET_INBOX_GRANT_MAX_DAYS = 30;
export const ANET_INBOX_GRANT_DEFAULT_DAYS = 7;
export const ANET_INBOX_GRANT_MAX_THREADS = 16;
const LABEL_MAX_BYTES = 32;
const DAY_SECONDS = 86_400;

/** 一个协作授权（store.Grant 的 peer 类）。 */
export interface ANetInboxGrant {
  readonly id: string;
  /** 协作者电脑的节点 AID。 */
  readonly aid: string;
  readonly label: string;
  readonly threads: readonly string[];
  readonly may: readonly string[];
  /** 到期时间，Unix 秒。 */
  readonly until: number;
  readonly created: number;
  /** 撤销时间；未撤销为 null。 */
  readonly revoked: number | null;
  /** active：有效；expired：已到期；revoked：已撤销。 */
  readonly state: "active" | "expired" | "revoked";
}

export interface ANetInboxGrantRequest {
  readonly aid: string;
  readonly label: string;
  readonly threads: readonly string[];
  readonly may: readonly string[];
  /** 1–30 天；与 until 二选一，都不给时为 7 天。 */
  readonly days?: number;
  /** 到期时间（Unix 秒），在此后 30 天之内。 */
  readonly until?: number;
}

/** 请求不合 Inbox 规则之处；thread 给出不合格的线程名。 */
export type ANetInboxGrantProblem =
  | { readonly kind: "aid" }
  | { readonly kind: "aid_own" }
  | { readonly kind: "aid_device" }
  | { readonly kind: "label" }
  | { readonly kind: "thread"; readonly thread: string }
  | { readonly kind: "threads" }
  | { readonly kind: "may" }
  | { readonly kind: "duration" };

/** 发送给 Inbox 的请求（已整理：去空白、去重、名称清理与截断）。 */
export interface ANetInboxGrantBody {
  readonly aid: string;
  readonly label: string;
  readonly threads: string[];
  readonly may: string[];
  readonly max_risk: 0;
  readonly days?: number;
  readonly until?: number;
}

/**
 * 按 Inbox 的规则检查授权请求（GrantPeer）：AID 格式，不是本机节点、不是本人设备组的设备；
 * 名称清理后非空（至多 32 字节）；1–16 个线程名，各为 1–32 个 [A-Za-z0-9._:-]（不是模式）；
 * 权限为 view、answer、message、submit 的非空子集；期限为 1–30 天或此后 30 天内的时间，不能都给。
 * 没有问题时 body 为整理后的请求。
 */
export function grantRequestProblems(
  request: ANetInboxGrantRequest,
  context: {
    readonly nowSeconds: number;
    readonly ownAid?: string | null;
    readonly deviceAids?: readonly string[];
  },
): {
  readonly problems: readonly ANetInboxGrantProblem[];
  readonly body: ANetInboxGrantBody | null;
} {
  const problems: ANetInboxGrantProblem[] = [];
  const aid = typeof request?.aid === "string" ? request.aid.trim() : "";
  if (!isInboxAid(aid)) problems.push({ kind: "aid" });
  else if (context.ownAid && aid === context.ownAid) problems.push({ kind: "aid_own" });
  else if (context.deviceAids?.includes(aid)) problems.push({ kind: "aid_device" });
  const label =
    typeof request?.label === "string"
      ? clipUtf8(cleanInboxName(request.label), LABEL_MAX_BYTES)
      : "";
  if (label === "") problems.push({ kind: "label" });
  const threads: string[] = [];
  for (const raw of Array.isArray(request?.threads) ? request.threads : []) {
    const thread = typeof raw === "string" ? raw.trim() : "";
    if (!isThreadName(thread)) {
      problems.push({ kind: "thread", thread: typeof raw === "string" ? raw : "" });
      continue;
    }
    if (!threads.includes(thread)) threads.push(thread);
  }
  if (threads.length === 0 || threads.length > ANET_INBOX_GRANT_MAX_THREADS) {
    if (!problems.some((problem) => problem.kind === "thread")) problems.push({ kind: "threads" });
  }
  const may: string[] = [];
  let mayValid = Array.isArray(request?.may);
  for (const raw of mayValid ? request.may : []) {
    const entry = typeof raw === "string" ? raw.trim() : "";
    if (!(ANET_INBOX_PEER_MAYS as readonly string[]).includes(entry)) mayValid = false;
    else if (!may.includes(entry)) may.push(entry);
  }
  if (!mayValid || may.length === 0) problems.push({ kind: "may" });
  const { days, until } = request ?? {};
  let duration: { days?: number; until?: number } | null = null;
  if (days !== undefined && until !== undefined) duration = null;
  else if (until !== undefined) {
    duration =
      Number.isInteger(until) &&
      until > context.nowSeconds &&
      until <= context.nowSeconds + ANET_INBOX_GRANT_MAX_DAYS * DAY_SECONDS
        ? { until }
        : null;
  } else {
    const value = days ?? ANET_INBOX_GRANT_DEFAULT_DAYS;
    duration =
      Number.isInteger(value) && value >= 1 && value <= ANET_INBOX_GRANT_MAX_DAYS
        ? { days: value }
        : null;
  }
  if (duration === null) problems.push({ kind: "duration" });
  return {
    problems,
    body:
      problems.length === 0 && duration
        ? { aid, label, threads, may, max_risk: 0, ...duration }
        : null,
  };
}

/** 创建授权的结果：已创建，或被拒绝（本机检查的问题，或 Inbox 的原因）。 */
export interface ANetInboxGrantResult {
  readonly outcome: "created" | "refused";
  /** bad_grant、node_unavailable、node_refused、unsupported、remote_read_only 等。 */
  readonly reason: string | null;
  /** Inbox 对原因的说明（英文），只用于显示。 */
  readonly detail: string | null;
  readonly problems: readonly ANetInboxGrantProblem[];
  readonly grant: ANetInboxGrant | null;
}

export interface ANetInboxGrantRevokeResult {
  readonly outcome: "revoked" | "refused";
  /** unknown_request（不在有效期内）、unsupported、remote_read_only 等。 */
  readonly reason: string | null;
}

/** 协作授权：列表、创建与撤销（Inbox 0.3.0 起）。 */
export interface IANetInboxGrantOperations {
  /** 协作授权，新的在前；all 为 true 时含已到期与已撤销的。Inbox 不提供时 supported 为 false。 */
  listGrants(request: {
    readonly all: boolean;
  }): Promise<
    ANetInboxReply<{ readonly supported: boolean; readonly grants: readonly ANetInboxGrant[] }>
  >;
  createGrant(
    request: ANetInboxGrantRequest,
  ): Promise<ANetInboxReply<{ readonly result: ANetInboxGrantResult }>>;
  revokeGrant(request: {
    readonly id: string;
  }): Promise<ANetInboxReply<{ readonly result: ANetInboxGrantRevokeResult }>>;
}
