import {
  promptText,
  SYSTEM_CONTEXT_MANAGEMENT_PROMPT,
  SYSTEM_DYNAMIC_BEHAVIOR_PROMPT,
  SYSTEM_FINISHING_WORK_PROMPT,
  SYSTEM_MEMORY_NOTES_PROMPT,
  SYSTEM_SESSION_GUIDANCE_SKILLS_PROMPT,
} from "@anet-one/shared/prompts";
import { totalTokensSystemLine } from "./total-tokens.js";
import type { ContextSection } from "./types.js";
import { estimateTokens } from "./utils.js";

// 各段文字见 registry（system.dynamic-behavior、system.context-management、system.finishing-work、
// system.memory-notes）；收尾与记忆保存两段不按模型区分，没有 Memory 目录时也发。

export function buildSessionGuidanceSection(
  toolNames: readonly string[],
  hasSkills = false,
): ContextSection | null {
  const tools = new Set(toolNames);
  const lines = ["# Session-specific guidance"];
  // 插件发现工具已改为 deferred，暂不注入插件推荐指导段。
  // if (tools.has("SearchPlugins") && tools.has("SuggestPluginInstall")) {
  //   lines.push(
  //     "- Check existing capabilities first. When an official plugin would materially help the user's task, proactively use SearchPlugins, then SuggestPluginInstall with a concrete reason. Do not invent plugins or repeat skipped suggestions. The confirmation card owns installation approval. Installed plugins are usable only after activation is ready.",
  //   );
  // }

  // 当前不输出 Agent 指导段。
  // if (tools.has("Agent")) {
  //   lines.push("- Use the Agent tool with specialized agents when the task at hand matches the agent's description. Subagents are valuable for parallelizing independent queries or for protecting the main context window from excessive results, but they should not be used excessively when not needed. Importantly, avoid duplicating work that subagents are already doing - if you delegate research to a subagent, do not also perform the same searches yourself.");

  //   let exploreGuide = "- For broad codebase exploration or research that'll take more than 3 queries, spawn Agent with subagent_type=Explore.";
  //   const fallbackSearch = getDirectSearchGuidance(tools);
  //   if (fallbackSearch) {
  //     exploreGuide += ` Otherwise use ${fallbackSearch} directly.`;
  //   }
  //   lines.push(exploreGuide);
  // }

  if (tools.has("Skill") && hasSkills) {
    lines.push(promptText(SYSTEM_SESSION_GUIDANCE_SKILLS_PROMPT));
  }

  // if (tools.has("AskUserQuestion")) {
  //   lines.push("- Use AskUserQuestion when you need a bounded clarification before proceeding.");
  // }

  if (lines.length <= 1) {
    return null;
  }

  // 只有存在实际 session guidance 时才输出本段，避免向 simple branch 注入空标题。
  return createDynamicSection("Session-specific guidance", "session_guidance", lines.join("\n"));
}

export function buildDynamicBehaviorSection(): ContextSection {
  return createDynamicSection(
    "Dynamic Behavior",
    "dynamic_behavior",
    promptText(SYSTEM_DYNAMIC_BEHAVIOR_PROMPT),
  );
}

export function buildContextManagementSection(): ContextSection {
  return createDynamicSection(
    "Context Management",
    "context_management",
    promptText(SYSTEM_CONTEXT_MANAGEMENT_PROMPT),
  );
}

export function buildFinishingWorkSection(): ContextSection {
  return createDynamicSection(
    "Finishing Work",
    "finishing_work",
    promptText(SYSTEM_FINISHING_WORK_PROMPT),
  );
}

export function buildMemoryNotesSection(): ContextSection {
  return createDynamicSection(
    "Memory Notes",
    "memory_notes",
    promptText(SYSTEM_MEMORY_NOTES_PROMPT),
  );
}

/** 固定的 token 预算行，是 system 的最后一段；倒数由每次请求的提醒附件表达。开关关闭时不产出。 */
export function buildTotalTokensSection(enabled: boolean): ContextSection | null {
  if (!enabled) return null;
  return createDynamicSection("Total Tokens", "total_tokens", totalTokensSystemLine());
}

function createDynamicSection(
  name: string,
  source: ContextSection["source"],
  content: string,
): ContextSection {
  return {
    name,
    source,
    injectionTarget: "system",
    cacheHint: "dynamic",
    chars: content.length,
    tokens: estimateTokens(content),
    content,
    preview: content.slice(0, 100),
  };
}
