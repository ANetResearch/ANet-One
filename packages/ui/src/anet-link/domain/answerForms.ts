import type { ANetInboxAnswerRequest, ANetInboxAsk } from "@anet-one/services";

/**
 * Answer forms of ANet Inbox contract 1.1 (pure functions). The rules follow the Inbox's own
 * judgement of an answer, so that the page offers only answers the Inbox accepts:
 *
 * - approval, confirm and plan: the first option allows, `deny` declines; the task scope is offered
 *   where the request names it, the request is not high risk and this surface may allow it;
 * - choice (1.0): one option;
 * - question and elicitation: one option or free text (at most `free` bytes in UTF-8), or both;
 * - multi: `multi.min` to `multi.max` options, or free text alone where the request takes it;
 * - questions: one entry per question, each a label (several for a multi-select question) or free
 *   text where the question takes it;
 * - declining (`deny`) is always possible and never needs a confirmation.
 */

export type ANetAnswerFormKind =
  | "approval"
  | "confirm"
  | "plan"
  | "choice"
  | "question"
  | "multi"
  | "questions"
  | "elicitation"
  | "context";

/** Answer forms whose answer is composed (options, free text) and then sent. */
export type ANetComposedFormKind = Extract<
  ANetAnswerFormKind,
  "question" | "multi" | "questions" | "elicitation"
>;

export function answerFormKindOf(ask: Pick<ANetInboxAsk, "form" | "type">): ANetAnswerFormKind {
  switch (ask.form) {
    case "confirm":
    case "plan":
    case "question":
    case "multi":
    case "questions":
    case "elicitation":
      return ask.form;
    default:
      if (ask.type === "approval") return "approval";
      if (ask.type === "choice") return "choice";
      return "context";
  }
}

export function isComposedForm(kind: ANetAnswerFormKind): kind is ANetComposedFormKind {
  return kind === "question" || kind === "multi" || kind === "questions" || kind === "elicitation";
}

/** The owner's draft of a composed answer. */
export interface ANetAnswerDraft {
  /** question, elicitation: the chosen option; multi: unused. */
  readonly choice: number | null;
  /** multi: the chosen options. */
  readonly choices: readonly number[];
  /** questions: per question, the chosen labels. */
  readonly labels: readonly (readonly string[])[];
  /** question, multi, elicitation: texts[0]; questions: per question. */
  readonly texts: readonly string[];
}

export const EMPTY_ANSWER_DRAFT: ANetAnswerDraft = {
  choice: null,
  choices: [],
  labels: [],
  texts: [],
};

export type ANetAnswerProblem =
  | "choose"
  | "too-many"
  | "too-few"
  | "text-too-long"
  | "answer-each-question";

export type ANetComposedAnswer =
  | {
      readonly ok: true;
      readonly answer: Pick<ANetInboxAnswerRequest, "choice" | "choices" | "values" | "text">;
    }
  | { readonly ok: false; readonly problem: ANetAnswerProblem; readonly question?: number };

export function utf8Bytes(value: string): number {
  return new TextEncoder().encode(value).length;
}

/** Options the owner can choose: every option but the one that declines. */
export function choosableOptions(
  ask: Pick<ANetInboxAsk, "options" | "deny">,
): readonly { readonly index: number; readonly label: string }[] {
  return ask.options.flatMap((label, index) => (index === ask.deny ? [] : [{ index, label }]));
}

/** The composed answer, or the first problem that prevents it. */
export function composeAnswer(
  ask: Pick<ANetInboxAsk, "options" | "deny" | "free" | "multi" | "questions">,
  kind: ANetComposedFormKind,
  draft: ANetAnswerDraft,
): ANetComposedAnswer {
  if (kind === "questions") {
    const values: string[][] = [];
    for (const [index, question] of ask.questions.entries()) {
      const labels = (draft.labels[index] ?? []).filter((label) =>
        question.options.some((option) => option.label === label),
      );
      const text = question.free > 0 ? (draft.texts[index] ?? "").trim() : "";
      if (text && utf8Bytes(text) > question.free) {
        return { ok: false, problem: "text-too-long", question: index };
      }
      const entry = [...new Set(labels)];
      if (text && !entry.includes(text)) entry.push(text);
      if (entry.length === 0)
        return { ok: false, problem: "answer-each-question", question: index };
      if (!question.multi && entry.length > 1) {
        return { ok: false, problem: "too-many", question: index };
      }
      values.push(entry);
    }
    return { ok: true, answer: { choice: 0, values } };
  }
  const text = ask.free > 0 ? (draft.texts[0] ?? "").trim() : "";
  if (text && utf8Bytes(text) > ask.free) return { ok: false, problem: "text-too-long" };
  if (kind === "multi") {
    const choosable = new Set(choosableOptions(ask).map((option) => option.index));
    const choices = [...new Set(draft.choices)]
      .filter((index) => choosable.has(index))
      .sort((a, b) => a - b);
    if (choices.length === 0) {
      if (!text) return { ok: false, problem: "choose" };
      return { ok: true, answer: { text } };
    }
    const min = ask.multi?.min ?? 1;
    const max = ask.multi?.max ?? choosable.size;
    if (choices.length < min) return { ok: false, problem: "too-few" };
    if (choices.length > max) return { ok: false, problem: "too-many" };
    return { ok: true, answer: { choices, ...(text ? { text } : {}) } };
  }
  const choice =
    draft.choice !== null && choosableOptions(ask).some((option) => option.index === draft.choice)
      ? draft.choice
      : null;
  if (choice === null && !text) return { ok: false, problem: "choose" };
  return {
    ok: true,
    answer: { ...(choice !== null ? { choice } : {}), ...(text ? { text } : {}) },
  };
}

/**
 * Whether the task scope ("for the rest of this task") is offered: an approval that names it, is
 * not high risk, and is answered on this computer (a remote surface answers once only).
 */
export function offersTaskScope(
  ask: Pick<ANetInboxAsk, "scopes" | "highRisk" | "taskId">,
  kind: ANetAnswerFormKind,
  surface: { readonly remoteControl: boolean },
): boolean {
  return (
    !surface.remoteControl &&
    (kind === "approval" || kind === "confirm") &&
    !ask.highRisk &&
    ask.taskId !== null &&
    ask.scopes.includes("task")
  );
}

/**
 * Whether "Allow for this session" is offered (contract 1.2, scope `session`): an approval that
 * names the scope, of medium risk at most, answered on this computer. ANet Inbox then allows the
 * same tool (for Bash, the same command) for the rest of that session without asking.
 */
export function offersSessionScope(
  ask: Pick<ANetInboxAsk, "scopes" | "highRisk" | "risk">,
  kind: ANetAnswerFormKind,
  surface: { readonly remoteControl: boolean },
): boolean {
  return (
    !surface.remoteControl &&
    (kind === "approval" || kind === "confirm") &&
    !ask.highRisk &&
    ask.risk <= 1 &&
    ask.scopes.includes("session")
  );
}

/** Whether a composed answer allows a high-risk request (it then needs the owner's confirmation). */
export function composedAnswerAllows(ask: Pick<ANetInboxAsk, "highRisk">): boolean {
  return ask.highRisk;
}
