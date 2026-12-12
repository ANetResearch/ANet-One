import { isProtectionEnabled } from "@anet-one/shared";
import type { ModelToolCall, TraceContext } from "../deps.js";
import type { ToolExecutionResult } from "../../tool/types.js";
import {
  buildRepeatedToolCallReminderBody,
  buildRepeatedToolResultReminderBody,
  buildToolCallBudgetReminderBody,
  detectRepeatedToolCallWarnings,
  detectRepeatedToolResultWarnings,
  detectToolCallBudgetWarning,
} from "../helpers/index.js";
import type { AgentRuntimeInternal } from "../internal.js";
import type { RegularTurnLoopState } from "./turn-loop-state.js";
import { systemReminderAttachmentEntry, toModelToolCall } from "../../agent/message-history.js";
import { commitTurnRequestEntries } from "./turn-output-token-continuation.js";

export async function handleToolCallAnomalyWarnings(
  runtime: AgentRuntimeInternal,
  state: RegularTurnLoopState,
  options: {
    modelTraceContext: TraceContext;
    toolCalls: ModelToolCall[];
    /** 本批已结算的结果；§4.3 的「相同调用拿到相同结果」需要它，缺省时跳过该规则。 */
    results?: readonly ToolExecutionResult[];
  },
): Promise<void> {
  // Security and control「Repetition guard」关闭时不注入重复调用、重复结果与调用次数提醒。
  if (!isProtectionEnabled("repetitionGuard")) return;
  const budgetWarning = detectToolCallBudgetWarning(
    state.toolCallCount,
    options.toolCalls.length,
    state,
    runtime.config.modelAnomalyGuard,
  );
  if (budgetWarning?.warningInjected) {
    commitTurnRequestEntries(runtime, state.turnRequestState, [
      systemReminderAttachmentEntry(
        "model_anomaly",
        buildToolCallBudgetReminderBody(budgetWarning.observedCount),
      ),
    ]);
  }

  const repeatedWarnings = detectRepeatedToolCallWarnings(
    options.toolCalls.map(toModelToolCall),
    state,
    runtime.config.modelAnomalyGuard,
  );
  for (const warning of repeatedWarnings) {
    if (warning.warningInjected) {
      commitTurnRequestEntries(runtime, state.turnRequestState, [
        systemReminderAttachmentEntry(
          "model_anomaly",
          buildRepeatedToolCallReminderBody(warning.toolName, warning.observedCount),
        ),
      ]);
    }
  }

  handleRepeatedToolResultWarnings(runtime, state, options);
}

function handleRepeatedToolResultWarnings(
  runtime: AgentRuntimeInternal,
  state: RegularTurnLoopState,
  options: {
    modelTraceContext: TraceContext;
    toolCalls: ModelToolCall[];
    results?: readonly ToolExecutionResult[];
  },
): void {
  if (!options.results || options.results.length === 0) return;
  const callById = new Map(options.toolCalls.map((toolCall) => [toolCall.id, toolCall]));
  const settled = options.results.flatMap((result) => {
    const toolCall = callById.get(result.toolCallId);
    if (!toolCall) return [];
    return [
      {
        toolCallId: result.toolCallId,
        toolName: result.toolName,
        input: toolCall.input,
        resultContent: result.modelContent ?? result.output,
      },
    ];
  });
  const warnings = detectRepeatedToolResultWarnings(
    settled,
    state,
    runtime.config.modelAnomalyGuard,
  );
  for (const warning of warnings) {
    if (warning.warningInjected) {
      commitTurnRequestEntries(runtime, state.turnRequestState, [
        systemReminderAttachmentEntry(
          "model_anomaly",
          buildRepeatedToolResultReminderBody(warning.toolName),
        ),
      ]);
    }
  }
}
