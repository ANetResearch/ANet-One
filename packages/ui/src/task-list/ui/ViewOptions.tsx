import { ListFilter } from "lucide-react";
import type { ANetInboxComputerRef } from "@/task-list/contract.js";
import { Button } from "@/components/ui/button.js";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import {
  ALL_COMPUTERS,
  THIS_COMPUTER,
  type ComputerFilter,
  type ProjectSort,
  type TaskListView,
} from "@/task-list/domain/sidebarView.js";

const VIEW_MESSAGE: Record<TaskListView, string> = {
  state: "tasks.groupBy.state",
  projects: "tasks.groupBy.project",
  grouped: "tasks.groupBy.taskGroup",
};

/**
 * View options of the task list (2.3.1): Group by (State, Project, and Task group while a task
 * group exists), the Computer filter (only with two or more computers), and the order of the
 * Project view's sections.
 */
export function ViewOptions({
  view,
  choices,
  onViewChange,
  computers,
  computer,
  onComputerChange,
  projectSort,
  onProjectSortChange,
}: {
  view: TaskListView;
  choices: readonly TaskListView[];
  onViewChange(view: TaskListView): void;
  /** The owner's other computers; null when the filter is not offered. */
  computers: readonly Pick<ANetInboxComputerRef, "aid" | "name">[] | null;
  computer: ComputerFilter;
  onComputerChange(filter: ComputerFilter): void;
  projectSort: ProjectSort;
  onProjectSortChange(sort: ProjectSort): void;
}) {
  const { intl } = useANetOneIntl();
  const label = intl.formatMessage({ id: "tasks.viewOptions" });
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          className="shrink-0 text-foreground-subtle hover:text-foreground"
          data-testid="sidebar-view-menu"
          aria-label={label}
          title={label}
        >
          <ListFilter className="size-3.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        <DropdownMenuLabel>{intl.formatMessage({ id: "tasks.groupBy" })}</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={view}
          onValueChange={(value) => {
            const next = choices.find((choice) => choice === value);
            if (next) onViewChange(next);
          }}
        >
          {choices.map((choice) => (
            <DropdownMenuRadioItem
              key={choice}
              value={choice}
              data-testid={`sidebar-view-${choice}`}
            >
              {intl.formatMessage({ id: VIEW_MESSAGE[choice] })}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        {computers ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>{intl.formatMessage({ id: "tasks.computer" })}</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={computer} onValueChange={onComputerChange}>
              <DropdownMenuRadioItem value={ALL_COMPUTERS} data-testid="sidebar-computer-all">
                {intl.formatMessage({ id: "tasks.computer.all" })}
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value={THIS_COMPUTER} data-testid="sidebar-computer-this">
                {intl.formatMessage({ id: "tasks.place.thisComputer" })}
              </DropdownMenuRadioItem>
              {computers.map((item) => (
                <DropdownMenuRadioItem
                  key={item.aid}
                  value={item.aid}
                  data-testid="sidebar-computer-other"
                >
                  {item.name}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </>
        ) : null}
        {view === "projects" ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>
              {intl.formatMessage({ id: "tasks.sortProjects" })}
            </DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={projectSort}
              onValueChange={(value) =>
                onProjectSortChange(value === "activity" ? "activity" : "order")
              }
            >
              <DropdownMenuRadioItem value="order" data-testid="sidebar-project-sort-order">
                {intl.formatMessage({ id: "tasks.sortProjects.order" })}
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="activity" data-testid="sidebar-project-sort-activity">
                {intl.formatMessage({ id: "tasks.sortProjects.activity" })}
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
