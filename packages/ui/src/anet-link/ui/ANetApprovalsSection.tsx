import { Monitor, Shield, ShieldAlert } from "lucide-react";
import { useMemo, useState } from "react";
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
import { Badge } from "@/components/ui/badge.js";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.js";
import { Spinner } from "@/components/ui/spinner.js";
import { toast } from "@/components/ui/toast.js";
import { useANetOneIntl, type IntlInstance } from "@/i18n/IntlProvider.js";
import type { ANetInboxController } from "@/anet-link/app/useANetInbox.js";
import {
  answerFeedbackOf,
  describeAsk,
  sortAsksForDisplay,
  type ANetAskAction,
  type ANetAskOutcome,
  type ANetAskView,
} from "@/anet-link/domain/asks.js";

type ConfirmableAction = Extract<ANetAskAction, { kind: "allow" | "option" }>;

interface PendingConfirmation {
  readonly ask: ANetInboxAsk;
  readonly action: ConfirmableAction;
}

/** 到期时间：「4 分钟后」，按最大可用单位向上取整，跟随界面语言。 */
function useExpiryText(): (expires: number, nowSeconds: number) => string {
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

function outcomeText(outcome: ANetAskOutcome, intl: IntlInstance): string {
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

function RiskLabel({ view }: { view: ANetAskView }) {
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

function AskRow({
  ask,
  view,
  nowSeconds,
  busy,
  onAction,
}: {
  ask: ANetInboxAsk;
  view: ANetAskView;
  nowSeconds: number;
  busy: boolean;
  onAction: (ask: ANetInboxAsk, action: ANetAskAction) => void;
}) {
  const { intl } = useANetOneIntl();
  const expiryText = useExpiryText();
  const source = ask.agent ?? ask.inboxName;
  const showInbox = ask.inbox !== "" && ask.agent !== null;
  const contextOnly = view.phase === "open" && ask.type !== "approval" && ask.type !== "choice";
  return (
    <li
      className="flex min-w-0 flex-col gap-2 py-3 first:pt-0 last:pb-0 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-fast motion-safe:ease-smooth-out"
      data-testid="anet-ask"
      data-phase={view.phase}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
        <span className="min-w-0 truncate text-ui-base font-medium text-foreground">{source}</span>
        {showInbox ? (
          <span className="min-w-0 truncate text-ui-sm text-foreground-subtle">
            {intl.formatMessage({ id: "anetLink.approvals.from" }, { inbox: ask.inboxName })}
          </span>
        ) : null}
        <RiskLabel view={view} />
      </div>
      {ask.title ? <p className="text-ui-base font-medium text-foreground">{ask.title}</p> : null}
      <p className="text-ui-base break-words whitespace-pre-wrap text-foreground">{ask.text}</p>
      {ask.reason ? (
        <p className="text-ui-sm break-words text-foreground-subtle">{ask.reason}</p>
      ) : null}
      {ask.detail || ask.preview ? (
        <pre className="max-h-40 overflow-auto rounded-lg border border-border bg-surface px-3 py-2 font-mono text-ui-sm break-words whitespace-pre-wrap text-foreground">
          {[ask.detail, ask.preview].filter(Boolean).join("\n\n")}
        </pre>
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
      {view.phase === "answering" || busy ? (
        <div className="flex items-center gap-2 text-ui-sm text-foreground-subtle">
          <Spinner className="size-3.5" />
          {intl.formatMessage({ id: "anetLink.approvals.answering" })}
        </div>
      ) : view.actions.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-ui-sm text-foreground-subtle">
            {expiryText(ask.expires, nowSeconds)}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {view.actions.map((action) => (
              <Button
                key={`${action.kind}:${action.choice}`}
                type="button"
                size="lg"
                variant={action.kind === "allow" ? "default" : "outline"}
                data-testid={`anet-ask-${action.kind}`}
                onClick={() => onAction(ask, action)}
              >
                {action.kind === "allow"
                  ? intl.formatMessage({ id: "anetLink.approvals.allow" })
                  : action.kind === "deny"
                    ? intl.formatMessage({ id: "anetLink.approvals.deny" })
                    : action.label}
              </Button>
            ))}
          </div>
        </div>
      ) : null}
    </li>
  );
}

/**
 * 待决请求：可操作的在前；允许高风险请求须经确认对话框（回答带 hold）。
 * 手机远控上高风险请求只能拒绝（specs/anet-inbox-link.md「Mobile remote control」）。
 */
export function ANetApprovalsSection({
  asks,
  nowSeconds,
  controller,
  canAllowHighRisk = true,
}: {
  asks: readonly ANetInboxAsk[] | null;
  nowSeconds: number;
  controller: Pick<ANetInboxController, "answer" | "answering">;
  /** 手机远控为 false：高风险请求只显示详情与「拒绝」，并说明允许须在何处进行。 */
  canAllowHighRisk?: boolean;
}) {
  const { intl } = useANetOneIntl();
  const [pending, setPending] = useState<PendingConfirmation | null>(null);
  const rows = useMemo(
    () =>
      asks
        ? sortAsksForDisplay(asks, nowSeconds).map((ask) => ({
            ask,
            view: describeAsk(ask, nowSeconds, { canAllowHighRisk }),
          }))
        : null,
    [asks, nowSeconds, canAllowHighRisk],
  );
  const openCount = rows?.filter((row) => row.view.phase === "open").length ?? 0;

  const submit = async (ask: ANetInboxAsk, choice: number, hold: boolean) => {
    const outcome = await controller.answer(ask, choice, hold);
    if (outcome.kind === "failed") {
      toast(intl.formatMessage({ id: "anetLink.answer.failed" }));
      return;
    }
    if (outcome.kind !== "done") return;
    const feedback = answerFeedbackOf(outcome.result, ask);
    if (feedback) toast(intl.formatMessage({ id: feedback.id }, feedback.values));
  };

  const handleAction = (ask: ANetInboxAsk, action: ANetAskAction) => {
    if (action.kind !== "deny" && action.confirm) {
      setPending({ ask, action });
      return;
    }
    void submit(ask, action.choice, false);
  };

  return (
    <Card data-testid="anet-approvals">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {intl.formatMessage({ id: "anetLink.approvals.title" })}
          {openCount > 0 ? (
            <Badge variant="secondary" className="tabular-nums">
              {openCount}
            </Badge>
          ) : null}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {rows === null ? (
          <div className="flex items-center gap-2 text-ui-sm text-foreground-subtle">
            <Spinner className="size-3.5" />
            {intl.formatMessage({ id: "anetLink.approvals.loading" })}
          </div>
        ) : rows.length === 0 ? (
          <p className="text-ui-base text-foreground-subtle">
            {intl.formatMessage({ id: "anetLink.approvals.empty" })}
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {rows.map(({ ask, view }) => (
              <AskRow
                key={`${ask.inbox}:${ask.id}`}
                ask={ask}
                view={view}
                nowSeconds={nowSeconds}
                busy={controller.answering.has(ask.id)}
                onAction={handleAction}
              />
            ))}
          </ul>
        )}
      </CardContent>
      <AlertDialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
        <AlertDialogContent data-testid="anet-confirm">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <ShieldAlert className="size-4 shrink-0" aria-hidden="true" />
              {intl.formatMessage({ id: "anetLink.approvals.confirm.title" })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {intl.formatMessage({ id: "anetLink.approvals.confirm.description" })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {pending ? (
            <p className="max-h-40 overflow-auto rounded-lg border border-border bg-surface px-3 py-2 text-ui-base break-words whitespace-pre-wrap text-foreground">
              {pending.ask.text}
            </p>
          ) : null}
          <AlertDialogFooter>
            <AlertDialogCancel>
              {intl.formatMessage({ id: "anetLink.approvals.confirm.cancel" })}
            </AlertDialogCancel>
            <AlertDialogAction
              data-testid="anet-confirm-allow"
              onClick={() => {
                if (!pending) return;
                const { ask, action } = pending;
                setPending(null);
                void submit(ask, action.choice, true);
              }}
            >
              {pending?.action.kind === "option"
                ? intl.formatMessage(
                    { id: "anetLink.approvals.confirm.choose" },
                    { option: pending.action.label },
                  )
                : intl.formatMessage({ id: "anetLink.approvals.confirm.allow" })}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
