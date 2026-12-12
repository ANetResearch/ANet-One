// ============================================================
// Explore Subagent Definition
// ============================================================

import type { EnvInfo } from "@anet-one/contracts";
import {
  promptText,
  SUBAGENT_EXPLORE_PROMPT,
  SUBAGENT_EXPLORE_SEARCH_EMBEDDED_PROMPT,
  SUBAGENT_EXPLORE_SEARCH_TOOLS_PROMPT,
} from "@anet-one/shared/prompts";

export const EXPLORE_AGENT_TYPE = "Explore" as const;

export interface ExploreAgentPromptOptions {
  embeddedSearchEnabled?: boolean;
}

export interface LegacyExploreSystemPromptOptions extends ExploreAgentPromptOptions {
  workingDirectory?: string;
  workspaceRoot?: string;
  envInfo?: Pick<EnvInfo, "isGitRepository" | "platform" | "shell" | "osVersion">;
  modelName?: string;
}

export function buildExploreAgentPrompt(options: ExploreAgentPromptOptions): string {
  const searchGuidelines = promptText(
    options.embeddedSearchEnabled
      ? SUBAGENT_EXPLORE_SEARCH_EMBEDDED_PROMPT
      : SUBAGENT_EXPLORE_SEARCH_TOOLS_PROMPT,
  );
  const readOnlyCommands = options.embeddedSearchEnabled
    ? "ls, git status, git log, git diff, find, grep, cat, head, tail"
    : "ls, git status, git log, git diff, find, cat, head, tail";

  return promptText(SUBAGENT_EXPLORE_PROMPT, { searchGuidelines, readOnlyCommands });
}

export function buildExploreSystemPrompt(options: LegacyExploreSystemPromptOptions): string {
  return buildExploreAgentPrompt({ embeddedSearchEnabled: options.embeddedSearchEnabled });
}
