import { RefreshCw, Settings2 } from "lucide-react";
import { requestANetPageOpen } from "@/anet-link/index.js";
import type { ANetLocalCore, ANetLocalOffline } from "@/anet-services/contract.js";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { StatusDot } from "@/settings/StatusDot.js";

/**
 * 本机核心没有运行、本系统没有本机核心或核心不应答时的说明。只给出能用的操作：再次检查，以及在
 * 电脑上打开「组件」分区（本机核心的状态与启动在那里）。
 */
export function ANetLocalOfflineNotice({
  offline,
  onRecheck,
  showComponents = false,
}: {
  offline: ANetLocalOffline;
  onRecheck: () => void;
  /** 显示「打开组件」：本机核心的状态与启动在组件分区（手机远控没有该分区）。 */
  showComponents?: boolean;
}) {
  const { intl } = useANetOneIntl();
  const prefix = `anetServices.offline.${offline.state === "not-installed" ? "notInstalled" : offline.state}`;
  return (
    <Card data-testid="anet-local-offline" data-state={offline.state}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <StatusDot tone="red" />
          {intl.formatMessage({ id: `${prefix}.title` })}
        </CardTitle>
        <CardDescription>{intl.formatMessage({ id: `${prefix}.description` })}</CardDescription>
      </CardHeader>
      {offline.state === "unsupported" ? null : (
        <CardContent className="flex flex-col gap-3">
          {offline.state === "unavailable" ? (
            <p className="text-ui-sm break-words text-foreground-subtle">
              {intl.formatMessage(
                { id: "anetServices.offline.reason" },
                {
                  reason: intl.formatMessage({
                    id: `anetServices.offline.failure.${offline.reason}`,
                  }),
                  detail: offline.detail,
                },
              )}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-2">
            {showComponents ? (
              <Button
                type="button"
                size="sm"
                data-testid="anet-local-open-components"
                onClick={() => requestANetPageOpen("components")}
              >
                <Settings2 className="size-3.5" aria-hidden="true" />
                {intl.formatMessage({ id: "anetServices.offline.openComponents" })}
              </Button>
            ) : null}
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="anet-local-recheck"
              onClick={onRecheck}
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              {intl.formatMessage({ id: "anetServices.offline.recheck" })}
            </Button>
          </div>
        </CardContent>
      )}
    </Card>
  );
}

/** 应答的本机核心早于本机核心接口 1.0：说明哪些功能暂不可用。 */
export function ANetLocalOlderNotice({ core }: { core: ANetLocalCore }) {
  const { intl } = useANetOneIntl();
  if (core.api !== null) return null;
  return (
    <p
      className="rounded-lg border border-border bg-surface px-3 py-2 text-ui-sm text-foreground-subtle"
      data-testid="anet-local-older"
    >
      {intl.formatMessage(
        { id: "anetServices.older.notice" },
        {
          version: core.version || intl.formatMessage({ id: "anetServices.older.unknownVersion" }),
        },
      )}
    </p>
  );
}

/** 手机远控只读：一句话说明本机服务的设置只能在电脑上更改。 */
export function ANetLocalReadOnlyNotice() {
  const { intl } = useANetOneIntl();
  return (
    <p
      className="rounded-lg border border-border bg-surface px-3 py-2 text-ui-sm text-foreground-subtle"
      data-testid="anet-local-read-only"
    >
      {intl.formatMessage({ id: "anetServices.readOnly" })}
    </p>
  );
}
