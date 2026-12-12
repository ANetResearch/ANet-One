import {
  promptText,
  TOOL_SEARCH_ADDED_LOCAL_PROMPT,
  TOOL_SEARCH_ADDED_PROMPT,
  TOOL_SEARCH_AMBIENT_PROMPT,
  TOOL_SEARCH_DISCONNECTED_MANY_PROMPT,
  TOOL_SEARCH_DISCONNECTED_PROMPT,
  TOOL_SEARCH_GONE_PROMPT,
  TOOL_SEARCH_HIDDEN_MANY_PROMPT,
  TOOL_SEARCH_HIDDEN_PROMPT,
  TOOL_SEARCH_NO_SEARCH_PROMPT,
  TOOL_SEARCH_READDED_MANY_PROMPT,
  TOOL_SEARCH_READDED_MCP_REASON_PROMPT,
  TOOL_SEARCH_READDED_ONE_PROMPT,
  TOOL_SEARCH_READDED_REASON_PROMPT,
  TOOL_SEARCH_RESTORED_PROMPT,
  TOOL_SEARCH_RETRACTED_PROMPT,
  TOOL_TOOL_SEARCH_LOCAL_PROMPT,
  TOOL_TOOL_SEARCH_PROMPT,
} from "@anet-one/shared/prompts";
import {
  TOOL_SEARCH_NAME,
  LOCAL_TOOL_SEARCH_NAME,
  DEFERRED_TOOL_CALL_NAME,
  toolSearchNameForMode,
  type ResolvedToolSearchMode,
  type ToolSearchMcpDelta,
  type ToolSearchRetractionCause,
} from "@anet-one/contracts";
import { isMcpToolName } from "../../mcp/name.js";
import { renderMcpStatus } from "./mcp-diagnostics.js";

/** ToolSearch 在 native 模式下的描述（读取时经提示词注册表生成）。 */
export function nativeToolSearchDescription(): string {
  return promptText(TOOL_TOOL_SEARCH_PROMPT);
}

/** Local 模式用 LocalToolSearch 替换 ToolSearch 时的描述。 */
export function localToolSearchDescription(): string {
  return promptText(TOOL_TOOL_SEARCH_LOCAL_PROMPT);
}

const MAX_REMOVED_NAME_LINES = 30;
const RETRACTION_REASONS: Record<ToolSearchRetractionCause, string> = {
  policy_blocked: "MCP server blocked by the organization's policy or settings",
  org_blocked: "Blocked by the organization's administrator",
  denied: "Denied by a permission rule",
  disabled: "MCP server disabled by the user",
  switched_off: "MCP server switched off",
  not_configured: "MCP server removed from the configuration",
};

// 公告 metadata 是唯一事实源；模式切换只重新渲染文案，不替换用户或工具结果中的任意文本。
// hiddenNames 是 removedNames 中仍在 registry、只因本轮限制隐藏的名称，随公告一起持久化，
// 每次请求按同一份事实渲染出同一段文案。
// mcpDelta 是同一条公告的 MCP 扩展事实；缺席时输出与只有三数组的公告逐字节一致。
export function renderToolSearchAnnouncement(
  {
    addedNames,
    removedNames,
    readdedNames,
  }: {
    addedNames: readonly string[];
    removedNames: readonly string[];
    readdedNames: readonly string[];
  },
  mode: ResolvedToolSearchMode,
  hiddenNames: readonly string[] = [],
  mcpDelta?: Pick<ToolSearchMcpDelta, "mcp" | "retractedTools" | "restoredNames">,
): string {
  const searchName = toolSearchNameForMode(mode);
  const noSearchNotice = promptText(TOOL_SEARCH_NO_SEARCH_PROMPT, { searchName });
  const readded = new Set(readdedNames);
  const listedNames = addedNames.filter((name) => !readded.has(name));
  const paragraphs: string[] = [];
  if (listedNames.length)
    paragraphs.push(
      `${
        mode === "local"
          ? promptText(TOOL_SEARCH_ADDED_LOCAL_PROMPT, {
              localToolSearchName: LOCAL_TOOL_SEARCH_NAME,
              deferredToolCallName: DEFERRED_TOOL_CALL_NAME,
            })
          : promptText(TOOL_SEARCH_ADDED_PROMPT, { toolSearchName: TOOL_SEARCH_NAME })
      }\n${listedNames.join("\n")}`,
    );
  // MCP 与其他工具分段：MCP 段按 server 汇总并写重连，其他工具逗号列名。
  const readdedMcp = readdedNames.filter(isMcpToolName);
  const readdedOther = readdedNames.filter((name) => !isMcpToolName(name));
  const availableAgain = (count: number, reason: string, names: string) =>
    promptText(count === 1 ? TOOL_SEARCH_READDED_ONE_PROMPT : TOOL_SEARCH_READDED_MANY_PROMPT, {
      count: String(count),
      reason,
      names,
      searchName,
    });
  if (readdedMcp.length)
    paragraphs.push(
      availableAgain(
        readdedMcp.length,
        promptText(TOOL_SEARCH_READDED_MCP_REASON_PROMPT),
        summarizeToolNames(readdedMcp),
      ),
    );
  if (readdedOther.length)
    paragraphs.push(
      availableAgain(
        readdedOther.length,
        promptText(TOOL_SEARCH_READDED_REASON_PROMPT),
        readdedOther.join(", "),
      ),
    );
  // 来源恢复后要明确解除先前的撤销指令，否则模型仍会按旧提醒拒绝调用。
  const restoredNames = mcpDelta?.restoredNames ?? [];
  if (restoredNames.length)
    paragraphs.push(`${promptText(TOOL_SEARCH_RESTORED_PROMPT)}\n${restoredNames.join("\n")}`);
  const retractedTools = mcpDelta?.retractedTools ?? [];
  const retracted = new Set(retractedTools.map((item) => item.name));
  if (removedNames.length) {
    // 仍在目录中、只因本轮限制隐藏的工具不能说成会话内不可用。
    const hiddenSet = new Set(hiddenNames);
    const hidden = removedNames.filter((name) => hiddenSet.has(name));
    const departed = removedNames.filter((name) => !hiddenSet.has(name));
    // 删除原因按工具区分，非 MCP 工具不能写成 MCP 断连。
    // 断开只按 mcp__ 名称前缀判断，不读取连接状态；名称事实仍完整保留在 metadata。
    // 来源已撤销的 MCP 工具原因写在撤销段，这里不能再写成断连。
    const disconnected = departed.filter((name) => isMcpToolName(name) && !retracted.has(name));
    const gone = [
      ...departed.filter((name) => isMcpToolName(name) && retracted.has(name)),
      ...departed.filter((name) => !isMcpToolName(name)),
    ];
    if (disconnected.length) {
      paragraphs.push(
        disconnected.length > MAX_REMOVED_NAME_LINES
          ? promptText(TOOL_SEARCH_DISCONNECTED_MANY_PROMPT, {
              count: String(disconnected.length),
              names: summarizeToolNames(disconnected),
              noSearchNotice,
            })
          : promptText(TOOL_SEARCH_DISCONNECTED_PROMPT, {
              noSearchNotice,
              names: disconnected.join("\n"),
            }),
      );
    }
    if (gone.length) {
      paragraphs.push(
        promptText(TOOL_SEARCH_GONE_PROMPT, { noSearchNotice, names: gone.join("\n") }),
      );
    }
    if (hidden.length) {
      // 名称较多时按 server 分组，避免大批删除刷屏。
      paragraphs.push(
        hidden.length > MAX_REMOVED_NAME_LINES
          ? promptText(TOOL_SEARCH_HIDDEN_MANY_PROMPT, {
              count: String(hidden.length),
              names: summarizeToolNames(hidden),
              noSearchNotice,
            })
          : promptText(TOOL_SEARCH_HIDDEN_PROMPT, { noSearchNotice, names: hidden.join("\n") }),
      );
    }
  }
  if (retractedTools.length) {
    const groups = Object.entries(RETRACTION_REASONS).flatMap(([cause, label]) => {
      const names = retractedTools.filter((item) => item.cause === cause).map((item) => item.name);
      return names.length
        ? [
            `- ${label}: ${names.length > MAX_REMOVED_NAME_LINES ? summarizeToolNames(names) : names.join(", ")}`,
          ]
        : [];
    });
    paragraphs.push(`${promptText(TOOL_SEARCH_RETRACTED_PROMPT)}\n${groups.join("\n")}`);
  }
  if (removedNames.length || retractedTools.length)
    paragraphs.push(promptText(TOOL_SEARCH_AMBIENT_PROMPT));
  if (mcpDelta?.mcp) paragraphs.push(...renderMcpStatus(mcpDelta.mcp, searchName));
  return paragraphs.join("\n\n");
}

function summarizeToolNames(names: readonly string[]): string {
  const counts = new Map<string, number>();
  for (const name of names) {
    const group = isMcpToolName(name) ? `${name.split("__", 2).join("__")}__*` : name;
    counts.set(group, (counts.get(group) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, count]) => (count > 1 ? `${name} (${count})` : name))
    .join(", ");
}
