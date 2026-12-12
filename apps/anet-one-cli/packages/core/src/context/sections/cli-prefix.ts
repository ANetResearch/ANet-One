// ============================================================
// CLI Prefix Section Builder
// ============================================================

import { promptText, SYSTEM_CLI_PREFIX_PROMPT } from "@anet-one/shared/prompts";
import type { ContextSection } from "../types.js";
import { estimateTokens } from "../utils.js";

export function buildCliPrefixSection(): ContextSection {
  const content = promptText(SYSTEM_CLI_PREFIX_PROMPT);

  return {
    name: "CLI Prefix",
    source: "cli_prefix",
    injectionTarget: "system",
    cacheHint: "stable",
    chars: content.length,
    tokens: estimateTokens(content),
    content,
    preview: content.slice(0, 100),
  };
}
