import {
  promptText,
  TOOL_MCP_FAILED_PROMPT,
  TOOL_MCP_NEEDS_AUTH_PROMPT,
  TOOL_MCP_PENDING_PROMPT,
  TOOL_SEARCH_MISS_FAILED_PROMPT,
  TOOL_SEARCH_MISS_PENDING_PROMPT,
  TOOL_SEARCH_MISS_PROMPT,
} from "@anet-one/shared/prompts";
import { TOOL_SEARCH_NAME, type ToolSearchMcpState } from "@anet-one/contracts";

export const MCP_DIAGNOSTIC_LIMIT = 30;
const DIAGNOSTIC_TEXT_LIMIT = 200;
const DIAGNOSTIC_INPUT_LIMIT = 4096;
const DIAGNOSTIC_REDACTION_LIMIT = 2000;
const SECRET_LABEL =
  "(?:access[-_ ]?|refresh[-_ ]?|id[-_ ]?|client[-_ ]?|api[-_ ]?|x[-_]api[-_ ]?|session[-_ ]?|auth[-_ ]?)?(?:token|key|secret|password|authorization|credential)s?";
const SECRET_VALUE = "([A-Za-z0-9._~+/=%-]{8,})";
const LABEL_BOUNDARY = String.raw`(?:\b|(?<=\\[A-Za-z"']))`;
const OPTIONAL_QUOTE = String.raw`(?:\\*["']|\\+)?`;
const AUTH_VALUE = new RegExp(
  `${LABEL_BOUNDARY}(bearer|basic)[\\s:=：＝]+${OPTIONAL_QUOTE}\\s*${SECRET_VALUE}`,
  "gi",
);
const ASSIGNED_SECRET = new RegExp(
  `${LABEL_BOUNDARY}(${SECRET_LABEL})${OPTIONAL_QUOTE}\\s*[:=：＝]\\s*${OPTIONAL_QUOTE}\\s*${SECRET_VALUE}`,
  "gi",
);
const SECRET_PLACEHOLDER = new RegExp(`^=*(?:${SECRET_LABEL})=*$`, "i");

function isCredential(value: string): boolean {
  return /[0-9._~+/=%-]/.test(value) && !SECRET_PLACEHOLDER.test(value);
}

function redactCredentials(text: string, pattern: RegExp): string {
  let output = "";
  let copiedUntil = 0;
  for (let match; (match = pattern.exec(text)); ) {
    const [, label, value] = match;
    if (!isCredential(value!)) continue;
    // 贪婪取值会吞掉相邻字段；在下一个有效赋值处结束本次匹配，再处理后一个字段。
    const next = Array.from(value!.matchAll(new RegExp(ASSIGNED_SECRET))).find(
      (candidate) => candidate.index! > 0 && isCredential(candidate[2]!),
    );
    if (next) pattern.lastIndex -= value!.length - next.index!;
    output += `${text.slice(copiedUntil, match.index)}${label} [redacted]`;
    if (/\w/.test(text[pattern.lastIndex] ?? "")) output += " ";
    copiedUntil = pattern.lastIndex;
  }
  return output + text.slice(copiedUntil);
}

/** 端点文本仅作诊断；压成单行、移除终端控制与提示标签，并隐藏凭证。 */
export function sanitizeMcpDiagnostic(value: string): string {
  const plain = value
    .normalize("NFKC")
    .slice(0, DIAGNOSTIC_INPUT_LIMIT)
    .replace(/[\uD800-\uDFFF]/gu, " ")
    .replace(
      /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\p{Default_Ignorable_Code_Point}\u2800]|(?!\u0020)\p{Zs}/gu,
      " ",
    )
    .replace(/[<>";‘’‚“”„«»‹›〈〉⟨⟩⟪⟫〈〉《》]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const redacted = redactCredentials(
    redactCredentials(plain.slice(0, DIAGNOSTIC_REDACTION_LIMIT), AUTH_VALUE),
    ASSIGNED_SECRET,
  );
  // UTF-16 截断不能产生半个 emoji；截断发生在脱敏之后，避免暴露凭证前缀。
  const clipped = redacted.slice(0, DIAGNOSTIC_TEXT_LIMIT).replace(/[\uD800-\uDBFF]$/u, "");
  return plain.length > DIAGNOSTIC_REDACTION_LIMIT || redacted.length > DIAGNOSTIC_TEXT_LIMIT
    ? `${clipped}…`
    : redacted;
}

export function mcpFailureLine(server: ToolSearchMcpState["failed"][number]): string {
  return `${server.name}${server.errorCode ? ` (${server.errorCode})` : ""}${server.error ? `: "${server.error}"` : ""}`;
}

function limitedNames(names: readonly string[], separator: string): string {
  const visible = names.slice(0, MCP_DIAGNOSTIC_LIMIT);
  return (
    visible.join(separator) +
    (names.length > MCP_DIAGNOSTIC_LIMIT
      ? `${separator}…and ${names.length - MCP_DIAGNOSTIC_LIMIT} more`
      : "")
  );
}

/**
 * server 名称排序：ASCII 名称在前且彼此按 localeCompare，非 ASCII 名称彼此按码元比较。
 * 修复前非 ASCII 名称也用 localeCompare，排序随运行环境的区域设置变化，公告字节不稳定。
 */
export function compareMcpServerNames(left: string, right: string): number {
  const leftAscii = isAsciiName(left);
  const rightAscii = isAsciiName(right);
  if (leftAscii !== rightAscii) return leftAscii ? -1 : 1;
  if (leftAscii) return left.localeCompare(right);
  return left < right ? -1 : left > right ? 1 : 0;
}
const ASCII_MAX_CODE_UNIT = 0x7f;
function isAsciiName(name: string): boolean {
  for (let index = 0; index < name.length; index++)
    if (name.charCodeAt(index) > ASCII_MAX_CODE_UNIT) return false;
  return true;
}

// 搜索入口名随模式变化；按当前模式写名称，避免 Local 模式提示调用不存在的工具。
export function renderMcpStatus(
  mcp: Pick<ToolSearchMcpState, "pending" | "needsAuth" | "failed">,
  searchName = TOOL_SEARCH_NAME,
): string[] {
  const paragraphs: string[] = [];
  const needsAuth = mcp.needsAuth ?? [];
  if (needsAuth.length)
    paragraphs.push(
      promptText(TOOL_MCP_NEEDS_AUTH_PROMPT, {
        servers: limitedNames(needsAuth, needsAuth.length > MCP_DIAGNOSTIC_LIMIT ? ", " : "\n"),
      }),
    );
  if (mcp.failed.length) {
    const lines = mcp.failed.slice(0, MCP_DIAGNOSTIC_LIMIT).map(mcpFailureLine).join("\n");
    const extra =
      mcp.failed.length > MCP_DIAGNOSTIC_LIMIT
        ? `\n…and ${mcp.failed.length - MCP_DIAGNOSTIC_LIMIT} more`
        : "";
    paragraphs.push(promptText(TOOL_MCP_FAILED_PROMPT, { failures: `${lines}${extra}` }));
  }
  if (mcp.pending.length)
    paragraphs.push(
      promptText(TOOL_MCP_PENDING_PROMPT, {
        servers: limitedNames(mcp.pending, mcp.pending.length > MCP_DIAGNOSTIC_LIMIT ? ", " : "\n"),
        searchName,
      }),
    );
  return paragraphs;
}

export function renderMcpSearchMiss(mcp: Pick<ToolSearchMcpState, "pending" | "failed">): string {
  let text = promptText(TOOL_SEARCH_MISS_PROMPT);
  if (mcp.pending.length)
    text += `. ${promptText(TOOL_SEARCH_MISS_PENDING_PROMPT, { servers: limitedNames(mcp.pending, ", ") })}`;
  if (mcp.failed.length) {
    const lines = mcp.failed.slice(0, MCP_DIAGNOSTIC_LIMIT).map(mcpFailureLine).join("; ");
    const extra =
      mcp.failed.length > MCP_DIAGNOSTIC_LIMIT
        ? `; …and ${mcp.failed.length - MCP_DIAGNOSTIC_LIMIT} more`
        : "";
    text += `${text.endsWith(".") ? "" : "."} ${promptText(TOOL_SEARCH_MISS_FAILED_PROMPT, {
      failures: `${lines}${extra}`,
    })}`;
  }
  return text;
}
