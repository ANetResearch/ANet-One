import { mkdir } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import type { WireOneProjects } from "./oneWire.js";
import { tokenOf } from "./transcriptMapping.js";

/**
 * The projects a device may start work in (decision D8): the projects opened in ANet One within
 * the last 30 days, and the folder ANet Tasks. Pure mapping plus the folder's creation; the link
 * (oneLink.ts) publishes the list and resolves a work item's project.
 */

/** contract.ProjectDays */
export const PROJECT_DAYS = 30;
/** contract MaxProjects */
export const MAX_PROJECTS = 200;
/** The key of the folder ANet Tasks in the published list. */
export const TASKS_PROJECT_ID = "anet-tasks";
/** The folder's name on disk, under the Documents folder; the Chinese name is for display only. */
export const TASKS_FOLDER_NAME = "ANet Tasks";
const TASKS_DISPLAY_NAME = { en: "ANet Tasks", zh: "ANet 任务" } as const;
const MAX_NAME_BYTES = 64;

/** A project of this computer as the link sees it. */
export interface ANetOneLocalProject {
  readonly id: string;
  readonly name: string;
  /** When it was last opened or worked in, milliseconds. */
  readonly openedAt: number;
  /** Its primary folder. */
  readonly rootPath: string | null;
}

/** The published list and the way back from a published key to the project. */
export interface ANetOnePublishedProjects {
  readonly body: WireOneProjects;
  /** Published key → project id (the folder ANet Tasks is not in it). */
  readonly projectOf: ReadonlyMap<string, string>;
}

export function tasksFolderNameOf(locale: "en" | "zh"): string {
  return TASKS_DISPLAY_NAME[locale];
}

/** The folder ANet Tasks: `<Documents>/ANet Tasks`. */
export function tasksFolderPath(documentsDir: string = join(homedir(), "Documents")): string {
  return join(documentsDir, TASKS_FOLDER_NAME);
}

/** Creates the folder ANet Tasks when it does not exist (owner only) and returns its path. */
export async function ensureTasksFolder(documentsDir?: string): Promise<string> {
  const path = tasksFolderPath(documentsDir);
  await mkdir(path, { recursive: true, mode: 0o700 });
  return path;
}

function nameOf(value: string): string {
  const name = value.replace(/\s+/g, " ").trim();
  const bytes = Buffer.from(name, "utf8");
  if (bytes.length <= MAX_NAME_BYTES) return name;
  let end = MAX_NAME_BYTES;
  while (end > 0 && (bytes[end]! & 0xc0) === 0x80) end -= 1;
  return bytes.subarray(0, end).toString("utf8").trim();
}

/**
 * The list for `POST /v1/one/projects`: ANet Tasks first, then the projects opened within
 * PROJECT_DAYS, most recent first, at most MAX_PROJECTS in all. A project whose primary folder is
 * the folder ANet Tasks is the folder itself. Paths are never published.
 */
export function publishedProjectsOf(
  projects: readonly ANetOneLocalProject[],
  options: {
    readonly nowMs: number;
    readonly locale: "en" | "zh";
    readonly tasksPath: string;
  },
): ANetOnePublishedProjects {
  const cutoff = options.nowMs - PROJECT_DAYS * 24 * 60 * 60 * 1000;
  const projectOf = new Map<string, string>();
  const list: { id: string; name: string; opened?: number; tasks?: boolean }[] = [
    {
      id: TASKS_PROJECT_ID,
      name: tasksFolderNameOf(options.locale),
      tasks: true,
    },
  ];
  const recent = projects
    .filter((project) => project.openedAt >= cutoff && project.rootPath !== options.tasksPath)
    .sort((a, b) => b.openedAt - a.openedAt);
  for (const project of recent) {
    if (list.length >= MAX_PROJECTS) break;
    const name = nameOf(project.name);
    if (!name) continue;
    const id = tokenOf(project.id, 64, "p");
    if (id === TASKS_PROJECT_ID || projectOf.has(id)) continue;
    projectOf.set(id, project.id);
    list.push({ id, name, opened: Math.floor(project.openedAt / 1000) });
  }
  return { body: { projects: list }, projectOf };
}
