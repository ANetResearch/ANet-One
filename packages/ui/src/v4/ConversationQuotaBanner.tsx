import { CodingPlanEntryButton } from "@/settings/CodingPlanEntryButton.js";
import type { CodingPlanBillingDiscountConfig } from "@anet-one/shared";
import { InfoIcon, RocketIcon, XIcon } from "lucide-react";
import {
  CodingPlanBillingDiscountBadgePill,
  CodingPlanBillingDiscountInfoDialog,
} from "@/CodingPlanBillingDiscount.js";
import { Button } from "@/components/ui/button.js";
import { cn } from "@/components/lib/utils.js";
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
  billingDiscountActive,
  billingDiscountConfig,
  onUpgrade,
  onDismiss,
}: {
  state: SessionQuotaBannerState;
  visible?: boolean;
  billingDiscountActive?: boolean;
  billingDiscountConfig?: CodingPlanBillingDiscountConfig;
  onUpgrade?: () => void;
  onDismiss: () => void;
}) {
  const { intl } = useANetOneIntl();
  const message = !state.kind
    ? ""
    : state.kind === "provider-limited" && state.providerLimitedMessage
      ? state.providerLimitedMessage
      : intl.formatMessage({ id: resolveMessageId(state) });
  const showBillingDiscountBadge = Boolean(onUpgrade) && billingDiscountActive === true;

  return visible && state.visible && state.kind ? (
    <div className="mb-3 w-full" data-testid="v4-session-quota-banner">
      <div className="flex w-full flex-wrap items-center gap-2 rounded-xl border-[0.5px] border-border bg-surface backdrop-blur-md py-2 pl-3 pr-2">
        <div className="flex min-w-0 flex-1 basis-64 items-center gap-2 text-ui-base text-foreground">
          <InfoIcon className="size-4 shrink-0" />
          <div className="min-w-0 break-words">{message}</div>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-1">
          {onUpgrade ? (
            <div className="inline-flex shrink-0 items-center gap-1">
              <CodingPlanEntryButton
                type="button"
                size="sm"
                className={cn(
                  "h-auto gap-1.5 rounded-full",
                  // Bugfix：V4 迁移时只带回了白色活动徽标，漏掉同款升级按钮的活动背景，
                  // 导致默认黑底和徽标拼接突兀。这里与 Model Settings / Context 面板统一。
                  showBillingDiscountBadge &&
                    "button-gradient pr-px text-white hover:bg-transparent hover:opacity-90 dark:bg-[#484A58] dark:hover:bg-[#484A58]",
                )}
                onClick={onUpgrade}
              >
                <RocketIcon className="size-3.5" />
                {intl.formatMessage({ id: "chat.quota.action.upgrade" })}
                {showBillingDiscountBadge ? (
                  <CodingPlanBillingDiscountBadgePill
                    config={billingDiscountConfig}
                    iconVisible={false}
                    variant="surface"
                  />
                ) : null}
              </CodingPlanEntryButton>
              {showBillingDiscountBadge ? (
                <CodingPlanBillingDiscountInfoDialog config={billingDiscountConfig} />
              ) : null}
            </div>
          ) : null}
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
