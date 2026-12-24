import { useEffect, useRef, useSyncExternalStore } from "react";

/**
 * What the open task screen of a local task knows live (its snapshot), shared with the header of
 * the same window, which has no snapshot of its own: the state facts and whether files changed.
 * The task screen publishes; the header reads. Nothing is stored beyond the window's memory.
 */
export interface TaskLiveFacts {
  readonly phase: string | null;
  readonly pendingInteractions: number;
  readonly queuedOrSubtaskWorking: boolean;
  readonly pauseReason: string | null;
  /** Files the task changed (the pill and the header's Changes button). */
  readonly changedFiles: number;
}

const facts = new Map<string, TaskLiveFacts>();
const factListeners = new Set<() => void>();

function emitFacts(): void {
  for (const listener of factListeners) listener();
}

function sameFacts(a: TaskLiveFacts | undefined, b: TaskLiveFacts): boolean {
  return (
    a !== undefined &&
    a.phase === b.phase &&
    a.pendingInteractions === b.pendingInteractions &&
    a.queuedOrSubtaskWorking === b.queuedOrSubtaskWorking &&
    a.pauseReason === b.pauseReason &&
    a.changedFiles === b.changedFiles
  );
}

export function publishTaskLiveFacts(sessionId: string, next: TaskLiveFacts): void {
  if (sameFacts(facts.get(sessionId), next)) return;
  facts.set(sessionId, next);
  emitFacts();
}

export function clearTaskLiveFacts(sessionId: string): void {
  if (facts.delete(sessionId)) emitFacts();
}

export function getTaskLiveFacts(sessionId: string): TaskLiveFacts | null {
  return facts.get(sessionId) ?? null;
}

function subscribeFacts(listener: () => void): () => void {
  factListeners.add(listener);
  return () => factListeners.delete(listener);
}

/** The live facts of a task shown in this window, or null when no task screen publishes them. */
export function useTaskLiveFacts(sessionId: string | null | undefined): TaskLiveFacts | null {
  return useSyncExternalStore(
    subscribeFacts,
    () => (sessionId ? (facts.get(sessionId) ?? null) : null),
    () => null,
  );
}

/** Publishes the facts while the task screen is mounted. */
export function usePublishTaskLiveFacts(
  sessionId: string | null | undefined,
  next: TaskLiveFacts | null,
): void {
  const key = next
    ? `${next.phase}|${next.pendingInteractions}|${next.queuedOrSubtaskWorking}|${next.pauseReason}|${next.changedFiles}`
    : "";
  const latest = useRef(next);
  latest.current = next;
  useEffect(() => {
    if (!sessionId || !latest.current) return;
    publishTaskLiveFacts(sessionId, latest.current);
  }, [sessionId, key]);
  useEffect(() => {
    if (!sessionId) return;
    return () => clearTaskLiveFacts(sessionId);
  }, [sessionId]);
}

// ── Stop from the task menu ──

const stopListeners = new Map<string, Set<() => void>>();

/** Asks the task screen of `sessionId` to stop its working turn (task menu item *Stop*). */
export function requestTaskStop(sessionId: string): boolean {
  const listeners = stopListeners.get(sessionId);
  if (!listeners || listeners.size === 0) return false;
  for (const listener of listeners) listener();
  return true;
}

/** A task screen of this window answers Stop for `sessionId` (its task is open). */
export function canRequestTaskStop(sessionId: string): boolean {
  return (stopListeners.get(sessionId)?.size ?? 0) > 0;
}

/** The task screen answers Stop requests for its task with its own stop command. */
export function useTaskStopRequests(sessionId: string | null | undefined, stop: () => void): void {
  const latest = useRef(stop);
  latest.current = stop;
  useEffect(() => {
    if (!sessionId) return;
    const listener = () => latest.current();
    let listeners = stopListeners.get(sessionId);
    if (!listeners) {
      listeners = new Set();
      stopListeners.set(sessionId, listeners);
    }
    listeners.add(listener);
    return () => {
      listeners!.delete(listener);
      if (listeners!.size === 0) stopListeners.delete(sessionId);
    };
  }, [sessionId]);
}
