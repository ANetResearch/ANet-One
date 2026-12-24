import { useCallback, useSyncExternalStore } from "react";

/**
 * A request of a task of another computer (or of an Inbox agent) that Needs you, a notification or a
 * deep link opened: the task's detail scrolls to that request at the end of its conversation and
 * outlines it once it is shown (ia-spec 2.4.1). The focus is kept for 30 s, then given up.
 */
export interface RemoteRequestFocus {
  /** The request's Inbox ("" for this computer's Inbox). */
  readonly inbox: string;
  readonly id: string;
  readonly at: number;
}

export const REMOTE_REQUEST_FOCUS_TTL_MS = 30_000;

let focus: RemoteRequestFocus | null = null;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Asks the detail that shows the request to scroll to it. */
export function requestRemoteRequestFocus(target: { inbox: string; id: string }): void {
  focus = { inbox: target.inbox, id: target.id, at: Date.now() };
  emit();
}

export function clearRemoteRequestFocus(): void {
  if (focus === null) return;
  focus = null;
  emit();
}

export function getRemoteRequestFocus(): RemoteRequestFocus | null {
  if (focus && Date.now() - focus.at > REMOTE_REQUEST_FOCUS_TTL_MS) focus = null;
  return focus;
}

/** The request to scroll to, and a function that marks it handled. */
export function useRemoteRequestFocus(): readonly [RemoteRequestFocus | null, () => void] {
  const current = useSyncExternalStore(subscribe, getRemoteRequestFocus, () => null);
  const clear = useCallback(() => clearRemoteRequestFocus(), []);
  return [current, clear];
}
