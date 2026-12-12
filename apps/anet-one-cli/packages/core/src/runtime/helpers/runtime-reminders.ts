import {
  legacySyntheticRuntimeMetadata,
  systemReminderRuntimeMetadata,
  todoReminderRuntimeMetadata,
  isRuntimeAttachmentEntry,
  type RuntimeMessageEntry,
  type RuntimeMessageMetadata,
} from "../../agent/message-history.js";
import type {
  CollaborationMode,
  OutputStylePromptConfig,
  SessionTaskType,
  SyntheticUserMessageSource,
  TodoItem,
} from "../deps.js";
import { ASK_USER_QUESTION_TOOL_NAME, EXIT_PLAN_MODE_TOOL_NAME } from "@anet-one/contracts";
import {
  promptText,
  REMINDER_DATE_CHANGE_PROMPT,
  REMINDER_LANGUAGE_CLEARED_PROMPT,
  REMINDER_LANGUAGE_PROMPT,
  REMINDER_OUTPUT_STYLE_ACTIVE_PROMPT,
  REMINDER_OUTPUT_STYLE_PROMPT,
  REMINDER_OUTPUT_STYLE_RESET_PROMPT,
  REMINDER_PLAN_MODE_EXIT_PROMPT,
  REMINDER_PLAN_MODE_PROMPT,
  REMINDER_PLAN_MODE_SPARSE_PROMPT,
  REMINDER_PLAN_MODE_SUBAGENT_CLARIFY_PROMPT,
  REMINDER_PLAN_MODE_SUBAGENT_PROMPT,
  REMINDER_PLAN_MODE_WORKFLOW_PROMPT,
  REMINDER_SILENT_TURN_PROMPT,
  REMINDER_TODO_CONTENTS_PROMPT,
  REMINDER_TODO_PROMPT,
  renderPromptTemplate,
} from "@anet-one/shared/prompts";
import { EXPLORE_AGENT_TYPE } from "../../subagent/explore.js";
import { isUserTurnInput } from "./provider-entry-origins.js";

export const RUNTIME_MODE_REMINDER_CONFIG = Object.freeze({
  TURNS_BETWEEN_ATTACHMENTS: 5,
  FULL_REMINDER_EVERY_N_ATTACHMENTS: 5,
});

const planResearchAgentCount = 3;

function buildPlanWorkflow(): string {
  return promptText(REMINDER_PLAN_MODE_WORKFLOW_PROMPT, {
    exploreAgentType: EXPLORE_AGENT_TYPE,
    maxExploreAgents: String(planResearchAgentCount),
    askUserQuestionTool: ASK_USER_QUESTION_TOOL_NAME,
    exitPlanModeTool: EXIT_PLAN_MODE_TOOL_NAME,
  });
}

function planModeFullReminder(): string {
  return [promptText(REMINDER_PLAN_MODE_PROMPT), buildPlanWorkflow()].join("\n\n");
}

function planModeSparseReminder(): string {
  return promptText(REMINDER_PLAN_MODE_SPARSE_PROMPT, {
    askUserQuestionTool: ASK_USER_QUESTION_TOOL_NAME,
    exitPlanModeTool: EXIT_PLAN_MODE_TOOL_NAME,
  });
}

/** 子会话的 Plan 提醒：只保留只读约束，不含主会话的五阶段流程与收尾要求。 */
function buildSubagentPlanModeReminder(askUserQuestionAvailable: boolean): string {
  return [
    promptText(REMINDER_PLAN_MODE_PROMPT),
    promptText(REMINDER_PLAN_MODE_SUBAGENT_PROMPT),
    ...(askUserQuestionAvailable
      ? [
          promptText(REMINDER_PLAN_MODE_SUBAGENT_CLARIFY_PROMPT, {
            askUserQuestionTool: ASK_USER_QUESTION_TOOL_NAME,
          }),
        ]
      : []),
  ].join("\n\n");
}

export const TODO_REMINDER_CONFIG = Object.freeze({
  TURNS_SINCE_WRITE: 10,
  TURNS_BETWEEN_REMINDERS: 10,
});

// 静默提醒按时间判定，所有模型相同，每段不设上限（meta-user-context.md「Silent-turn reminder」）。
const SILENT_TURN_REMINDER_MS = 60_000;
// 只有空白或这些占位文字的 assistant 文本不算与用户沟通。
const SILENT_TURN_PLACEHOLDER_TEXTS: ReadonlySet<string> = new Set([
  "(no content)",
  "No response requested.",
]);

function isVisibleAssistantText(text: string): boolean {
  const trimmed = text.trim();
  return trimmed.length > 0 && !SILENT_TURN_PLACEHOLDER_TEXTS.has(trimmed);
}

/**
 * 最近一次提醒之后至少一次静默响应，且距锚点满 60 秒时返回提醒正文。锚点是倒扫时遇到的第一个
 * 静默提醒、有效沟通的响应或用户轮次（三者中最新的一个），找到就停；锚点没有时间时不发。
 * nowMs 是收集时的时钟。
 */
export function buildSilentTurnReminderBody(
  entries: readonly RuntimeMessageEntry[],
  nowMs: number,
): string | null {
  let silentTurns = 0;
  let anchor: RuntimeMessageEntry | undefined;
  for (let index = entries.length - 1; index >= 0; index--) {
    const entry = entries[index]!;
    if (entry.metadata?.source === "silent_turn_reminder") {
      anchor = entry;
      break;
    }
    if (isRuntimeAttachmentEntry(entry)) continue;
    const { message } = entry;
    // 新的用户轮次结束静默段：新轮通知、中断标记与 compact summary 也算。
    // 中途输入（user_steer 等，含旧版本存下的立即发送）不算，不结束静默段，也不改锚点。
    if (isUserTurnInput(entry)) {
      anchor = entry;
      break;
    }
    if (message.role !== "assistant") continue;
    const communicated =
      typeof message.content === "string"
        ? isVisibleAssistantText(message.content)
        : message.content.some(
            (block) => block.type === "text" && isVisibleAssistantText(block.text),
          );
    if (
      communicated ||
      message.toolCalls?.some(
        (call) =>
          call.name === ASK_USER_QUESTION_TOOL_NAME || call.name === EXIT_PLAN_MODE_TOOL_NAME,
      )
    ) {
      anchor = entry;
      break;
    }
    // 每个已提交 assistant entry 是一次模型响应；工具数量和工具结果都不增加轮次。
    silentTurns++;
  }
  if (silentTurns === 0 || anchor?.time === undefined) return null;
  return nowMs - anchor.time >= SILENT_TURN_REMINDER_MS
    ? promptText(REMINDER_SILENT_TURN_PROMPT)
    : null;
}

export interface TodoReminderTurnCounts {
  turnsSinceLastTodoWrite: number;
  turnsSinceLastReminder: number;
}

export function buildDateChangeReminderBody(currentDate: string): string {
  return promptText(REMINDER_DATE_CHANGE_PROMPT, { date: currentDate });
}

export function runtimeMetadataForSyntheticUserMessageSource(
  source: SyntheticUserMessageSource,
): RuntimeMessageMetadata {
  if (
    source === "background_task" ||
    source === "subagent_message" ||
    source === "shared_context"
  ) {
    return legacySyntheticRuntimeMetadata();
  }
  if (source === "subagent") {
    return systemReminderRuntimeMetadata("queued_system_notification");
  }
  if (source === "todo_reminder") {
    return todoReminderRuntimeMetadata();
  }
  if (source === "goal_state_change") {
    return systemReminderRuntimeMetadata("goal_state_change");
  }
  if (source === "agent_listing_delta") {
    return systemReminderRuntimeMetadata(source);
  }
  if (source === "plugin_reference") {
    return systemReminderRuntimeMetadata("plugin_reference");
  }
  if (source === "selection_side_chat") {
    return systemReminderRuntimeMetadata("selection_side_chat");
  }
  if (source === "bot_topic_context") return systemReminderRuntimeMetadata("bot_topic_context");
  if (source === "goal-continuation") {
    return systemReminderRuntimeMetadata("target_continuation");
  }
  return systemReminderRuntimeMetadata("rewind_notice");
}

export function getTodoReminderTurnCounts(
  entries: readonly RuntimeMessageEntry[],
): TodoReminderTurnCounts {
  let assistantTurnsAfterCurrentEntry = 0;
  let turnsSinceLastTodoWrite: number | undefined;
  let turnsSinceLastReminder: number | undefined;

  for (let index = entries.length - 1; index >= 0; index--) {
    const entry = entries[index]!;
    if (turnsSinceLastReminder === undefined && entry.metadata?.source === "todo_reminder") {
      turnsSinceLastReminder = assistantTurnsAfterCurrentEntry;
    }
    if (turnsSinceLastTodoWrite !== undefined && turnsSinceLastReminder !== undefined) {
      break;
    }

    if (isRuntimeAttachmentEntry(entry)) continue;
    if (entry.message.role !== "assistant") continue;
    // 思考块会单独进入历史；只跳过纯思考，避免提前触发提醒，也不漏计带工具调用的消息。
    if (
      Array.isArray(entry.message.content) &&
      entry.message.content.every((block) => block.type === "reasoning") &&
      !entry.message.toolCalls?.length
    ) {
      continue;
    }

    if (
      turnsSinceLastTodoWrite === undefined &&
      entry.message.toolCalls?.some((toolCall) => toolCall.name === "TodoWrite")
    ) {
      turnsSinceLastTodoWrite = assistantTurnsAfterCurrentEntry;
    }
    assistantTurnsAfterCurrentEntry++;
    if (turnsSinceLastTodoWrite !== undefined && turnsSinceLastReminder !== undefined) {
      break;
    }
  }

  return {
    turnsSinceLastReminder: turnsSinceLastReminder ?? assistantTurnsAfterCurrentEntry,
    turnsSinceLastTodoWrite: turnsSinceLastTodoWrite ?? assistantTurnsAfterCurrentEntry,
  };
}

export function shouldBuildTodoReminder(entries: readonly RuntimeMessageEntry[]): boolean {
  const counts = getTodoReminderTurnCounts(entries);
  return (
    counts.turnsSinceLastTodoWrite >= TODO_REMINDER_CONFIG.TURNS_SINCE_WRITE &&
    counts.turnsSinceLastReminder >= TODO_REMINDER_CONFIG.TURNS_BETWEEN_REMINDERS
  );
}

export function buildTodoReminderBody(todos: readonly TodoItem[]): string {
  const lines = [promptText(REMINDER_TODO_PROMPT), ""];
  if (todos.length > 0) {
    const currentTodos = `[${formatTodoListForReminder(todos).join("\n")}]`;
    lines.push("", promptText(REMINDER_TODO_CONTENTS_PROMPT), "", currentTodos);
  }
  return lines.join("\n");
}

/**
 * Plan 提醒按会话类型选择正文；轮内收集与 compact 后重发共用，避免一处漏掉子会话。
 * tools 传本轮可见工具，用来判断子会话能否用 AskUserQuestion。
 */
export function buildRuntimeModeReminderBodyForTask(
  entries: readonly RuntimeMessageEntry[],
  input: {
    mode: CollaborationMode;
    planEnabled: boolean;
    taskType: SessionTaskType | undefined;
    tools: readonly { name: string }[];
  },
): string | null {
  return buildRuntimeModeReminderBody(
    entries,
    input.mode,
    input.planEnabled,
    input.taskType === "subagent_child"
      ? {
          askUserQuestionAvailable: input.tools.some(
            (tool) => tool.name === ASK_USER_QUESTION_TOOL_NAME,
          ),
        }
      : undefined,
  );
}

export function buildRuntimeModeReminderBody(
  entries: readonly RuntimeMessageEntry[],
  mode: CollaborationMode,
  planEnabled = mode === "plan",
  /** 子会话传入：只发精简提醒；askUserQuestionAvailable 表示子会话能看到 AskUserQuestion。 */
  subagent?: { askUserQuestionAvailable: boolean },
): string | null {
  if (!planEnabled) return null;

  const { foundRuntimeModeReminder, humanTurnsSinceReminder } =
    getRuntimeModeReminderTurnCount(entries);
  if (
    foundRuntimeModeReminder &&
    humanTurnsSinceReminder < RUNTIME_MODE_REMINDER_CONFIG.TURNS_BETWEEN_ATTACHMENTS
  ) {
    return null;
  }

  // 修复原因：子会话继承父会话 Plan 后收到了主会话的五阶段提醒，被要求再派生 Explore、只能以
  // AskUserQuestion 或 ExitPlanMode 收尾，而子会话没有 ExitPlanMode，也不能再派生子 agent。
  if (subagent) return buildSubagentPlanModeReminder(subagent.askUserQuestionAvailable);

  const nextReminderCount = countRuntimeModeReminders(entries) + 1;
  return nextReminderCount % RUNTIME_MODE_REMINDER_CONFIG.FULL_REMINDER_EVERY_N_ATTACHMENTS === 1
    ? planModeFullReminder()
    : planModeSparseReminder();
}

export function buildPlanModeExitReminderBody(): string {
  return promptText(REMINDER_PLAN_MODE_EXIT_PROMPT);
}

/**
 * 当前计划段（最近一次退出之后）里是否已有完整的 plan 提醒。
 * 历史里的提醒可能写于覆盖保存之前，所以当前写法与默认写法的开头都认。
 */
export function hasFullRuntimeModeReminder(entries: readonly RuntimeMessageEntry[]): boolean {
  const openings = new Set([
    promptText(REMINDER_PLAN_MODE_PROMPT),
    REMINDER_PLAN_MODE_PROMPT.defaultText,
  ]);
  for (let index = entries.length - 1; index >= 0; index--) {
    const entry = entries[index]!;
    if (entry.metadata?.source === "plan_mode_exit") return false;
    if (
      isRuntimeAttachmentEntry(entry) &&
      entry.metadata.source === "runtime_mode" &&
      [...openings].some((opening) => entry.content.startsWith(opening))
    ) {
      return true;
    }
  }
  return false;
}

/** 默认写法的重置公告（不含用户覆盖）；发送用 outputStyleResetReminder。 */
export const OUTPUT_STYLE_RESET_REMINDER = REMINDER_OUTPUT_STYLE_RESET_PROMPT.defaultText;

export function outputStyleResetReminder(): string {
  return promptText(REMINDER_OUTPUT_STYLE_RESET_PROMPT);
}

/** output style 指令正文；prompt 为空白时视为未设置。 */
export function buildOutputStyleInstructionsBody(
  outputStyle: OutputStylePromptConfig | undefined,
): string | null {
  const activePrompt = outputStyle?.prompt.trim();
  if (!outputStyle || !activePrompt) return null;
  return promptText(REMINDER_OUTPUT_STYLE_PROMPT, {
    name: outputStyle.name,
    instructions: activePrompt,
  });
}

export function buildRuntimeOutputStyleReminderBody(
  outputStyle: OutputStylePromptConfig | undefined,
): string | null {
  const activePrompt = outputStyle?.prompt.trim();
  if (!outputStyle || !activePrompt) {
    return null;
  }

  return promptText(REMINDER_OUTPUT_STYLE_ACTIVE_PROMPT, { name: outputStyle.name });
}

/** 回复语言设置被清空时的清除公告（默认写法，不含用户覆盖）；发送用 languageClearedReminder。 */
export const LANGUAGE_CLEARED_REMINDER = REMINDER_LANGUAGE_CLEARED_PROMPT.defaultText;

export function languageClearedReminder(): string {
  return promptText(REMINDER_LANGUAGE_CLEARED_PROMPT);
}

const LANGUAGE_PLACEHOLDER = "{{language}}";

/**
 * 回复语言公告正文；language 是用户在设置里输入的原文（docs/i18n/agent-reply-language.md）。
 * 插入前转义：用户输入不能破坏 <system-reminder> 标签，也不能换行插入额外的段落。
 */
export function buildLanguageReminderBody(language: string): string {
  return languageReminderBody(escapeLanguage(language));
}

/**
 * 由公告正文找回（已转义的）语言。语言在正文里出现 n 次（默认写法三次），模板其余部分固定，所以能由
 * 长度反推；再用它重建正文，逐字相等才算。附件 metadata 只有来源名，不另存语言。不是公告正文时返回
 * undefined。历史里的公告可能写于覆盖保存之前，所以先按当前写法、再按默认写法找。
 */
export function languageOfReminderBody(body: string): string | undefined {
  // 占位值按字面插入，以占位符本身为值渲染即得到当前写法的模板。
  const current = promptText(REMINDER_LANGUAGE_PROMPT, { language: LANGUAGE_PLACEHOLDER });
  for (const template of new Set([current, REMINDER_LANGUAGE_PROMPT.defaultText])) {
    const language = languageOfTemplateBody(body, template);
    if (language !== undefined) return language;
  }
  return undefined;
}

function languageOfTemplateBody(body: string, template: string): string | undefined {
  const occurrences = template.split(LANGUAGE_PLACEHOLDER).length - 1;
  if (occurrences === 0) return undefined;
  const fixedLength = template.length - occurrences * LANGUAGE_PLACEHOLDER.length;
  const languageLength = (body.length - fixedLength) / occurrences;
  if (!Number.isInteger(languageLength) || languageLength <= 0) return undefined;
  const start = template.indexOf(LANGUAGE_PLACEHOLDER);
  const language = body.slice(start, start + languageLength);
  return renderPromptTemplate(template, ["language"], { language }) === body ? language : undefined;
}

// & < > 转命名实体，控制字符（\p{Cc} 即 U+0000–U+001F、U+007F–U+009F）与 U+2028/2029 转数字实体；引号不转。
function escapeLanguage(language: string): string {
  return language
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replace(/[\p{Cc}\u2028\u2029]/gu, (char) => `&#${char.charCodeAt(0)};`);
}

function languageReminderBody(language: string): string {
  return promptText(REMINDER_LANGUAGE_PROMPT, { language });
}

function formatTodoListForReminder(todos: readonly TodoItem[]): string[] {
  return todos.map((todo, index) => `${index + 1}. [${todo.status}] ${todo.content}`);
}

function getRuntimeModeReminderTurnCount(entries: readonly RuntimeMessageEntry[]): {
  foundRuntimeModeReminder: boolean;
  humanTurnsSinceReminder: number;
} {
  let humanTurnsSinceReminder = 0;
  // 修复原因：轮首收集时本轮 prompt 已在历史里，直接计入会让提醒比应有的早一轮。
  // 本轮 prompt 在模型回应之前不计入，工具批次之后的收集才计入。
  let skipUnansweredPrompt = true;
  for (let index = entries.length - 1; index >= 0; index--) {
    const entry = entries[index]!;
    // 退出前的间隔不属于新一段计划模式，否则立即重进会缺失完整提醒。
    if (entry.metadata?.source === "plan_mode_exit") break;
    if (entry.metadata?.source === "runtime_mode") {
      return { foundRuntimeModeReminder: true, humanTurnsSinceReminder };
    }
    if (isRuntimeAttachmentEntry(entry)) continue;
    if (entry.message.role === "assistant") skipUnansweredPrompt = false;
    // 修复原因：中途 steer 也带 real_user 来源，算成用户轮次会让提醒发得过早；
    // 中途输入不计入。新轮通知、中断标记与 compact summary 计入，与静默段同一判定。
    if (isUserTurnInput(entry)) {
      if (skipUnansweredPrompt) skipUnansweredPrompt = false;
      else humanTurnsSinceReminder++;
    }
  }
  return { foundRuntimeModeReminder: false, humanTurnsSinceReminder };
}

function countRuntimeModeReminders(entries: readonly RuntimeMessageEntry[]): number {
  let count = 0;
  for (let index = entries.length - 1; index >= 0; index--) {
    const source = entries[index]!.metadata?.source;
    // 完整／简短周期也必须在同一个退出边界重置，不能沿用旧周期。
    if (source === "plan_mode_exit") break;
    if (source === "runtime_mode") count++;
  }
  return count;
}
