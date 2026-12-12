// ============================================================
// Plan Mode Tool Provider Prompts
// ============================================================

import {
  promptText,
  TOOL_ENTER_PLAN_MODE_PROMPT,
  TOOL_EXIT_PLAN_MODE_PROMPT,
} from "@anet-one/shared/prompts";

export function createEnterPlanModeProviderDescription(
  options: {
    embeddedSearchEnabled?: boolean;
  } = {},
): string {
  const explorationTools = options.embeddedSearchEnabled
    ? "`find`/Glob, `grep`/Grep, and Read"
    : "Glob, Grep, and Read";

  return promptText(TOOL_ENTER_PLAN_MODE_PROMPT, { explorationTools });
}

export function createExitPlanModeProviderDescription(): string {
  return promptText(TOOL_EXIT_PLAN_MODE_PROMPT);
}
