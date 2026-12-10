import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void): () => void {
  if (typeof document === "undefined") return () => {};
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

const readVisible = () =>
  typeof document === "undefined" ? true : document.visibilityState !== "hidden";

/** 窗口（或浏览器标签页）是否可见；隐藏时 ANet 页停止轮询。 */
export function useDocumentVisible(): boolean {
  return useSyncExternalStore(subscribe, readVisible, () => true);
}
