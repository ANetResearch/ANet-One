import { CircleHelp, CreditCard, Laptop, Monitor, Smartphone, type LucideIcon } from "lucide-react";
import type { ANetInboxDevice } from "@/anet-link/contract.js";
import { Badge } from "@/components/ui/badge.js";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.js";
import { Spinner } from "@/components/ui/spinner.js";
import { useANetOneIntl, useRelativeTime } from "@/i18n/IntlProvider.js";
import {
  deviceKindOf,
  lastSeenOf,
  sortDevicesForDisplay,
  type ANetDeviceKind,
} from "@/anet-link/domain/devices.js";

const KIND_ICON: Record<ANetDeviceKind, LucideIcon> = {
  card: CreditCard,
  phone: Smartphone,
  desktop: Monitor,
  registrar: Laptop,
  other: CircleHelp,
};

/** 配对设备的命令（Inbox 命令行）。 */
const PAIR_COMMAND = "anet-inbox pair";

/** 本人设备组：类型（图标与文字）、名称与最近一次联系。 */
export function ANetDevicesSection({
  devices,
  nowSeconds,
}: {
  devices: readonly ANetInboxDevice[] | null;
  nowSeconds: number;
}) {
  const { intl } = useANetOneIntl();
  const relativeTime = useRelativeTime();
  const sorted = devices ? sortDevicesForDisplay(devices) : null;

  const lastSeenText = (device: ANetInboxDevice) => {
    const seen = lastSeenOf(device.lastSeen, nowSeconds);
    switch (seen.kind) {
      case "never":
        return intl.formatMessage({ id: "anetLink.devices.neverSeen" });
      case "just-now":
        return intl.formatMessage({ id: "anetLink.devices.lastSeenJustNow" });
      case "at":
        return intl.formatMessage(
          { id: "anetLink.devices.lastSeen" },
          { time: relativeTime(seen.timestampMs, nowSeconds * 1000) },
        );
    }
  };

  return (
    <Card data-testid="anet-devices">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {intl.formatMessage({ id: "anetLink.devices.title" })}
          {sorted ? (
            <Badge variant="secondary" className="tabular-nums">
              {sorted.length}
            </Badge>
          ) : null}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {sorted === null ? (
          <div className="flex items-center gap-2 text-ui-sm text-foreground-subtle">
            <Spinner className="size-3.5" />
            {intl.formatMessage({ id: "anetLink.devices.loading" })}
          </div>
        ) : sorted.length === 0 ? (
          <div className="flex flex-col gap-1">
            <p className="text-ui-base text-foreground">
              {intl.formatMessage({ id: "anetLink.devices.empty" })}
            </p>
            <p className="text-ui-sm text-foreground-subtle">
              {intl.formatMessage({ id: "anetLink.devices.emptyHint" }, { command: PAIR_COMMAND })}
            </p>
          </div>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {sorted.map((device) => {
              const kind = deviceKindOf(device.kind);
              const Icon = KIND_ICON[kind];
              return (
                <li
                  key={device.aid}
                  className="flex min-w-0 items-center gap-3 py-2 first:pt-0 last:pb-0"
                  data-testid="anet-device"
                  data-kind={kind}
                >
                  <Icon className="size-4 shrink-0 text-foreground-subtle" aria-hidden="true" />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-ui-base text-foreground" title={device.aid}>
                      {device.name || device.aid}
                    </span>
                    <span className="truncate text-ui-sm text-foreground-subtle">
                      {intl.formatMessage({ id: `anetLink.devices.kind.${kind}` })}
                    </span>
                    {/* 手机宽度：最近联系移到名称下方，名称不被挤到只剩几个字。 */}
                    <span className="truncate text-ui-sm text-foreground-subtle sm:hidden">
                      {lastSeenText(device)}
                    </span>
                  </div>
                  <span className="hidden shrink-0 text-ui-sm text-foreground-subtle sm:inline">
                    {lastSeenText(device)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
