import { createContext, useContext } from "react";
import type { NeedsYouSnapshot } from "@/task-list/contract.js";
import type { NeedsYouRow } from "@/task-list/domain/merge.js";
import type { LocalTaskRow } from "@/task-list/app/localTaskFacts.js";

/** One local task as the Needs you count reads it, with the name of its project. */
export interface NeedsYouLocalSource {
  readonly task: LocalTaskRow & { readonly hostId?: string };
  /** The project's name; null for a task without a project. */
  readonly project: string | null;
}

/** The Needs you count and its rows (2.4), the same in the sidebar, the view, the Dock and the tray. */
export interface NeedsYouState extends NeedsYouSnapshot {
  readonly rows: readonly NeedsYouRow[];
  /** The local tasks with open requests, by task key (localTaskKeyOf). */
  readonly localByKey: ReadonlyMap<string, NeedsYouLocalSource>;
}

export const EMPTY_NEEDS_YOU: NeedsYouState = {
  count: 0,
  localCount: 0,
  inboxCount: 0,
  rows: [],
  localByKey: new Map(),
};

export const NeedsYouContext = createContext<NeedsYouState>(EMPTY_NEEDS_YOU);

/** The Needs you count and rows of the window; all zero without the provider. */
export function useNeedsYou(): NeedsYouState {
  return useContext(NeedsYouContext);
}

/** The badge text of a count: the number, capped at "99+"; null at 0 (no badge). */
export function needsYouBadgeText(count: number): string | null {
  if (!Number.isFinite(count) || count <= 0) return null;
  return count > 99 ? "99+" : String(Math.floor(count));
}
