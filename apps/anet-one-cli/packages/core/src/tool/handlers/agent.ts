// ============================================================
// Agent Tool Handler
// ============================================================

import {
  promptText,
  TOOL_AGENT_BACKGROUND_ALWAYS_PROMPT,
  TOOL_AGENT_BACKGROUND_OPTIONAL_PROMPT,
  TOOL_AGENT_CONTINUATION_PROMPT,
  TOOL_AGENT_EMPTY_REPORT_PROMPT,
  TOOL_AGENT_HANDBACK_FRAME_PROMPT,
  TOOL_AGENT_PARTIAL_OUTPUT_PROMPT,
  TOOL_AGENT_PROMPT,
  TOOL_AGENT_WORKFLOW_ROUTING_PROMPT,
  TOOL_TASK_ALIAS_PROMPT,
} from "@anet-one/shared/prompts";
import {
  AgentErrorCode,
  AgentInputJsonSchema,
  AgentInputSchema,
  AgentInputWithBackgroundJsonSchema,
  AgentInputWithBackgroundSchema,
  AgentOutputSchema,
  AgentType,
  CoreErrorType,
  createCoreError,
  readAgentFailureHandback,
  type AgentInput,
  type AgentOutput,
  type SessionId,
  type TraceContext,
} from "@anet-one/contracts";
import { TASK_TOOL_NAME } from "../compat.js";
import { canReadBackgroundOutputFile } from "../executor/background-task-output.js";
import { truncateMiddleForModel } from "../result-persistence-format.js";
import type { ToolEntry, ToolHandler } from "../types.js";

const MAX_AGENT_MODEL_BYTES = 120_000;

const AGENT_TOOL_OUTPUT_SCHEMA = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  oneOf: [
    {
      type: "object",
      properties: {
        status: { const: "completed", type: "string" },
        agentId: { type: "string" },
        agentType: { type: "string" },
        prompt: { type: "string" },
        content: {
          type: "array",
          items: {
            type: "object",
            properties: {
              type: { const: "text", type: "string" },
              text: { type: "string" },
            },
            required: ["type", "text"],
            additionalProperties: false,
          },
        },
        totalToolUseCount: { type: "integer", minimum: 0 },
        totalDurationMs: { type: "integer", minimum: 0 },
        totalTokens: { type: "integer", minimum: 0 },
        usage: { type: "object", additionalProperties: true },
      },
      required: ["status", "agentId", "prompt", "content", "totalToolUseCount", "totalDurationMs"],
      additionalProperties: false,
    },
    {
      type: "object",
      properties: {
        status: { const: "async_launched", type: "string" },
        agentId: {
          type: "string",
          description: "The ID of the async agent",
        },
        description: {
          type: "string",
          description: "The description of the task",
        },
        prompt: {
          type: "string",
          description: "The prompt for the agent",
        },
        outputFile: {
          type: "string",
          description: "Path to the output file for checking agent progress",
        },
        canReadOutputFile: {
          type: "boolean",
          description: "Whether the calling agent has Read/Bash tools to check progress",
        },
      },
      required: ["status", "agentId", "description", "prompt", "outputFile"],
      additionalProperties: false,
    },
  ],
};

/**
 * 动态工作流灰度门也管**工具描述**：
 * 关闭时十个工具不注册，但这条 bullet 仍在 Agent 的 provider 描述里写着「CreateWorkflow
 * 是强制的」，于是模型被指向一个根本不存在的工具，只会白白撞一次 tool_not_found。
 * 缺省 true：TUI、headless 与既有调用方（包括静态 agentToolEntry 的描述）
 * 行为不变，只有显式 false 才抹掉这一行。
 * alwaysBackground 缺省 true，见 createAgentToolEntry。
 */
function buildAgentProviderDescription(
  options: {
    alwaysBackground?: boolean;
    dynamicWorkflowEnabled?: boolean;
  } = {},
): string {
  return [
    promptText(TOOL_AGENT_PROMPT),
    // 总在后台时没有 run_in_background 参数；关闭开关时默认前台，后台说明只写这一行。
    options.alwaysBackground === false
      ? promptText(TOOL_AGENT_BACKGROUND_OPTIONAL_PROMPT)
      : promptText(TOOL_AGENT_BACKGROUND_ALWAYS_PROMPT),
    // 工作流路由行只在动态工作流工具注册时出现（见 tool.agent.workflow-routing 的注释）。
    ...(options.dynamicWorkflowEnabled === false
      ? []
      : [promptText(TOOL_AGENT_WORKFLOW_ROUTING_PROMPT)]),
  ].join("\n");
}

function buildTaskProviderDescription(agentDescription: string): string {
  return [promptText(TOOL_TASK_ALIAS_PROMPT), "", agentDescription].join("\n");
}

// 先把这些换行变体统一成 \n，再按行缩进。
const SUBAGENT_REPORT_LINE_BREAKS = /\r\n?|[\u2028\u2029\u0085\v\f\u001c-\u001e]/gu;

function formatSubagentHandback(report: string): string {
  const indented = report.replace(SUBAGENT_REPORT_LINE_BREAKS, "\n").split("\n").join("\n  ");
  return `${promptText(TOOL_AGENT_HANDBACK_FRAME_PROMPT)}\n  ${indented}`;
}

function formatAgentContinuation(agentId: string): string {
  return promptText(TOOL_AGENT_CONTINUATION_PROMPT, { agentId });
}

function formatAgentUsage(usage: {
  totalDurationMs: number;
  totalTokens?: number;
  totalToolUseCount: number;
}): string {
  const usageLines = [
    ...(usage.totalTokens === undefined ? [] : [`subagent_tokens: ${usage.totalTokens}`]),
    `tool_uses: ${usage.totalToolUseCount}`,
    `duration_ms: ${usage.totalDurationMs}`,
  ];
  return `<usage>${usageLines.join("\n")}</usage>`;
}

// 修复原因（2026-11-09）：同步子代理跑了几十步后限流失败，父模型只收到 provider 原文，没有 agentId，
// 无法用 SendMessage 续接。工具调用仍是失败；只给模型的文本补上部分报告（有正文时）、agentId 行和 usage，
// 结构与同步完成相同。
function formatAgentFailureForModel(error: unknown): string | undefined {
  const handback = readAgentFailureHandback(error);
  if (!handback) return undefined;
  const report =
    handback.report !== undefined && handback.report.trim().length > 0
      ? truncateMiddleForModel(handback.report)
      : undefined;
  return [
    ...(report === undefined
      ? []
      : [promptText(TOOL_AGENT_PARTIAL_OUTPUT_PROMPT), formatSubagentHandback(report)]),
    formatAgentContinuation(handback.agentId),
    formatAgentUsage(handback),
  ].join("\n");
}

function formatAgentOutputForModel(output: unknown): string {
  const parsed = AgentOutputSchema.safeParse(output);
  if (!parsed.success) {
    return typeof output === "string" ? output : (JSON.stringify(output) ?? String(output));
  }

  const data = parsed.data as AgentOutput;
  if (data.status !== "async_launched") {
    const childText = data.content.map((block) => block.text).join("\n");
    const report =
      childText.trim().length > 0 ? childText : promptText(TOOL_AGENT_EMPTY_REPORT_PROMPT);
    // Explore 可以用 SendMessage 继续，所以同样带 agentId 与 usage。
    // 这段文本只给模型：父对话里的 Agent 卡片不展开，界面上不出现框架前缀。
    return [
      formatSubagentHandback(report),
      formatAgentContinuation(data.agentId),
      formatAgentUsage(data),
    ].join("\n");
  }

  const launchLines = [
    "Async agent launched successfully. (This tool result is internal metadata — never quote or paste any part of it, including the agentId below, into a user-facing reply.)",
    `agentId: ${data.agentId} (internal ID - do not mention to user. Use SendMessage with to: '${data.agentId}', summary: '<5-10 word recap>' to continue this agent.)`,
    "The agent is working in the background. You will be notified automatically when it completes. You know nothing about its results until that notification arrives — do not report, assume, or predict them; continue other work or respond to the user in the meantime.",
  ];

  if (data.canReadOutputFile) {
    return [
      ...launchLines,
      "Do not duplicate this agent's work — avoid working with the same files or topics it is using.",
      `output_file: ${data.outputFile}`,
      // 输出文件是子代理输出文本，不是 JSONL transcript，提示里不提 transcript。
      "Do NOT Read or tail this file via the shell tool. If the user asks for progress, say the agent is still running; you'll get a completion notification.",
    ].join("\n");
  }

  return [
    ...launchLines,
    "In your own words, briefly tell the user what you launched — do not echo this tool result. Agent results will arrive in a subsequent message. If the user asks for progress, say the agent is still running.",
  ].join("\n");
}

function createAgentHandler(alwaysBackground: boolean): ToolHandler {
  const inputSchema = alwaysBackground ? AgentInputSchema : AgentInputWithBackgroundSchema;
  return async (input, context) => {
    const parsed = inputSchema.parse(input) as AgentInput;
    const agentType = parsed.subagent_type ?? AgentType.GeneralPurpose;

    if (!context.subagentPort) {
      throw createCoreError(
        CoreErrorType.ConfigurationError,
        "SubagentPort is not configured for Agent tool",
        {
          context: {
            code: AgentErrorCode.SUBAGENT_UNAVAILABLE,
            toolCallId: context.toolCallId,
            toolName: "Agent",
          },
          recoverable: false,
        },
      );
    }

    const request = {
      sessionId: context.sessionId,
      turnId: context.turnId,
      parentToolCallId: context.toolCallId,
      agentType,
      description: parsed.description,
      prompt: parsed.prompt,
      callerCanReadOutputFile: canReadBackgroundOutputFile(context.providerVisibleToolNames),
      workingDirectory: context.workingDirectory,
      workspaceRoot: context.workspaceRoot,
      trace: {
        traceId: context.traceId,
        spanId: context.spanId,
        parentSpanId: context.parentSpanId,
        sessionId: context.sessionId,
        turnId: context.turnId,
      } as TraceContext,
    };
    const output = await context.subagentPort.launch(
      {
        ...request,
        // 总在后台时不读 run_in_background：模型仍传入的字段已被 runtime schema 丢掉。
        ...(alwaysBackground
          ? { alwaysBackground: true }
          : { runInBackground: parsed.run_in_background === true }),
      },
      {
        signal: context.abortSignal,
        ...(context.model ? { model: context.model } : {}),
        ...(context.subagentModelOverride ? { modelOverride: context.subagentModelOverride } : {}),
        ...(context.recordSubagent ? { onChildSessionReady: context.recordSubagent } : {}),
        // 立即发送时由 runner 判断转后台还是取消；executor 读同一个判断。
        ...(context.inputPreemption ? { inputPreemption: context.inputPreemption } : {}),
      },
    );
    // 后台启动的事实与模型可见的启动回执出自这同一个返回值；记成结构化字段，读的一侧不再解析回执文本。
    if (output.status === "async_launched") {
      context.recordSubagent?.({
        agentId: output.agentId,
        childSessionId: output.childSessionId as SessionId,
        background: true,
        outputFile: output.outputFile,
      });
    }
    return output;
  };
}

// 两种形态各一个 handler，Agent 与 Task 别名共用同一个对象。
const ALWAYS_BACKGROUND_AGENT_HANDLER = createAgentHandler(true);
const OPTIONAL_BACKGROUND_AGENT_HANDLER = createAgentHandler(false);

export const agentToolEntry: ToolEntry = {
  capability: "Launch a profile-backed subagent; background execution is runtime-configured",
  metadata: {
    name: "Agent",
    get description() {
      return buildAgentProviderDescription();
    },
    readOnly: true,
    destructive: false,
    concurrentSafe: true,
    maxOutputBytes: MAX_AGENT_MODEL_BYTES,
    sideEffectScope: "session",
    riskLevel: "low",
    needsApproval: false,
  },
  handler: ALWAYS_BACKGROUND_AGENT_HANDLER,
  formatModelContent: formatAgentOutputForModel,
  formatErrorModelContent: formatAgentFailureForModel,
  inputSchema: AgentInputJsonSchema,
  outputSchema: AGENT_TOOL_OUTPUT_SCHEMA,
  runtimeInputSchema: AgentInputSchema,
  runtimeOutputSchema: AgentOutputSchema,
  permission: {
    permission: "subagent",
    reason:
      "Agent launches a child runtime; child tool calls are separately constrained and approved",
    riskLevel: "low",
    sideEffectScope: "session",
    needsApproval: false,
    patternSources: ["input"],
    alwaysAllowPatternSources: ["input"],
    denyPriority: "beforeAsk",
  },
  resultBudget: {
    maxInlineBytes: MAX_AGENT_MODEL_BYTES,
    maxModelBytes: MAX_AGENT_MODEL_BYTES,
    strategy: "artifact",
    preview: {
      maxBytes: MAX_AGENT_MODEL_BYTES,
      direction: "head",
    },
    artifact: {
      enabled: true,
      retention: "session",
    },
  },
  timeout: { kind: "none" },
  cancellation: {
    supported: true,
    cleanup: "bestEffort",
    userVisibleMessage:
      "Agent was cancelled before the subagent returned findings or background launch completed",
  },
  trace: {
    required: true,
    propagateToAdapters: true,
    recordInput: "summary",
    recordOutput: "summary",
  },
};

export const taskToolEntry: ToolEntry = {
  ...agentToolEntry,
  capability: "Claude Code-compatible alias for launching a ANet One subagent",
  metadata: {
    ...agentToolEntry.metadata,
    shouldDefer: true,
    name: TASK_TOOL_NAME,
    providerVisible: false,
    get description() {
      return buildTaskProviderDescription(agentToolEntry.metadata.description ?? "");
    },
  },
};

function createTaskToolEntryFromAgent(entry: ToolEntry): ToolEntry {
  return {
    ...entry,
    capability: "Claude Code-compatible alias for launching a ANet One subagent",
    metadata: {
      ...entry.metadata,
      shouldDefer: true,
      name: TASK_TOOL_NAME,
      providerVisible: false,
      get description() {
        return buildTaskProviderDescription(entry.metadata.description ?? "");
      },
    },
  };
}

export function createAgentToolEntry(
  options: {
    /**
     * Agent 是否总在后台运行（07-subagent.md「ANet One 当前实现」）。缺省 true：输入没有
     * run_in_background，每次调用都在后台启动。只有显式 false 回到旧形态：可选 run_in_background，
     * 省略时前台。schema、描述与 handler 一起切换，tools 段字节随之不同。
     */
    alwaysBackground?: boolean;
    /** 见 buildAgentProviderDescription：缺省 true，只有灰度显式关闭时才去掉工作流那一行。 */
    dynamicWorkflowEnabled?: boolean;
  } = {},
): ToolEntry {
  const alwaysBackground = options.alwaysBackground !== false;
  return {
    ...agentToolEntry,
    metadata: {
      ...agentToolEntry.metadata,
      get description() {
        return buildAgentProviderDescription(options);
      },
    },
    handler: alwaysBackground ? ALWAYS_BACKGROUND_AGENT_HANDLER : OPTIONAL_BACKGROUND_AGENT_HANDLER,
    inputSchema: alwaysBackground ? AgentInputJsonSchema : AgentInputWithBackgroundJsonSchema,
    runtimeInputSchema: alwaysBackground ? AgentInputSchema : AgentInputWithBackgroundSchema,
  };
}

export function createTaskToolEntry(
  options: {
    /** Task 是 Agent 的兼容别名，描述与 schema 整段沿用 Agent 的，因此同样的选项一起传下去。 */
    alwaysBackground?: boolean;
    dynamicWorkflowEnabled?: boolean;
  } = {},
): ToolEntry {
  return createTaskToolEntryFromAgent(createAgentToolEntry(options));
}
