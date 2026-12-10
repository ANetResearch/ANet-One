import { InfoIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import type {
  SessionQuotaBannerKind,
  SessionQuotaBannerState,
} from "@/v4/sessionQuotaBannerState.js";

const MESSAGE_IDS: Record<SessionQuotaBannerKind, string> = {
  "daily-exhausted": "chat.quota.startPlan.dailyExhausted",
  "concurrent-limit": "chat.quota.startPlan.concurrentLimit",
  "provider-limited": "chat.quota.providerLimited",
};

function resolveMessageId(state: SessionQuotaBannerState): string {
  if (state.kind === "concurrent-limit") {
    return state.concurrentLimitReason === "retry-exhausted-busy"
      ? "chat.quota.startPlan.concurrentLimit.retryExhausted"
      : "chat.quota.startPlan.concurrentLimit";
  }
  return state.kind ? MESSAGE_IDS[state.kind] : "";
}

export function ConversationQuotaBanner({
  state,
  visible = true,
  onDismiss,
}: {
  state: SessionQuotaBannerState;
  visible?: boolean;
  onDismiss: () => void;
}) {
  const { intl } = useANetOneIntl();
  const message = !state.kind
    ? ""
    : state.kind === "provider-limited" && state.providerLimitedMessage
      ? state.providerLimitedMessage
      : intl.formatMessage({ id: resolveMessageId(state) });

  return visible && state.visible && state.kind ? (
    <div className="mb-3 w-full" data-testid="v4-session-quota-banner">
      <div className="flex w-full flex-wrap items-center gap-2 rounded-xl border-[0.5px] border-border bg-surface backdrop-blur-md py-2 pl-3 pr-2">
        <div className="flex min-w-0 flex-1 basis-64 items-center gap-2 text-ui-base text-foreground">
          <InfoIcon className="size-4 shrink-0" />
          <div className="min-w-0 break-words">{message}</div>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-1">
          {state.dismissible ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={onDismiss}
              aria-label={intl.formatMessage({ id: "common.close" })}
              className="shrink-0 rounded-full text-foreground-subtle hover:text-foreground"
            >
              <XIcon className="size-3.5" />
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  ) : null;
}
