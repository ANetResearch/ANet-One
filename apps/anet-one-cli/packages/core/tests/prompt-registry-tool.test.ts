// Byte-identity golden test for the tool region of the prompt registry (docs/anet/developer-mode.rst).
//
// The fixture was written once from the code before the migration (PROMPT_GOLDEN_UPDATE=1) and is
// never regenerated: every provider-facing tool description, every model-contract projection and the
// prompts that tools send to auxiliary models must stay byte-identical when no override is saved.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  LOCAL_TOOL_SEARCH_NAME,
  type ModelRequest,
  type ModelToolContract,
} from "@anet-one/contracts";
import { createToolRegistry } from "../src/tool/registry.js";
import { registerBuiltInTools } from "../src/tool/handlers/index.js";
import type {
  ToolEntry,
  ToolExecutionContext,
  ToolExecutionModelContext,
} from "../src/tool/types.js";
import {
  agentToolEntry,
  createAgentToolEntry,
  createTaskToolEntry,
  taskToolEntry,
} from "../src/tool/handlers/agent.js";
import { bashToolEntry, createBashToolEntry, getBashPrompt } from "../src/tool/handlers/bash.js";
import { createBashProviderDescription } from "../src/tool/handlers/bash-prompt.js";
import {
  createEnterPlanModeToolEntry,
  enterPlanModeToolEntry,
  exitPlanModeToolEntry,
} from "../src/tool/handlers/plan-mode.js";
import { createEnterPlanModeProviderDescription } from "../src/tool/handlers/plan-mode-prompts.js";
import { createJsToolEntry, jsToolEntry } from "../src/tool/handlers/node-repl.js";
import { applyPatchToolEntry } from "../src/tool/handlers/apply-patch.js";
import { workflowToolEntry } from "../src/tool/handlers/workflow.js";
import { replyToChannelToolEntry } from "../src/tool/handlers/reply-to-channel.js";
import { targetReadToolEntry } from "../src/tool/handlers/target.js";
import { readToolEntry } from "../src/tool/handlers/read.js";
import { createSubmitResultToolEntry } from "../src/tool/handlers/submit-result.js";
import { sessionControlToolsByKind } from "../src/tool/session-control/index.js";
import { toolSearchToolEntry } from "../src/tool/handlers/tool-search.js";
import { deferredToolCallEntry } from "../src/tool/handlers/deferred-tool-call.js";
import { todoReadToolEntry } from "../src/tool/handlers/todo.js";
import { webSearchToolEntry } from "../src/tool/handlers/websearch.js";
import { processFetchedContent } from "../src/tool/handlers/webfetch-processing.js";
import { buildToolExposure } from "../src/tool/search/exposure.js";
import {
  projectToolModelContract,
  resolveToolEntryModelContract,
} from "../src/tool/model-contract.js";
import { createTestRuntimeModel } from "./test-runtime-model.js";

const FIXTURE_PATH = join(
  dirname(fileURLToPath(import.meta.url)),
  "fixtures",
  "prompt-registry",
  "tool-descriptions.json",
);

const UNDEFINED_MARK = "<undefined>";

function describeEntries(
  prefix: string,
  entries: readonly ToolEntry[],
  out: Record<string, string>,
) {
  const registry = createToolRegistry();
  for (const entry of entries) registry.register(entry, { silentDuplicateWarning: true });
  for (const contract of registry.toContracts()) {
    out[`${prefix}.contract.${contract.name}`] = contract.description ?? UNDEFINED_MARK;
  }
  for (const entry of entries) {
    const metadata = entry.metadata;
    out[`${prefix}.metadata.${metadata.name}.description`] = metadata.description ?? UNDEFINED_MARK;
    if (metadata.modelInstructions) {
      out[`${prefix}.metadata.${metadata.name}.modelInstructions`] =
        metadata.modelInstructions.join("\n");
    }
  }
}

function describeBuiltIns(
  prefix: string,
  options: Parameters<typeof registerBuiltInTools>[1],
  out: Record<string, string>,
) {
  const registry = createToolRegistry();
  registerBuiltInTools(registry, { ...options, silentDuplicateWarnings: true });
  for (const contract of registry.toContracts()) {
    out[`${prefix}.contract.${contract.name}`] = contract.description ?? UNDEFINED_MARK;
  }
  for (const name of registry.list()) {
    const metadata = registry.getMetadata(name)!;
    out[`${prefix}.metadata.${name}.description`] = metadata.description ?? UNDEFINED_MARK;
    if (metadata.modelInstructions) {
      out[`${prefix}.metadata.${name}.modelInstructions`] = metadata.modelInstructions.join("\n");
    }
  }
}

const FULL_OPTIONS = {
  includePluginDiscovery: true,
  includeSkill: true,
  includeAgent: true,
  includeSendMessage: true,
  includeRespondToCoordinator: true,
  includeSubmitResult: true,
  includeEscalate: true,
  includeWorkflow: true,
  sessionControlKind: "app" as const,
  includeAutomation: true,
  includeTopicResource: true,
  includeMcpServerWait: true,
  includeNodeRepl: true,
  includeBrowserUse: true,
};

const SUBMIT_RESULT_SCHEMA = {
  type: "object",
  properties: { verdict: { type: "string" } },
  required: ["verdict"],
  additionalProperties: false,
};

function modelContext(supportsPdf: boolean): ToolExecutionModelContext {
  return {
    model: createTestRuntimeModel({
      generateText: async () => ({ text: "", finishReason: "stop", usage: {} }),
      inputFormat: { supportsPdf },
    }),
  } as ToolExecutionModelContext;
}

async function captureWebFetchExtractionPrompt(): Promise<string> {
  let captured: ModelRequest | undefined;
  const model = createTestRuntimeModel({
    generateText: async (request) => {
      captured = request;
      return { text: "extracted", finishReason: "stop", usage: {} };
    },
  });
  await processFetchedContent(
    { url: "https://example.com/page", prompt: "What does the page say about caching?" },
    {
      bytes: 42,
      content: "# Title\n\nThe page body explains caching.",
      contentType: "text/html",
      finalUrl: "https://example.com/page",
      redirects: [],
      sizeBytes: 42,
      status: 200,
      statusText: "OK",
    },
    {
      model,
      toolCallId: "tool-call-1",
      traceId: "trace-1",
      abortSignal: new AbortController().signal,
    } as unknown as ToolExecutionContext,
  );
  const message = captured?.messages[0];
  return typeof message?.content === "string" ? message.content : JSON.stringify(message?.content);
}

async function captureWebSearchRequest(out: Record<string, string>): Promise<void> {
  let captured: ModelRequest | undefined;
  const base = createTestRuntimeModel({
    generateText: async () => ({ text: "", finishReason: "stop", usage: {} }),
  });
  const model = {
    ...base,
    properties: { ...base.properties, supportsNativeWebSearch: true },
    streamText: (request: ModelRequest) => {
      captured = request;
      return (async function* () {})();
    },
  };
  try {
    await webSearchToolEntry.handler({ query: "prompt registry golden" }, {
      model,
      toolCallId: "tool-call-2",
      traceId: "trace-2",
      sessionId: "session-1",
      turnId: "turn-1",
      abortSignal: new AbortController().signal,
    } as unknown as ToolExecutionContext);
  } catch {
    // Only the request matters here; an empty stream may be rejected after it was captured.
  }
  const messages = captured?.messages ?? [];
  messages.forEach((message, index) => {
    out[`websearch.request.message.${index}.${message.role}`] =
      typeof message.content === "string" ? message.content : JSON.stringify(message.content);
  });
  const tools = (captured?.tools ?? []) as ModelToolContract[];
  tools.forEach((tool) => {
    out[`websearch.request.tool.${tool.name}.description`] = tool.description ?? UNDEFINED_MARK;
  });
}

function localToolSearchDescription(): string {
  const registry = createToolRegistry();
  for (const entry of [toolSearchToolEntry, deferredToolCallEntry, todoReadToolEntry]) {
    registry.register(entry);
  }
  const model = {
    ...createTestRuntimeModel({
      generateText: async () => ({ text: "", finishReason: "stop", usage: {} }),
    }),
    requestCapabilities: { toolSearch: { protocolSupported: true, defaultEnabled: false } },
  };
  const exposure = buildToolExposure({
    mode: "local",
    model,
    registry,
    entries: [],
    tools: registry.toContracts(),
  });
  const local = exposure.tools.find((tool) => tool.name === LOCAL_TOOL_SEARCH_NAME);
  return local?.description ?? UNDEFINED_MARK;
}

export async function collectToolPromptOutputs(): Promise<Record<string, string>> {
  const out: Record<string, string> = {};

  // Built-in tool surfaces: the App assembly with every optional tool, and the CLI assembly with
  // embedded search, optional background agents, the dynamic-workflow gate off and a typed
  // submit_result.
  describeBuiltIns("builtins.app", FULL_OPTIONS, out);
  describeBuiltIns(
    "builtins.cli",
    {
      ...FULL_OPTIONS,
      sessionControlKind: "cli",
      embeddedSearchEnabled: true,
      agentAlwaysBackground: false,
      includeDynamicWorkflow: false,
      includeBrowserUse: false,
      submitResultSchema: SUBMIT_RESULT_SCHEMA,
      bashTimeoutPolicy: { defaultTimeoutMs: 60_000, maxTimeoutMs: 300_000 },
    },
    out,
  );
  describeBuiltIns("builtins.minimal", {}, out);

  // Static entries and factory variants.
  describeEntries(
    "entries.static",
    [
      bashToolEntry,
      agentToolEntry,
      taskToolEntry,
      enterPlanModeToolEntry,
      exitPlanModeToolEntry,
      jsToolEntry,
      applyPatchToolEntry,
      workflowToolEntry,
      replyToChannelToolEntry,
      targetReadToolEntry,
    ],
    out,
  );
  for (const alwaysBackground of [true, false]) {
    for (const dynamicWorkflowEnabled of [true, false]) {
      const key = `bg-${alwaysBackground}.dwf-${dynamicWorkflowEnabled}`;
      out[`agent.${key}`] =
        createAgentToolEntry({ alwaysBackground, dynamicWorkflowEnabled }).metadata.description ??
        UNDEFINED_MARK;
      out[`task.${key}`] =
        createTaskToolEntry({ alwaysBackground, dynamicWorkflowEnabled }).metadata.description ??
        UNDEFINED_MARK;
    }
  }
  out["agent.defaults"] = createAgentToolEntry().metadata.description ?? UNDEFINED_MARK;
  out["task.defaults"] = createTaskToolEntry().metadata.description ?? UNDEFINED_MARK;
  out["bash.getBashPrompt.default"] = getBashPrompt();
  out["bash.getBashPrompt.custom"] = getBashPrompt({
    defaultTimeoutMs: 1_000,
    maxTimeoutMs: 2_000,
  });
  out["bash.provider.embedded"] = createBashProviderDescription({
    defaultTimeoutMs: 120_000,
    maxTimeoutMs: 600_000,
    embeddedSearchEnabled: true,
  });
  out["bash.entry.embedded"] =
    createBashToolEntry({ embeddedSearchEnabled: true }).metadata.description ?? UNDEFINED_MARK;
  out["bash.entry.direct"] = createBashToolEntry().metadata.description ?? UNDEFINED_MARK;
  out["planMode.enter.default"] = createEnterPlanModeProviderDescription();
  out["planMode.enter.embedded"] = createEnterPlanModeProviderDescription({
    embeddedSearchEnabled: true,
  });
  out["planMode.enter.entry.embedded"] =
    createEnterPlanModeToolEntry({ embeddedSearchEnabled: true }).metadata.description ??
    UNDEFINED_MARK;
  out["js.entry.browserUse"] =
    createJsToolEntry({ browserUseEnabled: true }).metadata.description ?? UNDEFINED_MARK;
  out["js.entry.plain"] = createJsToolEntry().metadata.description ?? UNDEFINED_MARK;
  out["submitResult.typed"] =
    createSubmitResultToolEntry(SUBMIT_RESULT_SCHEMA).metadata.description ?? UNDEFINED_MARK;
  out["submitResult.generic"] =
    createSubmitResultToolEntry().metadata.description ?? UNDEFINED_MARK;
  describeEntries("sessionControl.cli", sessionControlToolsByKind.cli, out);
  describeEntries("sessionControl.app", sessionControlToolsByKind.app, out);

  // Model-contract projections (Read gains the PDF sentence when the model accepts PDF input).
  for (const supportsPdf of [true, false]) {
    const context = modelContext(supportsPdf);
    out[`read.projection.entry.pdf-${supportsPdf}`] =
      resolveToolEntryModelContract(readToolEntry, context).metadata.description ?? UNDEFINED_MARK;
    const registry = createToolRegistry();
    registry.register(readToolEntry);
    const contract = registry.toContracts()[0]!;
    out[`read.projection.contract.pdf-${supportsPdf}`] =
      projectToolModelContract(contract, readToolEntry, context).description ?? UNDEFINED_MARK;
  }

  // Local tool search replaces the native description with its own.
  out["toolSearch.local.description"] = localToolSearchDescription();

  // Prompts that tools send to auxiliary model calls.
  out["webfetch.extractionPrompt"] = await captureWebFetchExtractionPrompt();
  await captureWebSearchRequest(out);

  return out;
}

describe("prompt registry golden: tool descriptions", () => {
  it("keeps every provider-facing tool description byte-identical", async () => {
    const actual = await collectToolPromptOutputs();
    if (process.env.PROMPT_GOLDEN_UPDATE === "1") {
      mkdirSync(dirname(FIXTURE_PATH), { recursive: true });
      writeFileSync(FIXTURE_PATH, `${JSON.stringify(actual, null, 2)}\n`);
    }
    expect(existsSync(FIXTURE_PATH)).toBe(true);
    const expected = JSON.parse(readFileSync(FIXTURE_PATH, "utf8")) as Record<string, string>;
    expect(actual).toEqual(expected);
  });
});
