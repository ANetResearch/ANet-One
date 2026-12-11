import type { ReactNode } from "react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card.js";
import { Spinner } from "@/components/ui/spinner.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { StatusDot } from "@/settings/StatusDot.js";
import type { ANetLocalController } from "@/anet-services/app/useANetLocal.js";
import {
  ANetLocalOfflineNotice,
  ANetLocalOlderNotice,
  ANetLocalReadOnlyNotice,
} from "@/anet-services/ui/ANetLocalNotices.js";

/**
 * 本机核心分区的外框：连接中、核心不可用的说明、手机远控的只读说明与较早核心的说明，其后是分区内容。
 * 核心不可用时只显示说明与「再次检查」。
 */
export function ANetLocalSectionFrame({
  testId,
  controller,
  children,
}: {
  testId: string;
  controller: ANetLocalController;
  children: ReactNode;
}) {
  const { intl } = useANetOneIntl();
  const { state } = controller;
  return (
    <div className="flex flex-col gap-6" data-testid={testId} data-connection={state.connection}>
      {state.connection === "checking" ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <StatusDot tone="muted" spinning />
              {intl.formatMessage({ id: "anetServices.checking" })}
            </CardTitle>
          </CardHeader>
        </Card>
      ) : state.offline ? (
        <ANetLocalOfflineNotice
          offline={state.offline}
          onRecheck={controller.recheck}
          showComponents={!controller.readOnly}
        />
      ) : (
        <>
          {controller.readOnly ? <ANetLocalReadOnlyNotice /> : null}
          {state.core ? <ANetLocalOlderNotice core={state.core} /> : null}
          {children}
        </>
      )}
    </div>
  );
}

/** 数据尚未读到时的一行说明。 */
export function ANetLocalLoading() {
  const { intl } = useANetOneIntl();
  return (
    <div className="flex items-center gap-2 text-ui-sm text-foreground-subtle">
      <Spinner className="size-3.5" />
      {intl.formatMessage({ id: "anetServices.loading" })}
    </div>
  );
}
