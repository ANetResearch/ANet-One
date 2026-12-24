import { CircleCheck, CircleDashed, CircleDot, CircleSlash } from "lucide-react";
import type { TaskState } from "@/task-list/contract.js";
import { cn } from "@/components/lib/utils.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import type { TaskPlaceLine } from "@/task-screen/contract.js";

/** Message id of a state's label (section 6.1). */
export function taskStateMessageId(state: TaskState): string {
  switch (state) {
    case "needs-you":
      return "tasks.state.needsYou";
    case "working":
      return "tasks.state.working";
    case "done":
      return "tasks.state.done";
    case "failed":
      return "tasks.state.failed";
  }
}

/**
 * The state icon of the task screen (neutral; red never marks a state). The task list draws its own
 * icon (`TaskStateIcon` of task-list); the integrator uses one for both once both lanes are merged.
 */
export function TaskScreenStateIcon({
  state,
  className,
}: {
  state: TaskState;
  className?: string;
}) {
  const Icon =
    state === "needs-you"
      ? CircleDot
      : state === "working"
        ? CircleDashed
        : state === "failed"
          ? CircleSlash
          : CircleCheck;
  return (
    <Icon
      aria-hidden="true"
      strokeWidth={1.75}
      className={cn(
        "size-3.5 shrink-0",
        state === "needs-you" || state === "working" ? "text-foreground" : "text-foreground-subtle",
        state === "working" && "motion-safe:animate-spin [animation-duration:3s]",
        className,
      )}
      data-task-state={state}
    />
  );
}

/**
 * The place line under the task title (section 2.5.1): "{place} · {project} · {state}". The place is
 * always named, also "This computer"; a task without a project says "No project". A Failed task
 * that a new message resumes adds "Can continue".
 */
export function TaskHeaderPlace({
  line,
  className,
}: {
  line: TaskPlaceLine;
  className?: string;
}) {
  const { intl } = useANetOneIntl();
  const project = line.project ?? intl.formatMessage({ id: "tasks.noProject" });
  const state = intl.formatMessage({ id: taskStateMessageId(line.state) });
  const text = intl.formatMessage(
    { id: "taskScreen.placeLine" },
    { place: line.place, project, state },
  );
  return (
    <p
      className={cn(
        "flex min-w-0 items-center gap-1.5 truncate text-ui-sm text-foreground-subtle",
        className,
      )}
      data-testid="task-header-place"
      data-task-state={line.state}
      title={text}
    >
      <TaskScreenStateIcon state={line.state} />
      <span className="min-w-0 truncate">{text}</span>
      {line.state === "failed" && line.canContinue ? (
        <span className="shrink-0" data-testid="task-header-can-continue">
          {`· ${intl.formatMessage({ id: "tasks.detail.canContinue" })}`}
        </span>
      ) : null}
    </p>
  );
}
