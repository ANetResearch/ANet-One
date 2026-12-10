import type { ReactNode } from "react";
import type { ANetInboxIdentity } from "@/anet-link/contract.js";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { StatusDot } from "@/settings/StatusDot.js";
import { shortAid } from "@/anet-link/domain/devices.js";
import { ANetCopyButton } from "@/anet-link/ui/ANetCopyButton.js";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-ui-sm text-foreground-subtle">{label}</dt>
      <dd className="flex min-w-0 items-center gap-1.5 text-ui-base text-foreground">{children}</dd>
    </div>
  );
}

function AidValue({ aid }: { aid: string }) {
  return (
    <>
      <span className="min-w-0 truncate font-mono text-ui-sm" title={aid}>
        {shortAid(aid)}
      </span>
      <ANetCopyButton
        value={aid}
        copyLabelId="anetLink.connection.copyAid"
        copiedLabelId="anetLink.connection.copied"
        testId="anet-copy-aid"
        compact
      />
    </>
  );
}

/** 连接状态：Inbox 名称、版本、节点 AID 与 anet 节点是否运行（实心点为正常，空心圈为未运行）。 */
export function ANetConnectionSection({ identity }: { identity: ANetInboxIdentity | null }) {
  const { intl } = useANetOneIntl();
  return (
    <Card data-testid="anet-connection">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <StatusDot tone={identity ? "green" : "muted"} spinning={!identity} />
          {intl.formatMessage({
            id: identity ? "anetLink.connection.connected" : "anetLink.connection.checking",
          })}
        </CardTitle>
      </CardHeader>
      {identity ? (
        <CardContent>
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label={intl.formatMessage({ id: "anetLink.connection.inbox" })}>
              <span className="min-w-0 truncate">{identity.name}</span>
            </Field>
            <Field label={intl.formatMessage({ id: "anetLink.connection.version" })}>
              <span className="font-mono text-ui-sm">{identity.version}</span>
            </Field>
            <Field label={intl.formatMessage({ id: "anetLink.connection.nodeAid" })}>
              <AidValue aid={identity.aid} />
            </Field>
            <Field label={intl.formatMessage({ id: "anetLink.connection.node" })}>
              <StatusDot tone={identity.nodeUp ? "green" : "red"} />
              <span>
                {identity.nodeUp
                  ? identity.nodeVersion
                    ? intl.formatMessage(
                        { id: "anetLink.connection.nodeRunningVersion" },
                        { version: identity.nodeVersion },
                      )
                    : intl.formatMessage({ id: "anetLink.connection.nodeRunning" })
                  : intl.formatMessage({ id: "anetLink.connection.nodeStopped" })}
              </span>
            </Field>
          </dl>
        </CardContent>
      ) : null}
    </Card>
  );
}
