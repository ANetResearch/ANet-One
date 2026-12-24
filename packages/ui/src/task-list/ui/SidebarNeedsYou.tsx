import { Inbox } from "lucide-react";
import { cn } from "@/components/lib/utils.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import type { NeedsYouRow } from "@/task-list/domain/merge.js";
import { needsYouBadgeText } from "@/task-list/app/useNeedsYou.js";
import { useTaskRowText } from "@/task-list/ui/rowText.js";

/** The sidebar lists at most this many rows below the Needs you entry. */
export const SIDEBAR_NEEDS_YOU_ROWS = 5;

/** The neutral pill of the count (2.2): never red. */
export const NEEDS_YOU_BADGE_CLASS =
  "inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-ui-xs font-medium tabular-nums bg-[#E4E6E9] text-[#0A0B0D] [.theme-anet-dark_&]:bg-[#3D4146] [.theme-anet-dark_&]:text-white";

/** The muted label of an entry with nothing to show (count 0, ANet working normally). */
export const SIDEBAR_MUTED_CLASS = "text-[#6F747A] [.theme-anet-dark_&]:text-[#A1A5AA]";

export function NeedsYouBadge({ count, testId }: { count: number; testId?: string }) {
  const { intl } = useANetOneIntl();
  const text = needsYouBadgeText(count);
  if (text === null) return null;
  return (
    <span className={NEEDS_YOU_BADGE_CLASS} data-testid={testId}>
      {/* The pill shows the short count; assistive technology reads "{n} requests". */}
      <span aria-hidden="true">
        {text === "99+" ? intl.formatMessage({ id: "needsYou.badgeOverflow" }) : text}
      </span>
      <span className="sr-only">{intl.formatMessage({ id: "needsYou.count" }, { n: count })}</span>
    </span>
  );
}

/**
 * The Needs you entry of the sidebar (2.2, item 3): always present; muted without a badge at 0,
 * otherwise a neutral count. Below it up to five rows, oldest request first, one per task with
 * open requests (its title, the kind of its oldest request, and a count when it has more than
 * one) and one per request that no task claims (the agent's name and the kind). With more rows the
 * last line opens the view with all requests.
 */
export function SidebarNeedsYou({
  count,
  rows,
  active,
  onOpenView,
  onOpenRow,
}: {
  count: number;
  rows: readonly NeedsYouRow[];
  active: boolean;
  onOpenView(): void;
  onOpenRow(row: NeedsYouRow): void;
}) {
  const { intl } = useANetOneIntl();
  const text = useTaskRowText();
  const shown = rows.slice(0, SIDEBAR_NEEDS_YOU_ROWS);
  return (
    <div className="flex flex-col" data-testid="sidebar-needs-you">
      <button
        type="button"
        className={cn(
          "flex h-8 w-full min-w-0 items-center gap-2 rounded-lg px-2.5 text-left text-ui-base transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          active && "bg-selected",
          count === 0 && !active ? SIDEBAR_MUTED_CLASS : "text-foreground",
        )}
        aria-pressed={active}
        data-testid="sidebar-needs-you-open"
        onClick={onOpenView}
      >
        <Inbox className="size-4 shrink-0" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate">
          {intl.formatMessage({ id: "needsYou.title" })}
        </span>
        <NeedsYouBadge count={count} testId="sidebar-needs-you-badge" />
      </button>
      {shown.length > 0 ? (
        <ul className="flex flex-col" data-testid="sidebar-needs-you-rows">
          {shown.map((row) => {
            const kind = text.kind(row.kind);
            return (
              <li key={row.key}>
                <button
                  type="button"
                  className="flex h-7 w-full min-w-0 items-center gap-2 rounded-lg pr-2.5 pl-8.5 text-left text-ui-sm transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  data-testid="sidebar-needs-you-row"
                  data-needs-you-row={row.key}
                  onClick={() => onOpenRow(row)}
                >
                  <span className="min-w-0 flex-1 truncate text-foreground">
                    {row.type === "task" && row.subtask !== null
                      ? intl.formatMessage(
                          { id: "needsYou.subtaskOf" },
                          { parent: row.title, subtask: row.subtask },
                        )
                      : row.title}
                  </span>
                  <span className="shrink-0 text-foreground-subtle">
                    {row.count > 1
                      ? intl.formatMessage({ id: "needsYou.rowCount" }, { kind, n: row.count })
                      : kind}
                  </span>
                </button>
              </li>
            );
          })}
          {rows.length > SIDEBAR_NEEDS_YOU_ROWS ? (
            <li>
              <button
                type="button"
                className="flex h-7 w-full min-w-0 items-center rounded-lg pr-2.5 pl-8.5 text-left text-ui-sm text-foreground-subtle transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                data-testid="sidebar-needs-you-all"
                onClick={onOpenView}
              >
                {intl.formatMessage({ id: "needsYou.allRequests" }, { n: count })}
              </button>
            </li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}
