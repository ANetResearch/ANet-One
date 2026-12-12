import { Monitor, Wrench } from "lucide-react";
import type { ANetInboxComputerRef, ANetInboxSession } from "@/anet-link/contract.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import {
  firstLineOf,
  sessionPlaceOf,
  type ANetComputerReach,
  type ANetSessionStatus,
} from "@/anet-link/domain/sessions.js";
import { ANetComputerName } from "@/anet-link/ui/ANetComputerName.js";
import { ANetSessionStatusLabel } from "@/anet-link/ui/ANetSessionStatus.js";
import { useRelativeTime } from "@/anet-link/ui/ANetTaskStatus.js";
import { ANetVisibleText } from "@/anet-link/ui/ANetVisibleText.js";

/** The computer a session runs on: another computer by its name and kind, or this computer. */
export function ANetSessionComputer({
  computer,
  localName,
  className,
}: {
  computer: ANetInboxComputerRef | null;
  localName: string | null;
  className?: string;
}) {
  const { intl } = useANetOneIntl();
  if (computer) return <ANetComputerName computer={computer} className={className} />;
  return (
    <span className={`inline-flex min-w-0 items-center gap-1.5 ${className ?? ""}`}>
      <Monitor className="size-3.5 shrink-0" aria-hidden="true" />
      <span className="truncate">
        {localName ?? intl.formatMessage({ id: "anetLink.sessions.thisComputer" })}
      </span>
    </span>
  );
}

/**
 * A session in the Tasks destination's list: its title and status, the computer and directory
 * label, the tool now running (while it works) or the last reply, and the time of the last change.
 */
export function ANetSessionRow({
  session,
  computer,
  localName,
  status,
  reach,
  nowSeconds,
  onOpen,
  rowKey,
  selected = false,
}: {
  session: ANetInboxSession;
  computer: ANetInboxComputerRef | null;
  localName: string | null;
  status: ANetSessionStatus;
  reach: ANetComputerReach | null;
  nowSeconds: number;
  onOpen: () => void;
  /** The row's key, for the list's keyboard movement. */
  rowKey?: string;
  /** The row's session is shown in the detail pane. */
  selected?: boolean;
}) {
  const { intl } = useANetOneIntl();
  const relative = useRelativeTime();
  const place = sessionPlaceOf(session);
  const tool =
    session.state === "working" || session.state === "waiting" ? session.last?.tool : null;
  const reply = firstLineOf(session.last?.reply);
  const computerName =
    computer?.name ?? localName ?? intl.formatMessage({ id: "anetLink.sessions.thisComputer" });
  return (
    <li className="py-0.5">
      <button
        type="button"
        className="flex w-full min-w-0 flex-col gap-1 rounded-lg px-2 py-2 text-left transition-colors duration-fast ease-smooth-out hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-[current=true]:bg-selected"
        aria-current={selected ? "true" : undefined}
        onClick={onOpen}
        data-row-key={rowKey}
        data-testid="anet-session"
        data-status={status}
        data-computer={computer?.aid ?? "this"}
      >
        <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <span className="min-w-0 flex-1 truncate text-ui-base font-medium text-foreground">
            <ANetVisibleText text={session.title} />
          </span>
          <ANetSessionStatusLabel
            status={status}
            computer={computerName}
            since={reach?.lastOkAt ?? null}
            nowSeconds={nowSeconds}
          />
        </span>
        <span className="flex min-w-0 items-center gap-x-1.5 text-ui-sm text-foreground-subtle">
          <ANetSessionComputer computer={computer} localName={localName} className="max-w-[45%]" />
          {place ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="min-w-0 truncate" data-testid="anet-session-place">
                <ANetVisibleText text={place} />
              </span>
            </>
          ) : null}
          <span className="ml-auto shrink-0 pl-3">{relative(session.updated, nowSeconds)}</span>
        </span>
        {tool ? (
          <span
            className="flex min-w-0 items-center gap-1.5 text-ui-sm text-foreground-subtle"
            data-testid="anet-session-tool"
          >
            <Wrench className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="sr-only">
              {intl.formatMessage({ id: "anetLink.sessions.currentTool" })}
            </span>
            <span className="min-w-0 truncate font-mono">
              <ANetVisibleText text={tool} />
            </span>
          </span>
        ) : reply ? (
          <span
            className="min-w-0 truncate text-ui-sm text-foreground-subtle"
            data-testid="anet-session-reply"
          >
            <span className="sr-only">
              {`${intl.formatMessage({ id: "anetLink.sessions.lastReply" })}: `}
            </span>
            <ANetVisibleText text={reply} />
          </span>
        ) : null}
      </button>
    </li>
  );
}
