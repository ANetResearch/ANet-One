import { FileDiff, ListChecks, Network } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button.js";
import { cn } from "@/components/lib/utils.js";
import { useANetOneIntl, type IntlInstance } from "@/i18n/IntlProvider.js";
import type { TaskPill } from "@/task-screen/contract.js";

/** The label of one pill (section 6.5). */
export function taskPillLabel(pill: TaskPill, intl: IntlInstance): string {
  switch (pill.kind) {
    case "subtasks":
      return intl.formatMessage(
        { id: "taskScreen.pill.subtasks" },
        { working: pill.working, done: pill.done },
      );
    case "steps":
      return intl.formatMessage(
        { id: "taskScreen.pill.steps" },
        { i: pill.current, n: pill.total },
      );
    case "changed":
      return intl.formatMessage({ id: "taskScreen.pill.changed" }, { n: pill.files });
  }
}

const PILL_ICONS = { subtasks: Network, steps: ListChecks, changed: FileDiff } as const;

/**
 * The pill row above the composer (T4): Subtasks, Steps and Changed files, in this order, each only
 * when it has content. Each pill opens its panel. Once a pill has appeared, the row keeps its height
 * when the pills go, so the conversation above never moves.
 */
export function PillRow({
  pills,
  onOpen,
  className,
}: {
  pills: readonly TaskPill[];
  /** Opens the panel of a pill; a pill without a handler is shown as text. */
  onOpen?: (kind: TaskPill["kind"]) => void;
  className?: string;
}) {
  const { intl } = useANetOneIntl();
  const [reserved, setReserved] = useState(pills.length > 0);
  useEffect(() => {
    if (pills.length > 0) setReserved(true);
  }, [pills.length]);
  if (!reserved && pills.length === 0) return null;
  return (
    <div
      className={cn("flex min-h-7 min-w-0 flex-wrap items-center gap-1.5", className)}
      data-testid="task-pill-row"
      data-reserved={reserved ? "true" : "false"}
    >
      {pills.map((pill) => {
        const Icon = PILL_ICONS[pill.kind];
        const label = taskPillLabel(pill, intl);
        const content = (
          <>
            <Icon className="size-3.5 text-foreground-subtle" aria-hidden="true" />
            <span className="truncate tabular-nums">{label}</span>
          </>
        );
        return onOpen ? (
          <Button
            key={pill.kind}
            type="button"
            variant="outline"
            size="sm"
            className="h-7 min-w-0 gap-1.5 rounded-full px-2.5 text-ui-sm font-normal"
            onClick={() => onOpen(pill.kind)}
            data-testid="task-pill"
            data-pill={pill.kind}
          >
            {content}
          </Button>
        ) : (
          <span
            key={pill.kind}
            className="inline-flex h-7 min-w-0 items-center gap-1.5 rounded-full border border-border px-2.5 text-ui-sm text-foreground"
            data-testid="task-pill"
            data-pill={pill.kind}
          >
            {content}
          </span>
        );
      })}
    </div>
  );
}
