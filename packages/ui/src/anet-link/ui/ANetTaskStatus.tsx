import {
  CircleCheck,
  CircleDashed,
  CircleSlash,
  CircleX,
  Clock,
  Hand,
  LoaderCircle,
  type LucideIcon,
} from "lucide-react";
import { useMemo } from "react";
import type { ANetInboxTask } from "@/anet-link/contract.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { taskStatusOf, type ANetTaskStatus } from "@/anet-link/domain/tasks.js";

const STATUS_ICON: Record<ANetTaskStatus, LucideIcon> = {
  queued: Clock,
  running: LoaderCircle,
  waiting: Hand,
  done: CircleCheck,
  failed: CircleX,
  cancelled: CircleSlash,
};

/** A task's status: shape and text, never colour alone. */
export function ANetTaskStatusLabel({ task }: { task: Pick<ANetInboxTask, "state" | "waiting"> }) {
  const { intl } = useANetOneIntl();
  const status = taskStatusOf(task);
  const Icon = STATUS_ICON[status] ?? CircleDashed;
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1 text-ui-sm text-foreground-subtle"
      data-status={status}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {intl.formatMessage({ id: `anetLink.tasks.status.${status}` })}
    </span>
  );
}

/** "3 minutes ago", following the interface language. */
export function useRelativeTime(): (seconds: number, nowSeconds: number) => string {
  const { locale } = useANetOneIntl();
  return useMemo(() => {
    const format = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
    return (seconds: number, nowSeconds: number) => {
      const elapsed = Math.max(0, nowSeconds - seconds);
      if (elapsed < 60) return format.format(-elapsed, "second");
      if (elapsed < 3600) return format.format(-Math.floor(elapsed / 60), "minute");
      if (elapsed < 86_400) return format.format(-Math.floor(elapsed / 3600), "hour");
      return format.format(-Math.floor(elapsed / 86_400), "day");
    };
  }, [locale]);
}
