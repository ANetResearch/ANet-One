/**
 * The prompt registry with its complete catalogue (docs/anet/developer-mode.rst).
 *
 * Code that builds a prompt imports its entry from here and reads the text with `promptText` when
 * the prompt is built. The renderer never imports this module: the Electron main process serves the
 * catalogue to Settings > Developer > Prompts (`@anet-one/shared/prompts/node`).
 */
import type { PromptDefinition } from "./registry.js";
import { AGENT_PROMPTS } from "./catalog/agent/index.js";
import { TOOL_PROMPTS } from "./catalog/tool/index.js";
import { PLATFORM_PROMPTS } from "./catalog/platform/index.js";

export * from "./registry.js";
export * from "./overrideFile.js";
export * from "./exchange.js";
export * from "./catalog/agent/index.js";
export * from "./catalog/tool/index.js";
export * from "./catalog/platform/index.js";

/** Every registry entry. Ids are unique (checked by packages/shared/test/promptRegistry.test.ts). */
export const PROMPT_CATALOG: readonly PromptDefinition[] = [
  ...AGENT_PROMPTS,
  ...TOOL_PROMPTS,
  ...PLATFORM_PROMPTS,
];

const byId = new Map(PROMPT_CATALOG.map((definition) => [definition.id, definition]));

export function getPromptDefinition(id: string): PromptDefinition | undefined {
  return byId.get(id);
}
