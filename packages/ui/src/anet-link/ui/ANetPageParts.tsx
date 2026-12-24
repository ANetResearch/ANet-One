import { ChevronRight, type LucideIcon } from "lucide-react";
import { useMemo, type ReactNode } from "react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible.js";
import { Spinner } from "@/components/ui/spinner.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { anetPageSectionElementId, type ANetPageSectionId } from "@/anet-link/domain/sections.js";
import { ANetCommandBlock } from "@/anet-link/ui/ANetAddComputerDialog.js";

/**
 * Parts of the ANet page (ia-spec 2.8.1): a section with its heading and action, a row that opens
 * the detail panel, and the Command line disclosure. Monochrome; state words are muted text.
 */

export function ANetPageSection({
  section,
  title,
  action,
  children,
}: {
  section: ANetPageSectionId;
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  const headingId = `${anetPageSectionElementId(section)}-title`;
  return (
    <section
      id={anetPageSectionElementId(section)}
      aria-labelledby={headingId}
      className="flex min-w-0 scroll-mt-4 flex-col gap-2"
      data-testid={`anet-page-section-${section}`}
    >
      <div className="flex min-h-8 min-w-0 items-center justify-between gap-3">
        <h3 id={headingId} className="text-ui-base font-medium text-foreground">
          {title}
        </h3>
        {action}
      </div>
      {children}
    </section>
  );
}

/** A list of rows inside a bordered surface. */
export function ANetRowList({ children, testId }: { children: ReactNode; testId: string }) {
  return (
    <ul
      className="flex flex-col divide-y divide-border overflow-hidden rounded-lg border border-border"
      data-testid={testId}
    >
      {children}
    </ul>
  );
}

/** One row: icon, title, a muted line and a trailing state; the whole row opens the panel. */
export function ANetRow({
  icon: Icon,
  title,
  line,
  trailing,
  selected,
  onOpen,
  testId,
  data,
}: {
  icon?: LucideIcon;
  title: string;
  line?: ReactNode;
  trailing?: ReactNode;
  selected: boolean;
  onOpen: () => void;
  testId: string;
  data?: Readonly<Record<`data-${string}`, string>>;
}) {
  return (
    <li>
      <button
        type="button"
        className="flex w-full min-w-0 items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-surface-hover focus-visible:bg-surface-hover focus-visible:outline-none aria-[current=true]:bg-surface-hover"
        aria-current={selected ? "true" : undefined}
        onClick={onOpen}
        data-testid={testId}
        {...data}
      >
        {Icon ? (
          <Icon className="size-4 shrink-0 text-foreground-subtle" aria-hidden="true" />
        ) : null}
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-ui-base text-foreground">{title}</span>
          {line ? <span className="truncate text-ui-sm text-foreground-subtle">{line}</span> : null}
        </span>
        {trailing ? (
          <span className="hidden shrink-0 text-ui-sm text-foreground-subtle sm:inline">
            {trailing}
          </span>
        ) : null}
        <ChevronRight className="size-4 shrink-0 text-foreground-subtle" aria-hidden="true" />
      </button>
    </li>
  );
}

/** A muted line in place of rows: empty, loading or unavailable. */
export function ANetMutedLine({
  children,
  loading = false,
  testId,
}: {
  children: ReactNode;
  loading?: boolean;
  testId?: string;
}) {
  return (
    <p
      className="flex items-center gap-2 rounded-lg border border-dashed border-border px-3 py-2.5 text-ui-sm text-foreground-subtle"
      data-testid={testId}
    >
      {loading ? <Spinner className="size-3.5" /> : null}
      {children}
    </p>
  );
}

/** Command lines are behind this disclosure everywhere on the ANet page (ia-spec 2.8.1). */
export function ANetCommandLine({
  commands,
  testId,
}: {
  commands: readonly string[];
  testId: string;
}) {
  const { intl } = useANetOneIntl();
  return (
    <Collapsible className="flex min-w-0 flex-col gap-2">
      <CollapsibleTrigger
        className="group flex w-fit items-center gap-1.5 text-left text-ui-sm text-foreground-subtle hover:text-foreground"
        data-testid={`${testId}-toggle`}
      >
        <ChevronRight
          className="size-3.5 shrink-0 transition-transform group-data-[state=open]:rotate-90"
          aria-hidden="true"
        />
        {intl.formatMessage({ id: "anetPage.commandLine" })}
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ANetCommandBlock commands={commands} testId={testId} />
      </CollapsibleContent>
    </Collapsible>
  );
}

/**
 * A moment in the copy of the page: the time today ("09:12"), otherwise the date ("Dec 2"), in
 * the interface's language.
 */
export function useANetMoment(): (seconds: number) => string {
  const { locale } = useANetOneIntl();
  return useMemo(() => {
    const time = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" });
    const date = new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" });
    return (seconds: number) => {
      const at = new Date(seconds * 1000);
      return at.toDateString() === new Date().toDateString() ? time.format(at) : date.format(at);
    };
  }, [locale]);
}

/** A date in the copy of the page ("Dec 31"). */
export function useANetDate(): (seconds: number) => string {
  const { locale } = useANetOneIntl();
  return useMemo(() => {
    const date = new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" });
    return (seconds: number) => date.format(new Date(seconds * 1000));
  }, [locale]);
}
