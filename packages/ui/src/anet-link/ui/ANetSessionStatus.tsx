import {
  CirclePause,
  CircleStop,
  CloudOff,
  Hand,
  LoaderCircle,
  type LucideIcon,
} from "lucide-react";
import { useMemo } from "react";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import type { ANetSessionStatus } from "@/anet-link/domain/sessions.js";

const STATUS_ICON: Record<ANetSessionStatus, LucideIcon> = {
  working: LoaderCircle,
  waiting: Hand,
  idle: CirclePause,
  ended: CircleStop,
  unreachable: CloudOff,
};

/** A clock time: "14:02" today, otherwise with the date, following the interface language. */
export function useClockTime(): (seconds: number, nowSeconds: number) => string {
  const { locale } = useANetOneIntl();
  return useMemo(() => {
    const time = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" });
    const dated = new Intl.DateTimeFormat(locale, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
    return (seconds: number, nowSeconds: number) => {
      const at = new Date(seconds * 1000);
      const now = new Date(nowSeconds * 1000);
      return at.toDateString() === now.toDateString() ? time.format(at) : dated.format(at);
    };
  }, [locale]);
}

/**
 * A session's status in the owner's vocabulary (Working, Waiting for you, Idle, Ended, or the
 * computer not reachable since the last successful read): shape and text, never colour alone.
 */
export function ANetSessionStatusLabel({
  status,
  computer,
  since,
  nowSeconds,
}: {
  status: ANetSessionStatus;
  /** The computer's name, for the unreachable status. */
  computer: string;
  /** Unix seconds of the last successful read of that computer; null when never. */
  since: number | null;
  nowSeconds: number;
}) {
  const { intl } = useANetOneIntl();
  const clock = useClockTime();
  const Icon = STATUS_ICON[status];
  const text =
    status === "unreachable"
      ? since === null
        ? intl.formatMessage({ id: "anetLink.sessions.status.unreachableNever" }, { computer })
        : intl.formatMessage(
            { id: "anetLink.sessions.status.unreachable" },
            { computer, time: clock(since, nowSeconds) },
          )
      : intl.formatMessage({ id: `anetLink.sessions.status.${status}` });
  return (
    <span
      className="inline-flex min-w-0 shrink-0 items-center gap-1 text-ui-sm text-foreground-subtle"
      data-session-status={status}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      <span className="truncate">{text}</span>
    </span>
  );
}
