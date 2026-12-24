import { memo, type Ref } from "react";
import type { ProjectSidebarView } from "@/project-sidebar/contract.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import {
  ViewOptions,
  type ANetInboxComputerRef,
  type ComputerFilter,
  type ProjectSort,
  type TaskListView,
} from "@/task-list/index.js";

/**
 * The heading of the task list (2.2, item 4): "Tasks" and View options. Search sits beside New task
 * at the top of the sidebar. The Task group view keeps its actions in the slot before the options.
 */
// 项目展开不改变视图；memo 只隔离父更新，真实视图与语言变化仍正常传播。
export const ProjectSidebarListHeader = memo(function ProjectSidebarListHeader({
  view,
  choices,
  onViewChange,
  computers,
  computer,
  onComputerChange,
  projectSort,
  onProjectSortChange,
  groupedActionsRef,
}: {
  view: ProjectSidebarView;
  choices: readonly TaskListView[];
  onViewChange(view: ProjectSidebarView): void;
  /** The owner's other computers; null when the Computer filter is not offered. */
  computers: readonly Pick<ANetInboxComputerRef, "aid" | "name">[] | null;
  computer: ComputerFilter;
  onComputerChange(filter: ComputerFilter): void;
  projectSort: ProjectSort;
  onProjectSortChange(sort: ProjectSort): void;
  groupedActionsRef?: Ref<HTMLDivElement>;
}) {
  const { intl } = useANetOneIntl();
  return (
    <div
      className="flex min-w-0 shrink-0 items-center gap-1 px-2 pb-2"
      data-testid="sidebar-search-toolbar"
    >
      <h2
        data-testid="sidebar-list-title"
        className="min-w-0 flex-1 truncate px-2.5 text-ui-base font-medium text-foreground-subtle"
      >
        {intl.formatMessage({ id: "tasks.heading" })}
      </h2>
      <div
        ref={groupedActionsRef}
        className={view === "grouped" ? "flex items-center gap-1" : "hidden"}
      />
      <ViewOptions
        view={view}
        choices={choices}
        onViewChange={onViewChange}
        computers={computers}
        computer={computer}
        onComputerChange={onComputerChange}
        projectSort={projectSort}
        onProjectSortChange={onProjectSortChange}
      />
    </div>
  );
});
