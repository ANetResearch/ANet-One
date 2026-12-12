// ============================================================
// Identity Section Builder
// ============================================================

import {
  promptText,
  SYSTEM_HARNESS_DELIVERY_MCS_PROMPT,
  SYSTEM_HARNESS_DELIVERY_REMINDER_TAGS_PROMPT,
  SYSTEM_HARNESS_PROMPT,
  SYSTEM_IDENTITY_OUTPUT_STYLE_PROMPT,
  SYSTEM_IDENTITY_PROMPT,
} from "@anet-one/shared/prompts";
import type { ContextSection } from "../types.js";
import type { OutputStylePromptConfig } from "../types.js";
import { estimateTokens } from "../utils.js";

/**
 * `# Harness` 块（文字见 registry 的 system.harness）：工作流子代理身份逐字复用。
 * 第三条的送达说明按执行模型是否走 MCS 取两种写法之一。
 */
export function buildHarnessBlock(midConversationSystem = true): string {
  const deliveryNotice = promptText(
    midConversationSystem
      ? SYSTEM_HARNESS_DELIVERY_MCS_PROMPT
      : SYSTEM_HARNESS_DELIVERY_REMINDER_TAGS_PROMPT,
  );
  return promptText(SYSTEM_HARNESS_PROMPT, { deliveryNotice });
}

function buildIdentityPrompt(
  outputStyle: OutputStylePromptConfig | undefined,
  midConversationSystem: boolean,
): string {
  const intro = promptText(
    outputStyle ? SYSTEM_IDENTITY_OUTPUT_STYLE_PROMPT : SYSTEM_IDENTITY_PROMPT,
  );
  return ["", intro, "", buildHarnessBlock(midConversationSystem)].join("\n");
}

export function buildIdentitySection(
  outputStyle?: OutputStylePromptConfig,
  midConversationSystem = true,
): ContextSection {
  const content = buildIdentityPrompt(outputStyle, midConversationSystem);

  return {
    name: "Agent Identity",
    source: "identity",
    injectionTarget: "system",
    cacheHint: "stable",
    chars: content.length,
    tokens: estimateTokens(content),
    content,
    preview: content.slice(0, 100),
  };
}
