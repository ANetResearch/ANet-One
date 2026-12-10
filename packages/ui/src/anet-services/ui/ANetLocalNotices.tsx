import { RefreshCw } from "lucide-react";
import type { ANetLocalCore, ANetLocalOffline } from "@/anet-services/contract.js";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { StatusDot } from "@/settings/StatusDot.js";

/** ANet Local 未安装、不支持或不应答时的说明。只给出能用的操作：再次检查。 */
export function ANetLocalOfflineNotice({
  offline,
  onRecheck,
}: {
  offline: ANetLocalOffline;
  onRecheck: () => void;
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
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-fit"
            data-testid="anet-local-recheck"
            onClick={onRecheck}
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            {intl.formatMessage({ id: "anetServices.offline.recheck" })}
          </Button>
        </CardContent>
      )}
    </Card>
  );
}

/** 已安装的 ANet Local 早于本机核心接口 1.0：说明哪些功能暂不可用。 */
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

/** 手机远控只读：一句话说明 ANet Local 的设置只能在电脑上更改。 */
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
