import { useEffect, useMemo, useRef, type MutableRefObject, type ReactNode } from "react";
import { Folder, Monitor } from "lucide-react";
import { requestANetTasksOpen, useANetInboxService } from "@/anet-link/index.js";
import { sendANetRemoteNewTask } from "@/anet-link/sources.js";
import {
  DropdownMenuCheckboxItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu.js";
import { toast } from "@/components/ui/toast.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import {
  chooseRunOn,
  computerOffersProjects,
  publishArmedRunOn,
  refusalSentence,
  restoreRunOnChoice,
  RUN_ON_DEFAULT_TARGET,
  runOnChipLabel,
  runOnProjectsPortOf,
  runOnSectionsOf,
  useArmedRunOn,
  useRunOnChoice,
  useRunOnComputers,
  type RunOnComputerInput,
  type RunOnInput,
  type RunOnTarget,
} from "@/task-screen/index.js";

/*
 * Run on in New task (ia-spec 2.7, spec-base 4.1). The draft's project menu lists This computer,
 * the remote hosts (with Connections) and, through DraftRunOnMenuSection, the owner's other
 * computers. The menu's trigger reads "{computer} · {project}" once another computer is chosen.
 * DraftRunOnOtherComputers arms the composer's send for that computer: the text goes there through
 * ANet Inbox, and the Tasks destination opens on the new task. The choice is remembered for the
 * next New task.
 *
 * The send is armed only once the computers are loaded and the chosen computer can still be
 * chosen; only then does the menu name it, so nothing leaves for another computer without the
 * menu saying so.
 */

/** A task's text for another computer: at most 4,000 characters after trimming. */
const RUN_ON_TEXT_MAX_CHARACTERS = 4000;

function inputOf(computers: readonly RunOnComputerInput[], query: string): RunOnInput {
  return { thisComputer: [], remoteHosts: [], connections: false, computers, query };
}

/** A start id for startComputerTask: a repeat with it reads the outcome instead of a new task. */
function newStartId(): string {
  const random = globalThis.crypto?.randomUUID?.().replaceAll("-", "") ?? "";
  const tail = random || `${Date.now().toString(16)}${Math.random().toString(16).slice(2)}`;
  return `d-${tail.slice(0, 20)}`;
}

/**
 * Arms the composer's send for another computer (renders nothing). The choice is made in the
 * project menu (DraftRunOnMenuSection).
 */
export function DraftRunOnOtherComputers({
  sendRef,
}: {
  /** Set while another computer is chosen: sends the text there; true when it was sent. */
  sendRef: MutableRefObject<((text: string) => Promise<boolean>) | null>;
}) {
  const { intl } = useANetOneIntl();
  const service = useANetInboxService();
  const [stored] = useRunOnChoice();
  const { computers, loaded } = useRunOnComputers(service, stored.kind === "computer", false);
  // One id per start: Send again with the same text and place, after a time-out or a broken
  // connection, reads the first outcome instead of starting a second task.
  const lastStart = useRef<{ readonly key: string; readonly id: string } | null>(null);

  const input = useMemo(() => inputOf(computers, ""), [computers]);
  // While the computers or their projects are still read, a remembered computer is neither armed
  // nor given up: the menu names it and the send waits (it neither runs here nor takes a path
  // chosen from a missing answer). Once settled, a computer that is no longer listed falls back to
  // this computer.
  const pending = Boolean(service) && stored.kind === "computer" && !loaded;
  const target: RunOnTarget =
    stored.kind === "computer" && loaded
      ? restoreRunOnChoice(stored, input)
      : RUN_ON_DEFAULT_TARGET;
  const chosen = target.kind === "computer" ? target : null;
  const computer = chosen ? (computers.find((entry) => entry.aid === chosen.aid) ?? null) : null;
  const armed = Boolean(service) && chosen !== null && computer !== null;
  const armedTarget = armed ? chosen : null;
  const shownTarget = pending ? stored : armedTarget;

  useEffect(() => {
    publishArmedRunOn(shownTarget);
  }, [shownTarget]);
  useEffect(() => () => publishArmedRunOn(null), []);

  const offersProjects = computer ? computerOffersProjects(computer) : false;
  const pendingName = pending && stored.kind === "computer" ? stored.name : null;
  useEffect(() => {
    if (pendingName !== null) {
      sendRef.current = async () => {
        toast(intl.formatMessage({ id: "runOn.loading" }, { computer: pendingName }));
        return false;
      };
      return () => {
        sendRef.current = null;
      };
    }
    if (!armedTarget || armedTarget.kind !== "computer" || !service) {
      sendRef.current = null;
      return;
    }
    const destination = armedTarget;
    sendRef.current = async (text) => {
      // The text limit is this computer's: nothing is sent, and the other computer is not blamed.
      if ([...text.trim()].length > RUN_ON_TEXT_MAX_CHARACTERS) {
        toast(intl.formatMessage({ id: "runOn.textTooLong" }));
        return false;
      }
      // Contract 1.3 (feature start and query projects): the task starts in the chosen project, or
      // in the folder ANet Tasks for No project. Otherwise today's remote-task path takes it.
      const port = offersProjects ? runOnProjectsPortOf(service) : null;
      let outcome:
        | Awaited<ReturnType<typeof sendANetRemoteNewTask>>
        | { readonly kind: "refusedWithCode"; readonly reason: string | null };
      if (port) {
        const key = JSON.stringify([destination.aid, destination.project?.id ?? null, text]);
        if (lastStart.current?.key !== key) lastStart.current = { key, id: newStartId() };
        try {
          const reply = await port.startComputerTask({
            id: lastStart.current.id,
            computer: destination.aid,
            text,
            ...(destination.project ? { project: destination.project.id } : {}),
          });
          outcome =
            reply.state !== "connected"
              ? { kind: "offline" }
              : reply.sent.outcome === "refused"
                ? { kind: "refusedWithCode", reason: reply.sent.reason }
                : { kind: "sent", id: reply.sent.id };
        } catch {
          outcome = { kind: "failed" };
        }
      } else {
        outcome = await sendANetRemoteNewTask(service, {
          computer: destination.aid,
          thread: "",
          text,
        });
      }
      // A start that reached an answer is settled: the next task gets an id of its own.
      if (outcome.kind === "sent" || outcome.kind === "refusedWithCode") lastStart.current = null;
      switch (outcome.kind) {
        case "sent":
          toast(intl.formatMessage({ id: "runOn.sent" }, { computer: destination.name }));
          requestANetTasksOpen({
            computer: destination.aid,
            ...(outcome.id ? { task: outcome.id } : {}),
          });
          return true;
        case "refusedWithCode":
          toast(refusalSentence(intl, "runOn.refused", destination.name, outcome.reason));
          return false;
        case "refused":
          toast(
            intl.formatMessage(
              { id: outcome.messageId },
              { computer: destination.name, reason: outcome.reason ?? "" },
            ),
          );
          return false;
        default:
          toast(intl.formatMessage({ id: "runOn.sendFailed" }));
          return false;
      }
    };
    return () => {
      sendRef.current = null;
    };
  }, [armedTarget, intl, offersProjects, pendingName, sendRef, service]);

  return null;
}

/**
 * The section Other computers of the draft's project menu (ia-spec 2.7): each of the owner's
 * computers; with contract 1.3 a submenu lists its projects (and No project, the folder ANet
 * Tasks); a computer that does not respond is listed but cannot be chosen. Mounted only while the
 * menu is open, so the computers are read, and asked whether they answer, only then.
 */
export function DraftRunOnMenuSection({ query }: { query: string }) {
  const { intl } = useANetOneIntl();
  const service = useANetInboxService();
  const [stored, choose] = useRunOnChoice();
  const { computers, listed } = useRunOnComputers(service, Boolean(service), true);
  const sections = useMemo(() => runOnSectionsOf(inputOf(computers, query)), [computers, query]);
  const entries = sections.otherComputers;
  if (!service || !listed || entries === null || entries.length === 0) return null;
  const chosenAid = stored.kind === "computer" ? stored.aid : null;
  const chosenProject = stored.kind === "computer" ? (stored.project?.id ?? null) : null;
  const notResponding = (
    <span className="ml-auto pl-2 text-ui-xs text-foreground-subtlest">
      {intl.formatMessage({ id: "runOn.notResponding" })}
    </span>
  );
  return (
    <div role="group" aria-label={intl.formatMessage({ id: "runOn.otherComputers" })}>
      <DropdownMenuSeparator />
      <DropdownMenuLabel className="text-ui-sm">
        {intl.formatMessage({ id: "runOn.otherComputers" })}
      </DropdownMenuLabel>
      {entries.map((entry) =>
        entry.projects === null || !entry.selectable ? (
          <DropdownMenuCheckboxItem
            key={entry.aid}
            data-run-on-computer={entry.aid}
            checked={chosenAid === entry.aid}
            disabled={!entry.selectable}
            onSelect={() =>
              choose({ kind: "computer", aid: entry.aid, name: entry.name, project: null })
            }
          >
            <Monitor className="size-4 text-foreground-subtle" />
            <span className="min-w-0 flex-1 truncate">{entry.name}</span>
            {entry.notResponding ? notResponding : null}
          </DropdownMenuCheckboxItem>
        ) : (
          <DropdownMenuSub key={entry.aid}>
            <DropdownMenuSubTrigger data-run-on-computer={entry.aid}>
              <Monitor className="size-4 text-foreground-subtle" />
              <span className="min-w-0 flex-1 truncate">{entry.name}</span>
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="max-h-72 w-64 overflow-y-auto">
              <DropdownMenuCheckboxItem
                checked={chosenAid === entry.aid && chosenProject === null}
                onSelect={() =>
                  choose({ kind: "computer", aid: entry.aid, name: entry.name, project: null })
                }
              >
                <span className="min-w-0 flex-1 truncate">
                  {intl.formatMessage({ id: "runOn.noProject" })}
                </span>
              </DropdownMenuCheckboxItem>
              {entry.projects.map((project) => (
                <DropdownMenuCheckboxItem
                  key={project.id}
                  data-run-on-project={project.id}
                  checked={chosenAid === entry.aid && chosenProject === project.id}
                  onSelect={() =>
                    choose({
                      kind: "computer",
                      aid: entry.aid,
                      name: entry.name,
                      project: { id: project.id, name: project.name },
                    })
                  }
                >
                  <Folder className="size-4 text-foreground-subtle" />
                  <span className="min-w-0 flex-1 truncate">{project.name}</span>
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        ),
      )}
    </div>
  );
}

/**
 * What the shell gives the draft's project menu for Run on: the section Other computers, the
 * trigger label while another computer is armed, and the return to this computer when one of its
 * projects (or a remote host's) is chosen.
 */
export function useDraftRunOnMenu(): {
  readonly label: string | null;
  readonly renderOtherComputers: (query: string) => ReactNode;
  readonly chooseThisComputer: () => void;
} {
  const { intl } = useANetOneIntl();
  const armed = useArmedRunOn();
  const label = armed && armed.kind === "computer" ? runOnChipLabel(armed, intl) : null;
  return useMemo(
    () => ({
      label,
      renderOtherComputers: (query: string) => <DraftRunOnMenuSection query={query} />,
      chooseThisComputer: () => chooseRunOn(RUN_ON_DEFAULT_TARGET),
    }),
    [label],
  );
}
