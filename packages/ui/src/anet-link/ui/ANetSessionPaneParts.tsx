import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { ANET_INBOX_TRANSCRIPTS_COMMAND } from "@/anet-link/domain/sessions.js";
import { ANetCopyButton } from "@/anet-link/ui/ANetCopyButton.js";
import { cn } from "@/components/lib/utils.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";

/**
 * The line of a task of another computer whose conversation is not shared with this computer
 * (ia-spec 2.6.2): the task's prompt, steps and result stay shown; the *Command line* disclosure
 * holds the command that shares compact conversations, to run on that computer.
 */
export function ANetNotSharedLine() {
  const { intl } = useANetOneIntl();
  const [open, setOpen] = useState(false);
  return (
    <div
      className="flex flex-col gap-1.5 text-ui-base text-foreground-subtle"
      data-testid="anet-transcript-notice"
      data-notice="off"
    >
      <p>{intl.formatMessage({ id: "taskScreen.remote.notShared" })}</p>
      <button
        type="button"
        className="inline-flex w-fit items-center gap-1 text-ui-sm text-foreground-subtle hover:text-foreground"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        data-testid="anet-not-shared-command-toggle"
      >
        <ChevronRight
          className={cn("size-3.5 transition-transform", open && "rotate-90")}
          aria-hidden="true"
        />
        {intl.formatMessage({ id: "taskScreen.commandLine" })}
      </button>
      {open ? (
        <div
          className="flex min-w-0 items-center gap-2 rounded-md border border-border px-2 py-1.5"
          data-testid="anet-not-shared-command"
        >
          <code className="min-w-0 flex-1 truncate font-mono text-ui-sm text-foreground">
            {ANET_INBOX_TRANSCRIPTS_COMMAND}
          </code>
          <ANetCopyButton
            value={ANET_INBOX_TRANSCRIPTS_COMMAND}
            copyLabelId="anetLink.offline.copyCommand"
            copiedLabelId="anetLink.offline.commandCopied"
            testId="anet-transcript-copy-command"
            compact
          />
        </div>
      ) : null}
    </div>
  );
}

/** In place of the composer when the Inbox allows neither a message nor a resume (ia-spec 2.6.2). */
export function ANetMessagesNotAllowedLine() {
  const { intl } = useANetOneIntl();
  return (
    <p
      className="shrink-0 border-t border-border pt-3 text-ui-sm text-foreground-subtle"
      data-testid="anet-session-not-allowed"
    >
      {intl.formatMessage({ id: "taskScreen.remote.notAllowed" })}
    </p>
  );
}
