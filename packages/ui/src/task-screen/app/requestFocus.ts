import { useCallback, useSyncExternalStore } from "react";

/**
 * A deep link or a notification that names a request of a task of this computer: the task screen
 * scrolls to that request at the end of the conversation once it is shown. The focus is kept for
 * 30 s, then given up.
 */
export interface TaskRequestFocus {
  readonly sessionId: string;
  readonly requestId: string;
  readonly at: number;
}

export const TASK_REQUEST_FOCUS_TTL_MS = 30_000;

let focus: TaskRequestFocus | null = null;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Asks the task screen of `sessionId` to scroll to the request `requestId`. */
export function requestTaskRequestFocus(target: { sessionId: string; requestId: string }): void {
  focus = { ...target, at: Date.now() };
  emit();
}

export function clearTaskRequestFocus(): void {
  if (focus === null) return;
  focus = null;
  emit();
}

export function getTaskRequestFocus(): TaskRequestFocus | null {
  if (focus && Date.now() - focus.at > TASK_REQUEST_FOCUS_TTL_MS) focus = null;
  return focus;
}

/** The request to scroll to in this task, and a function that marks it handled. */
export function useTaskRequestFocus(sessionId: string | null): readonly [string | null, () => void] {
  const current = useSyncExternalStore(subscribe, getTaskRequestFocus, () => null);
  const requestId =
    current !== null && sessionId !== null && current.sessionId === sessionId
      ? current.requestId
      : null;
  const clear = useCallback(() => clearTaskRequestFocus(), []);
  return [requestId, clear];
}
