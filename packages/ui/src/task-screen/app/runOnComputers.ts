import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { IANetInboxService } from "@/anet-link/contract.js";
import { useANetSessions } from "@/anet-link/sources.js";
import type { RunOnComputerInput, RunOnProject, RunOnTarget } from "@/task-screen/contract.js";
import {
  parseRunOnChoice,
  RUN_ON_DEFAULT_TARGET,
  serializeRunOnChoice,
} from "@/task-screen/domain/runOn.js";

/**
 * The ports of contract 1.3 that Run on uses on another computer, when the ANet Inbox service
 * offers them: the computer's projects (query `projects`, with the computer's features) and a new
 * task in one of them (`task.op:"new"` with `project`). They are read structurally, so Run on lists
 * the projects as soon as the service has them; without them a computer is listed without projects
 * and a task goes through today's remote-task path (`submitRemoteTask`).
 */
export interface RunOnComputerProjectsPort {
  listComputerProjects(request: { readonly computer: string }): Promise<
    | {
        readonly state: "connected";
        readonly supported: boolean;
        readonly features?: readonly string[];
        readonly projects: readonly {
          readonly id: string;
          readonly name: string;
          readonly opened?: number | null;
        }[];
      }
    | { readonly state: "unavailable" }
  >;
  startComputerTask(request: {
    readonly computer: string;
    readonly text: string;
    readonly project?: string;
    readonly title?: string;
  }): Promise<
    | {
        readonly state: "connected";
        readonly sent: {
          readonly outcome: "sent" | "refused";
          readonly id: string | null;
          readonly reason: string | null;
          readonly detail: string | null;
        };
      }
    | { readonly state: "unavailable" }
  >;
}

/** The service offers the contract 1.3 ports of Run on. */
export function runOnProjectsPortOf(service: unknown): RunOnComputerProjectsPort | null {
  const candidate = service as Partial<RunOnComputerProjectsPort> | null | undefined;
  return typeof candidate?.listComputerProjects === "function" &&
    typeof candidate.startComputerTask === "function"
    ? (candidate as RunOnComputerProjectsPort)
    : null;
}

interface ComputerRow {
  readonly aid: string;
  readonly name: string;
  readonly peer: boolean;
}

/**
 * The owner's other computers for Run on: the computers this Inbox joined (`listComputers`), whether
 * each answers (its sessions are read as on the Tasks page, only while `probeReach`, i.e. while
 * the popover is open) and, with contract 1.3, its features and projects. Nothing is read while
 * `active` is false.
 */
export function useRunOnComputers(
  service: IANetInboxService | null,
  active: boolean,
  /** Whether to ask each computer if it answers (its sessions); defaults to `active`. */
  probeReach: boolean = active,
): { readonly computers: readonly RunOnComputerInput[]; readonly loaded: boolean } {
  const [rows, setRows] = useState<readonly ComputerRow[] | null>(null);
  const [projects, setProjects] = useState<
    ReadonlyMap<string, { features: readonly string[] | null; projects: RunOnProject[] | null }>
  >(() => new Map());
  const generation = useRef(0);

  useEffect(() => {
    if (!service || !active) return;
    const current = ++generation.current;
    let cancelled = false;
    void service
      .listComputers()
      .then(async (reply) => {
        if (cancelled || current !== generation.current) return;
        if (reply.state !== "connected" || !reply.supported) {
          setRows([]);
          return;
        }
        const listed = reply.computers.map((computer) => ({
          aid: computer.aid,
          name: computer.name,
          peer: computer.peer,
        }));
        setRows(listed);
        const port = runOnProjectsPortOf(service);
        if (!port) return;
        type Entry = readonly [
          string,
          { features: readonly string[] | null; projects: RunOnProject[] | null },
        ];
        const entries = await Promise.all(
          listed
            .filter((computer) => !computer.peer)
            .map(async (computer): Promise<Entry> => {
              try {
                const answer = await port.listComputerProjects({ computer: computer.aid });
                if (answer.state !== "connected" || !answer.supported) {
                  return [computer.aid, { features: null, projects: null }];
                }
                return [
                  computer.aid,
                  {
                    features: answer.features ?? ["start"],
                    projects: answer.projects.map((project) => ({
                      id: project.id,
                      name: project.name,
                      usedAt: project.opened ? project.opened * 1000 : null,
                    })),
                  },
                ];
              } catch {
                return [computer.aid, { features: null, projects: null }];
              }
            }),
        );
        if (!cancelled && current === generation.current) setProjects(new Map(entries));
      })
      .catch(() => {
        if (!cancelled) setRows([]);
      });
    return () => {
      cancelled = true;
    };
  }, [active, service]);

  const refs = useMemo(() => rows ?? [], [rows]);
  const sessions = useANetSessions(
    service ?? (NO_SERVICE as IANetInboxService),
    Boolean(service) && active && probeReach && refs.length > 0,
    refs,
  );
  const computers = useMemo(
    (): RunOnComputerInput[] =>
      refs.map((computer) => {
        const reach = sessions.sources.get(computer.aid)?.reach ?? null;
        const extra = projects.get(computer.aid);
        return {
          aid: computer.aid,
          name: computer.name,
          peer: computer.peer,
          reachable: reach === null ? null : reach.failing === null,
          features: extra?.features ?? null,
          projects: extra?.projects ?? null,
        };
      }),
    [projects, refs, sessions.sources],
  );
  return { computers, loaded: rows !== null };
}

/** A stand-in while there is no service; the sessions hook is inactive then and calls nothing. */
const NO_SERVICE = {};

export const RUN_ON_STORAGE_KEY = "anet-one-run-on";

function readStoredChoice(): RunOnTarget | null {
  try {
    return parseRunOnChoice(globalThis.localStorage?.getItem(RUN_ON_STORAGE_KEY) ?? null);
  } catch {
    return null;
  }
}

/** The last Run on choice of this window's computer, remembered across New task (principle 4). */
export function useRunOnChoice(): readonly [RunOnTarget, (target: RunOnTarget) => void] {
  const [target, setTarget] = useState<RunOnTarget>(
    () => readStoredChoice() ?? RUN_ON_DEFAULT_TARGET,
  );
  const choose = useCallback((next: RunOnTarget) => {
    setTarget(next);
    try {
      globalThis.localStorage?.setItem(RUN_ON_STORAGE_KEY, serializeRunOnChoice(next));
    } catch {
      // Storage may be unavailable (private windows); the choice then lasts for this window.
    }
  }, []);
  return [target, choose];
}
