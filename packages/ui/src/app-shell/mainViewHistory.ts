import { useCallback, useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import type { WorkspaceMainView } from "@/app-shell/types.js";

/**
 * The back history of the main views (2.1): every main view enters it, and Back returns to the
 * previous view. Within the task screen (view chat) Back keeps following the task history.
 *
 * The history is observed rather than written by the callers: a change of the main view made by
 * Back pops the view it returned to; any other change pushes the view it left. Selecting another
 * task on the task screen (not as part of a change of view) starts the task history over, so Back
 * from there follows the tasks again. The window holds one history; the keyboard (App) and the
 * window's Back button (the Shell) read and observe the same one.
 *
 * A change the Shell makes on its own, without the owner (leaving a view that cannot be shown), is a
 * redirect: the view left was never really entered, so it is not recorded, and a redirect to the
 * view before it returns there as Back would.
 */

/** At most this many views are kept. */
export const MAIN_VIEW_HISTORY_LIMIT = 20;
/**
 * A task selected this soon after the view changed belongs to that change (a row of Needs you or
 * of the list opens its task); a later selection is a step of the task history.
 */
export const MAIN_VIEW_TASK_SETTLE_MS = 1_500;

export function nextMainViewHistory(
  history: readonly WorkspaceMainView[],
  from: WorkspaceMainView,
  to: WorkspaceMainView,
  via: boolean | "back" | "redirect" = false,
): WorkspaceMainView[] {
  if (from === to) return [...history];
  if (via === true || via === "back" || via === "redirect") {
    return history.at(-1) === to ? history.slice(0, -1) : [...history];
  }
  return [...history, from].slice(-MAIN_VIEW_HISTORY_LIMIT);
}

/** Where Back goes: the previous view, the task history, or nowhere. */
export function mainViewBackOf(input: {
  readonly view: WorkspaceMainView;
  readonly history: readonly WorkspaceMainView[];
  readonly canTaskBack: boolean;
}): { readonly kind: "view"; readonly view: WorkspaceMainView } | { readonly kind: "task" } | null {
  const previous = input.history.at(-1);
  if (previous !== undefined) return { kind: "view", view: previous };
  if (input.view !== "chat") return { kind: "view", view: "chat" };
  return input.canTaskBack ? { kind: "task" } : null;
}

/** The history of one window; observing the same change twice records it once. */
export class MainViewHistoryStore {
  private history: readonly WorkspaceMainView[] = [];
  private lastView: WorkspaceMainView | null = null;
  private lastTask: string | null = null;
  private changedAt = 0;
  private pending: { readonly view: WorkspaceMainView; readonly via: "back" | "redirect" } | null =
    null;
  private readonly listeners = new Set<() => void>();

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  readonly snapshot = (): readonly WorkspaceMainView[] => this.history;

  observe(view: WorkspaceMainView, task: string | null, now: number): void {
    const from = this.lastView;
    const fromTask = this.lastTask;
    this.lastView = view;
    this.lastTask = task;
    if (from === null) return;
    if (from !== view) {
      const via = this.pending?.view === view ? this.pending.via : false;
      this.pending = null;
      this.changedAt = now;
      this.set(nextMainViewHistory(this.history, from, view, via));
      return;
    }
    if (view === "chat" && fromTask !== task && now - this.changedAt > MAIN_VIEW_TASK_SETTLE_MS) {
      this.set([]);
    }
  }

  /** Marks the next change to `view` as a step back. */
  markBack(view: WorkspaceMainView): void {
    this.pending = { view, via: "back" };
  }

  /** Marks the next change to `view` as a redirect: the view being left is not recorded. */
  markRedirect(view: WorkspaceMainView): void {
    this.pending = { view, via: "redirect" };
  }

  private set(next: readonly WorkspaceMainView[]): void {
    const same =
      next.length === this.history.length &&
      next.every((view, index) => view === this.history[index]);
    if (same) return;
    this.history = next;
    for (const listener of this.listeners) listener();
  }
}

const windowHistory = new MainViewHistoryStore();

export function useMainViewBack({
  view,
  activeTaskId,
  canTaskBack,
  onTaskBack,
  onViewChange,
  store = windowHistory,
}: {
  view: WorkspaceMainView;
  activeTaskId: string | null | undefined;
  canTaskBack: boolean;
  onTaskBack(): void;
  onViewChange(view: WorkspaceMainView): void;
  store?: MainViewHistoryStore;
}): { back(): void; redirect(view: WorkspaceMainView): void; canBack: boolean } {
  const history = useSyncExternalStore(store.subscribe, store.snapshot, store.snapshot);
  useEffect(() => {
    store.observe(view, activeTaskId ?? null, Date.now());
  }, [store, view, activeTaskId]);
  const target = mainViewBackOf({ view, history, canTaskBack });
  // back and redirect keep one identity across renders: they are passed to memoised sidebar parts,
  // so they read the current target and callbacks from a ref at call time.
  const latest = useRef({ target, onTaskBack, onViewChange });
  useLayoutEffect(() => {
    latest.current = { target, onTaskBack, onViewChange };
  });
  const back = useCallback(() => {
    const current = latest.current;
    if (!current.target) return;
    if (current.target.kind === "task") {
      current.onTaskBack();
      return;
    }
    store.markBack(current.target.view);
    current.onViewChange(current.target.view);
  }, [store]);
  const redirect = useCallback(
    (next: WorkspaceMainView) => {
      store.markRedirect(next);
      latest.current.onViewChange(next);
    },
    [store],
  );
  return { back, redirect, canBack: target !== null };
}
