import { useSyncExternalStore } from "react";
import { ANET_OVERVIEW_SECTION, isANetPageSectionId } from "@/anet-link/domain/sections.js";

/**
 * ANet 页的分区导航（specs/anet-local-core-link.md「Section navigation」）。
 *
 * - 所选分区保存在本窗口的内存中：离开 ANet 页再回来时保持，窗口关闭即失效，不写磁盘或设置。
 * - 深链与提示经 requestANetPageOpen 打开指定分区：先记下分区，再由 Shell 切到 ANet 页。
 */

const OPEN_ANET_PAGE_EVENT = "anet-one:open-anet-page";

let selected = ANET_OVERVIEW_SECTION;
const listeners = new Set<() => void>();

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

/** 本窗口所选的分区（未选择时为概览）。 */
export function getANetPageSection(): string {
  return selected;
}

/** 选中分区；无效的标识被忽略。 */
export function selectANetPageSection(section: string): void {
  if (!isANetPageSectionId(section) || section === selected) return;
  selected = section;
  for (const listener of listeners) listener();
}

/** ANet 页读取与切换所选分区。 */
export function useANetPageSection(): readonly [string, (section: string) => void] {
  const current = useSyncExternalStore(subscribe, getANetPageSection, getANetPageSection);
  return [current, selectANetPageSection];
}

/**
 * 打开 ANet 页，可指定分区（深链、组件提示）。分区无效时只打开页面，保留原来的选择。
 * 页面由 Shell 经 addANetPageOpenListener 打开；本窗口没有该分区时页面显示概览。
 */
export function requestANetPageOpen(section?: string): void {
  if (section !== undefined) selectANetPageSection(section);
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(OPEN_ANET_PAGE_EVENT));
}

/** Shell 订阅打开 ANet 页的请求，返回取消订阅。 */
export function addANetPageOpenListener(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handleOpen = () => listener();
  window.addEventListener(OPEN_ANET_PAGE_EVENT, handleOpen);
  return () => window.removeEventListener(OPEN_ANET_PAGE_EVENT, handleOpen);
}
