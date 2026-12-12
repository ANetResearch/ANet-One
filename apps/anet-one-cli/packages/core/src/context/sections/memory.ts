// ============================================================
// Memory Section Builder
// ============================================================

import {
  promptText,
  SYSTEM_MEMORY_INDEX_PROMPT,
  SYSTEM_MEMORY_PROMPT,
} from "@anet-one/shared/prompts";
import type { ContextSection } from "../types.js";
import { estimateTokens } from "../utils.js";
import type { ProjectMemoryRetrievalBranch } from "../../memory/project-memory-retrieval-branch.js";

export function buildMemorySection(
  memoryRoot: string | undefined,
  retrievalBranch: ProjectMemoryRetrievalBranch,
): ContextSection | null {
  if (!memoryRoot) return null;

  const content = buildMemoryContent(memoryRoot, retrievalBranch);

  return {
    name: "Memory",
    source: "memory",
    injectionTarget: "system",
    cacheHint: "dynamic",
    chars: content.length,
    tokens: estimateTokens(content),
    content,
    preview: content.slice(0, 100),
  };
}

function buildMemoryContent(
  memoryRoot: string,
  retrievalBranch: ProjectMemoryRetrievalBranch,
): string {
  const indexInstructions =
    retrievalBranch === "default-index" ? `\n\n${promptText(SYSTEM_MEMORY_INDEX_PROMPT)}` : "";
  return promptText(SYSTEM_MEMORY_PROMPT, { memoryRoot, indexInstructions });
}
