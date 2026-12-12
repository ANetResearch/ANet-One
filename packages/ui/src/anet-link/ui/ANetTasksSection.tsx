import { useEffect } from "react";
import type {
  ANetInboxSessionRef,
  ANetInboxTask,
  IANetInboxService,
} from "@/anet-link/contract.js";
import { Badge } from "@/components/ui/badge.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.js";
import { Spinner } from "@/components/ui/spinner.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import type { ANetInboxController } from "@/anet-link/app/useANetInbox.js";
import { useANetTasks } from "@/anet-link/app/useANetTasks.js";
import { useANetPageFocus } from "@/anet-link/app/anetPageNavigation.js";
import { taskAppOf, taskProgressOf, taskStatusOf } from "@/anet-link/domain/tasks.js";
import { ANetTaskDetailDialog } from "@/anet-link/ui/ANetTaskDetailDialog.js";
import { ANetTaskStatusLabel, useRelativeTime } from "@/anet-link/ui/ANetTaskStatus.js";

function TaskRow({
  task,
  nowSeconds,
  onOpen,
}: {
  task: ANetInboxTask;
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
      >
        <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <span className="min-w-0 flex-1 truncate text-ui-base font-medium text-foreground">
            {task.title}
          </span>
          <ANetTaskStatusLabel task={task} />
        </span>
        <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-ui-sm text-foreground-subtle">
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

/**
 * Tasks of every agent on this computer (specs/anet-inbox-link.md, "Tasks section"): open tasks
 * first (those waiting for the owner on top), then recently ended ones. Opening a task shows its
 * conversation, its requests with their answer forms, and the owner's actions.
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
  const { supported, tasks: list } = tasks.state;
  // A notification's click: the request belongs to a task, whose detail shows it with its form.
  const [focus, clearFocus] = useANetPageFocus();
  const { open } = tasks;
  useEffect(() => {
    if (!focus?.taskId || supported !== true || !active) return;
    open(focus.taskId);
    clearFocus();
  }, [active, clearFocus, focus, open, supported]);
  const waiting = list?.filter((task) => taskStatusOf(task) === "waiting").length ?? 0;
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
    <Card data-testid="anet-tasks">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {intl.formatMessage({ id: "anetLink.tasks.title" })}
          {waiting > 0 ? (
            <Badge variant="secondary" className="tabular-nums">
              {waiting}
            </Badge>
          ) : null}
        </CardTitle>
        <CardDescription>
          {intl.formatMessage({ id: "anetLink.tasks.description" })}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {list === null ? (
          <div className="flex items-center gap-2 text-ui-sm text-foreground-subtle">
            <Spinner className="size-3.5" />
            {intl.formatMessage({ id: "anetLink.tasks.loading" })}
          </div>
        ) : list.length === 0 ? (
          <p className="text-ui-base text-foreground-subtle">
            {intl.formatMessage({ id: "anetLink.tasks.empty" })}
          </p>
        ) : (
          <ul className="-mx-2 flex flex-col">
            {list.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                nowSeconds={nowSeconds}
                onOpen={() => tasks.open(task.id)}
              />
            ))}
          </ul>
        )}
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
    </Card>
  );
}
