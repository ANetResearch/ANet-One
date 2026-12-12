import {
  ANET_INBOX_GRANT_DEFAULT_DAYS,
  ANET_INBOX_PEER_MAYS,
  grantRequestProblems,
  type ANetInboxGrant,
  type ANetInboxGrantProblem,
  type ANetInboxGrantRequest,
  type ANetInboxPeerMay,
} from "@anet-one/services";

/**
 * 协作授权（纯函数；specs/anet-inbox-link.md「Collaborators」）：表单的整理与检查（与 Inbox 的规则
 * 相同，由服务包的 grantRequestProblems 给出）、协作者一方的命令、列表顺序与文案键。
 */

export { ANET_INBOX_PEER_MAYS } from "@anet-one/services";

/** 表单提供的期限（天）；缺省 7 天，至多 30 天。 */
export const ANET_GRANT_DURATIONS: readonly number[] = [1, 7, 14, 30];
export const ANET_GRANT_DEFAULT_DURATION = ANET_INBOX_GRANT_DEFAULT_DAYS;

export interface ANetGrantForm {
  readonly aid: string;
  readonly label: string;
  /** 线程名，以逗号、空白或换行分隔。 */
  readonly threads: string;
  readonly may: readonly ANetInboxPeerMay[];
  readonly days: number;
}

export const EMPTY_GRANT_FORM: ANetGrantForm = {
  aid: "",
  label: "",
  threads: "",
  may: ["view"],
  days: ANET_GRANT_DEFAULT_DURATION,
};

/** 线程输入拆为线程名：逗号、空白与换行分隔，空项去掉。 */
export function threadListOf(text: string): string[] {
  return text
    .split(/[\s,]+/u)
    .map((entry) => entry.trim())
    .filter((entry) => entry !== "");
}

export function grantRequestOf(form: ANetGrantForm): ANetInboxGrantRequest {
  return {
    aid: form.aid.trim(),
    label: form.label,
    threads: threadListOf(form.threads),
    // 按固定顺序发送。
    may: ANET_INBOX_PEER_MAYS.filter((may) => form.may.includes(may)),
    days: form.days,
  };
}

/** 表单的问题（按 Inbox 的规则）；为空时可以发送。 */
export function grantFormProblemsOf(
  form: ANetGrantForm,
  context: {
    readonly nowSeconds: number;
    readonly ownAid: string | null;
    readonly deviceAids: readonly string[];
  },
): readonly ANetInboxGrantProblem[] {
  return grantRequestProblems(grantRequestOf(form), context).problems;
}

/** 表单字段与问题的对应：用于把说明放在对应字段下。 */
export type ANetGrantField = "aid" | "label" | "threads" | "may" | "days";

export function grantProblemFieldOf(problem: ANetInboxGrantProblem): ANetGrantField {
  switch (problem.kind) {
    case "aid":
    case "aid_own":
    case "aid_device":
      return "aid";
    case "label":
      return "label";
    case "thread":
    case "threads":
      return "threads";
    case "may":
      return "may";
    case "duration":
      return "days";
  }
}

export function grantProblemMessageId(problem: ANetInboxGrantProblem): string {
  return `anetLink.collaborators.problem.${problem.kind}`;
}

const KNOWN_REFUSALS = new Set([
  "bad_grant",
  "node_unavailable",
  "node_refused",
  "unknown_request",
  "unsupported",
  "remote_read_only",
]);

export function grantRefusalMessageId(reason: string | null): string {
  return reason && KNOWN_REFUSALS.has(reason)
    ? `anetLink.collaborators.refusal.${reason}`
    : "anetLink.collaborators.refusal.other";
}

/** 单引号包住的 shell 参数（名称可含任何字符）。 */
function shellQuote(value: string): string {
  return `'${value.replaceAll("'", "'\\''")}'`;
}

/**
 * 协作者只用 ANet Inbox（没有 ANet One）时，在其电脑上把本机加为另一个人的电脑的命令。
 * 有 ANet One 时用「添加电脑」中的「另一个人的电脑」。
 */
export function collaboratorCommandOf(ownAid: string, ownName: string): string {
  const name = ownName.trim() || ownAid.slice(0, 12);
  return `anet-inbox upstreams add ${ownAid} --name ${shellQuote(name)} --peer`;
}

const STATE_RANK: Record<ANetInboxGrant["state"], number> = { active: 0, expired: 1, revoked: 2 };

/** 有效的授权在前，其次已到期、已撤销；同类中新的在前。 */
export function sortGrantsForDisplay(grants: readonly ANetInboxGrant[]): ANetInboxGrant[] {
  return [...grants].sort(
    (a, b) =>
      STATE_RANK[a.state] - STATE_RANK[b.state] ||
      b.created - a.created ||
      a.id.localeCompare(b.id),
  );
}

export function mayMessageId(may: string): string {
  return (ANET_INBOX_PEER_MAYS as readonly string[]).includes(may)
    ? `anetLink.collaborators.may.${may}`
    : "anetLink.collaborators.may.other";
}
