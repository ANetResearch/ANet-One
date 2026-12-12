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

/** A request or task to bring forward when the ANet page opens (a desktop notification's click). */
export interface ANetPageFocus {
  /** The request id, or the id of the result message of a failed task. */
  readonly id: string;
  /** "" for this computer's Inbox, else the upstream Inbox's AID. */
  readonly inbox: string;
  readonly taskId: string | null;
  /** When the focus was requested (ms); a focus older than ANET_PAGE_FOCUS_TTL_MS is ignored. */
  readonly at: number;
}

export const ANET_PAGE_FOCUS_TTL_MS = 30_000;

let focus: ANetPageFocus | null = null;
const focusListeners = new Set<() => void>();

function setFocus(next: ANetPageFocus | null): void {
  focus = next;
  for (const listener of focusListeners) listener();
}

function subscribeFocus(onChange: () => void): () => void {
  focusListeners.add(onChange);
  return () => focusListeners.delete(onChange);
}

function currentFocus(): ANetPageFocus | null {
  return focus;
}

/** The pending focus, whatever its age. */
export function getANetPageFocus(): ANetPageFocus | null {
  return focus;
}

/** Opens the ANet page's overview with a request or task brought forward. */
export function requestANetRequestOpen(target: Omit<ANetPageFocus, "at">): void {
  setFocus({ ...target, at: Date.now() });
  requestANetPageOpen(ANET_OVERVIEW_SECTION);
}

/**
 * The pending focus and a function that marks it handled. The Tasks section opens the task; the
 * Approvals section brings the request into view when it has no task.
 */
export function useANetPageFocus(): readonly [ANetPageFocus | null, () => void] {
  const current = useSyncExternalStore(subscribeFocus, currentFocus, currentFocus);
  const fresh = current && Date.now() - current.at <= ANET_PAGE_FOCUS_TTL_MS ? current : null;
  return [fresh, clearANetPageFocus];
}

export function clearANetPageFocus(): void {
  if (focus !== null) setFocus(null);
}
