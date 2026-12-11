import { basename } from "node:path";
import { isProtectionEnabled } from "@anet-one/shared";
import type { WireAskRequest } from "./inboxWire.js";

/**
 * 本机 Agent 的权限请求到 Inbox 请求（POST /v1/ask）的映射（specs/anet-inbox-link.md
 * 「Permission bridge」）。
 *
 * 工具名、摘要、详情与风险的规则逐条取自 Inbox 源码：internal/risk（Classify、Raise）与
 * internal/hooks（终端 Agent 的 PermissionRequest 钩子）；裁剪取自 contract.Clip。
 * 改动这里的规则时必须先对照 Inbox 的同名函数。
 */

/** 一次工具调用的评级：0 低（读取）、1 中（写文件、运行命令）、2 高。 */
export interface ANetInboxToolRating {
  readonly risk: number;
  /** contract.Categories 之一。 */
  readonly category: string;
  /** 一行摘要，供小屏显示。 */
  readonly summary: string;
  readonly reason: string;
}

/** Agent 运行时自报的风险等级（anetOnePermissionRequestParamsSchema.riskLevel）。 */
export type ANetOneRuntimeRiskLevel = "low" | "medium" | "high" | "critical";

const READ_TOOLS = new Set([
  "Read",
  "Glob",
  "Grep",
  "LS",
  "NotebookRead",
  "WebSearch",
  "WebFetch",
  "TodoWrite",
  "ToolSearch",
]);
const WRITE_TOOLS = new Set(["Edit", "Write", "MultiEdit", "NotebookEdit"]);

/** 修改或泄露即为高风险的路径（risk.secretPath，整式不区分大小写）。 */
const SECRET_PATH =
  /(^|\/)(\.ssh|\.gnupg|\.aws|\.kube|\.docker|\.config\/gh|\.netrc|\.npmrc|\.pypirc|\.git-credentials|\.env(\.[a-z0-9_-]+)?|id_[a-z0-9]+|[^/]*\.(pem|key|p12|pfx|keystore)|[^/]*(secret|token|credential|password)[^/]*)($|\/)|^\/etc\/|\/\.anet\/|\/\.anet-inbox\/|\.claude\/settings/i;

/** 删除、外发、修改安全设置、发布或提权的命令（risk.highCmd）。 */
const HIGH_COMMANDS: readonly RegExp[] = [
  /(^|[\s;&|(])(sudo|doas|su)\s/,
  /(^|[\s;&|(])rm\s+(-[a-zA-Z]*[rRf]|--recursive|--force)/,
  /(^|[\s;&|(])(rm|shred|unlink|rmdir|truncate|dd|mkfs[.a-z0-9]*|wipefs|fdisk|parted)\s/,
  /git\s+(push|reset\s+--hard|clean\s+-[a-z]*f|branch\s+-D|filter-branch|filter-repo|rebase)/,
  /(^|[\s;&|(])(ssh|scp|sftp|rsync)\s/,
  /(curl|wget)[^|;&]*(-d\s|--data|-F\s|--form|-T\s|--upload-file|-X\s*(POST|PUT|DELETE|PATCH))/,
  /(curl|wget)[^|;&]*\|\s*(sh|bash|zsh|python[0-9.]*)/,
  /(npm|pnpm|yarn|cargo|twine|gem)\s+publish|docker\s+(push|rm|rmi|system\s+prune)|kubectl\s+(delete|apply)|terraform\s+(apply|destroy)/,
  /(^|[\s;&|(])(kill|pkill|killall|shutdown|reboot|systemctl\s+(stop|disable|mask)|launchctl\s+(unload|remove|bootout))\b/,
  /(^|[\s;&|(])(chmod|chown|chattr)\s+(-R\s+)?(777|[0-7]*7[0-7]{0,2}\s|\+s|u\+s)/,
  /(^|[\s;&|(])(iptables|ufw|nft|setenforce|csrutil|spctl|security\s+delete)/,
  /\b(drop\s+(table|database)|truncate\s+table|delete\s+from)\b/i,
  /gh\s+(release|repo\s+delete|pr\s+merge|api\s+-X)/,
  /(^|\s)>\s*\/dev\/(sd|nvme|disk)/,
];
const READ_SECRET_COMMAND =
  /(cat|less|more|head|tail|cp|base64|xxd|strings|grep)\s[^|;&]*(\.ssh\/|\.pem|\.key\b|id_rsa|id_ed25519|\.env\b|token|secret|credential|\.netrc|\.git-credentials)/i;
const READ_ONLY_COMMAND =
  /^\s*(ls|pwd|cat|head|tail|wc|grep|rg|find|stat|file|du|df|which|whoami|date|echo|git\s+(status|log|diff|show|branch|remote\s+-v)|go\s+(vet|version|env)|node\s+--version|python3?\s+--version)\b[^;&|><]*$/;
const DELETE_WORDS =
  /\brm\b|delete|drop|truncate|shred|unlink|rmdir|destroy|prune|-D\b|reset\s+--hard|clean/;
const SEND_WORDS =
  /push|publish|ssh|scp|rsync|curl|wget|send|post|upload|email|message|deploy|release|merge/;
const OUTSIDE_WORDS = [
  "send",
  "post",
  "publish",
  "delete",
  "remove",
  "pay",
  "transfer",
  "merge",
  "deploy",
  "email",
  "message",
  "upload",
  "write",
];

/** risk.categoryOf */
function categoryOf(value: string): string {
  const low = value.toLowerCase();
  if (low.includes("pay") || low.includes("transfer")) return "pay";
  if (DELETE_WORDS.test(low)) return "delete";
  if (SEND_WORDS.test(low)) return "send";
  return "exec";
}

/** risk.oneLine：折叠空白。 */
function oneLine(value: string): string {
  return value.split(/\s+/).filter(Boolean).join(" ");
}

function stringField(input: unknown, key: string): string {
  if (typeof input !== "object" || input === null) return "";
  const value = (input as Record<string, unknown>)[key];
  return typeof value === "string" ? value : "";
}

/** risk.Classify：为一次工具调用评级。 */
export function classifyToolCall(tool: string, input: unknown): ANetInboxToolRating {
  const str = (key: string) => stringField(input, key);
  if (tool === "Bash" || tool === "PowerShell") {
    const command = str("command").trim();
    const summary = `${tool}: ${oneLine(command)}`;
    if (HIGH_COMMANDS.some((pattern) => pattern.test(command))) {
      return {
        risk: 2,
        category: categoryOf(command),
        summary,
        reason: "destructive, outbound or privileged command",
      };
    }
    if (READ_SECRET_COMMAND.test(command)) {
      return { risk: 2, category: "read", summary, reason: "reads credentials" };
    }
    if (READ_ONLY_COMMAND.test(command)) return { risk: 0, category: "read", summary, reason: "" };
    return { risk: 1, category: "exec", summary, reason: "" };
  }
  if (WRITE_TOOLS.has(tool)) {
    const path = str("file_path") || str("notebook_path");
    const summary = `${tool} ${path}`;
    return SECRET_PATH.test(path)
      ? { risk: 2, category: "write", summary, reason: "changes a credential or security file" }
      : { risk: 1, category: "write", summary, reason: "" };
  }
  if (READ_TOOLS.has(tool)) {
    const target = str("file_path") + str("path") + str("url") + str("pattern");
    const summary = `${tool} ${oneLine(target)}`;
    return tool === "Read" && SECRET_PATH.test(str("file_path"))
      ? { risk: 2, category: "read", summary, reason: "reads credentials" }
      : { risk: 0, category: "read", summary, reason: "" };
  }
  if (tool.startsWith("mcp__")) {
    const low = tool.toLowerCase();
    return OUTSIDE_WORDS.some((word) => low.includes(word))
      ? { risk: 2, category: categoryOf(low), summary: tool, reason: "acts outside this machine" }
      : { risk: 1, category: "other", summary: tool, reason: "" };
  }
  return { risk: 1, category: "other", summary: tool, reason: "" };
}

/** risk.Raise：Agent 自报的风险只能提高评级，不能降低。 */
export function raiseRating(rating: ANetInboxToolRating, reported: number): ANetInboxToolRating {
  if (reported > rating.risk && reported <= 2) {
    return {
      ...rating,
      risk: reported,
      reason: rating.reason || `rated ${reported} by the agent`,
    };
  }
  return rating;
}

const RUNTIME_RISK: Record<ANetOneRuntimeRiskLevel, number> = {
  low: 0,
  medium: 1,
  high: 2,
  critical: 2,
};

/** contract.Clip：按 UTF-8 字节截到 max 以内的字符边界；截短时以省略号结尾（计入 max）。 */
export function clipUtf8(value: string, max: number): string {
  if (max <= 0) return "";
  const bytes = Buffer.from(value, "utf8");
  if (bytes.length <= max) return value;
  const ellipsis = "…";
  const ellipsisBytes = Buffer.byteLength(ellipsis, "utf8");
  if (max < ellipsisBytes) return "";
  let cut = max - ellipsisBytes;
  // UTF-8 续字节为 10xxxxxx：退到字符起点。
  while (cut > 0 && (bytes[cut]! & 0xc0) === 0x80) cut -= 1;
  return (
    bytes
      .subarray(0, cut)
      .toString("utf8")
      .replace(/[ \n\t]+$/, "") + ellipsis
  );
}

/** contract.MaxTextRunes、MaxDetailByte、MaxThreadLen。 */
const MAX_TEXT_BYTES = 4000;
const MAX_DETAIL_BYTES = 4096;
const MAX_THREAD_LENGTH = 32;
const THREAD_TOKEN = /^[A-Za-z0-9._:-]+$/;

/** 与钩子的 thread() 同构：`anet-one:<工作区目录名>`，不是合法标识时退回 `anet-one`。 */
export function permissionThreadOf(workspacePath: string): string {
  const thread = `anet-one:${basename(workspacePath)}`;
  return thread.length <= MAX_THREAD_LENGTH && THREAD_TOKEN.test(thread) ? thread : "anet-one";
}

/** 请求中 ANet One 自己的名称（钩子的 agentName）与来源（钩子的 source）。 */
export const ANET_ONE_ASK_AGENT = "ANet One";
export const ANET_ONE_ASK_SOURCE = "anet-one";

export interface ANetInboxPermissionAskInput {
  readonly toolName: string;
  readonly input: unknown;
  readonly riskLevel: ANetOneRuntimeRiskLevel;
  /** 会话所在的工作区目录；作为详情中的 cwd。 */
  readonly workspacePath: string;
}

function jsonOf(value: unknown): string {
  if (value === undefined) return "";
  try {
    return JSON.stringify(value) ?? "";
  } catch {
    return "";
  }
}

/**
 * 权限请求到 Inbox 请求：摘要为评级的 summary，详情为 `cwd=<工作区>\n<工具输入 JSON>`
 * （钩子的格式），风险取 Inbox 评级与运行时自报等级中较高者。摘要按 contract 的 4000 字符上限
 * 截短（钩子不截短，过长时 Inbox 拒绝请求；这里截短以便长命令也能送达设备）。
 */
export function permissionAskOf(request: ANetInboxPermissionAskInput): WireAskRequest {
  const rated = raiseRating(
    classifyToolCall(request.toolName, request.input),
    RUNTIME_RISK[request.riskLevel] ?? 0,
  );
  // Security and control「Risk classification」关闭时不把请求评为高风险（最高为中），
  // 允许它不再需要本人再次确认（docs/anet/control.rst）。
  const rating =
    rated.risk >= 2 && !isProtectionEnabled("riskConfirmation")
      ? { ...rated, risk: 1, reason: "" }
      : rated;
  let detail = clipUtf8(jsonOf(request.input), MAX_DETAIL_BYTES);
  if (request.workspacePath) {
    detail = clipUtf8(`cwd=${request.workspacePath}\n${detail}`, MAX_DETAIL_BYTES);
  }
  return {
    text: clipUtf8(rating.summary, MAX_TEXT_BYTES),
    thread: permissionThreadOf(request.workspacePath),
    agent: ANET_ONE_ASK_AGENT,
    risk: rating.risk,
    category: rating.category,
    ...(rating.reason ? { reason: rating.reason } : {}),
    ...(detail ? { detail } : {}),
    source: ANET_ONE_ASK_SOURCE,
  };
}
