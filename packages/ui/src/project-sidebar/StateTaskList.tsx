import { useCallback, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import type { ANetOneTaskMeta } from "@anet-one/shared";
import type { ProjectSidebarProps, ProjectTask, ProjectTree } from "@/project-sidebar/contract.js";
import { ProjectTaskRow } from "@/project-sidebar/ProjectTaskRows.js";
import { Button } from "@/components/ui/button.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { buildTaskEntityKey } from "@/lib/taskQueryCache.js";
import {
  EARLIER_PAGE_SIZE,
  RemoteTaskRow,
  TaskRowPlaceContext,
  deriveTaskState,
  filterByComputer,
  localTaskFactsOf,
  localTaskStateInputOf,
  placeLineOf,
  rowDetailOf,
  stateGroupsOf,
  useTaskRowText,
  type ComputerFilter,
  type RemoteTaskEntry,
  type TaskListEntry,
  type TaskState,
} from "@/task-list/index.js";
import { matchesRevealTask } from "@/project-sidebar/task-reveal.js";
import { ProjectTaskListContext } from "@/project-sidebar/ProjectTaskListContext.js";

/** A row of the State view: a local task or a task of another computer. */
type StateRow =
  | (TaskListEntry & { readonly type: "local"; readonly task: ProjectTask })
  | (TaskListEntry & { readonly type: "remote"; readonly entry: RemoteTaskEntry });

/** The facts of a local task row that its place line shows. */
interface LocalRowInfo {
  readonly state: TaskState;
  readonly canContinue: boolean;
  readonly openRequests: number;
  readonly project: string;
}

function localKeyOf(
  task: Pick<ProjectTask, "hostId" | "taskId" | "workspacePath" | "workspaceIdentity">,
) {
  return JSON.stringify([task.hostId, buildTaskEntityKey(task)]);
}

/** Rows of the State view from the local tree and the Inbox entries (pure, for the view and tests). */
export function stateRowsOf(input: {
  readonly tree: ProjectTree;
  readonly remote: readonly RemoteTaskEntry[];
  readonly computer: ComputerFilter;
}): StateRow[] {
  const seen = new Set<string>();
  const local: StateRow[] = [];
  for (const task of input.tree.tasks) {
    if (task.archived) continue;
    const key = localKeyOf(task);
    if (seen.has(key)) continue;
    seen.add(key);
    const view = deriveTaskState(localTaskStateInputOf(localTaskFactsOf(task)));
    local.push({
      type: "local",
      key,
      computer: "this",
      state: view.state,
      pinned: task.pinned,
      updatedAt: task.updatedAt,
      task,
    });
  }
  const remote: StateRow[] = input.remote.map((entry) => ({
    type: "remote",
    key: `remote:${entry.key}`,
    computer: entry.computer,
    state: entry.state,
    pinned: false,
    updatedAt: entry.updatedAt,
    entry,
  }));
  return filterByComputer([...local, ...remote], input.computer);
}

/**
 * The State view of the task list (2.3.1): Working (Needs you and Working, never truncated) and
 * Recent (Done and Failed of the last seven days), pinned tasks first within a group, then
 * "Show earlier tasks", which adds the next 50 older tasks. Local rows are the rows of today's
 * list with the place line of 2.3.2; rows of other computers open their task in the main area.
 */
export function StateTaskList({
  tree,
  remote,
  computer,
  showPlace,
  loading,
  onSelect,
  refresh,
  onOpenRemote,
  activeRemoteKey,
}: {
  tree: ProjectTree;
  remote: readonly RemoteTaskEntry[];
  computer: ComputerFilter;
  /** The owner has two or more computers: rows name their place. */
  showPlace: boolean;
  loading: boolean;
  onSelect: ProjectSidebarProps["onSelectTask"];
  refresh(): Promise<void>;
  onOpenRemote?: (entry: RemoteTaskEntry) => void;
  activeRemoteKey?: string | null;
}) {
  const { intl } = useANetOneIntl();
  const text = useTaskRowText();
  const [earlierShown, setEarlierShown] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  // Groups and relative times follow the clock once a minute.
  useLayoutEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);
  const rows = useMemo(() => stateRowsOf({ tree, remote, computer }), [tree, remote, computer]);
  const groups = useMemo(
    () => stateGroupsOf(rows, nowMs, earlierShown),
    [rows, nowMs, earlierShown],
  );
  const projectNames = useMemo(
    () =>
      new Map(tree.projects.map((project) => [`${project.hostId}::${project.id}`, project.name])),
    [tree.projects],
  );
  const info = useMemo(() => {
    const map = new Map<string, LocalRowInfo>();
    for (const row of rows) {
      if (row.type !== "local") continue;
      const input = localTaskStateInputOf(localTaskFactsOf(row.task));
      const view = deriveTaskState(input);
      map.set(row.key, {
        state: view.state,
        canContinue: view.canContinue,
        openRequests: input.openRequests,
        project:
          (row.task.projectId
            ? projectNames.get(`${row.task.hostId}::${row.task.projectId}`)
            : undefined) ?? text.noProject(),
      });
    }
    return map;
  }, [rows, projectNames, text]);
  const placeLine = useCallback(
    (task: ANetOneTaskMeta) => {
      const projectTask = task as ProjectTask;
      const row = info.get(localKeyOf({ ...projectTask, hostId: projectTask.hostId ?? "local" }));
      if (!row) return null;
      return placeLineOf({
        place: showPlace ? text.place(null) : null,
        project: row.project,
        detail: text.detail(
          rowDetailOf({
            state: row.state,
            openRequests: row.openRequests,
            canContinue: row.canContinue,
          }),
        ),
      });
    },
    [info, showPlace, text],
  );
  // A task revealed from elsewhere (a selection, a link) that is older than the rows shown: the
  // earlier rows grow until it is shown.
  const revealTask = useContext(ProjectTaskListContext).revealTask;
  useLayoutEffect(() => {
    if (!revealTask) return;
    const older = stateGroupsOf(rows, nowMs, Number.MAX_SAFE_INTEGER).earlier;
    const index = older.findIndex(
      (row) => row.type === "local" && matchesRevealTask(row.task, revealTask),
    );
    if (index < 0) return;
    const needed = Math.ceil((index + 1) / EARLIER_PAGE_SIZE) * EARLIER_PAGE_SIZE;
    setEarlierShown((shown) => Math.max(shown, needed));
  }, [revealTask, rows, nowMs]);

  const render = (list: readonly StateRow[]): ReactNode =>
    list.map((row) =>
      row.type === "local" ? (
        <ProjectTaskRow
          key={row.key}
          task={row.task}
          onSelect={onSelect}
          refresh={refresh}
          variant="timeline"
          showFiles={row.task.pinned}
        />
      ) : (
        <RemoteTaskRow
          key={row.key}
          entry={row.entry}
          showPlace={showPlace}
          nowMs={nowMs}
          active={activeRemoteKey === row.entry.key}
          onOpen={(entry) => onOpenRemote?.(entry)}
        />
      ),
    );

  if (rows.length === 0) {
    return loading ? null : (
      <p
        className="px-4.5 py-2 text-ui-base text-foreground-subtlest"
        data-testid="task-list-empty"
      >
        {intl.formatMessage({ id: "tasks.empty" })}
      </p>
    );
  }
  return (
    <TaskRowPlaceContext.Provider value={placeLine}>
      <div className="flex flex-col gap-3 px-2" data-testid="task-list-state">
        {groups.working.length > 0 ? (
          <section data-testid="task-group-working">
            <h3 className="px-2.5 py-1 text-ui-base font-medium text-foreground-subtlest">
              {intl.formatMessage({ id: "tasks.group.working" })}
            </h3>
            {render(groups.working)}
          </section>
        ) : null}
        {groups.recent.length > 0 ? (
          <section data-testid="task-group-recent">
            <h3 className="px-2.5 py-1 text-ui-base font-medium text-foreground-subtlest">
              {intl.formatMessage({ id: "tasks.group.recent" })}
            </h3>
            {render(groups.recent)}
          </section>
        ) : null}
        {groups.earlier.length > 0 ? (
          <section data-testid="task-group-earlier">
            <h3 className="px-2.5 py-1 text-ui-base font-medium text-foreground-subtlest">
              {intl.formatMessage({ id: "tasks.group.earlier" })}
            </h3>
            {render(groups.earlier)}
          </section>
        ) : null}
        {groups.earlierHidden > 0 ? (
          <Button
            data-task-list-show-more="true"
            data-testid="task-list-show-earlier"
            variant="ghost"
            size="sm"
            className="ml-8.5 h-auto self-start p-0 text-ui-base text-foreground-subtlest hover:bg-transparent focus-visible:text-foreground"
            onClick={() => setEarlierShown((shown) => shown + EARLIER_PAGE_SIZE)}
          >
            {intl.formatMessage({ id: "tasks.showEarlier" })}
          </Button>
        ) : null}
      </div>
    </TaskRowPlaceContext.Provider>
  );
}
