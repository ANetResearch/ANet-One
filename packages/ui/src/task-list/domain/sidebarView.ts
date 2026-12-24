import type { TaskState } from "@/task-list/contract.js";

/**
 * The sidebar's task list (2.3), as pure functions: the view choices, the groups of the State
 * view, the computer filter and the detail of a row's place line.
 */

/** The ways the list is grouped; stored as the sidebar's view preference. */
export type TaskListView = "state" | "projects" | "grouped";

/** How the Project view orders its sections. */
export type ProjectSort = "order" | "activity";

/** "all", "this" (this computer), or the agent id of another computer. */
export type ComputerFilter = string;
export const ALL_COMPUTERS: ComputerFilter = "all";
export const THIS_COMPUTER: ComputerFilter = "this";

/** Done and Failed tasks of the last seven days are Recent; older ones are Earlier. */
export const RECENT_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
/** "Show earlier tasks" adds this many older tasks. */
export const EARLIER_PAGE_SIZE = 50;

/** What the grouping needs of one row of the list (a task of this or another computer). */
export interface TaskListEntry {
  /** Unique within the list. */
  readonly key: string;
  /** "this" or the agent id of the computer the task runs on. */
  readonly computer: string;
  readonly state: TaskState;
  readonly pinned: boolean;
  /** The last activity, in milliseconds. */
  readonly updatedAt: number;
}

export interface StateGroups<T extends TaskListEntry> {
  /** Needs you and Working, newest activity first; never truncated. */
  readonly working: readonly T[];
  /** Done and Failed of the last seven days, newest first. */
  readonly recent: readonly T[];
  /** The older tasks shown so far ("Show earlier tasks"). */
  readonly earlier: readonly T[];
  /** Older tasks not shown yet. */
  readonly earlierHidden: number;
}

/** Pinned rows first, then the newest activity; the key keeps the order stable. */
export function compareEntries(a: TaskListEntry, b: TaskListEntry): number {
  if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
  return b.updatedAt - a.updatedAt || a.key.localeCompare(b.key);
}

/**
 * The groups of the State view. `earlierShown` is how many older tasks the owner asked for (0 at
 * first, then multiples of EARLIER_PAGE_SIZE).
 */
export function stateGroupsOf<T extends TaskListEntry>(
  entries: readonly T[],
  nowMs: number,
  earlierShown: number,
): StateGroups<T> {
  const working: T[] = [];
  const recent: T[] = [];
  const older: T[] = [];
  for (const entry of entries) {
    if (entry.state === "needs-you" || entry.state === "working") working.push(entry);
    else if (nowMs - entry.updatedAt <= RECENT_WINDOW_MS) recent.push(entry);
    else older.push(entry);
  }
  working.sort(compareEntries);
  recent.sort(compareEntries);
  older.sort(compareEntries);
  const shown = Math.max(0, Math.min(older.length, earlierShown));
  return {
    working,
    recent,
    earlier: older.slice(0, shown),
    earlierHidden: older.length - shown,
  };
}

/** The rows of the chosen computer; "all" keeps every row. */
export function filterByComputer<T extends Pick<TaskListEntry, "computer">>(
  entries: readonly T[],
  filter: ComputerFilter,
): T[] {
  if (filter === ALL_COMPUTERS) return [...entries];
  return entries.filter((entry) => entry.computer === filter);
}

/**
 * The computer filter is offered only with two or more computers (this one included). A stored
 * filter that names a computer no longer listed reads as all computers.
 */
export function computerFilterOf(input: {
  readonly filter: ComputerFilter;
  /** The agent ids of the owner's other computers. */
  readonly others: readonly string[];
}): { readonly offered: boolean; readonly filter: ComputerFilter } {
  const offered = input.others.length >= 1;
  if (!offered) return { offered, filter: ALL_COMPUTERS };
  const known =
    input.filter === ALL_COMPUTERS ||
    input.filter === THIS_COMPUTER ||
    input.others.includes(input.filter);
  return { offered, filter: known ? input.filter : ALL_COMPUTERS };
}

/** The views offered: State and Project always, Task group only while a task group exists. */
export function viewChoicesOf(hasTaskGroups: boolean): TaskListView[] {
  return hasTaskGroups ? ["state", "projects", "grouped"] : ["state", "projects"];
}

/**
 * The view shown: the stored one, except the Task group view once it is known that no task group
 * exists (5.1).
 */
export function effectiveViewOf(
  view: TaskListView,
  groups: { readonly known: boolean; readonly any: boolean },
): TaskListView {
  return view === "grouped" && groups.known && !groups.any ? "state" : view;
}

/** The one detail of a row's place line, in order of precedence (2.3.2). */
export type RowDetail =
  | { readonly kind: "requests"; readonly n: number }
  | { readonly kind: "subtasksWorking"; readonly n: number }
  | { readonly kind: "step"; readonly i: number; readonly n: number }
  | { readonly kind: "canContinue" }
  | null;

export function rowDetailOf(input: {
  readonly state: TaskState;
  readonly openRequests: number;
  readonly canContinue: boolean;
  readonly subtasksWorking?: number | null;
  readonly step?: { readonly i: number; readonly n: number } | null;
}): RowDetail {
  if (input.state === "needs-you" && input.openRequests > 0) {
    return { kind: "requests", n: input.openRequests };
  }
  if ((input.subtasksWorking ?? 0) > 0) {
    return { kind: "subtasksWorking", n: input.subtasksWorking! };
  }
  if (input.step && input.step.n > 0 && input.state === "working") {
    return { kind: "step", i: input.step.i, n: input.step.n };
  }
  if (input.state === "failed" && input.canContinue) return { kind: "canContinue" };
  return null;
}

/**
 * The place line "{place} · {project} · detail": the place only when the owner has two or more
 * computers; the project, or "No project".
 */
export function placeLineOf(parts: {
  readonly place: string | null;
  readonly project: string;
  readonly detail: string | null;
}): string {
  return [parts.place, parts.project, parts.detail]
    .filter((part): part is string => Boolean(part))
    .join(" · ");
}

/** A step written "3/5 text" (the Inbox's step), as its numbers. */
export function stepOfText(text: string | null | undefined): { i: number; n: number } | null {
  const match = /^\s*(\d+)\s*\/\s*(\d+)/.exec(text ?? "");
  if (!match) return null;
  const i = Number(match[1]);
  const n = Number(match[2]);
  return n > 0 && i >= 0 && i <= n ? { i, n } : null;
}

/** A section of the Project view for tasks of other computers: one project, or no project. */
export interface ProjectSection<T> {
  /** The project's name; null for the section "No project". */
  readonly project: string | null;
  readonly entries: readonly T[];
}

/**
 * The Project view's sections for rows that carry a project name (2.3.1): one section per project,
 * by name, then "No project" last. Within a section, Needs you and Working rows come first, then the
 * others by activity (newest first).
 */
export function projectSectionsOf<
  T extends Pick<TaskListEntry, "key" | "state" | "updatedAt"> & {
    readonly project: string | null;
  },
>(entries: readonly T[]): ProjectSection<T>[] {
  const byProject = new Map<string | null, T[]>();
  for (const entry of entries) {
    const project = entry.project?.trim() || null;
    const list = byProject.get(project) ?? [];
    list.push(entry);
    byProject.set(project, list);
  }
  const active = (entry: T) => entry.state === "needs-you" || entry.state === "working";
  const order = (a: T, b: T) =>
    Number(active(b)) - Number(active(a)) ||
    b.updatedAt - a.updatedAt ||
    a.key.localeCompare(b.key);
  return [...byProject.entries()]
    .sort(([a], [b]) => (a === null ? 1 : b === null ? -1 : a.localeCompare(b)))
    .map(([project, list]) => ({ project, entries: [...list].sort(order) }));
}
