import type { ToolCallRow } from "@anet-one/shared/anet-one-protocol-v4";
import type { IntlInstance } from "@/i18n/IntlProvider.js";
import { isANetOneCuaToolName } from "@/lib/cuaPermissionAction.js";
import { resolveToolCallIdentity } from "@/lib/toolIdentity.js";
import * as workflowToolNames from "@/lib/workflowToolNames.js";
import {
  addFoldCount,
  EMPTY_FOLD_COUNTS,
  foldSentenceOf,
  formatFoldSentence,
  type FoldCountKind,
  type FoldCounts,
} from "@/task-screen/index.js";
import { isSessionToolName } from "@/ToolCallBlocks/session/contract.js";
import { readRawToolCallFileSummaries } from "@/ToolCallBlocks/fileSummaries.js";
import type { ConversationAssistantWorkRenderItem } from "@/v4/conversationAssistantWorkItems.js";
import { toolCallRowToLegacyNode } from "@/v4/toolCallRowAdapter.js";

const WEB_SEARCH = /^(?:web_?search|web_?fetch|webfetch)$/i;

/** The fold kind of one tool call (ia-spec 4.1 T2); null when it is not counted. */
export function foldKindOfToolCall(row: ToolCallRow): FoldCountKind | null {
  if (row.status === "pendingApproval") return null;
  const tool = toolCallRowToLegacyNode(row).toolCall;
  if (Object.values(workflowToolNames).some((matches) => matches(tool))) return null;
  if (isSessionToolName(tool.toolName ?? tool.kind)) return "ran";
  const family = resolveToolCallIdentity(tool).family;
  if (family === "file-read") return "read";
  if (family === "web-fetch") return "searched";
  if (family === "search") {
    return [tool.toolName, tool.kind].some((name) => WEB_SEARCH.test(name ?? ""))
      ? "searched"
      : "read";
  }
  if (family === "explore") return "read";
  if (
    family === "shell" ||
    family === "node-repl" ||
    [tool.toolName, tool.kind].some(isANetOneCuaToolName)
  )
    return "ran";
  if (family === "file-write") return "changed";
  if (family === "agent") return "started";
  // Bookkeeping of the turn itself (plan, mode, to-do list, questions) is not work to count.
  if (
    family === "plan-guidance" ||
    family === "switch-mode" ||
    family === "todo" ||
    family === "ask-user-question" ||
    family === "goal" ||
    family === "workflow"
  )
    return null;
  return "used";
}

/**
 * The counts of a folded group of work: reads and searches and commands by call, changed files by
 * distinct path, subtasks by start, other tools by call.
 */
export function foldCountsOf(items: readonly ConversationAssistantWorkRenderItem[]): FoldCounts {
  let counts = EMPTY_FOLD_COUNTS;
  const changed = new Set<string>();
  let unresolvedChanges = 0;
  for (const item of items) {
    if (item.kind === "agentToolCall") {
      counts = addFoldCount(counts, "started");
      continue;
    }
    const row = item.row;
    if (row.kind !== "toolCall") continue;
    const kind = foldKindOfToolCall(row);
    if (kind === null) continue;
    if (kind === "changed") {
      const tool = toolCallRowToLegacyNode(row).toolCall;
      const paths = readRawToolCallFileSummaries(tool.raw, tool).map((file) => file.path);
      if (paths.length === 0) unresolvedChanges++;
      for (const path of paths) changed.add(path.replace(/\\/g, "/"));
      continue;
    }
    counts = addFoldCount(counts, kind);
  }
  return addFoldCount(counts, "changed", changed.size + unresolvedChanges);
}

/**
 * The sentence of a completed folded group, such as "Read 12 files, searched the web 4 times";
 * null when nothing in the group is counted (the caller keeps its own wording then).
 */
export function formatAssistantFoldSentence(
  items: readonly ConversationAssistantWorkRenderItem[],
  intl: IntlInstance,
  locale?: string,
): string | null {
  const sentence = foldSentenceOf(foldCountsOf(items));
  if (sentence.parts.length === 0) return null;
  return formatFoldSentence(
    sentence,
    (id, values) => intl.formatMessage({ id }, values as Record<string, string | number>),
    locale,
  );
}
