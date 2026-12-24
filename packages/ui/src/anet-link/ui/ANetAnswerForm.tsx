import { ShieldAlert } from "lucide-react";
import { Fragment, useId, useState } from "react";
import type { ANetInboxAsk } from "@/anet-link/contract.js";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog.js";
import { InfoHint } from "@/components/InfoHint.js";
import { Button } from "@/components/ui/button.js";
import { Checkbox } from "@/components/ui/checkbox.js";
import { Label } from "@/components/ui/label.js";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group.js";
import { Textarea } from "@/components/ui/textarea.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import type { ANetAnswerInput } from "@/anet-link/app/useANetInbox.js";
import type { ANetAskAction, ANetAskView } from "@/anet-link/domain/asks.js";
import {
  choosableOptions,
  composeAnswer,
  EMPTY_ANSWER_DRAFT,
  isComposedForm,
  offersSessionScope,
  offersTaskScope,
  utf8Bytes,
  type ANetAnswerDraft,
  type ANetAnswerFormKind,
  type ANetAnswerProblem,
  type ANetComposedFormKind,
} from "@/anet-link/domain/answerForms.js";
import { ANetHoldButton } from "@/anet-link/ui/ANetHoldButton.js";
import { ANetMarkdown } from "@/anet-link/ui/ANetMarkdown.js";
import { ANetVisibleText } from "@/anet-link/ui/ANetVisibleText.js";

interface PendingConfirmation {
  readonly input: ANetAnswerInput;
  readonly label: string;
}

const PROBLEM_MESSAGE: Record<ANetAnswerProblem, string> = {
  choose: "anetLink.answer.problem.choose",
  "too-many": "anetLink.answer.problem.tooMany",
  "too-few": "anetLink.answer.problem.tooFew",
  "text-too-long": "anetLink.answer.problem.textTooLong",
  "answer-each-question": "anetLink.answer.problem.answerEachQuestion",
};

function FreeText({
  id,
  value,
  max,
  onChange,
}: {
  id: string;
  value: string;
  max: number;
  onChange: (value: string) => void;
}) {
  const { intl } = useANetOneIntl();
  const used = utf8Bytes(value.trim());
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className="text-ui-sm text-foreground-subtle">
        {intl.formatMessage({ id: "anetLink.answer.form.freeText" })}
      </Label>
      <Textarea
        id={id}
        value={value}
        rows={2}
        className="min-h-16 resize-y"
        placeholder={intl.formatMessage({ id: "anetLink.answer.form.freeTextPlaceholder" })}
        onChange={(event) => onChange(event.target.value)}
        data-testid="anet-answer-text"
      />
      <span
        className="self-end text-ui-xs tabular-nums text-foreground-subtle"
        data-over={used > max ? "true" : undefined}
      >
        {intl.formatMessage({ id: "anetLink.answer.form.bytes" }, { used, max })}
      </span>
    </div>
  );
}

function OptionList({
  name,
  options,
  multi,
  selected,
  onChange,
}: {
  name: string;
  options: readonly {
    readonly key: string;
    readonly label: string;
    readonly description?: string | null;
  }[];
  multi: boolean;
  selected: readonly string[];
  onChange: (selected: string[]) => void;
}) {
  if (multi) {
    return (
      <div className="flex flex-col gap-2" role="group">
        {options.map((option) => {
          const id = `${name}-${option.key}`;
          const checked = selected.includes(option.key);
          return (
            <div key={option.key} className="flex items-start gap-2">
              <Checkbox
                id={id}
                checked={checked}
                className="mt-0.5"
                onCheckedChange={(value) =>
                  onChange(
                    value === true
                      ? [...selected, option.key]
                      : selected.filter((key) => key !== option.key),
                  )
                }
              />
              <Label htmlFor={id} className="flex flex-col gap-0.5 font-normal">
                <span className="text-ui-base text-foreground">
                  <ANetVisibleText text={option.label} />
                </span>
                {option.description ? (
                  <span className="text-ui-sm text-foreground-subtle">
                    <ANetVisibleText text={option.description} />
                  </span>
                ) : null}
              </Label>
            </div>
          );
        })}
      </div>
    );
  }
  return (
    <RadioGroup
      value={selected[0] ?? ""}
      onValueChange={(value) => onChange(value ? [value] : [])}
      className="flex flex-col gap-2"
    >
      {options.map((option) => {
        const id = `${name}-${option.key}`;
        return (
          <div key={option.key} className="flex items-start gap-2">
            <RadioGroupItem id={id} value={option.key} className="mt-0.5" />
            <Label htmlFor={id} className="flex flex-col gap-0.5 font-normal">
              <span className="text-ui-base text-foreground">
                <ANetVisibleText text={option.label} />
              </span>
              {option.description ? (
                <span className="text-ui-sm text-foreground-subtle">
                  <ANetVisibleText text={option.description} />
                </span>
              ) : null}
            </Label>
          </div>
        );
      })}
    </RadioGroup>
  );
}

function ComposedFields({
  ask,
  kind,
  draft,
  onDraft,
}: {
  ask: ANetInboxAsk;
  kind: ANetComposedFormKind;
  draft: ANetAnswerDraft;
  onDraft: (draft: ANetAnswerDraft) => void;
}) {
  const { intl } = useANetOneIntl();
  const base = useId();
  if (kind === "questions") {
    return (
      <div className="flex flex-col gap-4">
        {ask.questions.map((question, index) => {
          const labels = draft.labels[index] ?? [];
          return (
            <fieldset
              key={index}
              className="flex min-w-0 flex-col gap-2"
              data-testid="anet-answer-question"
            >
              <legend className="flex flex-col gap-0.5">
                <span className="text-ui-sm text-foreground-subtle">
                  {question.header ? (
                    <ANetVisibleText text={question.header} />
                  ) : (
                    intl.formatMessage(
                      { id: "anetLink.answer.form.question" },
                      { n: index + 1, total: ask.questions.length },
                    )
                  )}
                </span>
              </legend>
              <ANetMarkdown className="-mt-1.5 text-foreground" text={question.text} />
              {question.options.length > 0 ? (
                <OptionList
                  name={`${base}-q${index}`}
                  options={question.options.map((option) => ({
                    key: option.label,
                    label: option.label,
                    description: option.description,
                  }))}
                  multi={question.multi}
                  selected={labels}
                  onChange={(selected) => {
                    const next = [...draft.labels];
                    next[index] = selected;
                    const texts = [...draft.texts];
                    // A single-select question takes a label or a written answer, not both.
                    if (!question.multi && selected.length > 0) texts[index] = "";
                    onDraft({ ...draft, labels: next, texts });
                  }}
                />
              ) : null}
              {question.free > 0 ? (
                <FreeText
                  id={`${base}-t${index}`}
                  value={draft.texts[index] ?? ""}
                  max={question.free}
                  onChange={(value) => {
                    const texts = [...draft.texts];
                    texts[index] = value;
                    const next = [...draft.labels];
                    if (!question.multi && value.trim()) next[index] = [];
                    onDraft({ ...draft, texts, labels: next });
                  }}
                />
              ) : null}
            </fieldset>
          );
        })}
      </div>
    );
  }
  const options = choosableOptions(ask).map((option) => ({
    key: String(option.index),
    label: option.label,
  }));
  const multi = kind === "multi";
  return (
    <div className="flex flex-col gap-3">
      {multi && ask.multi ? (
        <span className="text-ui-sm text-foreground-subtle">
          {intl.formatMessage(
            { id: "anetLink.answer.form.chooseRange" },
            { min: ask.multi.min, max: ask.multi.max },
          )}
        </span>
      ) : null}
      {options.length > 0 ? (
        <OptionList
          name={`${base}-o`}
          options={options}
          multi={multi}
          selected={
            multi ? draft.choices.map(String) : draft.choice !== null ? [String(draft.choice)] : []
          }
          onChange={(selected) =>
            onDraft(
              multi
                ? { ...draft, choices: selected.map(Number) }
                : { ...draft, choice: selected[0] !== undefined ? Number(selected[0]) : null },
            )
          }
        />
      ) : null}
      {ask.free > 0 ? (
        <FreeText
          id={`${base}-t`}
          value={draft.texts[0] ?? ""}
          max={ask.free}
          onChange={(value) => onDraft({ ...draft, texts: [value] })}
        />
      ) : null}
    </div>
  );
}

function actionLabel(
  action: ANetAskAction,
  kind: ANetAnswerFormKind,
  formatMessage: (descriptor: { id: string }) => string,
): string {
  if (action.kind === "option") return action.label;
  const allow = action.kind === "allow";
  switch (kind) {
    case "plan":
      return formatMessage({
        id: allow ? "anetLink.answer.form.approvePlan" : "anetLink.answer.form.keepPlanning",
      });
    case "confirm":
      return formatMessage({
        id: allow ? "anetLink.answer.form.confirm" : "anetLink.answer.form.cancel",
      });
    case "question":
    case "multi":
    case "questions":
      return formatMessage({ id: "anetLink.answer.form.skip" });
    case "elicitation":
      return formatMessage({ id: "anetLink.answer.form.decline" });
    default:
      return formatMessage({
        id: allow ? "anetLink.approvals.allow" : "anetLink.approvals.deny",
      });
  }
}

/**
 * The answer controls of one request for every form of contract 1.1 (specs/anet-inbox-link.md,
 * "Answer forms"). A high-risk approval is allowed with *Hold to allow* (held 0.6 s, ia-spec 2.4.1),
 * which sends `hold`; another answer that allows a high-risk request (an option, a composed answer)
 * asks for a confirmation and sends `hold`. Declining never does. On mobile remote control a
 * high-risk request offers only the declining option.
 */
export function ANetAnswerForm({
  ask,
  kind,
  view,
  remoteControl,
  onSubmit,
  trailing,
}: {
  ask: ANetInboxAsk;
  kind: ANetAnswerFormKind;
  view: ANetAskView;
  remoteControl: boolean;
  onSubmit: (input: ANetAnswerInput) => void;
  /** Shown at the start of the button row (the expiry time). */
  trailing?: React.ReactNode;
}) {
  const { intl } = useANetOneIntl();
  const formatMessage = (descriptor: { id: string }, values?: Record<string, string | number>) =>
    intl.formatMessage(descriptor, values);
  const [draft, setDraft] = useState<ANetAnswerDraft>(EMPTY_ANSWER_DRAFT);
  const [problem, setProblem] = useState<ANetAnswerProblem | null>(null);
  const [taskScope, setTaskScope] = useState(false);
  const [pending, setPending] = useState<PendingConfirmation | null>(null);
  const scopeId = useId();
  const deny = view.actions.find((action) => action.kind === "deny") ?? null;
  const showTaskScope = offersTaskScope(ask, kind, { remoteControl });
  const showSessionScope = offersSessionScope(ask, kind, { remoteControl });
  const composed = isComposedForm(kind) && !view.allowElsewhere && !view.lowRiskOnly;

  const send = (input: ANetAnswerInput, confirm: boolean, label: string) => {
    if (confirm) {
      setPending({ input, label });
      return;
    }
    onSubmit(input);
  };

  const submitComposed = () => {
    if (!isComposedForm(kind)) return;
    const result = composeAnswer(ask, kind, draft);
    if (!result.ok) {
      setProblem(result.problem);
      return;
    }
    setProblem(null);
    send(
      { ...result.answer, hold: false },
      ask.highRisk,
      formatMessage({ id: "anetLink.answer.form.send" }),
    );
  };

  const buttons = composed ? (deny ? [deny] : []) : view.actions;

  return (
    <div className="flex flex-col gap-3" data-testid="anet-answer-form" data-form={kind}>
      {composed ? (
        <ComposedFields
          ask={ask}
          kind={kind}
          draft={draft}
          onDraft={(next) => {
            setDraft(next);
            setProblem(null);
          }}
        />
      ) : null}
      {problem ? (
        <p className="text-ui-sm text-foreground" role="alert" data-testid="anet-answer-problem">
          {formatMessage(
            { id: PROBLEM_MESSAGE[problem] },
            { min: ask.multi?.min ?? 1, max: ask.multi?.max ?? ask.options.length },
          )}
        </p>
      ) : null}
      {showTaskScope ? (
        <div className="flex items-center gap-2">
          <Checkbox
            id={scopeId}
            checked={taskScope}
            onCheckedChange={(value) => setTaskScope(value === true)}
            data-testid="anet-answer-task-scope"
          />
          <Label htmlFor={scopeId} className="text-ui-base font-normal text-foreground">
            {formatMessage({ id: "anetLink.answer.form.taskScope" })}
          </Label>
          <InfoHint>{formatMessage({ id: "anetLink.answer.form.taskScopeHint" })}</InfoHint>
        </div>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-ui-sm text-foreground-subtle">{trailing}</span>
        <div className="flex flex-wrap items-center gap-2">
          {buttons.map((action) => {
            const label = actionLabel(action, kind, formatMessage);
            const sessionLabel = formatMessage({ id: "anetLink.answer.form.sessionScope" });
            // A high-risk approval is allowed by holding *Hold to allow* (0.6 s), which sends `hold`.
            if (action.kind === "allow" && action.confirm) {
              return (
                <ANetHoldButton
                  key={`${action.kind}:${action.choice}`}
                  label={formatMessage({ id: "taskScreen.request.hold" })}
                  data-testid="anet-ask-allow"
                  onHeld={() => onSubmit({ choice: action.choice, hold: true })}
                />
              );
            }
            return (
              <Fragment key={`${action.kind}:${action.choice}`}>
                <Button
                  type="button"
                  size="lg"
                  variant={action.kind === "allow" ? "default" : "outline"}
                  data-testid={`anet-ask-${action.kind}`}
                  onClick={() =>
                    send(
                      {
                        choice: action.choice,
                        hold: false,
                        ...(action.kind === "allow" && taskScope && showTaskScope
                          ? { scope: "task" as const }
                          : {}),
                      },
                      action.kind !== "deny" && action.confirm,
                      label,
                    )
                  }
                >
                  {label}
                </Button>
                {action.kind === "allow" && showSessionScope ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="lg"
                      variant="outline"
                      data-testid="anet-ask-allow-session"
                      onClick={() =>
                        send(
                          { choice: action.choice, hold: false, scope: "session" },
                          action.confirm,
                          sessionLabel,
                        )
                      }
                    >
                      {sessionLabel}
                    </Button>
                    <InfoHint>
                      {formatMessage({ id: "anetLink.answer.form.sessionScopeHint" })}
                    </InfoHint>
                  </span>
                ) : null}
              </Fragment>
            );
          })}
          {composed ? (
            <Button type="button" size="lg" data-testid="anet-answer-send" onClick={submitComposed}>
              {formatMessage({ id: "anetLink.answer.form.send" })}
            </Button>
          ) : null}
        </div>
      </div>
      <AlertDialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
        <AlertDialogContent data-testid="anet-confirm">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <ShieldAlert className="size-4 shrink-0" aria-hidden="true" />
              {formatMessage({ id: "anetLink.approvals.confirm.title" })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {formatMessage({ id: "anetLink.approvals.confirm.description" })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <ANetMarkdown
            className="max-h-40 overflow-auto rounded-lg border border-border bg-surface px-3 py-2 text-foreground"
            text={ask.text}
          />
          <AlertDialogFooter>
            <AlertDialogCancel>
              {formatMessage({ id: "anetLink.approvals.confirm.cancel" })}
            </AlertDialogCancel>
            <AlertDialogAction
              data-testid="anet-confirm-allow"
              onClick={() => {
                if (!pending) return;
                const { input } = pending;
                setPending(null);
                onSubmit({ ...input, hold: true });
              }}
            >
              {pending
                ? formatMessage(
                    { id: "anetLink.approvals.confirm.choose" },
                    { option: pending.label },
                  )
                : null}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
