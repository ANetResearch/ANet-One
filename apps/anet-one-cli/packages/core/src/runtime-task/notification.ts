import type {
  DynamicWorkflowRunError,
  DynamicWorkflowRunLifecycleStatus,
  DynamicWorkflowRunStopReason,
  ModelUsage,
} from "@anet-one/contracts";
import {
  promptText,
  SUBAGENT_NOTIFICATION_INTERIM_NOTE_PROMPT,
  SUBAGENT_NOTIFICATION_NOTE_PROMPT,
  WORKFLOW_DELIVERY_ARTIFACTS_PROMPT,
  WORKFLOW_DELIVERY_ARTIFACTS_SHORT_PROMPT,
  WORKFLOW_DELIVERY_COMPLETED_PROMPT,
  WORKFLOW_DELIVERY_ERRORED_AMEND_FILE_PROMPT,
  WORKFLOW_DELIVERY_ERRORED_AMEND_PROMPT,
  WORKFLOW_DELIVERY_ERRORED_PROMPT,
  WORKFLOW_DELIVERY_FAILED_PROMPT,
  WORKFLOW_DELIVERY_FAILED_RECOVERY_PROMPT,
  WORKFLOW_DELIVERY_INTERRUPTED_PROMPT,
  WORKFLOW_DELIVERY_PROVIDER_AUTO_RESUME_PROMPT,
  WORKFLOW_DELIVERY_PROVIDER_PROMPT,
  WORKFLOW_DELIVERY_PROVIDER_RESUME_PROMPT,
  WORKFLOW_DELIVERY_SCRIPT_PATH_PROMPT,
  WORKFLOW_DELIVERY_STOPPED_BY_MODEL_PROMPT,
  WORKFLOW_DELIVERY_STOPPED_BY_USER_PROMPT,
  WORKFLOW_DELIVERY_STOPPED_PROMPT,
  WORKFLOW_DELIVERY_SUPERSEDED_PROMPT,
} from "@anet-one/shared/prompts";
import type { RuntimeTaskType } from "./registry.js";
import { formatWorkflowProviderStopError } from "./workflow-notification-copy.js";

export {
  formatWorkflowEscalationNotification,
  formatWorkflowProviderStopError,
  formatWorkflowStallNotification,
  type WorkflowEscalationNotificationInput,
  type WorkflowStallNotificationInput,
} from "./workflow-notification-copy.js";

const TASK_NOTIFICATION_MAX_CHARS = 120_000;

export interface TaskNotificationInput {
  agentId?: string;
  description?: string;
  error?: string;
  outputFile?: string;
  /**
   * workflow run 的渐进产物（`report(item)`），completed / failed / cancelled 一律携带。
   * `count` 是**真实总条数**，`shown` 是预览里的条数——两者不等即预览是局部的，全量经 run id 可取。
   * 缺席即整节 `<reports>` 不出现（零条时不发空节）。
   */
  reports?: { count: number; preview: string; shown: number };
  /**
   * workflow run 的**用户面产物**，completed / failed / cancelled
   * 一律携带。字段语义与 `reports` 同规：`count` 是真实总件数，`shown` 是清单里的行数。
   * 缺席即整节 `<artifacts>` 不出现（零件时不发空节）。
   *
   * ⚠ 术语：这里的 artifact 是脚本发布给用户看的产出，与本结构的 `result`（脚本顶层返回值，
   * 引擎内部也叫 artifact）无关——两者在同一条通知里并列出现。
   */
  artifacts?: { count: number; preview: string; shown: number };
  /**
   * workflow run 专属：在 XML 之后追加交付物呈现指引。
   * legacy `Workflow` 与 dwf 共用 `local_workflow` 通知形状，但它的通知逐字节不变，所以由调用方
   * 按分派名显式打开，而不是按 taskType 推断。
   */
  deliveryGuidance?: boolean;
  result?: string;
  status: string;
  /**
   * dwf run 的真实终态词：`status` 是后台任务追踪器
   * 的通用词汇（stopped 折成 killed、errored 折成 failed），`<status>` 行与呈现指引要说真话
   * 就读这个；缺席即 legacy `Workflow` / 非终态，照旧走 `status`。
   */
  runStatus?: Extract<DynamicWorkflowRunLifecycleStatus, "completed" | "errored" | "stopped">;
  /**
   * workflow run 为什么停下（只在 `runStatus === "stopped"` 时在场）。`user` 让呈现指引明说
   * 「这是用户的决定，不要自行恢复」；`model` 是模型自己 TaskStop 的；`provider` 是确定性
   * 模型侧错误（`failure.providerStop` 带明细）；`interrupted` 是持有进程亡故。
   */
  stopReason?: DynamicWorkflowRunStopReason;
  /**
   * workflow run 的脚本文件，**已经写成模型面该看到的样子**（工作区相对或绝对，
   * `describeWorkflowScriptPath`）。在场时
   * `errored` 与 `stopped(model)` 的呈现指引把下一步从「改好脚本再内联提交」换成「就地编辑
   * 那个文件、再用 `path` 修订」——一份两万 token 的脚本不该为了改一行再流一遍。
   *
   * 缺席即这个 run 没有可编辑的文件（草稿写不下去的项目、本特性之前发起的 run），指引逐字节
   * 退回旧话。相对化在调用方做一次：本模块是纯格式器，不认识工作目录。
   */
  scriptPath?: string;
  /**
   * workflow run 的结构化失败（errored 恒在场；stopped 只对 provider / interrupted 在场）。带
   * `providerStop` 时 `<error>` 块由文案表铸造（原因 → 动作 → 事实行 → 原文行），而不是
   * 只贴一句 provider 原文——主代理读完必须知道该做什么。
   */
  failure?: DynamicWorkflowRunError;
  stderrFile?: string;
  stdoutFile?: string;
  subagentType?: string;
  summary: string;
  taskId: string;
  taskType: RuntimeTaskType;
  toolUseId?: string;
  usage?: {
    durationMs?: number;
    modelUsage?: ModelUsage;
    toolUseCount?: number;
    totalTokens?: number;
  };
}

export function formatTaskNotification(input: TaskNotificationInput): string {
  if (input.taskType === "local_agent") {
    return formatLocalAgentTaskNotification(input);
  }
  if (input.taskType === "local_bash") {
    return formatLocalBashTaskNotification(input);
  }
  if (input.taskType === "local_workflow") {
    return formatLocalWorkflowTaskNotification(input);
  }

  const lines = ["<task-notification>", `  <task-id>${escapeXml(input.taskId)}</task-id>`];

  if (input.toolUseId) lines.push(`  <tool-use-id>${escapeXml(input.toolUseId)}</tool-use-id>`);
  lines.push(`  <task-type>${escapeXml(input.taskType)}</task-type>`);
  if (input.agentId) lines.push(`  <agent-id>${escapeXml(input.agentId)}</agent-id>`);
  if (input.subagentType) {
    lines.push(`  <subagent-type>${escapeXml(input.subagentType)}</subagent-type>`);
  }
  if (input.outputFile) lines.push(`  <output-file>${escapeXml(input.outputFile)}</output-file>`);
  if (input.stdoutFile) lines.push(`  <stdout-file>${escapeXml(input.stdoutFile)}</stdout-file>`);
  if (input.stderrFile) lines.push(`  <stderr-file>${escapeXml(input.stderrFile)}</stderr-file>`);
  lines.push(`  <status>${escapeXml(input.status)}</status>`);
  if (input.description) {
    lines.push(`  <description>${escapeXml(input.description)}</description>`);
  }
  lines.push(`  <summary>${escapeXml(input.summary)}</summary>`);
  if (input.result !== undefined) lines.push(`  <result>${escapeXml(input.result)}</result>`);
  if (input.error !== undefined) lines.push(`  <error>${escapeXml(input.error)}</error>`);
  const usage = formatUsage(input.usage);
  if (usage.length > 0) {
    lines.push("  <usage>", ...usage.map((line) => `    ${line}`), "  </usage>");
  }
  lines.push("</task-notification>");

  return truncateTaskNotification(lines.join("\n"));
}

function formatLocalBashTaskNotification(input: TaskNotificationInput): string {
  const lines = ["<task-notification>", `<task-id>${escapeXmlText(input.taskId)}</task-id>`];
  if (input.toolUseId) {
    lines.push(`<tool-use-id>${escapeXmlText(input.toolUseId)}</tool-use-id>`);
  }
  if (input.outputFile) {
    lines.push(`<output-file>${escapeXmlText(input.outputFile)}</output-file>`);
  }
  lines.push(`<status>${escapeXmlText(input.status)}</status>`);
  lines.push(`<summary>${escapeXmlText(input.summary)}</summary>`);
  lines.push("</task-notification>");

  return lines.join("\n");
}

// 终态通知与中间通知（status 为 parked）的 <note> 见 registry 的 subagent.notification.*。

// 只转义 & < >（引号原样），summary 后固定跟 <note>，不输出 <error>——
// 失败原因已经在 summary 的 "failed: " 后面。
function formatLocalAgentTaskNotification(input: TaskNotificationInput): string {
  const lines = ["<task-notification>", `<task-id>${escapeXmlText(input.taskId)}</task-id>`];
  if (input.toolUseId) lines.push(`<tool-use-id>${escapeXmlText(input.toolUseId)}</tool-use-id>`);
  if (input.outputFile) lines.push(`<output-file>${escapeXmlText(input.outputFile)}</output-file>`);
  lines.push(`<status>${escapeXmlText(input.status)}</status>`);
  lines.push(`<summary>${escapeXmlText(input.summary)}</summary>`);
  const note = promptText(
    input.status === "parked"
      ? SUBAGENT_NOTIFICATION_INTERIM_NOTE_PROMPT
      : SUBAGENT_NOTIFICATION_NOTE_PROMPT,
  );
  lines.push(`<note>${note}</note>`);
  if (input.result !== undefined) lines.push(`<result>${escapeXmlText(input.result)}</result>`);

  const usage = formatLocalAgentUsage(input.usage);
  if (usage) lines.push(usage);
  lines.push("</task-notification>");

  return truncateTaskNotification(lines.join("\n"));
}

function formatLocalWorkflowTaskNotification(input: TaskNotificationInput): string {
  const lines = ["<task-notification>", `<task-id>${escapeXml(input.taskId)}</task-id>`];
  if (input.toolUseId) lines.push(`<tool-use-id>${escapeXml(input.toolUseId)}</tool-use-id>`);
  if (input.outputFile) lines.push(`<output-file>${escapeXml(input.outputFile)}</output-file>`);
  // dwf 的三个终态词优先于追踪器的通用词（legacy `Workflow` 不带 runStatus，逐字节不变）。
  lines.push(`<status>${escapeXml(input.runStatus ?? input.status)}</status>`);
  if (input.stopReason !== undefined) {
    lines.push(`<stop-reason>${escapeXml(input.stopReason)}</stop-reason>`);
  }
  if (input.description) {
    lines.push(`<description>${escapeXml(input.description)}</description>`);
  }
  lines.push(`<summary>${escapeXml(input.summary)}</summary>`);
  if (input.result !== undefined) lines.push(`<result>${escapeXml(input.result)}</result>`);
  // provider 停下：`<error>` 是一整块表驱动文案（多行）；其余终态照旧一句 message。
  const providerStopError =
    input.failure?.providerStop === undefined
      ? undefined
      : formatWorkflowProviderStopError(input.failure, input.taskId);
  if (providerStopError !== undefined) {
    // 块里有要让模型照抄的 `run_id="…"`：只转义 <>&，引号原样（与 bash 通知同一策略）。
    lines.push(`<error>\n${escapeXmlText(providerStopError)}\n</error>`);
  } else if (input.error !== undefined) {
    lines.push(`<error>${escapeXml(input.error)}</error>`);
  }
  // 渐进产物排在 result / error **之后**：run 的收场是模型首先要读的，产物是补充材料。
  // 顺序也决定了 120k 总截断先斩谁——被斩掉的应该是这一节，而不是 run 的结果。
  if (input.reports !== undefined) {
    const shown =
      input.reports.shown < input.reports.count ? ` shown="${input.reports.shown}"` : "";
    lines.push(
      `<reports count="${input.reports.count}"${shown}>`,
      escapeXml(input.reports.preview),
      "</reports>",
    );
  }
  // 产物排在 `<reports>` **之后**：
  // 过程产物是正文，交付物清单是索引——用户已经在屏幕上看到卡片了，模型只需要知道有哪些、
  // 叫什么。这个顺序也决定了 120k 总截断先斩谁：先斩这一节。
  if (input.artifacts !== undefined) {
    const shown =
      input.artifacts.shown < input.artifacts.count ? ` shown="${input.artifacts.shown}"` : "";
    lines.push(
      `<artifacts count="${input.artifacts.count}"${shown}>`,
      escapeXml(input.artifacts.preview),
      "</artifacts>",
    );
  }
  lines.push("</task-notification>");
  // 呈现指引排在最后：120k 总截断先斩指引再斩
  // 产物——指引是补充材料，产物是正文。
  if (input.deliveryGuidance) {
    lines.push(
      "",
      workflowDeliveryGuidance({
        status: input.runStatus ?? input.status,
        stopReason: input.stopReason,
        hasArtifacts: input.artifacts !== undefined,
        runId: input.taskId,
        scriptPath: input.scriptPath,
        autoResumesAfterReset:
          input.failure?.providerStop?.kind === "quota" &&
          input.failure.providerStop.resetAt !== undefined,
      }),
    );
  }

  return truncateTaskNotification(lines.join("\n"));
}

/**
 * 终态通知末尾的呈现指引：告诉主代理把 run 的结果当交付物呈现，而不是转述 JSON。completed 走
 * 「结论 → 发现与证据 → 已验证 / 仅判断 → 未覆盖」的顺序；其余终态先呈现抢救出的 reports，再讲
 * 失败与下一步。顺序是对呈现的要求，不是对 result 结构的要求——脚本返回别的形态时指引仍成立。
 *
 * 三终态 × stopped 的五个 reason 各一支：
 * 下一步动作在每一支里都写死——`stopped` 里 `user` 是「不要动」、`superseded` 是「等后继」，
 * 其余三支都指向 `ResumeWorkflowRun`；`errored` 指向 `AmendWorkflow`。
 */
function workflowDeliveryGuidance(input: {
  status: string;
  stopReason: DynamicWorkflowRunStopReason | undefined;
  hasArtifacts: boolean;
  runId: string;
  scriptPath: string | undefined;
  /** 带重置时刻的额度停止：宿主会自动续跑（bootstrap 的 dynamic-workflow-quota-resume.ts）。 */
  autoResumesAfterReset: boolean;
}): string {
  const { status, stopReason, hasArtifacts, scriptPath } = input;
  // 各支文字与措辞理由见 registry 的 workflow.delivery.*；产物那一句只在 `<artifacts>` 节在场时追加。
  const artifactsShort = hasArtifacts ? [promptText(WORKFLOW_DELIVERY_ARTIFACTS_SHORT_PROMPT)] : [];
  if (status === "completed") {
    return promptText(WORKFLOW_DELIVERY_COMPLETED_PROMPT, {
      artifactsNote: hasArtifacts ? `\n${promptText(WORKFLOW_DELIVERY_ARTIFACTS_PROMPT)}` : "",
    });
  }
  if (stopReason === "user") {
    return [promptText(WORKFLOW_DELIVERY_STOPPED_BY_USER_PROMPT), ...artifactsShort].join("\n");
  }
  if (stopReason === "model") {
    return [
      promptText(WORKFLOW_DELIVERY_STOPPED_BY_MODEL_PROMPT, {
        scriptPathHint:
          scriptPath === undefined
            ? ""
            : ` ${promptText(WORKFLOW_DELIVERY_SCRIPT_PATH_PROMPT, { scriptPath })}`,
      }),
      ...artifactsShort,
    ].join("\n");
  }
  if (stopReason === "provider") {
    return [
      promptText(WORKFLOW_DELIVERY_PROVIDER_PROMPT),
      input.autoResumesAfterReset
        ? promptText(WORKFLOW_DELIVERY_PROVIDER_AUTO_RESUME_PROMPT)
        : promptText(WORKFLOW_DELIVERY_PROVIDER_RESUME_PROMPT, { runId: input.runId }),
      ...artifactsShort,
    ].join("\n");
  }
  if (stopReason === "interrupted") {
    return [
      promptText(WORKFLOW_DELIVERY_INTERRUPTED_PROMPT, { runId: input.runId }),
      ...artifactsShort,
    ].join("\n");
  }
  if (stopReason === "superseded") {
    return [promptText(WORKFLOW_DELIVERY_SUPERSEDED_PROMPT), ...artifactsShort].join("\n");
  }
  if (status === "stopped") {
    return [
      promptText(WORKFLOW_DELIVERY_STOPPED_PROMPT, { runId: input.runId }),
      ...artifactsShort,
    ].join("\n");
  }
  if (status === "errored") {
    return [
      promptText(WORKFLOW_DELIVERY_ERRORED_PROMPT),
      ...artifactsShort,
      scriptPath === undefined
        ? promptText(WORKFLOW_DELIVERY_ERRORED_AMEND_PROMPT, { runId: input.runId })
        : promptText(WORKFLOW_DELIVERY_ERRORED_AMEND_FILE_PROMPT, {
            scriptPath,
            runId: input.runId,
          }),
    ].join("\n");
  }
  // 兜底（legacy `Workflow` 工具的 failed / killed，或未知词）：沿用旧的通用指引。
  return [
    promptText(WORKFLOW_DELIVERY_FAILED_PROMPT),
    ...artifactsShort,
    promptText(WORKFLOW_DELIVERY_FAILED_RECOVERY_PROMPT),
  ].join("\n");
}

function formatLocalAgentUsage(input: TaskNotificationInput["usage"]): string | undefined {
  if (!input) return undefined;
  const segments: string[] = [];
  const totalTokens = input.totalTokens ?? input.modelUsage?.totalTokens;
  if (totalTokens !== undefined) {
    segments.push(`<subagent_tokens>${totalTokens}</subagent_tokens>`);
  }
  if (input.toolUseCount !== undefined) {
    segments.push(`<tool_uses>${input.toolUseCount}</tool_uses>`);
  }
  if (input.durationMs !== undefined) {
    segments.push(`<duration_ms>${input.durationMs}</duration_ms>`);
  }
  if (segments.length === 0) return undefined;
  return `<usage>${segments.join("")}</usage>`;
}

function formatUsage(input: TaskNotificationInput["usage"]): string[] {
  if (!input) return [];
  const lines: string[] = [];
  if (input.totalTokens !== undefined) {
    lines.push(`<total-tokens>${input.totalTokens}</total-tokens>`);
  }
  if (input.toolUseCount !== undefined) {
    lines.push(`<tool-uses>${input.toolUseCount}</tool-uses>`);
  }
  if (input.durationMs !== undefined) {
    lines.push(`<duration-ms>${input.durationMs}</duration-ms>`);
  }
  if (input.modelUsage?.inputTokens !== undefined) {
    lines.push(`<input-tokens>${input.modelUsage.inputTokens}</input-tokens>`);
  }
  if (input.modelUsage?.outputTokens !== undefined) {
    lines.push(`<output-tokens>${input.modelUsage.outputTokens}</output-tokens>`);
  }
  if (input.modelUsage?.cacheReadTokens !== undefined) {
    lines.push(`<cache-read-tokens>${input.modelUsage.cacheReadTokens}</cache-read-tokens>`);
  }
  if (input.modelUsage?.cacheWriteTokens !== undefined) {
    lines.push(`<cache-write-tokens>${input.modelUsage.cacheWriteTokens}</cache-write-tokens>`);
  }
  if (input.modelUsage?.reasoningTokens !== undefined) {
    lines.push(`<reasoning-tokens>${input.modelUsage.reasoningTokens}</reasoning-tokens>`);
  }
  return lines;
}

// 一批通知作为一轮输入文本时的分隔符。模型上下文里每条通知是一个文本块，不依赖它拆分。
const TASK_NOTIFICATION_BATCH_SEPARATOR = "\n\n";

export function joinTaskNotificationBatch(notifications: readonly string[]): string {
  return notifications.join(TASK_NOTIFICATION_BATCH_SEPARATOR);
}

export function truncateTaskNotification(value: string): string {
  if (value.length <= TASK_NOTIFICATION_MAX_CHARS) return value;
  return `${value.slice(0, TASK_NOTIFICATION_MAX_CHARS)}\n[truncated]`;
}

export function escapeXml(value: string): string {
  return value.replace(/[<>&'"]/gu, (char) => {
    switch (char) {
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case "&":
        return "&amp;";
      case "'":
        return "&apos;";
      case '"':
        return "&quot;";
      default:
        return char;
    }
  });
}

// 只转义 & < >；bash、后台 agent 通知和 workflow 的 provider 停止块共用。
function escapeXmlText(value: string): string {
  return value.replace(/[<>&]/gu, (char) => {
    switch (char) {
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case "&":
        return "&amp;";
      default:
        return char;
    }
  });
}
