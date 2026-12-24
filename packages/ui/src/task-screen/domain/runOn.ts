import type {
  RunOnComputerEntry,
  RunOnComputerInput,
  RunOnInput,
  RunOnProject,
  RunOnSections,
  RunOnTarget,
} from "@/task-screen/contract.js";

/** This computer lists its ten most recently used projects. */
export const RUN_ON_RECENT_PROJECTS = 10;

/** The Inbox features a computer needs before its projects are offered (contract 1.3). */
export const RUN_ON_PROJECTS_FEATURE = "start";

export const RUN_ON_DEFAULT_TARGET: RunOnTarget = { kind: "this", project: null };

function matches(query: string, ...texts: readonly string[]): boolean {
  if (!query) return true;
  return texts.some((text) => text.toLowerCase().includes(query));
}

function recentFirst(projects: readonly RunOnProject[]): RunOnProject[] {
  return projects
    .map((project, index) => ({ project, index }))
    .sort((a, b) => {
      const left = a.project.usedAt ?? null;
      const right = b.project.usedAt ?? null;
      if (left !== null && right !== null && left !== right) return right - left;
      if (left !== null && right === null) return -1;
      if (left === null && right !== null) return 1;
      return a.index - b.index;
    })
    .map((entry) => entry.project);
}

/**
 * A computer offers its projects only when it declares feature `start` and its projects were read
 * (query `projects`, contract 1.3). Otherwise it is listed without projects and a task goes through
 * today's remote-task path.
 */
export function computerOffersProjects(computer: RunOnComputerInput): boolean {
  return (
    computer.features !== null &&
    computer.features.includes(RUN_ON_PROJECTS_FEATURE) &&
    computer.projects !== null
  );
}

function computerEntryOf(computer: RunOnComputerInput, query: string): RunOnComputerEntry | null {
  const notResponding = computer.reachable === false;
  const projects = computerOffersProjects(computer)
    ? recentFirst(computer.projects ?? []).filter((project) =>
        matches(query, project.name, computer.name),
      )
    : null;
  const nameMatches = matches(query, computer.name);
  if (!nameMatches && (projects === null || projects.length === 0)) return null;
  return {
    aid: computer.aid,
    name: computer.name,
    selectable: !notResponding,
    notResponding,
    projects,
  };
}

/**
 * The sections of the Run on popover (section 2.7), filtered by the search text:
 *
 * - This computer: the ten most recently used projects, No project and Choose a folder….
 * - Remote hosts: only with Connections on and at least one remote host.
 * - Other computers: the owner's computers (never another person's); a computer that does not
 *   respond is listed but not selectable; its projects appear only with contract 1.3.
 */
export function runOnSectionsOf(input: RunOnInput): RunOnSections {
  const query = input.query.trim().toLowerCase();
  const thisComputer = recentFirst(input.thisComputer)
    .slice(0, RUN_ON_RECENT_PROJECTS)
    .filter((project) => matches(query, project.name));
  const remoteHosts =
    input.connections && input.remoteHosts.length > 0
      ? input.remoteHosts.filter((host) => matches(query, host.name))
      : null;
  const own = input.computers.filter((computer) => !computer.peer);
  const otherComputers =
    own.length > 0
      ? own.flatMap((computer) => {
          const entry = computerEntryOf(computer, query);
          return entry ? [entry] : [];
        })
      : null;
  return {
    thisComputer: { projects: thisComputer, noProject: true, chooseFolder: true },
    remoteHosts,
    otherComputers,
  };
}

/** The target can be chosen in these sections (a computer that stopped responding cannot). */
export function isRunOnTargetAvailable(target: RunOnTarget, input: RunOnInput): boolean {
  switch (target.kind) {
    case "this":
      return (
        target.project === null ||
        input.thisComputer.some((project) => project.id === target.project!.id)
      );
    case "remote-host":
      return input.connections && input.remoteHosts.some((host) => host.id === target.host.id);
    case "computer": {
      const computer = input.computers.find(
        (candidate) => candidate.aid === target.aid && !candidate.peer,
      );
      if (!computer || computer.reachable === false) return false;
      if (target.project === null) return true;
      return (
        computerOffersProjects(computer) &&
        (computer.projects ?? []).some((project) => project.id === target.project!.id)
      );
    }
  }
}

// ── The last choice (spec-base principle 4) ──

interface StoredRunOn {
  readonly v: 1;
  readonly target: RunOnTarget;
}

export function serializeRunOnChoice(target: RunOnTarget): string {
  const stored: StoredRunOn = { v: 1, target };
  return JSON.stringify(stored);
}

function projectOf(value: unknown): RunOnProject | null | undefined {
  if (value === null) return null;
  if (!value || typeof value !== "object") return undefined;
  const { id, name } = value as Record<string, unknown>;
  return typeof id === "string" && id && typeof name === "string" ? { id, name } : undefined;
}

/** The stored choice, or null when it is absent or unreadable. */
export function parseRunOnChoice(raw: string | null | undefined): RunOnTarget | null {
  if (!raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object" || (parsed as { v?: unknown }).v !== 1) return null;
  const target = (parsed as { target?: unknown }).target;
  if (!target || typeof target !== "object") return null;
  const record = target as Record<string, unknown>;
  switch (record.kind) {
    case "this": {
      const project = projectOf(record.project);
      return project === undefined ? null : { kind: "this", project };
    }
    case "remote-host": {
      const host = projectOf(record.host);
      return host ? { kind: "remote-host", host } : null;
    }
    case "computer": {
      const project = projectOf(record.project);
      if (typeof record.aid !== "string" || !record.aid || typeof record.name !== "string") {
        return null;
      }
      return project === undefined
        ? null
        : { kind: "computer", aid: record.aid, name: record.name, project };
    }
    default:
      return null;
  }
}

/**
 * The choice New task starts with: the last one while it can still be chosen, else This computer
 * with no project. Until the lists are read (`input` null) the last choice stands.
 */
export function restoreRunOnChoice(
  stored: RunOnTarget | null,
  input: RunOnInput | null,
): RunOnTarget {
  if (!stored) return RUN_ON_DEFAULT_TARGET;
  if (input === null) return stored;
  return isRunOnTargetAvailable(stored, input) ? stored : RUN_ON_DEFAULT_TARGET;
}

/** The two halves of the chip "{place} · {project}"; null names mean This computer / No project. */
export function runOnChipParts(target: RunOnTarget): {
  readonly place: string | null;
  readonly project: string | null;
} {
  switch (target.kind) {
    case "this":
      return { place: null, project: target.project?.name ?? null };
    case "remote-host":
      return { place: target.host.name, project: null };
    case "computer":
      return { place: target.name, project: target.project?.name ?? null };
  }
}

/** Two targets name the same place and project. */
export function sameRunOnTarget(a: RunOnTarget, b: RunOnTarget): boolean {
  if (a.kind !== b.kind) return false;
  switch (a.kind) {
    case "this":
      return (a.project?.id ?? null) === ((b as typeof a).project?.id ?? null);
    case "remote-host":
      return a.host.id === (b as typeof a).host.id;
    case "computer":
      return (
        a.aid === (b as typeof a).aid &&
        (a.project?.id ?? null) === ((b as typeof a).project?.id ?? null)
      );
  }
}
