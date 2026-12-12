import { Plus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type {
  ANetInboxComputerRef,
  ANetInboxSessionRef,
  ANetInboxTask,
  IANetInboxService,
} from "@/anet-link/contract.js";
import { TitleWithHint } from "@/components/InfoHint.js";
import { Badge } from "@/components/ui/badge.js";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { Spinner } from "@/components/ui/spinner.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import type { ANetInboxController } from "@/anet-link/app/useANetInbox.js";
import { useANetRemoteTasks } from "@/anet-link/app/useANetRemoteTasks.js";
import { useANetTasks } from "@/anet-link/app/useANetTasks.js";
import { useANetPageFocus } from "@/anet-link/app/anetPageNavigation.js";
import {
  ANET_TASKS_ALL_COMPUTERS,
  ANET_TASKS_THIS_COMPUTER,
  normalizeComputerFilter,
  remoteTaskKey,
  taskRowsOf,
} from "@/anet-link/domain/remoteTasks.js";
import { taskAppOf, taskProgressOf, taskStatusOf } from "@/anet-link/domain/tasks.js";
import { ANetComputerName } from "@/anet-link/ui/ANetComputerName.js";
import { ANetRemoteNewTaskDialog } from "@/anet-link/ui/ANetRemoteNewTaskDialog.js";
import { ANetRemoteTaskDetailDialog } from "@/anet-link/ui/ANetRemoteTaskDetailDialog.js";
import { ANetTaskDetailDialog } from "@/anet-link/ui/ANetTaskDetailDialog.js";
import { ANetTaskStatusLabel, useRelativeTime } from "@/anet-link/ui/ANetTaskStatus.js";

function TaskRow({
  task,
  computer,
  nowSeconds,
  onOpen,
}: {
  task: ANetInboxTask;
  /** The other computer the task runs on; null for this computer. */
  computer: ANetInboxComputerRef | null;
  nowSeconds: number;
  onOpen: () => void;
}) {
  const { intl } = useANetOneIntl();
  const relative = useRelativeTime();
  const progress = taskProgressOf(task);
  const app = taskAppOf(task);
  return (
    <li className="py-1 first:pt-0 last:pb-0">
      <button
        type="button"
        className="flex w-full min-w-0 flex-col gap-1 rounded-lg px-2 py-2 text-left transition-colors duration-fast ease-smooth-out hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onClick={onOpen}
        data-testid="anet-task"
        data-status={taskStatusOf(task)}
        data-computer={computer?.aid ?? "this"}
      >
        <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <span className="min-w-0 flex-1 truncate text-ui-base font-medium text-foreground">
            {task.title}
          </span>
          <ANetTaskStatusLabel task={task} />
        </span>
        <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-ui-sm text-foreground-subtle">
          {computer ? <ANetComputerName computer={computer} className="max-w-[40%]" /> : null}
          <span className="truncate">
            {task.agent ?? intl.formatMessage({ id: `anetLink.tasks.app.${app}` })}
          </span>
          {progress?.step ? <span className="min-w-0 truncate">{progress.step}</span> : null}
          {progress && progress.of > 0 ? (
            <span className="tabular-nums">
              {intl.formatMessage(
                { id: "anetLink.tasks.progress" },
                { n: progress.n, of: progress.of },
              )}
            </span>
          ) : null}
          <span className="ml-auto shrink-0">{relative(task.updated, nowSeconds)}</span>
        </span>
      </button>
    </li>
  );
}

/** The computer filter: all computers, this computer, or one other computer. */
function ComputerFilter({
  value,
  onChange,
  computers,
}: {
  value: string;
  onChange: (value: string) => void;
  computers: readonly ANetInboxComputerRef[];
}) {
  const { intl } = useANetOneIntl();
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        className="w-full min-w-0 justify-between sm:w-56"
        aria-label={intl.formatMessage({ id: "anetLink.remoteTasks.filter.label" })}
        data-testid="anet-tasks-computer-filter"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ANET_TASKS_ALL_COMPUTERS}>
          {intl.formatMessage({ id: "anetLink.remoteTasks.filter.all" })}
        </SelectItem>
        <SelectItem value={ANET_TASKS_THIS_COMPUTER}>
          {intl.formatMessage({ id: "anetLink.remoteTasks.filter.this" })}
        </SelectItem>
        {computers.map((computer) => (
          <SelectItem key={computer.aid} value={computer.aid}>
            {computer.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/**
 * Tasks of every agent on this computer and on the other computers it has joined
 * (specs/anet-inbox-link.md, "Tasks section" and "Tasks of other computers"): open tasks first
 * (those waiting for the owner on top), then recently ended ones, with a filter by computer.
 * Opening a task shows its conversation, its requests with their answer forms, and the owner's
 * actions; a task of another computer shows ANet Inbox's copy, read again from that computer.
 */
export function ANetTasksSection({
  service,
  active,
  nowSeconds,
  inbox,
  remoteControl,
  canAllowHighRisk,
  onOpenSession,
}: {
  service: IANetInboxService;
  active: boolean;
  nowSeconds: number;
  inbox: Pick<ANetInboxController, "answer" | "answering">;
  remoteControl: boolean;
  canAllowHighRisk: boolean;
  onOpenSession?: (session: ANetInboxSessionRef) => void;
}) {
  const { intl } = useANetOneIntl();
  const tasks = useANetTasks(service, active);
  const remote = useANetRemoteTasks(service, active);
  const { supported, tasks: list } = tasks.state;
  const computers = remote.state.computers;
  const [chosenFilter, setFilter] = useState<string>(ANET_TASKS_ALL_COMPUTERS);
  const filter = normalizeComputerFilter(chosenFilter, computers);
  const [newTask, setNewTask] = useState<{ open: boolean; generation: number }>({
    open: false,
    generation: 0,
  });
  // A notification's click: the request belongs to a task, whose detail shows it with its form.
  const [focus, clearFocus] = useANetPageFocus();
  const { open } = tasks;
  useEffect(() => {
    if (!focus?.taskId || supported !== true || !active) return;
    open(focus.taskId);
    clearFocus();
  }, [active, clearFocus, focus, open, supported]);
  const remoteTasks = remote.state.tasks;
  const rows = useMemo(
    () => (list === null ? null : taskRowsOf(list, remoteTasks ?? [], filter)),
    [filter, list, remoteTasks],
  );
  const waiting = rows?.filter((row) => taskStatusOf(row.task) === "waiting").length ?? 0;
  const hasComputers = remote.state.supported === true && computers.length > 0;
  const selectedRemote = remote.selected;
  if (supported === false) {
    return (
      <Card data-testid="anet-tasks" data-supported="false">
        <CardHeader>
          <CardTitle>{intl.formatMessage({ id: "anetLink.tasks.title" })}</CardTitle>
          <CardDescription>
            {intl.formatMessage({ id: "anetLink.tasks.unsupported" })}
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }
  return (
    <Card data-testid="anet-tasks" data-remote={String(remote.state.supported)}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TitleWithHint hint={intl.formatMessage({ id: "anetLink.tasks.description" })}>
            {intl.formatMessage({ id: "anetLink.tasks.title" })}
          </TitleWithHint>
          {waiting > 0 ? (
            <Badge variant="secondary" className="tabular-nums">
              {waiting}
            </Badge>
          ) : null}
        </CardTitle>
        {hasComputers ? (
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <ComputerFilter value={filter} onChange={setFilter} computers={computers} />
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                setNewTask((current) => ({ open: true, generation: current.generation + 1 }))
              }
              data-testid="anet-tasks-new-remote"
            >
              <Plus className="size-4" aria-hidden="true" />
              {intl.formatMessage({ id: "anetLink.remoteTasks.newTask" })}
            </Button>
          </div>
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {rows === null ? (
          <div className="flex items-center gap-2 text-ui-sm text-foreground-subtle">
            <Spinner className="size-3.5" />
            {intl.formatMessage({ id: "anetLink.tasks.loading" })}
          </div>
        ) : rows.length === 0 ? (
          <p className="text-ui-base text-foreground-subtle">
            {intl.formatMessage({ id: "anetLink.tasks.empty" })}
          </p>
        ) : (
          <ul className="-mx-2 flex flex-col">
            {rows.map((row) => (
              <TaskRow
                key={row.key}
                task={row.task}
                computer={row.computer}
                nowSeconds={nowSeconds}
                onOpen={() =>
                  row.computer
                    ? remote.open(row.computer.aid, row.task.id)
                    : tasks.open(row.task.id)
                }
              />
            ))}
          </ul>
        )}
        {remote.state.supported === false ? (
          <p
            className="text-ui-sm text-foreground-subtle"
            data-testid="anet-tasks-remote-unsupported"
          >
            {intl.formatMessage({ id: "anetLink.remoteTasks.unsupported" })}
          </p>
        ) : null}
      </CardContent>
      <ANetTaskDetailDialog
        tasks={tasks}
        summary={list?.find((task) => task.id === tasks.selected?.id) ?? null}
        nowSeconds={nowSeconds}
        inbox={inbox}
        remoteControl={remoteControl}
        canAllowHighRisk={canAllowHighRisk}
        {...(onOpenSession ? { onOpenSession } : {})}
      />
      <ANetRemoteTaskDetailDialog
        tasks={remote}
        summary={
          selectedRemote
            ? (remoteTasks?.find(
                (task) => remoteTaskKey(task) === `${selectedRemote.computer}:${selectedRemote.id}`,
              ) ?? null)
            : null
        }
        nowSeconds={nowSeconds}
        inbox={inbox}
        remoteControl={remoteControl}
        canAllowHighRisk={canAllowHighRisk}
      />
      {hasComputers ? (
        <ANetRemoteNewTaskDialog
          key={newTask.generation}
          open={newTask.open}
          onOpenChange={(open) => setNewTask((current) => ({ ...current, open }))}
          computers={computers}
          initialComputer={
            filter !== ANET_TASKS_ALL_COMPUTERS && filter !== ANET_TASKS_THIS_COMPUTER
              ? filter
              : null
          }
          tasks={remote}
        />
      ) : null}
    </Card>
  );
}
