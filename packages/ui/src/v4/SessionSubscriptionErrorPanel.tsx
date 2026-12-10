import { TID_V4_RETRY_SUBSCRIBE } from "@anet-one/shared/test-ids";
import { Button } from "@/components/ui/button.js";
import { usePlatform } from "@/hooks/usePlatform.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { openIssueReport } from "@/lib/helpMenuActions.js";

export interface SessionSubscriptionErrorPanelProps {
  error: string;
  onReconnect: () => void;
  reconnectLabel?: string;
}

export function SessionSubscriptionErrorPanel({
  error,
  onReconnect,
  reconnectLabel,
}: SessionSubscriptionErrorPanelProps) {
  const { intl } = useANetOneIntl();
  const platform = usePlatform();

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-4 text-ui-base">
      <p className="max-w-full break-words text-center font-mono text-destructive">{error}</p>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button type="button" variant="outline" onClick={() => openIssueReport(platform)}>
          {intl.formatMessage({ id: "chat.error.feedback" })}
        </Button>
        <Button type="button" data-testid={TID_V4_RETRY_SUBSCRIBE} onClick={onReconnect}>
          {reconnectLabel ?? intl.formatMessage({ id: "workspaceSidebar.reconnect" })}
        </Button>
      </div>
    </div>
  );
}
