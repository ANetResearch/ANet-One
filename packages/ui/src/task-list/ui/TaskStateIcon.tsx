import { CircleCheck, CircleDashed, CircleDot, CircleX, LoaderCircle } from "lucide-react";
import { cn } from "@/components/lib/utils.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import type { TaskState } from "@/task-list/contract.js";

const STATE_MESSAGE: Record<TaskState, string> = {
  "needs-you": "tasks.state.needsYou",
  working: "tasks.state.working",
  done: "tasks.state.done",
  failed: "tasks.state.failed",
};

/**
 * The icon of a task's state (2.3.2), 16 px and neutral: Needs you in the strong neutral, Working
 * rotating (a static dashed circle with reduced motion), Done and Failed in the muted neutral.
 * Red is never a state colour.
 */
export function TaskStateIcon({
  state,
  className,
  label = true,
}: {
  state: TaskState;
  className?: string;
  /** Names the state for assistive technology; off where the row names it already. */
  label?: boolean;
}) {
  const { intl } = useANetOneIntl();
  const name = intl.formatMessage({ id: STATE_MESSAGE[state] });
  const accessible = label
    ? { role: "img" as const, "aria-label": name }
    : { "aria-hidden": true as const };
  const base = cn("size-4 shrink-0", className);
  if (state === "working") {
    return (
      <span
        className="relative inline-flex size-4 shrink-0 items-center justify-center"
        data-task-state={state}
        {...accessible}
      >
        {/* The HTML wrapper rotates, not the SVG: rotating an SVG recomputes its styles on every
            frame, which is costly with many working rows. */}
        <span
          aria-hidden="true"
          className="inline-flex size-full items-center justify-center motion-safe:animate-spin motion-reduce:hidden"
        >
          <LoaderCircle aria-hidden="true" className={cn(base, "text-foreground-subtle")} />
        </span>
        <CircleDashed
          aria-hidden="true"
          className={cn(base, "hidden text-foreground-subtle motion-reduce:block")}
        />
      </span>
    );
  }
  const Icon = state === "needs-you" ? CircleDot : state === "done" ? CircleCheck : CircleX;
  return (
    <Icon
      data-task-state={state}
      className={cn(base, state === "needs-you" ? "text-foreground" : "text-foreground-subtle")}
      {...accessible}
    />
  );
}

/** The state's name for assistive technology only, where the icon itself is hidden. */
export function TaskStateLabel({ state }: { state: TaskState }) {
  const { intl } = useANetOneIntl();
  return (
    <span className="sr-only" data-task-state-label={state}>
      {intl.formatMessage({ id: STATE_MESSAGE[state] })}
    </span>
  );
}

/** The unread mark (4.3, U6): a 6 px dot in the strong neutral, never red. */
export function UnreadDot({ className }: { className?: string }) {
  const { intl } = useANetOneIntl();
  return (
    <span
      data-unread-indicator="true"
      role="img"
      aria-label={intl.formatMessage({ id: "tasks.unreadAria" })}
      className={cn("inline-block size-1.5 shrink-0 rounded-full bg-foreground", className)}
    />
  );
}
