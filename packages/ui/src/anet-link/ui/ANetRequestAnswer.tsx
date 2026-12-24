import type { ANetInboxAsk } from "@/anet-link/contract.js";
import type { ANetAnswerInput, ANetInboxController } from "@/anet-link/app/useANetInbox.js";
import { useNowSeconds } from "@/anet-link/app/useNowSeconds.js";
import { answerFeedbackOf, canSurfaceAllowHighRisk, describeAsk } from "@/anet-link/domain/asks.js";
import { ANetAskItem, useANetAnswerSubmit } from "@/anet-link/ui/ANetApprovalsSection.js";
import { useProtectionEnabled } from "@/hooks/useProtectionEnabled.js";
import { toast } from "@/components/ui/toast.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";

const NOW_TICK_MS = 1_000;

/** What became of an answer given through these controls. */
export type ANetRequestAnswerResult =
  | { readonly kind: "answered" }
  | { readonly kind: "failed"; readonly reason: string };

/**
 * The answer controls of one Inbox request, for the cards of Needs you (2.4.2): the request's
 * options as the ANet page shows them. Requests from another person's Inbox offer no Allow; in
 * remote control a high-risk Allow follows the protection setting and "Allow in this task" is not
 * offered. With onResult, a refused or failed answer is reported to the caller (which shows it on
 * the card) instead of a toast.
 */
export function ANetRequestAnswer({
  ask,
  inbox,
  remoteControl = false,
  onResult,
}: {
  ask: ANetInboxAsk;
  inbox: Pick<ANetInboxController, "answer" | "answering" | "state">;
  remoteControl?: boolean;
  onResult?: (result: ANetRequestAnswerResult) => void;
}) {
  const { intl } = useANetOneIntl();
  const toastSubmit = useANetAnswerSubmit(inbox);
  const submit = async (target: ANetInboxAsk, input: ANetAnswerInput): Promise<void> => {
    if (!onResult) {
      await toastSubmit(target, input);
      return;
    }
    const outcome = await inbox.answer(target, input);
    if (outcome.kind !== "done") {
      onResult({
        kind: "failed",
        reason: intl.formatMessage({
          id:
            outcome.kind === "offline"
              ? "anetLink.offline.unavailable.title"
              : "anetLink.answer.failed",
        }),
      });
      return;
    }
    const feedback = answerFeedbackOf(outcome.result, target);
    if (outcome.result.outcome === "refused") {
      onResult({
        kind: "failed",
        reason: feedback ? intl.formatMessage({ id: feedback.id }, feedback.values) : "",
      });
      return;
    }
    // Queued: the answer reaches the other computer's Inbox later; say so as today.
    if (feedback) toast(intl.formatMessage({ id: feedback.id }, feedback.values));
    onResult({ kind: "answered" });
  };
  const nowSeconds = useNowSeconds(NOW_TICK_MS, true);
  const remoteHighRiskRestricted = useProtectionEnabled("remoteHighRiskApproval");
  const canAllowHighRisk = canSurfaceAllowHighRisk({
    remoteControl,
    remoteHighRiskApprovalRestricted: remoteHighRiskRestricted,
  });
  const peer =
    ask.inbox !== "" &&
    (inbox.state.panel?.upstreams ?? []).some(
      (upstream) => upstream.peer && upstream.aid === ask.inbox,
    );
  return (
    <ANetAskItem
      ask={ask}
      view={describeAsk(ask, nowSeconds, { canAllowHighRisk, peer })}
      nowSeconds={nowSeconds}
      busy={inbox.answering.has(ask.id)}
      remoteControl={remoteControl}
      onSubmit={(target, input) => void submit(target, input)}
    />
  );
}
