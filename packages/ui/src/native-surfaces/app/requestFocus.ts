import { useSyncExternalStore } from "react";
import type { LocalRequestFocus } from "@/native-surfaces/contract.js";

/**
 * 「把这个请求带到眼前」（ia-spec 2.4.1、2.12）：通知点击或 anet-one://request 深链打开本机任务时，
 * 记下要滚动到的请求；任务界面读取后滚动到它并清除。只在本窗口内存中，30 秒后失效。
 */
export const REQUEST_FOCUS_TTL_MS = 30_000;

let focus: LocalRequestFocus | null = null;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function current(): LocalRequestFocus | null {
  return focus;
}

/** Asks the task screen of `taskId` to bring `requestId` into view. */
export function requestLocalRequestFocus(
  taskId: string,
  requestId: string,
  now = Date.now(),
): void {
  focus = { taskId, requestId, at: now };
  emit();
}

export function clearLocalRequestFocus(): void {
  if (focus === null) return;
  focus = null;
  emit();
}

/** The pending focus while it is fresh, whatever task it names. */
export function getLocalRequestFocus(now = Date.now()): LocalRequestFocus | null {
  return focus && now - focus.at <= REQUEST_FOCUS_TTL_MS ? focus : null;
}

/** The pending focus for one task and a function that marks it handled. */
export function useLocalRequestFocus(
  taskId: string | null | undefined,
): readonly [LocalRequestFocus | null, () => void] {
  const value = useSyncExternalStore(subscribe, current, current);
  const fresh =
    value && taskId && value.taskId === taskId && Date.now() - value.at <= REQUEST_FOCUS_TTL_MS
      ? value
      : null;
  return [fresh, clearLocalRequestFocus];
}
