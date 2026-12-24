import { Monitor, Shield, ShieldAlert, TriangleAlert, Users } from "lucide-react";
import { useMemo } from "react";
import type { ANetInboxAsk } from "@/anet-link/contract.js";
import { Spinner } from "@/components/ui/spinner.js";
import { toast } from "@/components/ui/toast.js";
import { useANetOneIntl, type IntlInstance } from "@/i18n/IntlProvider.js";
import type { ANetAnswerInput, ANetInboxController } from "@/anet-link/app/useANetInbox.js";
import { answerFormKindOf, isComposedForm } from "@/anet-link/domain/answerForms.js";
import {
  answerFeedbackOf,
  type ANetAskOutcome,
  type ANetAskView,
} from "@/anet-link/domain/asks.js";
import { ANetAnswerForm } from "@/anet-link/ui/ANetAnswerForm.js";
import { ANetMarkdown } from "@/anet-link/ui/ANetMarkdown.js";
import { ANetVisibleText } from "@/anet-link/ui/ANetVisibleText.js";
import { hasInvisible, revealInvisibleText } from "@/components/ai-elements/message.js";

/** 到期时间：「4 分钟后」，按最大可用单位向上取整，跟随界面语言。 */
export function useExpiryText(): (expires: number, nowSeconds: number) => string {
  const { intl, locale } = useANetOneIntl();
  return useMemo(() => {
    const format = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
    return (expires: number, nowSeconds: number) => {
      const remaining = Math.max(0, expires - nowSeconds);
      const time =
        remaining < 60
          ? format.format(remaining, "second")
          : remaining < 3600
            ? format.format(Math.ceil(remaining / 60), "minute")
            : format.format(Math.ceil(remaining / 3600), "hour");
      return intl.formatMessage({ id: "anetLink.approvals.expires" }, { time });
    };
  }, [intl, locale]);
}

export function outcomeText(outcome: ANetAskOutcome, intl: IntlInstance): string {
  const formatMessage = intl.formatMessage.bind(intl);
  switch (outcome.kind) {
    case "answered":
      return formatMessage({ id: "anetLink.approvals.outcome.answered" });
    case "closed":
      return outcome.by
        ? formatMessage({ id: "anetLink.approvals.outcome.closedBy" }, { device: outcome.by })
        : formatMessage({ id: "anetLink.approvals.outcome.closed" });
    case "cancelled":
      return formatMessage({ id: "anetLink.approvals.outcome.cancelled" });
    case "expired":
      return formatMessage({ id: "anetLink.approvals.outcome.expired" });
    case "delivery-failed":
      return formatMessage({ id: "anetLink.approvals.outcome.deliveryFailed" });
  }
}

export function RiskLabel({ view }: { view: ANetAskView }) {
  const { intl } = useANetOneIntl();
  const Icon = view.riskLevel === "high" ? ShieldAlert : Shield;
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1 text-ui-sm text-foreground-subtle"
      data-risk={view.riskLevel}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {intl.formatMessage({ id: `anetLink.approvals.risk.${view.riskLevel}` })}
    </span>
  );
}

/**
 * 一个请求：来源、风险、正文与详情、结局，以及按表单给出的回答控件（ANetAnswerForm）。
 * 待决请求区与任务详情共用。
 */
export function ANetAskItem({
  ask,
  view,
  nowSeconds,
  busy,
  remoteControl,
  onSubmit,
  showSource = true,
}: {
  ask: ANetInboxAsk;
  view: ANetAskView;
  nowSeconds: number;
  busy: boolean;
  remoteControl: boolean;
  onSubmit: (ask: ANetInboxAsk, input: ANetAnswerInput) => void;
  showSource?: boolean;
}) {
  const { intl } = useANetOneIntl();
  const expiryText = useExpiryText();
  const kind = answerFormKindOf(ask);
  const source = ask.agent ?? ask.inboxName;
  const showInbox = ask.inbox !== "" && ask.agent !== null;
  const contextOnly = view.phase === "open" && kind === "context";
  const answerable =
    view.phase === "open" &&
    (view.actions.length > 0 ||
      (isComposedForm(kind) && !view.allowElsewhere && !view.lowRiskOnly));
  return (
    <div className="flex min-w-0 flex-col gap-2" data-phase={view.phase}>
      {/* The source, the risk and the command sit above the request's own text (a stacking context
          of their own), which is clipped to its box (ANetMarkdown). */}
      <div className="relative z-10 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
        {showSource ? (
          <span className="min-w-0 truncate text-ui-base font-medium text-foreground">
            <ANetVisibleText text={source} />
          </span>
        ) : null}
        {showSource && showInbox ? (
          <span className="min-w-0 truncate text-ui-sm text-foreground-subtle">
            {intl.formatMessage(
              { id: "anetLink.approvals.from" },
              { inbox: revealInvisibleText(ask.inboxName) },
            )}
          </span>
        ) : null}
        <RiskLabel view={view} />
      </div>
      {ask.title ? (
        <p className="text-ui-base font-medium text-foreground">
          <ANetVisibleText text={ask.title} />
        </p>
      ) : null}
      <ANetMarkdown className="text-foreground" text={ask.text} testId="anet-ask-text" />
      {ask.reason ? (
        <ANetMarkdown className="text-foreground-subtle" compact text={ask.reason} />
      ) : null}
      {kind === "plan" && ask.detail ? (
        // The plan of a plan approval is Markdown; details of approvals (commands) stay verbatim.
        <ANetMarkdown
          className="max-h-80 overflow-auto rounded-lg border border-border bg-surface px-3 py-2 text-foreground"
          text={[ask.detail, ask.preview].filter(Boolean).join("\n\n")}
          testId="anet-ask-plan"
        />
      ) : ask.detail || ask.preview ? (
        <>
          <pre className="relative z-10 max-h-40 overflow-auto rounded-lg border border-border bg-surface px-3 py-2 font-mono text-ui-sm break-words whitespace-pre-wrap text-foreground">
            <ANetVisibleText text={[ask.detail, ask.preview].filter(Boolean).join("\n\n")} />
          </pre>
          {hasInvisible([ask.detail, ask.preview].filter(Boolean).join("\n\n")) ? (
            <p
              className="flex items-start gap-1.5 text-ui-sm text-foreground"
              data-testid="anet-ask-invisible"
            >
              <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              {intl.formatMessage({ id: "anetLink.approvals.invisibleCharacters" })}
            </p>
          ) : null}
        </>
      ) : null}
      {view.outcome ? (
        <p className="text-ui-sm text-foreground-subtle" data-testid="anet-ask-outcome">
          {outcomeText(view.outcome, intl)}
        </p>
      ) : null}
      {contextOnly ? (
        <p className="text-ui-sm text-foreground-subtle">
          {intl.formatMessage({ id: "anetLink.approvals.contextOnly" })}
        </p>
      ) : null}
      {view.allowElsewhere ? (
        <p
          className="flex items-start gap-1.5 text-ui-sm text-foreground-subtle"
          data-testid="anet-ask-allow-elsewhere"
        >
          <Monitor className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          {intl.formatMessage({ id: "anetLink.approvals.allowElsewhere" })}
        </p>
      ) : null}
      {view.lowRiskOnly ? (
        <p
          className="flex items-start gap-1.5 text-ui-sm text-foreground-subtle"
          data-testid="anet-ask-low-risk-only"
        >
          <Users className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          {intl.formatMessage({ id: "anetLink.approvals.peerLowRiskOnly" })}
        </p>
      ) : null}
      {view.phase === "answering" || busy ? (
        <div className="flex items-center gap-2 text-ui-sm text-foreground-subtle">
          <Spinner className="size-3.5" />
          {intl.formatMessage({ id: "anetLink.approvals.answering" })}
        </div>
      ) : answerable ? (
        <ANetAnswerForm
          ask={ask}
          kind={kind}
          view={view}
          remoteControl={remoteControl || view.peer}
          onSubmit={(input) => onSubmit(ask, input)}
          trailing={expiryText(ask.expires, nowSeconds)}
        />
      ) : null}
    </div>
  );
}

/** 回答一个请求并以一行提示说明非即时的结果（已发往上游、被拒绝）。 */
export function useANetAnswerSubmit(
  controller: Pick<ANetInboxController, "answer">,
): (ask: ANetInboxAsk, input: ANetAnswerInput) => Promise<boolean> {
  const { intl } = useANetOneIntl();
  return async (ask, input) => {
    const outcome = await controller.answer(ask, input);
    if (outcome.kind === "failed") {
      toast(intl.formatMessage({ id: "anetLink.answer.failed" }));
      return false;
    }
    if (outcome.kind !== "done") return false;
    const feedback = answerFeedbackOf(outcome.result, ask);
    if (feedback) toast(intl.formatMessage({ id: feedback.id }, feedback.values));
    return outcome.result.outcome !== "refused";
  };
}
