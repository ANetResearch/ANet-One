import { RefreshCw } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button.js";
import { Spinner } from "@/components/ui/spinner.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { ANetCommandLine } from "@/anet-link/ui/ANetPageParts.js";
import { useAdvancedFeature } from "@/advanced-features/index.js";

/** ANet Inbox's installation command: declares the capabilities and starts the Inbox at login. */
export const ANET_INBOX_INSTALL_COMMAND = "anet-inbox install --service";

function RecheckButton({ onRecheck }: { onRecheck: () => void }) {
  const { intl } = useANetOneIntl();
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="w-fit"
      data-testid="anet-recheck"
      onClick={onRecheck}
    >
      <RefreshCw className="size-3.5" aria-hidden="true" />
      {intl.formatMessage({ id: "anetLink.offline.recheck" })}
    </Button>
  );
}

/**
 * The connection is shown only when the content may be stale (ia-spec 2.8.1): while the Inbox
 * answers the page has no banner; when it does not, this line heads the page.
 */
export function ANetStaleNotice({ onRecheck }: { onRecheck: () => void }) {
  const { intl } = useANetOneIntl();
  return (
    <div
      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2"
      role="status"
      data-testid="anet-stale"
    >
      <p className="text-ui-sm text-foreground">{intl.formatMessage({ id: "anetPage.stale" })}</p>
      <RecheckButton onRecheck={onRecheck} />
    </div>
  );
}

/**
 * The setup states of ia-spec 2.8.4: macOS or Linux without ANet Inbox shows one sentence and
 * Set up ANet; Windows shows that ANet is not yet available. Check again and the command line are
 * offered only where Set up ANet is not (no components service: the Inbox is installed by hand),
 * and the command line also with Coding tools.
 */
export function ANetSetupNotice({
  state,
  setUp,
  onRecheck,
}: {
  state: "not-set-up" | "unavailable";
  setUp: (() => Promise<boolean>) | null;
  onRecheck: () => void;
}) {
  const { intl } = useANetOneIntl();
  const codingTools = useAdvancedFeature("codingTools");
  const [running, setRunning] = useState(false);
  const [failed, setFailed] = useState(false);

  if (state === "unavailable") {
    return (
      <p
        className="text-ui-base text-foreground-subtle"
        data-testid="anet-setup"
        data-state="windows"
      >
        {intl.formatMessage({ id: "anetPage.windows" })}
      </p>
    );
  }

  const run = async () => {
    if (!setUp) return;
    setRunning(true);
    setFailed(false);
    try {
      const done = await setUp();
      setFailed(!done);
    } catch {
      setFailed(true);
    } finally {
      setRunning(false);
      onRecheck();
    }
  };

  return (
    <div className="flex flex-col gap-3" data-testid="anet-setup" data-state="not-set-up">
      <p className="text-ui-base text-foreground">
        {intl.formatMessage({ id: "anetPage.setup.body" })}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        {setUp ? (
          <Button
            type="button"
            disabled={running}
            onClick={() => void run()}
            data-testid="anet-setup-action"
          >
            {running ? <Spinner className="size-4" /> : null}
            {intl.formatMessage({
              id: running ? "anetPage.setup.running" : "anetPage.setup.action",
            })}
          </Button>
        ) : null}
        {setUp ? null : <RecheckButton onRecheck={onRecheck} />}
      </div>
      {failed ? (
        <p className="text-ui-sm text-foreground" role="alert" data-testid="anet-setup-failed">
          {intl.formatMessage({ id: "anetPage.setup.failed" })}
        </p>
      ) : null}
      {!setUp || failed || codingTools ? (
        <ANetCommandLine commands={[ANET_INBOX_INSTALL_COMMAND]} testId="anet-setup-commands" />
      ) : null}
    </div>
  );
}
