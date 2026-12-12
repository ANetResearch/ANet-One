import { RefreshCw } from "lucide-react";
import type { ANetInboxOffline } from "@/anet-link/contract.js";
import { TitleWithHint } from "@/components/InfoHint.js";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { StatusDot } from "@/settings/StatusDot.js";
import { ANetCopyButton } from "@/anet-link/ui/ANetCopyButton.js";

/** Inbox README 的安装命令：声明能力，并在登录时启动 Inbox。 */
export const ANET_INBOX_INSTALL_COMMAND = "anet-inbox install --service";
/** 已安装但未运行时的启动命令。 */
export const ANET_INBOX_SERVE_COMMAND = "anet-inbox serve";

function CommandLine({ command }: { command: string }) {
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-lg border border-border bg-surface py-1 pr-1 pl-3">
      <code className="min-w-0 flex-1 truncate font-mono text-ui-sm text-foreground">
        {command}
      </code>
      <ANetCopyButton
        value={command}
        copyLabelId="anetLink.offline.copyCommand"
        copiedLabelId="anetLink.offline.commandCopied"
        testId="anet-copy-command"
      />
    </div>
  );
}

function failureLabelId(offline: Extract<ANetInboxOffline, { state: "unavailable" }>): string {
  return `anetLink.offline.failure.${offline.reason}`;
}

/**
 * Inbox 未安装、不支持或不应答时的说明。只给出能用的操作：复制命令、再次检查。背景说明放在标题后的
 * (i) 中；不应答时的处理步骤仍直接显示。
 */
export function ANetOfflineNotice({
  offline,
  onRecheck,
}: {
  offline: ANetInboxOffline;
  onRecheck: () => void;
}) {
  const { intl } = useANetOneIntl();
  const recheck = (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="w-fit"
      data-testid="anet-recheck"
      onClick={onRecheck}
    >
      <RefreshCw className="size-3.5" aria-hidden="true" />
      {intl.formatMessage({ id: "anetLink.offline.recheck" })}
    </Button>
  );

  if (offline.state === "unsupported") {
    return (
      <Card data-testid="anet-offline" data-state="unsupported">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <StatusDot tone="red" />
            <TitleWithHint
              hint={intl.formatMessage({ id: "anetLink.offline.unsupported.description" })}
            >
              {intl.formatMessage({ id: "anetLink.offline.unsupported.title" })}
            </TitleWithHint>
          </CardTitle>
        </CardHeader>
      </Card>
    );
  }

  if (offline.state === "unavailable") {
    return (
      <Card data-testid="anet-offline" data-state="unavailable">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <StatusDot tone="red" />
            {intl.formatMessage({ id: "anetLink.offline.unavailable.title" })}
          </CardTitle>
          <CardDescription>
            {intl.formatMessage({ id: "anetLink.offline.unavailable.description" })}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <p className="text-ui-sm break-words text-foreground-subtle">
            {intl.formatMessage(
              { id: "anetLink.offline.reason" },
              {
                reason: intl.formatMessage({ id: failureLabelId(offline) }),
                detail: offline.detail,
              },
            )}
          </p>
          {recheck}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="anet-offline" data-state="not-installed">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <StatusDot tone="red" />
          <TitleWithHint
            hint={intl.formatMessage({ id: "anetLink.offline.notInstalled.description" })}
          >
            {intl.formatMessage({ id: "anetLink.offline.notInstalled.title" })}
          </TitleWithHint>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <CommandLine command={ANET_INBOX_INSTALL_COMMAND} />
        <p className="text-ui-sm text-foreground-subtle">
          {intl.formatMessage(
            { id: "anetLink.offline.notInstalled.running" },
            { command: ANET_INBOX_SERVE_COMMAND },
          )}
        </p>
        {recheck}
      </CardContent>
    </Card>
  );
}
