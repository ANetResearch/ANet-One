// Overrides of tool-region registry entries apply from the next read of a tool description, without
// registering the tools again: metadata descriptions are getters that call promptText.
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import {
  PROMPT_COMPONENTS,
  TOOL_AGENT_PROMPT,
  TOOL_BASH_PROMPT,
  TOOL_PROMPTS,
  TOOL_READ_PDF_PROMPT,
  TOOL_SESSION_CONTROL_INSTRUCTIONS_PROMPT,
  TOOL_TASK_ALIAS_PROMPT,
  TOOL_TOOL_SEARCH_LOCAL_PROMPT,
  TOOL_WEBFETCH_EXTRACTION_PROMPT,
  setPromptOverrideSource,
  type PromptDefinition,
} from "@anet-one/shared/prompts";
import { createToolRegistry } from "../src/tool/registry.js";
import { registerBuiltInTools } from "../src/tool/handlers/index.js";
import { readToolEntry } from "../src/tool/handlers/read.js";
import { localToolSearchDescription } from "../src/tool/search/description.js";
import { resolveToolEntryModelContract } from "../src/tool/model-contract.js";
import type { ToolExecutionModelContext } from "../src/tool/types.js";
import { createTestRuntimeModel } from "./test-runtime-model.js";

const REPOSITORY_ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../../../..");

function useOverrides(overrides: Record<string, string>) {
  setPromptOverrideSource({
    read: (id) => overrides[id],
    digest: () => JSON.stringify(overrides),
    texts: () => Object.values(overrides),
  });
}

function descriptions(registry: ReturnType<typeof createToolRegistry>): Map<string, string> {
  return new Map(
    registry.toContracts().map((contract) => [contract.name, contract.description ?? ""]),
  );
}

afterEach(() => setPromptOverrideSource(undefined));

describe("tool prompt overrides", () => {
  it("apply to registered tools on the next read, with placeholders substituted", () => {
    const registry = createToolRegistry();
    registerBuiltInTools(registry, {
      includeAgent: true,
      sessionControlKind: "app",
      silentDuplicateWarnings: true,
    });
    const before = descriptions(registry);

    useOverrides({
      [TOOL_BASH_PROMPT.id]:
        "Shell. Avoid {{avoidCommands}}. Timeout {{defaultTimeoutMs}}/{{maxTimeoutMs}}; sleep {{foregroundSleepMinSeconds}}s.",
      [TOOL_AGENT_PROMPT.id]: "Delegate work to an agent.",
      [TOOL_TASK_ALIAS_PROMPT.id]: "Alias of Agent.",
      [TOOL_SESSION_CONTROL_INSTRUCTIONS_PROMPT.id]: "First rule.\nSecond rule.",
    });
    const after = descriptions(registry);

    expect(after.get("Bash")).toMatch(
      /^Shell\. Avoid `find`, `grep`, .*Timeout 120000\/600000; sleep \d+s\.$/,
    );
    expect(after.get("Agent")).toMatch(
      /^Delegate work to an agent\.\n- Subagents run in the background;/,
    );
    expect(registry.getMetadata("Task")?.description).toMatch(
      /^Alias of Agent\.\n\nDelegate work to an agent\.\n/,
    );
    expect(after.get("ListSessions")).toContain("Usage:\n- First rule.\n- Second rule.");
    expect(after.get("Read")).toBe(before.get("Read"));

    setPromptOverrideSource(undefined);
    expect(descriptions(registry)).toEqual(before);
  });

  it("ignores an override that drops a declared placeholder", () => {
    const registry = createToolRegistry();
    registerBuiltInTools(registry, { silentDuplicateWarnings: true });
    const before = descriptions(registry).get("Bash");
    useOverrides({ [TOOL_BASH_PROMPT.id]: "Shell without the timeout facts." });
    expect(descriptions(registry).get("Bash")).toBe(before);
  });

  it("reach model-contract projections and replaced descriptions", () => {
    useOverrides({
      [TOOL_READ_PDF_PROMPT.id]: "PDFs too.",
      [TOOL_TOOL_SEARCH_LOCAL_PROMPT.id]: "Local search.",
      [TOOL_WEBFETCH_EXTRACTION_PROMPT.id]: "{{prompt}}\n\n{{content}}",
    });
    const context = {
      model: createTestRuntimeModel({
        generateText: async () => ({ text: "", finishReason: "stop", usage: {} }),
        inputFormat: { supportsPdf: true },
      }),
    } as ToolExecutionModelContext;
    expect(resolveToolEntryModelContract(readToolEntry, context).metadata.description).toContain(
      "presents them visually. PDFs too.",
    );
    expect(localToolSearchDescription()).toBe("Local search.");
  });
});

describe("tool region catalogue", () => {
  it("declares well-formed entries that point at existing files", () => {
    const ids = new Set<string>();
    for (const definition of TOOL_PROMPTS as readonly PromptDefinition[]) {
      expect(definition.id.startsWith("tool.")).toBe(true);
      expect(ids.has(definition.id)).toBe(false);
      ids.add(definition.id);
      expect(PROMPT_COMPONENTS).toContain(definition.component);
      expect(definition.title.length).toBeGreaterThan(0);
      expect(definition.description.endsWith(".")).toBe(true);
      for (const path of definition.usedIn) {
        expect(existsSync(join(REPOSITORY_ROOT, path)), path).toBe(true);
      }
    }
  });
});
