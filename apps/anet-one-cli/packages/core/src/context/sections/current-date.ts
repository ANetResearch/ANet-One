// ============================================================
// Current Date Section Builder
// ============================================================

import { CONTEXT_CURRENT_DATE_PROMPT, promptText } from "@anet-one/shared/prompts";
import type { ContextSection } from "../types.js";
import { estimateTokens } from "../utils.js";

export function buildCurrentDateSection(currentDate: string | undefined): ContextSection | null {
  if (!currentDate) {
    return null;
  }

  const content = promptText(CONTEXT_CURRENT_DATE_PROMPT, { date: currentDate });

  return {
    name: "Current Date",
    source: "current_date",
    injectionTarget: "meta_user",
    cacheHint: "dynamic",
    chars: content.length,
    tokens: estimateTokens(content),
    content,
    preview: content.slice(0, 100),
  };
}
