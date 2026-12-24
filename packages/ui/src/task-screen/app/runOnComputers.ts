import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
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
          /** The folder ANet Tasks, where work without a project runs (offered as No project). */
          readonly tasks?: boolean;
        }[];
      }
    | RunOnOffline
  >;
  startComputerTask(request: {
    /** The caller's id for this start: a repeat with it starts nothing new (1–23 characters). */
    readonly id?: string;
    readonly computer: string;
    readonly text: string;
    /** Absent for the folder ANet Tasks (No project). */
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
    | RunOnOffline
  >;
}

/** The Inbox of this computer is absent, too old or not answering (ANetInboxOffline). */
type RunOnOffline = { readonly state: "not-installed" | "unsupported" | "unavailable" };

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

type ComputerProjects = {
  readonly features: readonly string[] | null;
  readonly projects: RunOnProject[] | null;
};

/** A computer's projects answer is reused for this long by every Run on of the window. */
const PROJECTS_FRESH_MS = 60_000;
/** The projects answers of the window, by computer (the menu and the draft share them). */
const projectsCache = new Map<string, { readonly value: ComputerProjects; readonly at: number }>();

function freshProjects(aid: string, now: number): ComputerProjects | null {
  const cached = projectsCache.get(aid);
  return cached && now - cached.at <= PROJECTS_FRESH_MS ? cached.value : null;
}

/** Forgets the cached projects answers (tests). */
export function resetRunOnProjectsCache(): void {
  projectsCache.clear();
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
): {
  readonly computers: readonly RunOnComputerInput[];
  /** The computers are listed (their projects may still be read). */
  readonly listed: boolean;
  /**
   * The computers are listed and every projects answer has settled: only then does a computer's
   * `features` say which path a task takes there.
   */
  readonly loaded: boolean;
} {
  const [rows, setRows] = useState<readonly ComputerRow[] | null>(null);
  const [projects, setProjects] = useState<ReadonlyMap<string, ComputerProjects>>(() => new Map());
  const [projectsSettled, setProjectsSettled] = useState(false);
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
          setProjectsSettled(true);
          return;
        }
        const listed = reply.computers.map((computer) => ({
          aid: computer.aid,
          name: computer.name,
          peer: computer.peer,
        }));
        const port = runOnProjectsPortOf(service);
        const own = listed.filter((computer) => !computer.peer);
        const now = Date.now();
        const cached = own.map((computer) => [computer.aid, freshProjects(computer.aid, now)]);
        if (!port || cached.every(([, value]) => value !== null)) {
          // Without the 1.3 ports nothing more is read; with fresh answers they are reused.
          setProjects(
            new Map(
              cached.filter((entry): entry is [string, ComputerProjects] => entry[1] !== null),
            ),
          );
          setRows(listed);
          setProjectsSettled(true);
          return;
        }
        setProjectsSettled(false);
        setRows(listed);
        // The third part says whether the answer is kept for the window (not after a failure).
        type Entry = readonly [string, ComputerProjects, boolean];
        const entries = await Promise.all(
          own.map(async (computer): Promise<Entry> => {
            try {
              const answer = await port.listComputerProjects({ computer: computer.aid });
              if (answer.state !== "connected") {
                return [computer.aid, { features: null, projects: null }, false];
              }
              if (!answer.supported)
                return [computer.aid, { features: null, projects: null }, true];
              return [
                computer.aid,
                {
                  features: answer.features ?? ["start"],
                  // The folder ANet Tasks is the computer's No project.
                  projects: answer.projects
                    .filter((project) => !project.tasks)
                    .map((project) => ({
                      id: project.id,
                      name: project.name,
                      usedAt: project.opened ? project.opened * 1000 : null,
                    })),
                },
                true,
              ];
            } catch {
              return [computer.aid, { features: null, projects: null }, false];
            }
          }),
        );
        const at = Date.now();
        for (const [aid, value, keep] of entries) {
          if (keep) projectsCache.set(aid, { value, at });
        }
        if (!cancelled && current === generation.current) {
          setProjects(new Map(entries.map(([aid, value]) => [aid, value])));
          setProjectsSettled(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRows([]);
          setProjectsSettled(true);
        }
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
  return { computers, listed: rows !== null, loaded: rows !== null && projectsSettled };
}

/** A stand-in while there is no service; the sessions hook is inactive then and calls nothing. */
const NO_SERVICE = {};

export const RUN_ON_STORAGE_KEY = "anet-one-run-on";

const choiceListeners = new Set<() => void>();
/** The choice when storage refused it (private windows): it then lasts for this window. */
let memoryChoice: RunOnTarget | null = null;
let lastRaw: string | null | undefined;
let lastParsed: RunOnTarget = RUN_ON_DEFAULT_TARGET;

// Every part of the window reads the stored choice; the parsed value is kept per stored text, so
// consecutive reads return the same object.
function readChoice(): RunOnTarget {
  if (memoryChoice) return memoryChoice;
  let raw: string | null;
  try {
    raw = globalThis.localStorage?.getItem(RUN_ON_STORAGE_KEY) ?? null;
  } catch {
    return RUN_ON_DEFAULT_TARGET;
  }
  if (raw !== lastRaw) {
    lastRaw = raw;
    lastParsed = parseRunOnChoice(raw) ?? RUN_ON_DEFAULT_TARGET;
  }
  return lastParsed;
}

function subscribeChoice(listener: () => void): () => void {
  choiceListeners.add(listener);
  return () => {
    choiceListeners.delete(listener);
  };
}

/**
 * Sets the Run on choice of this window: the project menu of New task and the composer's send read
 * the same choice, which is remembered for the next New task.
 */
export function chooseRunOn(next: RunOnTarget): void {
  try {
    globalThis.localStorage?.setItem(RUN_ON_STORAGE_KEY, serializeRunOnChoice(next));
    memoryChoice = null;
  } catch {
    memoryChoice = next;
  }
  for (const listener of choiceListeners) listener();
}

/** The last Run on choice of this window's computer, remembered across New task (principle 4). */
export function useRunOnChoice(): readonly [RunOnTarget, (target: RunOnTarget) => void] {
  const target = useSyncExternalStore(subscribeChoice, readChoice, readChoice);
  return [target, chooseRunOn];
}

// The computer the composer's send is armed for, so the project menu names it (ia-spec 2.7). Only
// DraftRunOnOtherComputers sets it, once the computers are loaded and the choice still stands.
const armedListeners = new Set<() => void>();
let armedTarget: RunOnTarget | null = null;

export function publishArmedRunOn(target: RunOnTarget | null): void {
  if (armedTarget === target) return;
  armedTarget = target;
  for (const listener of armedListeners) listener();
}

function subscribeArmed(listener: () => void): () => void {
  armedListeners.add(listener);
  return () => {
    armedListeners.delete(listener);
  };
}

function readArmed(): RunOnTarget | null {
  return armedTarget;
}

/** Another computer the send of New task is armed for, or null for this computer. */
export function useArmedRunOn(): RunOnTarget | null {
  return useSyncExternalStore(subscribeArmed, readArmed, readArmed);
}
