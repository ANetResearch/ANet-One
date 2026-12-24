import { useEffect, useMemo, useState, type MutableRefObject } from "react";
import { requestANetTasksOpen, useANetInboxService } from "@/anet-link/index.js";
import { sendANetRemoteNewTask } from "@/anet-link/sources.js";
import { toast } from "@/components/ui/toast.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import {
  refusalSentence,
  restoreRunOnChoice,
  RUN_ON_DEFAULT_TARGET,
  RunOnChip,
  runOnProjectsPortOf,
  runOnSectionsOf,
  useRunOnChoice,
  useRunOnComputers,
  type RunOnInput,
  type RunOnTarget,
} from "@/task-screen/index.js";

/**
 * The *Other computers* part of Run on in New task (ia-spec 2.7, spec-base 4.1): the project menu
 * of the draft keeps This computer and the remote hosts; this chip adds the owner's other
 * computers, shown only when there is at least one. It states only the computer: "Run on" while
 * the task runs on this computer (the project menu beside it names the project), or
 * "{computer} · {project}" once another computer is chosen. With a computer chosen, the composer's
 * send goes to that computer through ANet Inbox (`sendRef`), and the Tasks destination opens on
 * the new task. The choice is remembered for the next New task.
 *
 * The send is armed only once the computers are loaded and the chip shows the chosen computer,
 * so nothing leaves for another computer without the chip saying so.
 */
export function DraftRunOnOtherComputers({
  sendRef,
  disabled = false,
}: {
  /** Set while another computer is chosen: sends the text there; true when it was sent. */
  sendRef: MutableRefObject<((text: string) => Promise<boolean>) | null>;
  disabled?: boolean;
}) {
  const { intl } = useANetOneIntl();
  const service = useANetInboxService();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [stored, choose] = useRunOnChoice();
  const { computers, loaded } = useRunOnComputers(service, true, open);

  const input = useMemo(
    (): RunOnInput => ({
      thisComputer: [],
      remoteHosts: [],
      connections: false,
      computers,
      query,
    }),
    [computers, query],
  );
  const sections = useMemo(() => runOnSectionsOf(input), [input]);
  // A remembered computer that is no longer listed falls back to this computer.
  const target: RunOnTarget =
    stored.kind === "computer"
      ? loaded
        ? restoreRunOnChoice(stored, { ...input, query: "" })
        : stored
      : RUN_ON_DEFAULT_TARGET;
  const listed = sections.otherComputers !== null && sections.otherComputers.length > 0;
  // The chip is shown (and states the computer) only once the computers are loaded and listed.
  const armed = Boolean(service) && loaded && listed && target.kind === "computer";

  useEffect(() => {
    if (!armed || target.kind !== "computer" || !service) {
      sendRef.current = null;
      return;
    }
    const computer = target;
    sendRef.current = async (text) => {
      const port = computer.project ? runOnProjectsPortOf(service) : null;
      // A refusal of contract 1.3 carries the Inbox's code; today's path brings its own message.
      let outcome:
        | Awaited<ReturnType<typeof sendANetRemoteNewTask>>
        | { readonly kind: "refusedWithCode"; readonly reason: string | null };
      if (port && computer.project) {
        try {
          const reply = await port.startComputerTask({
            computer: computer.aid,
            text,
            project: computer.project.id,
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
          computer: computer.aid,
          thread: "",
          text,
        });
      }
      switch (outcome.kind) {
        case "sent":
          toast(intl.formatMessage({ id: "runOn.sent" }, { computer: computer.name }));
          requestANetTasksOpen({
            computer: computer.aid,
            ...(outcome.id ? { task: outcome.id } : {}),
          });
          return true;
        case "refusedWithCode":
          toast(refusalSentence(intl, "runOn.refused", computer.name, outcome.reason));
          return false;
        case "refused":
          toast(
            intl.formatMessage(
              { id: outcome.messageId },
              { computer: computer.name, reason: outcome.reason ?? "" },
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
  }, [armed, intl, sendRef, service, target]);

  if (!service || !loaded || !listed) {
    // Nothing to offer, unless the search hides every computer while the popover is open.
    if (!(open && computers.some((computer) => !computer.peer))) return null;
  }

  return (
    <RunOnChip
      computersOnly
      sections={{ ...sections, thisComputer: { ...sections.thisComputer, projects: [] } }}
      value={target}
      query={query}
      onQueryChange={setQuery}
      onSelect={(next) => {
        choose(next);
        setOpen(false);
      }}
      open={open}
      onOpenChange={setOpen}
      disabled={disabled}
    />
  );
}
