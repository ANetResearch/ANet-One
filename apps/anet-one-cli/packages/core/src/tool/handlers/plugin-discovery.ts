import {
  promptText,
  TOOL_SEARCH_PLUGINS_INSTRUCTIONS_PROMPT,
  TOOL_SEARCH_PLUGINS_PROMPT,
  TOOL_SUGGEST_PLUGIN_INSTALL_INSTRUCTIONS_PROMPT,
  TOOL_SUGGEST_PLUGIN_INSTALL_PROMPT,
} from "@anet-one/shared/prompts";
import {
  CoreErrorType,
  createCoreError,
  SearchPluginsInputSchema,
  SearchPluginsOutputSchema,
  SearchPluginsInputJsonSchema,
  SearchPluginsOutputJsonSchema,
  SuggestPluginInstallInputSchema,
  SuggestPluginInstallOutputSchema,
  SuggestPluginInstallInputJsonSchema,
  SuggestPluginInstallOutputJsonSchema,
  SEARCH_PLUGINS_TOOL_NAME,
  SUGGEST_PLUGIN_INSTALL_TOOL_NAME,
  type PluginDiscoveryContext,
} from "@anet-one/contracts";
import type { ToolEntry, ToolExecutionContext } from "../types.js";

const MAX_RESULT_BYTES = 24_000;
function discoveryContext(context: ToolExecutionContext): PluginDiscoveryContext {
  return {
    sessionId: context.sessionId,
    turnId: context.turnId,
    traceId: context.traceId,
    toolCallId: context.toolCallId,
    signal: context.abortSignal,
    emitEvent: context.emitEvent,
  };
}
function requirePort(context: ToolExecutionContext) {
  if (!context.pluginDiscoveryPort || context.runtimeScope === "subagent") {
    throw createCoreError(
      CoreErrorType.ConfigurationError,
      "Plugin discovery is unavailable in this client.",
    );
  }
  return context.pluginDiscoveryPort;
}
const common = {
  resultBudget: {
    maxInlineBytes: MAX_RESULT_BYTES,
    maxModelBytes: MAX_RESULT_BYTES,
    strategy: "truncate" as const,
  },
  cancellation: {
    supported: true,
    cleanup: "none" as const,
    userVisibleMessage: "Plugin discovery cancelled",
  },
  trace: {
    required: true as const,
    propagateToAdapters: true,
    recordInput: "summary" as const,
    recordOutput: "summary" as const,
  },
};
export const searchPluginsToolEntry: ToolEntry = {
  capability: "Discover official plugins for the current task",
  ...common,
  metadata: {
    name: SEARCH_PLUGINS_TOOL_NAME,
    get description() {
      return promptText(TOOL_SEARCH_PLUGINS_PROMPT);
    },
    get modelInstructions() {
      return promptText(TOOL_SEARCH_PLUGINS_INSTRUCTIONS_PROMPT).split("\n");
    },
    readOnly: true,
    destructive: false,
    concurrentSafe: true,
    sideEffectScope: "network",
    riskLevel: "low",
    needsApproval: false,
    maxOutputBytes: MAX_RESULT_BYTES,
    shouldDefer: true,
    timeoutMs: 30_000,
  },
  inputSchema: SearchPluginsInputJsonSchema,
  outputSchema: SearchPluginsOutputJsonSchema,
  runtimeInputSchema: SearchPluginsInputSchema,
  runtimeOutputSchema: SearchPluginsOutputSchema,
  handler: async (input, context) =>
    requirePort(context).search(SearchPluginsInputSchema.parse(input), discoveryContext(context)),
  permission: {
    permission: "plugins.search",
    reason: "Read official plugin catalog",
    sideEffectScope: "network",
    riskLevel: "low",
    needsApproval: false,
    patternSources: ["toolName"],
    denyPriority: "beforeAsk",
  },
  timeout: { defaultMs: 30_000, maxMs: 30_000, allowCallOverride: false },
};
export const suggestPluginInstallToolEntry: ToolEntry = {
  capability: "Request explicit installation or enablement of an official plugin",
  ...common,
  metadata: {
    name: SUGGEST_PLUGIN_INSTALL_TOOL_NAME,
    get description() {
      return promptText(TOOL_SUGGEST_PLUGIN_INSTALL_PROMPT);
    },
    get modelInstructions() {
      return promptText(TOOL_SUGGEST_PLUGIN_INSTALL_INSTRUCTIONS_PROMPT).split("\n");
    },
    readOnly: false,
    destructive: false,
    concurrentSafe: false,
    sideEffectScope: "system",
    riskLevel: "medium",
    needsApproval: false,
    maxOutputBytes: MAX_RESULT_BYTES,
    shouldDefer: true,
  },
  inputSchema: SuggestPluginInstallInputJsonSchema,
  outputSchema: SuggestPluginInstallOutputJsonSchema,
  runtimeInputSchema: SuggestPluginInstallInputSchema,
  runtimeOutputSchema: SuggestPluginInstallOutputSchema,
  handler: async (input, context) =>
    requirePort(context).suggest(
      SuggestPluginInstallInputSchema.parse(input),
      discoveryContext(context),
    ),
  permission: {
    permission: "plugins.suggestInstall",
    reason: "Show the explicit installation confirmation card",
    sideEffectScope: "system",
    riskLevel: "medium",
    needsApproval: false,
    confirmationHandledByTool: true,
    patternSources: ["toolName"],
    denyPriority: "beforeAsk",
  },
  // 人工确认没有墙钟期限；网络步骤在 adapter 内单独限时，Stop 仍传播 abort。
  timeout: { kind: "none" },
};
