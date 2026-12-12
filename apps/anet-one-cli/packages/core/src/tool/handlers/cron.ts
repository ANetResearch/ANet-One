// ============================================================
// Cron Tool Handlers
// ============================================================

import {
  promptText,
  TOOL_CRON_CREATE_INSTRUCTIONS_PROMPT,
  TOOL_CRON_CREATE_PROMPT,
  TOOL_CRON_DELETE_PROMPT,
  TOOL_CRON_LIST_PROMPT,
  TOOL_CRON_PAUSE_SELF_INSTRUCTIONS_PROMPT,
  TOOL_CRON_PAUSE_SELF_PROMPT,
  TOOL_CRON_UPDATE_INSTRUCTIONS_PROMPT,
  TOOL_CRON_UPDATE_PROMPT,
} from "@anet-one/shared/prompts";
import {
  CoreErrorType,
  CronCreateInputJsonSchema,
  CronCreateInputSchema,
  CronCreateOutputJsonSchema,
  CronCreateOutputSchema,
  CronDeleteInputJsonSchema,
  CronDeleteInputSchema,
  CronDeleteOutputJsonSchema,
  CronDeleteOutputSchema,
  CronListInputJsonSchema,
  CronListInputSchema,
  CronListOutputJsonSchema,
  CronListOutputSchema,
  CronPauseSelfInputJsonSchema,
  CronPauseSelfInputSchema,
  CronPauseSelfOutputJsonSchema,
  CronPauseSelfOutputSchema,
  CronUpdateInputJsonSchema,
  CronUpdateInputSchema,
  CronUpdateOutputJsonSchema,
  CronUpdateOutputSchema,
  createCoreError,
  type CronAutomation,
  type CronCreateInput,
  type CronCreateOutput,
  type CronDeleteInput,
  type CronDeleteOutput,
  type CronListOutput,
  type CronPauseSelfOutput,
  type CronUpdateInput,
  type CronUpdateOutput,
  type ToolPermissionSpec,
} from "@anet-one/contracts";
import type { ToolEntry, ToolExecutionContext, ToolHandler } from "../types.js";

const CRON_TOOL_TIMEOUT_MS = 30_000;
const CRON_MODEL_BYTES = 32_000;

function assertNotAutomationTurn(
  context: ToolExecutionContext,
  toolName: "CronCreate" | "CronUpdate" | "CronDelete",
): void {
  if (!context.automationTurn) return;
  // provider tool denylist 只是可见性约束，旧入口或异常 provider 仍可能直接提交
  // automation 写工具。handler 必须以 executor 传入的本轮事实做最终拒绝，且不能调用端口。
  throw createCoreError(
    CoreErrorType.PermissionDenied,
    `${toolName} is not allowed while running a scheduled automation.`,
    {
      context: {
        toolCallId: context.toolCallId,
        toolName,
      },
      recoverable: false,
      retryable: false,
    },
  );
}

function assertAutomationPort(
  context: ToolExecutionContext,
  toolName: "CronCreate" | "CronList" | "CronUpdate" | "CronDelete" | "CronPauseSelf",
): asserts context is ToolExecutionContext & {
  automationPort: NonNullable<ToolExecutionContext["automationPort"]>;
} {
  if (context.automationPort) return;
  throw createCoreError(
    CoreErrorType.ConfigurationError,
    `AutomationPort is not configured for ${toolName}`,
    {
      context: {
        toolCallId: context.toolCallId,
        toolName,
      },
      recoverable: false,
    },
  );
}

function toModelAutomation(automation: CronAutomation): CronAutomation {
  return {
    automationId: automation.automationId,
    title: automation.title,
    cronExpr: automation.cronExpr,
    prompt: automation.prompt,
    enabled: automation.enabled,
    lifecycleStatus: automation.lifecycleStatus,
    nextRunAt: automation.nextRunAt,
    lastRunAt: automation.lastRunAt,
    runCount: automation.runCount,
    recurring: automation.recurring,
    maxRuns: automation.maxRuns,
    // 工具输出曾在此处重新投影 automation 时遗漏 scheduleRule，导致 CronCreate /
    // CronUpdate / CronList 虽收到真实间隔仍只展示兼容 cron，错误显示成每小时或每天。
    scheduleRule: automation.scheduleRule,
  };
}

export const cronCreateHandler: ToolHandler = async (input, context) => {
  assertNotAutomationTurn(context, "CronCreate");
  const parsed = CronCreateInputSchema.parse(input) as CronCreateInput;
  assertAutomationPort(context, "CronCreate");

  const automation = await context.automationPort.create(parsed, {
    // 会话内创建定时任务时模型来自当前 runtime，而不是模型可控的工具入参。
    ...(context.model ? { model: `${context.model.providerId}/${context.model.modelId}` } : {}),
    // 会话内创建的 cron 固定复用当前 session，后续触发不再新建 session。
    sessionId: context.sessionId,
  });
  return {
    automation: toModelAutomation(automation),
    message: `Created automation ${automation.automationId}.`,
  } satisfies CronCreateOutput;
};

export const cronListHandler: ToolHandler = async (input, context) => {
  CronListInputSchema.parse(input);
  assertAutomationPort(context, "CronList");

  const automations = await context.automationPort.list();
  return {
    automations: automations.map(toModelAutomation),
  } satisfies CronListOutput;
};

export const cronPauseSelfHandler: ToolHandler = async (input, context) => {
  // 暂停目标只来自 executor 注入的本轮 automationId：没有身份就没有可暂停的任务，
  // 普通用户轮、只有 denylist / queryId 兜底信号的轮都落在这里。先校验身份再解析输入，
  // 保证任何路径都不会用模型输入或任务元数据反推目标。
  const automationId = context.automationId?.trim();
  if (!automationId) {
    throw createCoreError(
      CoreErrorType.PermissionDenied,
      "CronPauseSelf is only available while running a scheduled automation.",
      {
        context: {
          toolCallId: context.toolCallId,
          toolName: "CronPauseSelf",
        },
        recoverable: false,
        retryable: false,
      },
    );
  }
  CronPauseSelfInputSchema.parse(input);
  assertAutomationPort(context, "CronPauseSelf");

  const paused = await context.automationPort.pause({ id: automationId });
  return {
    paused,
    id: automationId,
    message: paused
      ? `Paused automation ${automationId}. It will not run on schedule until the user resumes it.`
      : `Automation ${automationId} is not active (already paused, completed, failed, or deleted), so nothing changed.`,
  } satisfies CronPauseSelfOutput;
};

export const cronUpdateHandler: ToolHandler = async (input, context) => {
  assertNotAutomationTurn(context, "CronUpdate");
  const parsed = CronUpdateInputSchema.parse(input) as CronUpdateInput;
  assertAutomationPort(context, "CronUpdate");

  const automation = await context.automationPort.update(parsed);
  return {
    automation: toModelAutomation(automation),
    message: `Updated automation ${automation.automationId}.`,
  } satisfies CronUpdateOutput;
};

export const cronDeleteHandler: ToolHandler = async (input, context) => {
  assertNotAutomationTurn(context, "CronDelete");
  const parsed = CronDeleteInputSchema.parse(input) as CronDeleteInput;
  assertAutomationPort(context, "CronDelete");

  const deleted = await context.automationPort.delete(parsed);
  return {
    deleted,
    id: parsed.id,
    message: deleted
      ? `Deleted automation ${parsed.id}.`
      : `Automation ${parsed.id} was not found in the current workspace.`,
  } satisfies CronDeleteOutput;
};

function cronPermission(
  permission: string,
  reason: string,
  needsApproval: boolean,
): ToolPermissionSpec {
  return {
    permission,
    reason,
    riskLevel: "medium" as const,
    sideEffectScope: "workspace" as const,
    needsApproval,
    patternSources: ["toolName", "input"],
    alwaysAllowPatternSources: needsApproval ? undefined : ["toolName"],
    denyPriority: "beforeAsk" as const,
  };
}

const cronResultBudget = {
  maxInlineBytes: CRON_MODEL_BYTES,
  maxModelBytes: CRON_MODEL_BYTES,
  strategy: "truncate" as const,
  preview: {
    maxBytes: CRON_MODEL_BYTES,
    direction: "head" as const,
  },
};

const cronTimeout = {
  defaultMs: CRON_TOOL_TIMEOUT_MS,
  maxMs: CRON_TOOL_TIMEOUT_MS,
  allowCallOverride: false,
};

export const cronCreateToolEntry: ToolEntry = {
  capability: "Create a scheduled automation for the current workspace",
  metadata: {
    shouldDefer: true,
    name: "CronCreate",
    searchHint: "schedule a recurring or one-shot prompt",
    get description() {
      return promptText(TOOL_CRON_CREATE_PROMPT);
    },
    get modelInstructions() {
      return promptText(TOOL_CRON_CREATE_INSTRUCTIONS_PROMPT).split("\n");
    },
    readOnly: false,
    destructive: false,
    concurrentSafe: false,
    timeoutMs: CRON_TOOL_TIMEOUT_MS,
    maxOutputBytes: CRON_MODEL_BYTES,
    sideEffectScope: "workspace",
    riskLevel: "medium",
    needsApproval: true,
  },
  handler: cronCreateHandler,
  inputSchema: CronCreateInputJsonSchema,
  outputSchema: CronCreateOutputJsonSchema,
  runtimeInputSchema: CronCreateInputSchema,
  runtimeOutputSchema: CronCreateOutputSchema,
  permission: cronPermission(
    "automation.create",
    "CronCreate creates a scheduled background automation for this workspace",
    true,
  ),
  resultBudget: cronResultBudget,
  timeout: cronTimeout,
  cancellation: {
    supported: true,
    cleanup: "none",
    userVisibleMessage: "CronCreate was cancelled before the automation was created",
  },
  trace: {
    required: true,
    propagateToAdapters: true,
    recordInput: "summary",
    recordOutput: "summary",
  },
};

export const cronListToolEntry: ToolEntry = {
  capability: "List scheduled automations for the current workspace",
  metadata: {
    shouldDefer: true,
    name: "CronList",
    searchHint: "list active cron jobs",
    get description() {
      return promptText(TOOL_CRON_LIST_PROMPT);
    },
    readOnly: true,
    destructive: false,
    concurrentSafe: true,
    timeoutMs: CRON_TOOL_TIMEOUT_MS,
    maxOutputBytes: CRON_MODEL_BYTES,
    sideEffectScope: "none",
    riskLevel: "low",
    needsApproval: false,
  },
  handler: cronListHandler,
  inputSchema: CronListInputJsonSchema,
  outputSchema: CronListOutputJsonSchema,
  runtimeInputSchema: CronListInputSchema,
  runtimeOutputSchema: CronListOutputSchema,
  permission: {
    permission: "automation.read",
    reason: "CronList only reads scheduled automations for this workspace",
    riskLevel: "low",
    sideEffectScope: "none",
    needsApproval: false,
    patternSources: ["toolName"],
    alwaysAllowPatternSources: ["toolName"],
    denyPriority: "beforeAsk",
  },
  resultBudget: cronResultBudget,
  timeout: cronTimeout,
  cancellation: {
    supported: true,
    cleanup: "none",
    userVisibleMessage: "CronList was cancelled before automations were returned",
  },
  trace: {
    required: true,
    propagateToAdapters: false,
    recordInput: "summary",
    recordOutput: "summary",
  },
};

export const cronUpdateToolEntry: ToolEntry = {
  capability: "Update a scheduled automation in the current workspace",
  metadata: {
    shouldDefer: true,
    name: "CronUpdate",
    get description() {
      return promptText(TOOL_CRON_UPDATE_PROMPT);
    },
    get modelInstructions() {
      return promptText(TOOL_CRON_UPDATE_INSTRUCTIONS_PROMPT).split("\n");
    },
    readOnly: false,
    destructive: false,
    concurrentSafe: false,
    timeoutMs: CRON_TOOL_TIMEOUT_MS,
    maxOutputBytes: CRON_MODEL_BYTES,
    sideEffectScope: "workspace",
    riskLevel: "medium",
    needsApproval: true,
  },
  handler: cronUpdateHandler,
  inputSchema: CronUpdateInputJsonSchema,
  outputSchema: CronUpdateOutputJsonSchema,
  runtimeInputSchema: CronUpdateInputSchema,
  runtimeOutputSchema: CronUpdateOutputSchema,
  permission: cronPermission(
    "automation.update",
    "CronUpdate changes a scheduled background automation in this workspace",
    true,
  ),
  resultBudget: cronResultBudget,
  timeout: cronTimeout,
  cancellation: {
    supported: true,
    cleanup: "none",
    userVisibleMessage: "CronUpdate was cancelled before the automation was updated",
  },
  trace: {
    required: true,
    propagateToAdapters: true,
    recordInput: "summary",
    recordOutput: "summary",
  },
};

export const cronDeleteToolEntry: ToolEntry = {
  capability: "Delete a scheduled automation from the current workspace",
  metadata: {
    shouldDefer: true,
    name: "CronDelete",
    searchHint: "cancel a scheduled cron job",
    get description() {
      return promptText(TOOL_CRON_DELETE_PROMPT);
    },
    readOnly: false,
    destructive: true,
    concurrentSafe: false,
    timeoutMs: CRON_TOOL_TIMEOUT_MS,
    maxOutputBytes: CRON_MODEL_BYTES,
    sideEffectScope: "workspace",
    riskLevel: "medium",
    needsApproval: true,
  },
  handler: cronDeleteHandler,
  inputSchema: CronDeleteInputJsonSchema,
  outputSchema: CronDeleteOutputJsonSchema,
  runtimeInputSchema: CronDeleteInputSchema,
  runtimeOutputSchema: CronDeleteOutputSchema,
  permission: cronPermission(
    "automation.delete",
    "CronDelete removes a scheduled background automation from this workspace",
    true,
  ),
  resultBudget: cronResultBudget,
  timeout: cronTimeout,
  cancellation: {
    supported: true,
    cleanup: "none",
    userVisibleMessage: "CronDelete was cancelled before the automation was deleted",
  },
  trace: {
    required: true,
    propagateToAdapters: true,
    recordInput: "summary",
    recordOutput: "summary",
  },
};

export const cronPauseSelfToolEntry: ToolEntry = {
  capability: "Pause the scheduled automation that triggered the current run",
  metadata: {
    shouldDefer: true,
    name: "CronPauseSelf",
    searchHint: "pause the automation that triggered this run",
    get description() {
      return promptText(TOOL_CRON_PAUSE_SELF_PROMPT);
    },
    get modelInstructions() {
      return promptText(TOOL_CRON_PAUSE_SELF_INSTRUCTIONS_PROMPT).split("\n");
    },
    readOnly: false,
    destructive: false,
    concurrentSafe: false,
    timeoutMs: CRON_TOOL_TIMEOUT_MS,
    maxOutputBytes: CRON_MODEL_BYTES,
    sideEffectScope: "workspace",
    riskLevel: "low",
    needsApproval: false,
  },
  handler: cronPauseSelfHandler,
  inputSchema: CronPauseSelfInputJsonSchema,
  outputSchema: CronPauseSelfOutputJsonSchema,
  runtimeInputSchema: CronPauseSelfInputSchema,
  runtimeOutputSchema: CronPauseSelfOutputSchema,
  permission: {
    permission: "automation.pause",
    reason: "CronPauseSelf only pauses the automation that triggered the current run",
    riskLevel: "low",
    sideEffectScope: "workspace",
    needsApproval: false,
    patternSources: ["toolName"],
    alwaysAllowPatternSources: ["toolName"],
    denyPriority: "beforeAsk",
  },
  resultBudget: cronResultBudget,
  timeout: cronTimeout,
  cancellation: {
    supported: true,
    cleanup: "none",
    userVisibleMessage: "CronPauseSelf was cancelled before the automation was paused",
  },
  trace: {
    required: true,
    propagateToAdapters: false,
    recordInput: "summary",
    recordOutput: "summary",
  },
};
