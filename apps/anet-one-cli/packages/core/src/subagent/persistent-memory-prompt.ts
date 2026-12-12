import { sep } from "node:path";

import {
  promptText,
  SUBAGENT_PERSISTENT_MEMORY_EMPTY_PROMPT,
  SUBAGENT_PERSISTENT_MEMORY_PROMPT,
  SUBAGENT_PERSISTENT_MEMORY_SCOPE_LOCAL_PROMPT,
  SUBAGENT_PERSISTENT_MEMORY_SCOPE_PROJECT_PROMPT,
  SUBAGENT_PERSISTENT_MEMORY_SCOPE_USER_PROMPT,
  type PromptDefinition,
} from "@anet-one/shared/prompts";

import { formatMemoryIndexContent } from "../memory/index-content.js";
import type { AgentMemoryScope } from "./profile.js";

const SCOPE_GUIDANCE: Record<AgentMemoryScope, PromptDefinition<never>> = {
  user: SUBAGENT_PERSISTENT_MEMORY_SCOPE_USER_PROMPT,
  project: SUBAGENT_PERSISTENT_MEMORY_SCOPE_PROJECT_PROMPT,
  local: SUBAGENT_PERSISTENT_MEMORY_SCOPE_LOCAL_PROMPT,
};

export function buildPersistentAgentMemoryPrompt(input: {
  indexContent: string;
  rootDir: string;
  scope: AgentMemoryScope;
}): string {
  const memoryRoot = input.rootDir.endsWith(sep) ? input.rootDir : `${input.rootDir}${sep}`;
  const indexContent = formatMemoryIndexContent(input.indexContent);
  return promptText(SUBAGENT_PERSISTENT_MEMORY_PROMPT, {
    memoryRoot,
    scopeGuidance: promptText(SCOPE_GUIDANCE[input.scope]),
    memoryIndex: indexContent || promptText(SUBAGENT_PERSISTENT_MEMORY_EMPTY_PROMPT),
  });
}
