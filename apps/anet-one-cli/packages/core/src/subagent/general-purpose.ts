// ============================================================
// General Purpose Subagent Definition
// ============================================================

import { promptText, SUBAGENT_GENERAL_PURPOSE_PROMPT } from "@anet-one/shared/prompts";

export const GENERAL_PURPOSE_AGENT_TYPE = "general-purpose" as const;

export function buildGeneralPurposeSystemPrompt(): string {
  return promptText(SUBAGENT_GENERAL_PURPOSE_PROMPT);
}
