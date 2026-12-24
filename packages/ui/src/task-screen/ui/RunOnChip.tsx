import {
  Check,
  ChevronDown,
  ChevronRight,
  FolderOpen,
  FolderX,
  Monitor,
  Search,
  Server,
} from "lucide-react";
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button.js";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover.js";
import { cn } from "@/components/lib/utils.js";
import { useANetOneIntl, type IntlInstance } from "@/i18n/IntlProvider.js";
import type { RunOnProject, RunOnSections, RunOnTarget } from "@/task-screen/contract.js";
import { runOnChipParts, sameRunOnTarget } from "@/task-screen/domain/runOn.js";

/** The chip text "{place} · {project}" with This computer and No project spelled out. */
export function runOnChipLabel(target: RunOnTarget, intl: IntlInstance): string {
  const parts = runOnChipParts(target);
  return intl.formatMessage(
    { id: "runOn.chip" },
    {
      place: parts.place ?? intl.formatMessage({ id: "runOn.thisComputer" }),
      project: parts.project ?? intl.formatMessage({ id: "runOn.noProject" }),
    },
  );
}

function SectionHeading({ id, children }: { id: string; children: ReactNode }) {
  return (
    <div id={id} className="px-2 pt-2 pb-1 text-ui-xs font-medium text-foreground-subtle">
      {children}
    </div>
  );
}

/**
 * The option that the arrow keys, Home and End move the focus to, among the enabled options; -1
 * (ArrowUp from the first option) returns to the search field; null leaves the key alone.
 */
export function nextRunOnOptionIndex(key: string, index: number, count: number): number | null {
  if (count === 0) return null;
  switch (key) {
    case "ArrowDown":
      return index < 0 ? 0 : Math.min(count - 1, index + 1);
    case "ArrowUp":
      return index <= 0 ? -1 : index - 1;
    case "Home":
      return 0;
    case "End":
      return count - 1;
    default:
      return null;
  }
}

function Row({
  selected,
  disabled = false,
  indent = false,
  icon,
  label,
  detail,
  trailing,
  onSelect,
  testId,
}: {
  selected: boolean;
  disabled?: boolean;
  indent?: boolean;
  icon?: ReactNode;
  label: string;
  detail?: string;
  trailing?: ReactNode;
  onSelect: () => void;
  testId: string;
}) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={selected}
      aria-disabled={disabled || undefined}
      disabled={disabled}
      tabIndex={-1}
      className={cn(
        "flex w-full min-w-0 items-center gap-2 rounded-md px-2 py-1.5 text-left text-ui-base text-foreground",
        "hover:bg-hover focus-visible:bg-hover focus-visible:outline-none",
        "disabled:cursor-not-allowed disabled:text-foreground-subtle disabled:hover:bg-transparent",
        indent && "pl-7",
      )}
      onClick={onSelect}
      data-testid={testId}
    >
      {icon}
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {detail ? <span className="shrink-0 text-ui-sm text-foreground-subtle">{detail}</span> : null}
      {selected ? <Check className="size-3.5 shrink-0" aria-hidden="true" /> : null}
      {trailing}
    </button>
  );
}

/**
 * Run on (section 2.7): the chip of New task, "{place} · {project}", and its searchable popover with
 * This computer (recent projects, No project, Choose a folder…), Remote hosts (with Connections) and
 * Other computers (a computer that does not respond cannot be chosen; with contract 1.3 a computer
 * lists its projects).
 */
export function RunOnChip({
  sections,
  value,
  query,
  onQueryChange,
  onSelect,
  onChooseFolder,
  open: controlledOpen,
  onOpenChange,
  disabled = false,
  computersOnly = false,
}: {
  sections: RunOnSections;
  value: RunOnTarget;
  query: string;
  onQueryChange: (query: string) => void;
  onSelect: (target: RunOnTarget) => void;
  onChooseFolder?: () => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  /**
   * Only the choice of computer: This computer is one row and the project is left to the draft's
   * project menu; the chip reads "Run on" until another computer is chosen.
   */
  computersOnly?: boolean;
}) {
  const { intl } = useANetOneIntl();
  const searchRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const idBase = useId();
  const headingIds = {
    thisComputer: `${idBase}-this`,
    remoteHosts: `${idBase}-remote`,
    otherComputers: `${idBase}-computers`,
  };
  const [ownOpen, setOwnOpen] = useState(false);
  const open = controlledOpen ?? ownOpen;
  const setOpen = (next: boolean) => {
    setOwnOpen(next);
    onOpenChange?.(next);
    if (!next) onQueryChange("");
  };
  const [expanded, setExpanded] = useState<string | null>(
    value.kind === "computer" ? value.aid : null,
  );
  const choose = (target: RunOnTarget) => {
    onSelect(target);
    setOpen(false);
  };
  const thisProject = (project: RunOnProject | null): RunOnTarget => ({ kind: "this", project });
  const label =
    computersOnly && value.kind !== "computer"
      ? intl.formatMessage({ id: "runOn.label" })
      : runOnChipLabel(value, intl);
  // Roving focus: the search field, then the options with the arrow keys, Home and End.
  const onListKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const inSearch = event.target === searchRef.current;
    if (inSearch && event.key !== "ArrowDown") return;
    const options = Array.from(
      listRef.current?.querySelectorAll<HTMLButtonElement>('[role="option"]:not([disabled])') ?? [],
    );
    const index = inSearch ? -1 : options.indexOf(event.target as HTMLButtonElement);
    const next = nextRunOnOptionIndex(event.key, index, options.length);
    if (next === null) return;
    event.preventDefault();
    if (next < 0) searchRef.current?.focus();
    else options[next]?.focus();
  };
  const searching = query.trim().length > 0;
  const nothing =
    searching &&
    sections.thisComputer.projects.length === 0 &&
    (sections.remoteHosts?.length ?? 0) === 0 &&
    (sections.otherComputers?.length ?? 0) === 0;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={disabled}
          className="h-7 min-w-0 max-w-[18rem] gap-1.5 rounded-full px-2.5 text-ui-sm font-normal"
          aria-label={
            computersOnly && value.kind !== "computer"
              ? label
              : `${intl.formatMessage({ id: "runOn.label" })}: ${label}`
          }
          data-testid="run-on-chip"
          data-run-on={value.kind}
        >
          {value.kind === "remote-host" ? (
            <Server className="size-3.5 shrink-0 text-foreground-subtle" aria-hidden="true" />
          ) : (
            <Monitor className="size-3.5 shrink-0 text-foreground-subtle" aria-hidden="true" />
          )}
          <span className="min-w-0 truncate">{label}</span>
          <ChevronDown className="size-3.5 shrink-0 text-foreground-subtle" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="start"
        className="flex w-72 max-w-[calc(100vw-2rem)] flex-col p-0 [app-region:no-drag]"
        data-testid="run-on-popover"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          searchRef.current?.focus();
        }}
        onKeyDown={onListKeyDown}
      >
        <div className="flex items-center gap-2 border-b border-border px-2.5 py-2">
          <Search className="size-4 shrink-0 text-foreground-subtlest" aria-hidden="true" />
          <input
            ref={searchRef}
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder={intl.formatMessage({ id: "runOn.search" })}
            aria-label={intl.formatMessage({ id: "runOn.search" })}
            className="w-full bg-transparent text-ui-base text-foreground outline-hidden placeholder:text-foreground-subtlest"
            data-testid="run-on-search"
          />
        </div>
        <div
          ref={listRef}
          className="max-h-80 overflow-y-auto p-1"
          role="listbox"
          aria-label={intl.formatMessage({ id: "runOn.label" })}
        >
          <div
            role="group"
            aria-labelledby={headingIds.thisComputer}
            data-testid="run-on-this-computer"
          >
            <SectionHeading id={headingIds.thisComputer}>
              {intl.formatMessage({ id: "runOn.thisComputer" })}
            </SectionHeading>
            {computersOnly && !searching ? (
              <Row
                indent
                selected={value.kind === "this"}
                icon={<Monitor className="size-3.5 text-foreground-subtle" aria-hidden="true" />}
                label={intl.formatMessage({ id: "runOn.thisComputer" })}
                onSelect={() => choose(thisProject(null))}
                testId="run-on-this-computer-row"
              />
            ) : null}
            {sections.thisComputer.projects.map((project) => (
              <Row
                key={project.id}
                indent
                selected={sameRunOnTarget(value, thisProject(project))}
                label={project.name}
                onSelect={() => choose(thisProject(project))}
                testId="run-on-project"
              />
            ))}
            {!searching && !computersOnly ? (
              <>
                <Row
                  indent
                  selected={sameRunOnTarget(value, thisProject(null))}
                  icon={<FolderX className="size-3.5 text-foreground-subtle" aria-hidden="true" />}
                  label={intl.formatMessage({ id: "runOn.noProject" })}
                  onSelect={() => choose(thisProject(null))}
                  testId="run-on-no-project"
                />
                {onChooseFolder ? (
                  <Row
                    indent
                    selected={false}
                    icon={
                      <FolderOpen className="size-3.5 text-foreground-subtle" aria-hidden="true" />
                    }
                    label={intl.formatMessage({ id: "runOn.chooseFolder" })}
                    onSelect={() => {
                      setOpen(false);
                      onChooseFolder();
                    }}
                    testId="run-on-choose-folder"
                  />
                ) : null}
              </>
            ) : null}
          </div>
          {sections.remoteHosts && sections.remoteHosts.length > 0 ? (
            <div
              role="group"
              aria-labelledby={headingIds.remoteHosts}
              data-testid="run-on-remote-hosts"
            >
              <SectionHeading id={headingIds.remoteHosts}>
                {intl.formatMessage({ id: "runOn.remoteHosts" })}
              </SectionHeading>
              {sections.remoteHosts.map((host) => (
                <Row
                  key={host.id}
                  indent
                  selected={sameRunOnTarget(value, { kind: "remote-host", host })}
                  label={host.name}
                  onSelect={() => choose({ kind: "remote-host", host })}
                  testId="run-on-remote-host"
                />
              ))}
            </div>
          ) : null}
          {sections.otherComputers && sections.otherComputers.length > 0 ? (
            <div
              role="group"
              aria-labelledby={headingIds.otherComputers}
              data-testid="run-on-other-computers"
            >
              <SectionHeading id={headingIds.otherComputers}>
                {intl.formatMessage({ id: "runOn.otherComputers" })}
              </SectionHeading>
              {sections.otherComputers.map((computer) => {
                const withProjects = computer.projects !== null;
                const isExpanded = withProjects && (expanded === computer.aid || searching);
                const computerTarget: RunOnTarget = {
                  kind: "computer",
                  aid: computer.aid,
                  name: computer.name,
                  project: null,
                };
                return (
                  <div key={computer.aid} data-computer={computer.aid}>
                    <Row
                      indent
                      disabled={!computer.selectable}
                      selected={!withProjects && sameRunOnTarget(value, computerTarget)}
                      label={computer.name}
                      {...(computer.notResponding
                        ? { detail: intl.formatMessage({ id: "runOn.notResponding" }) }
                        : {})}
                      trailing={
                        withProjects && computer.selectable ? (
                          <ChevronRight
                            className={cn(
                              "size-3.5 shrink-0 text-foreground-subtle transition-transform",
                              isExpanded && "rotate-90",
                            )}
                            aria-hidden="true"
                          />
                        ) : null
                      }
                      onSelect={() => {
                        if (withProjects) setExpanded(isExpanded ? null : computer.aid);
                        else choose(computerTarget);
                      }}
                      testId="run-on-computer"
                    />
                    {isExpanded && computer.selectable
                      ? (computer.projects ?? []).map((project) => {
                          const target: RunOnTarget = { ...computerTarget, project };
                          return (
                            <Row
                              key={project.id}
                              indent
                              selected={sameRunOnTarget(value, target)}
                              label={project.name}
                              onSelect={() => choose(target)}
                              testId="run-on-computer-project"
                            />
                          );
                        })
                      : null}
                  </div>
                );
              })}
            </div>
          ) : null}
          {nothing ? (
            <p className="px-2 py-2 text-ui-sm text-foreground-subtle">
              {intl.formatMessage({ id: "runOn.empty" })}
            </p>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  );
}
