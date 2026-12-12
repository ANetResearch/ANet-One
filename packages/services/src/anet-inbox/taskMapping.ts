import type { ANetOneUserInputRequestParams } from "@anet-one/shared";
import type { PlanItem, SessionSummary } from "@anet-one/shared/anet-one-protocol-v4";
import type { WireAskRequest, WireAskResult } from "./inboxWire.js";
import {
  ANET_ONE_ASK_AGENT,
  ANET_ONE_ASK_SOURCE,
  clipUtf8,
  permissionThreadOf,
} from "./permissionAsk.js";

/**
 * Pure mapping between ANet One's own sessions and ANet Inbox contract 1.1
 * (specs/anet-inbox-link.md, "Task routing"). The router (taskRouter.ts) owns the state and the
 * calls; everything here is deterministic and covered by mapping vectors.
 *
 * What leaves ANet One: the session title, the 120-character preview of the last answer, the
 * questions with their options, and the plan text (at most 4096 bytes). Never the transcript,
 * tool output, file contents or sensitive input.
 */

/** The application of ANet One's tasks in the task object (contract 1.1 `task.app`). */
export const ANET_ONE_TASK_APP = "anet-one";
/** A session becomes visible on the devices after it has run this long (owner decision). */
export const ANET_ONE_VISIBLE_AFTER_S = 60;
/** Free-text answers to a question: AskUserQuestion always offers "Other". */
export const ANET_ONE_QUESTION_FREE_BYTES = 500;
/** The question the runtime uses for a plan approval (interaction-broker). */
export const PLAN_APPROVAL_QUESTION = "Review this implementation plan.";
/** The option value that approves a plan. */
export const PLAN_APPROVAL_APPROVE = "approve";

const MAX_TITLE_BYTES = 120;
const MAX_TEXT_BYTES = 4000;
const MAX_DETAIL_BYTES = 4096;
const MAX_HEADER_CHARACTERS = 12;
const MAX_LABEL_BYTES = 64;
const MAX_QUESTIONS = 4;
const MAX_QUESTION_OPTIONS = 4;
const MAX_STEP_BYTES = 80;
const MIN_TTL_SECONDS = 30;
const MAX_TTL_SECONDS = 24 * 60 * 60;

/** The device text language: the Inbox shows Chinese and English; ANet One follows its locale. */
export type ANetInboxTextLocale = "en" | "zh";

export function textLocaleOf(locale: string | null | undefined): ANetInboxTextLocale {
  return typeof locale === "string" && locale.toLowerCase().startsWith("zh") ? "zh" : "en";
}

const TEXTS = {
  en: {
    done: "Done.",
    stopped: "Stopped on the computer.",
    failed: "The session ended with an error.",
    ended: "The session is no longer running on the computer.",
    plan: "Approve the plan: {title}",
    attention: "Needs attention on the computer: {title}",
    session: "ANet One session",
  },
  zh: {
    done: "已完成。",
    stopped: "已在电脑上停止。",
    failed: "会话因错误结束。",
    ended: "会话已不在电脑上运行。",
    plan: "批准计划：{title}",
    attention: "需要在电脑上处理：{title}",
    session: "ANet One 会话",
  },
} as const;

function fill(template: string, title: string): string {
  return template.replace("{title}", title);
}

/** How a session's phase reads for routing. */
export type SessionLifecycle = "idle" | "running" | "done" | "interrupted" | "failed";

export function lifecycleOf(summary: Pick<SessionSummary, "phase">): SessionLifecycle {
  switch (summary.phase) {
    case "prewarming":
    case "running":
      return "running";
    case "completedSuccess":
      return "done";
    case "completedInterrupted":
      return "interrupted";
    case "error":
      return "failed";
    default:
      return "idle";
  }
}

export function isTerminal(lifecycle: SessionLifecycle): boolean {
  return lifecycle === "done" || lifecycle === "interrupted" || lifecycle === "failed";
}

/** The task title: the session title, else the localised name of a session. At most 120 bytes. */
export function taskTitleOf(title: string | null | undefined, locale: ANetInboxTextLocale): string {
  const line = (title ?? "").split("\n", 1)[0]!.trim();
  return clipUtf8(line || TEXTS[locale].session, MAX_TITLE_BYTES);
}

/** The session reference the Inbox keeps only as a hash: one open task per reference. */
export function sourceRefOf(
  workspace: { readonly workspacePath: string; readonly workspaceIdentity?: string },
  sessionId: string,
): string {
  const workspaceKey = workspace.workspaceIdentity?.trim() || workspace.workspacePath;
  return `${workspaceKey}\u0000${sessionId}`;
}

/** POST /v1/agent/tasks for a session that started to run. */
export function agentTaskOf(input: {
  readonly workspacePath: string;
  readonly workspaceIdentity?: string;
  readonly sessionId: string;
  readonly title: string | null | undefined;
  readonly locale: ANetInboxTextLocale;
}) {
  return {
    thread: permissionThreadOf(input.workspacePath),
    agent: ANET_ONE_ASK_AGENT,
    app: ANET_ONE_TASK_APP,
    source: ANET_ONE_ASK_SOURCE,
    title: taskTitleOf(input.title, input.locale),
    source_ref: sourceRefOf(input, input.sessionId),
    provisional: true,
    visible_after_s: ANET_ONE_VISIBLE_AFTER_S,
  } as const;
}

/** The result of a task at a terminal phase: done with the preview, failed, or cancelled. */
export function taskResultOf(
  lifecycle: SessionLifecycle,
  preview: string | null | undefined,
  locale: ANetInboxTextLocale,
): { readonly state: "done" | "failed" | "cancelled"; readonly text: string } {
  const text = (preview ?? "").trim();
  switch (lifecycle) {
    case "done":
      return { state: "done", text: clipUtf8(text || TEXTS[locale].done, MAX_TEXT_BYTES) };
    case "failed":
      return { state: "failed", text: clipUtf8(text || TEXTS[locale].failed, MAX_TEXT_BYTES) };
    case "interrupted":
      return { state: "cancelled", text: TEXTS[locale].stopped };
    default:
      return { state: "cancelled", text: TEXTS[locale].ended };
  }
}

/** One question as it was offered, with the runtime's option values in the same order. */
export interface OfferedQuestion {
  readonly question: string;
  readonly multi: boolean;
  /** The labels sent to the Inbox (answers name them in full). */
  readonly labels: readonly string[];
  /** The runtime's option values, index for index with labels. */
  readonly values: readonly string[];
}

/** How a request for the owner's answer is offered to the devices. */
export type UserInputRoute =
  | {
      readonly kind: "ask";
      readonly interaction: "question" | "plan";
      readonly ask: WireAskRequest;
      /** Questions in order; empty for a plan approval. */
      readonly questions: readonly OfferedQuestion[];
      /** The option index that declines (Skip, Keep planning). */
      readonly deny: number;
    }
  | { readonly kind: "attention"; readonly text: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isPlanApproval(request: ANetOneUserInputRequestParams): boolean {
  const schema = isRecord(request.schema) ? request.schema : {};
  return schema.interaction === "plan_approval" || request.toolName === "ExitPlanMode";
}

function ttlOf(deadlineAtMs: number | null | undefined, nowMs: number): number | undefined {
  if (!deadlineAtMs || !Number.isFinite(deadlineAtMs)) return undefined;
  const seconds = Math.floor((deadlineAtMs - nowMs) / 1000);
  return Math.min(MAX_TTL_SECONDS, Math.max(MIN_TTL_SECONDS, seconds));
}

function headerOf(header: string): string {
  const characters = [...header.trim()];
  return characters.slice(0, MAX_HEADER_CHARACTERS).join("");
}

function offeredQuestionsOf(
  request: ANetOneUserInputRequestParams,
): readonly OfferedQuestion[] | null {
  const questions = request.questions ?? [];
  if (questions.length === 0 || questions.length > MAX_QUESTIONS) return null;
  const offered: OfferedQuestion[] = [];
  for (const question of questions) {
    const options = question.options;
    if (options.length === 0 || options.length > MAX_QUESTION_OPTIONS) return null;
    const labels = options.map((option) => option.label.trim());
    // A label is named in full by the answers: a long or repeated label cannot be offered.
    if (labels.some((label) => label === "" || Buffer.byteLength(label, "utf8") > MAX_LABEL_BYTES))
      return null;
    if (new Set(labels).size !== labels.length) return null;
    offered.push({
      question: question.question,
      multi: question.multiSelect === true,
      labels,
      values: options.map((option) => option.value),
    });
  }
  return offered;
}

/**
 * A request for the owner's answer (reverse RPC interaction/requestUserInput) to an Inbox request:
 *
 * - AskUserQuestion with one question: form `question` (or `multi`), its options and free text;
 * - AskUserQuestion with several questions: form `questions`;
 * - plan approval (ExitPlanMode): form `plan` with the plan text as detail;
 * - anything else (MCP elicitation, options that cannot be offered): no request; the devices
 *   learn that the session needs attention on the computer.
 *
 * `ttl_s` follows ANet One's own automatic answer when it has a deadline, so that the devices do
 * not offer a question the session has already answered for itself.
 */
export function userInputRouteOf(
  request: ANetOneUserInputRequestParams,
  context: {
    readonly workspacePath: string;
    readonly title: string | null | undefined;
    readonly locale: ANetInboxTextLocale;
    readonly deadlineAtMs?: number | null;
    readonly nowMs: number;
  },
): UserInputRoute {
  const title = taskTitleOf(context.title, context.locale);
  const ttl = ttlOf(context.deadlineAtMs, context.nowMs);
  const base = {
    thread: permissionThreadOf(context.workspacePath),
    agent: ANET_ONE_ASK_AGENT,
    source: ANET_ONE_ASK_SOURCE,
    app: ANET_ONE_TASK_APP,
    ...(ttl !== undefined ? { ttl_s: ttl } : {}),
  };
  if (isPlanApproval(request)) {
    const input = isRecord(request.input) ? request.input : {};
    const plan = typeof input.plan === "string" ? input.plan : (request.prompt ?? "");
    const detail = clipUtf8(plan.trim(), MAX_DETAIL_BYTES);
    return {
      kind: "ask",
      interaction: "plan",
      questions: [],
      deny: 1,
      ask: {
        ...base,
        text: clipUtf8(fill(TEXTS[context.locale].plan, title), MAX_TEXT_BYTES),
        type: "approval",
        form: "plan",
        category: "other",
        risk: 1,
        ...(detail ? { detail } : {}),
      },
    };
  }
  const offered = request.toolName === "AskUserQuestion" ? offeredQuestionsOf(request) : null;
  if (!offered) {
    return { kind: "attention", text: fill(TEXTS[context.locale].attention, title) };
  }
  const source = request.questions ?? [];
  if (offered.length === 1) {
    const question = offered[0]!;
    const descriptions = (source[0]?.options ?? []).flatMap((option, index) =>
      option.description?.trim() ? [`${question.labels[index]}: ${option.description.trim()}`] : [],
    );
    const detail = clipUtf8(descriptions.join("\n"), MAX_DETAIL_BYTES);
    return {
      kind: "ask",
      interaction: "question",
      questions: offered,
      deny: question.labels.length,
      ask: {
        ...base,
        text: clipUtf8(question.question, MAX_TEXT_BYTES),
        type: "choice",
        form: question.multi ? "multi" : "question",
        risk: 0,
        options: question.labels,
        free: ANET_ONE_QUESTION_FREE_BYTES,
        ...(question.multi ? { multi: { min: 1, max: question.labels.length } } : {}),
        ...(detail ? { detail } : {}),
      },
    };
  }
  const first = offered[0]!.question;
  return {
    kind: "ask",
    interaction: "question",
    questions: offered,
    deny: 1,
    ask: {
      ...base,
      text: clipUtf8(`${first} (+${offered.length - 1})`, MAX_TEXT_BYTES),
      type: "choice",
      form: "questions",
      risk: 0,
      questions: offered.map((question, index) => ({
        text: question.question,
        header: headerOf(source[index]?.header ?? ""),
        options: question.labels.map((label, optionIndex) => {
          const description = source[index]?.options[optionIndex]?.description?.trim();
          return description ? { label, desc: description } : { label };
        }),
        multi: question.multi,
        free: ANET_ONE_QUESTION_FREE_BYTES,
      })),
    },
  };
}

/** The answer given to the runtime: the same command the conversation view sends. */
export type InteractionAnswer =
  | { readonly action: "accept"; readonly content: Record<string, unknown> }
  | { readonly action: "decline" };

export interface InteractionAnswerOutcome {
  readonly answer: InteractionAnswer;
  readonly outcome: "answered" | "skipped" | "approved" | "kept-planning";
}

/** The content shape of the conversation view and the IM bots (buildElicitationResponseContent). */
export function questionContentOf(
  questions: readonly OfferedQuestion[],
  values: readonly (readonly string[])[],
): Record<string, unknown> {
  const answers: Record<string, string> = {};
  const content: Record<string, unknown> = { answers };
  questions.forEach((question, index) => {
    const chosen = (values[index] ?? []).flatMap((value) => {
      const trimmed = value.trim();
      if (!trimmed) return [];
      const optionIndex = question.labels.indexOf(trimmed);
      return [optionIndex >= 0 ? question.values[optionIndex]! : trimmed];
    });
    if (chosen.length === 0) return;
    answers[question.question] = chosen.join(", ");
    content[`answer_${index}`] = question.multi ? chosen : chosen[0];
    if (questions.length === 1) content.answer = question.multi ? chosen : chosen[0];
  });
  return content;
}

/**
 * The decision of the Inbox (GET /v1/ask) to the answer for the runtime. Expired, cancelled or
 * unknown outcomes give null: the local dialog stays as it is and ANet One's own rules apply.
 */
export function interactionAnswerOf(
  route: Extract<UserInputRoute, { kind: "ask" }>,
  result: Pick<WireAskResult, "state" | "choice" | "values" | "choices" | "text" | "option">,
): InteractionAnswerOutcome | null {
  if (route.interaction === "plan") {
    if (result.state === "allowed") {
      return {
        outcome: "approved",
        answer: {
          action: "accept",
          content: {
            answers: { [PLAN_APPROVAL_QUESTION]: PLAN_APPROVAL_APPROVE },
            answer_0: PLAN_APPROVAL_APPROVE,
            answer: PLAN_APPROVAL_APPROVE,
          },
        },
      };
    }
    if (result.state === "denied")
      return { outcome: "kept-planning", answer: { action: "decline" } };
    return null;
  }
  if (result.state !== "chosen") return null;
  if (result.choice !== undefined && result.choice === route.deny) {
    return { outcome: "skipped", answer: { action: "decline" } };
  }
  let values = (result.values ?? []).map((entry) => entry ?? []);
  if (values.length === 0 && route.questions.length === 1) {
    // An Inbox that reports no values: rebuild them from the choice and the text.
    const question = route.questions[0]!;
    const indices = result.choices?.length
      ? result.choices
      : result.choice !== undefined
        ? [result.choice]
        : [];
    const labels = indices.flatMap((index) =>
      index >= 0 && index < question.labels.length ? [question.labels[index]!] : [],
    );
    values = [[...labels, ...(result.text?.trim() ? [result.text.trim()] : [])]];
  }
  const content = questionContentOf(route.questions, values);
  if (Object.keys(content.answers as Record<string, string>).length === 0) {
    return { outcome: "skipped", answer: { action: "decline" } };
  }
  return { outcome: "answered", answer: { action: "accept", content } };
}

/** The session's plan as the Inbox's plan items: the item in progress becomes a milestone. */
export function planItemsOf(
  items: readonly PlanItem[],
): readonly { readonly id: string; readonly subject: string; readonly status: string }[] {
  return items.map((item) => ({
    id: item.id,
    subject: clipUtf8(item.content.replace(/\s+/g, " ").trim(), MAX_STEP_BYTES),
    status:
      item.status === "inProgress"
        ? "in_progress"
        : item.status === "completed"
          ? "completed"
          : "pending",
  }));
}

/** A stable signature of a plan, to report it only when it changes. */
export function planSignatureOf(items: readonly PlanItem[]): string {
  return items.map((item) => `${item.id}\u0001${item.status}\u0001${item.content}`).join("\u0002");
}
