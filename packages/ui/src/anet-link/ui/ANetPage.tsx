import { Card, CardHeader, CardTitle } from "@/components/ui/card.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { StatusDot } from "@/settings/StatusDot.js";
import type { ANetPageProps } from "@/anet-link/contract.js";
import { useANetInbox } from "@/anet-link/app/useANetInbox.js";
import { useNowSeconds } from "@/anet-link/app/useNowSeconds.js";
import { ANetApprovalsSection } from "@/anet-link/ui/ANetApprovalsSection.js";
import { ANetConnectionSection } from "@/anet-link/ui/ANetConnectionSection.js";
import { ANetConversationsSection } from "@/anet-link/ui/ANetConversationsSection.js";
import { ANetDevicesSection } from "@/anet-link/ui/ANetDevicesSection.js";
import { ANetOfflineNotice } from "@/anet-link/ui/ANetOfflineNotice.js";

/** 有待决请求时每秒更新到期时间，否则每 15 秒更新「最近联系」。 */
const NOW_TICK_WITH_ASKS_MS = 1_000;
const NOW_TICK_MS = 15_000;

/**
 * 主导航「ANet」页（specs/anet-inbox-link.md）：连接状态、本人设备、待决请求、会话。
 * Inbox 不可用时只显示说明与可用的操作。手机远控同样显示本页，窄屏下各区块纵向排列。
 */
export function ANetPage({ service, active, remoteControl = false }: ANetPageProps) {
  const { intl } = useANetOneIntl();
  const controller = useANetInbox(service, active);
  const { state } = controller;
  const hasOpenAsks = (state.panel?.asks.length ?? 0) > 0;
  const nowSeconds = useNowSeconds(
    hasOpenAsks ? NOW_TICK_WITH_ASKS_MS : NOW_TICK_MS,
    active && state.connection === "connected",
  );

  return (
    <div className="flex flex-col gap-6" data-testid="anet-page" data-connection={state.connection}>
      <div className="space-y-2">
        <h2 className="text-ui-settings-title font-semibold tracking-tight text-foreground lg:text-ui-settings-title-lg">
          {intl.formatMessage({ id: "anetLink.title" })}
        </h2>
        <p className="text-ui-base text-foreground-subtle">
          {intl.formatMessage({ id: "anetLink.description" })}
        </p>
      </div>
      {state.connection === "checking" ? (
        <Card data-testid="anet-checking">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <StatusDot tone="muted" spinning />
              {intl.formatMessage({ id: "anetLink.connection.checking" })}
            </CardTitle>
          </CardHeader>
        </Card>
      ) : state.offline ? (
        <ANetOfflineNotice offline={state.offline} onRecheck={controller.recheck} />
      ) : (
        <>
          <ANetConnectionSection identity={state.identity} />
          <ANetDevicesSection devices={state.devices} nowSeconds={nowSeconds} />
          <ANetApprovalsSection
            asks={state.panel?.asks ?? null}
            nowSeconds={nowSeconds}
            controller={controller}
            canAllowHighRisk={!remoteControl}
          />
          <ANetConversationsSection
            panel={state.panel}
            devices={state.devices}
            selfAid={state.identity?.aid ?? null}
            nowSeconds={nowSeconds}
            send={controller.send}
          />
        </>
      )}
    </div>
  );
}
