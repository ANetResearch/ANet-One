import { createContext, memo } from "react";
import type { ANetOneTaskMeta } from "@anet-one/shared";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import type { RemoteTaskEntry } from "@/task-list/domain/merge.js";
import { formatRowTime } from "@/task-list/domain/rowTime.js";
import { placeLineOf, rowDetailOf } from "@/task-list/domain/sidebarView.js";
import { TaskStateIcon } from "@/task-list/ui/TaskStateIcon.js";
import { useTaskRowText } from "@/task-list/ui/rowText.js";

/**
 * The place line of a local task row in the sidebar ("{place} · {project} · detail", 2.3.2). The
 * sidebar provides it; a row outside the sidebar (search, other lists) keeps its own second line.
 */
export const TaskRowPlaceContext = createContext<((task: ANetOneTaskMeta) => string | null) | null>(
  null,
);

/**
 * A row of the task list for a task of another computer or of an Inbox agent (2.3.2): the state
 * icon, the title and the time, and the place line. Opening it shows the task in the main area.
 */
export const RemoteTaskRow = memo(function RemoteTaskRow({
  entry,
  showPlace,
  nowMs,
  active,
  onOpen,
}: {
  entry: RemoteTaskEntry;
  showPlace: boolean;
  nowMs: number;
  active: boolean;
  onOpen(entry: RemoteTaskEntry): void;
}) {
  const { locale } = useANetOneIntl();
  const text = useTaskRowText();
  const place = placeLineOf({
    // A collaborator's computer is always named; the owner's own computers only with two or more.
    place: showPlace || entry.computerRef?.peer === true ? text.place(entry.computerRef) : null,
    project: entry.project ?? text.noProject(),
    detail: text.detail(
      rowDetailOf({
        state: entry.state,
        openRequests: entry.openRequests,
        canContinue: entry.canContinue,
        subtasksWorking: entry.subtasksWorking,
        step: entry.step,
      }),
    ),
  });
  return (
    <div className="py-px">
      <button
        type="button"
        data-testid="task-row-remote"
        data-task-row-key={entry.key}
        data-task-state={entry.state}
        aria-current={active ? "true" : undefined}
        className="flex w-full min-w-0 items-start gap-2 rounded-lg py-1.5 pr-1 pl-2.5 text-left transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-[current=true]:bg-selected"
        onClick={() => onOpen(entry)}
      >
        <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center">
          <TaskStateIcon state={entry.state} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="min-w-0 flex-1 truncate text-ui-base text-foreground">
              {entry.title}
            </span>
            <span className="mr-1 shrink-0 text-ui-sm text-foreground-subtle tabular-nums">
              {formatRowTime(entry.updatedAt, nowMs, locale)}
            </span>
          </span>
          <span
            className="truncate text-ui-base text-foreground-subtle"
            data-task-place-line="true"
          >
            {place}
          </span>
        </span>
      </button>
    </div>
  );
});
