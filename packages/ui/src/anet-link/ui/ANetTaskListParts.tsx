import type { ReactNode } from "react";
import type { ANetInboxAsk, ANetInboxComputerRef, ANetInboxTask } from "@/anet-link/contract.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import type { ANetInboxController } from "@/anet-link/app/useANetInbox.js";
import { describeAsk } from "@/anet-link/domain/asks.js";
import {
  ANET_TASKS_ALL_COMPUTERS,
  ANET_TASKS_THIS_COMPUTER,
} from "@/anet-link/domain/remoteTasks.js";
import { firstLineOf } from "@/anet-link/domain/sessions.js";
import { taskAppOf, taskProgressOf, taskStatusOf } from "@/anet-link/domain/tasks.js";
import {
  ANetAskItem,
  RiskLabel,
  useANetAnswerSubmit,
} from "@/anet-link/ui/ANetApprovalsSection.js";
import { ANetComputerName } from "@/anet-link/ui/ANetComputerName.js";
import { ANetTaskStatusLabel, useRelativeTime } from "@/anet-link/ui/ANetTaskStatus.js";
import { ANetVisibleText } from "@/anet-link/ui/ANetVisibleText.js";

/**
 * The parts of the Tasks destination's list (specs/anet-inbox-link.md, "Tasks destination"): a
 * task row, a request row, the group heading, the computer filter, and the detail of a request that
 * belongs to no session or task.
 */

const ROW_BUTTON =
  "flex w-full min-w-0 flex-col gap-1 rounded-lg px-2 py-2 text-left transition-colors duration-fast ease-smooth-out hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-[current=true]:bg-selected";

export function TaskRow({
  rowKey,
  task,
  computer,
  selected,
  nowSeconds,
  onOpen,
}: {
  rowKey: string;
  task: ANetInboxTask;
  /** The other computer the task runs on; null for this computer. */
  computer: ANetInboxComputerRef | null;
  selected: boolean;
  nowSeconds: number;
  onOpen: () => void;
}) {
  const { intl } = useANetOneIntl();
  const relative = useRelativeTime();
  const progress = taskProgressOf(task);
  const app = taskAppOf(task);
  const reply = firstLineOf(task.result);
  return (
    <li className="py-0.5">
      <button
        type="button"
        className={ROW_BUTTON}
        aria-current={selected ? "true" : undefined}
        onClick={onOpen}
        data-testid="anet-task"
        data-row-key={rowKey}
        data-status={taskStatusOf(task)}
        data-computer={computer?.aid ?? "this"}
      >
        <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <span className="min-w-0 flex-1 truncate text-ui-base font-medium text-foreground">
            <ANetVisibleText text={task.title} />
          </span>
          <ANetTaskStatusLabel task={task} />
        </span>
        <span className="flex min-w-0 items-center gap-x-1.5 text-ui-sm text-foreground-subtle">
          {computer ? <ANetComputerName computer={computer} className="max-w-[40%]" /> : null}
          {computer ? <span aria-hidden="true">·</span> : null}
          <span className="min-w-0 truncate">
            {task.agent ?? intl.formatMessage({ id: `anetLink.tasks.app.${app}` })}
          </span>
          <span className="ml-auto shrink-0 pl-3">{relative(task.updated, nowSeconds)}</span>
        </span>
        {progress?.step ? (
          <span className="min-w-0 truncate text-ui-sm text-foreground-subtle">
            {progress.step}
            {progress.of > 0
              ? ` · ${intl.formatMessage(
                  { id: "anetLink.tasks.progress" },
                  { n: progress.n, of: progress.of },
                )}`
              : null}
          </span>
        ) : reply ? (
          <span className="min-w-0 truncate text-ui-sm text-foreground-subtle">{reply}</span>
        ) : null}
      </button>
    </li>
  );
}

/** A request that belongs to no listed session or task. */
export function AskRow({
  rowKey,
  ask,
  selected,
  nowSeconds,
  canAllowHighRisk,
  onOpen,
}: {
  rowKey: string;
  ask: ANetInboxAsk;
  selected: boolean;
  nowSeconds: number;
  canAllowHighRisk: boolean;
  onOpen: () => void;
}) {
  const { intl } = useANetOneIntl();
  const relative = useRelativeTime();
  const view = describeAsk(ask, nowSeconds, { canAllowHighRisk });
  return (
    <li className="py-0.5">
      <button
        type="button"
        className={ROW_BUTTON}
        aria-current={selected ? "true" : undefined}
        onClick={onOpen}
        data-testid="anet-tasks-ask"
        data-row-key={rowKey}
        data-computer={ask.inbox === "" ? "this" : ask.inbox}
      >
        <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <span className="min-w-0 flex-1 truncate text-ui-base font-medium text-foreground">
            <ANetVisibleText text={ask.title ?? firstLineOf(ask.text) ?? ask.id} />
          </span>
          <RiskLabel view={view} />
        </span>
        <span className="flex min-w-0 items-center gap-x-1.5 text-ui-sm text-foreground-subtle">
          <span className="min-w-0 truncate">
            {ask.agent ?? ask.inboxName}
            {ask.inbox !== "" && ask.agent !== null
              ? ` · ${intl.formatMessage({ id: "anetLink.approvals.from" }, { inbox: ask.inboxName })}`
              : null}
          </span>
          <span className="ml-auto shrink-0 pl-3">{relative(ask.received, nowSeconds)}</span>
        </span>
      </button>
    </li>
  );
}

/** The computer filter: all computers, this computer, or one other computer. */
export function ComputerFilter({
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
        className="h-8 min-w-0 flex-1 justify-between"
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

/** The detail of a request that belongs to no session or task: the request and its answer form. */
export function AskPane({
  ask,
  nowSeconds,
  inbox,
  remoteControl,
  canAllowHighRisk,
  peer,
}: {
  ask: ANetInboxAsk | null;
  nowSeconds: number;
  inbox: ANetTasksPageInbox;
  remoteControl: boolean;
  canAllowHighRisk: boolean;
  peer: boolean;
}) {
  const { intl } = useANetOneIntl();
  const submit = useANetAnswerSubmit(inbox);
  if (!ask) {
    return (
      <p className="text-ui-base text-foreground-subtle" data-testid="anet-tasks-ask-closed">
        {intl.formatMessage({ id: "anetLink.tasksPage.askClosed" })}
      </p>
    );
  }
  return (
    <section
      className="flex min-h-0 flex-col gap-3 overflow-y-auto"
      data-testid="anet-tasks-ask-detail"
    >
      <h3 className="text-ui-lg font-semibold break-words text-foreground">
        <ANetVisibleText text={ask.title ?? ask.agent ?? ask.inboxName} />
      </h3>
      <ANetAskItem
        ask={ask}
        view={describeAsk(ask, nowSeconds, { canAllowHighRisk, peer })}
        nowSeconds={nowSeconds}
        busy={inbox.answering.has(ask.id)}
        remoteControl={remoteControl}
        onSubmit={(target, input) => void submit(target, input)}
      />
    </section>
  );
}

export type ANetTasksPageInbox = Pick<ANetInboxController, "answer" | "answering">;

export function GroupHeading({ children, count }: { children: ReactNode; count: number }) {
  return (
    <h3 className="flex items-center gap-2 px-2 pt-3 pb-1 text-ui-xs font-medium tracking-[0.09em] text-foreground-subtle uppercase">
      {children}
      <span className="tabular-nums">{count}</span>
    </h3>
  );
}
