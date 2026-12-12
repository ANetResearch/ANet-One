import { useSyncExternalStore } from "react";
import { ANET_OVERVIEW_SECTION, isANetPageSectionId } from "@/anet-link/domain/sections.js";
import type { ANetTasksTargetRef } from "@/anet-link/domain/taskList.js";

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
 * 「tasks」是独立的任务目的地（specs/anet-inbox-link.md「Tasks destination」），打开任务而不是 ANet 页。
 */
export function requestANetPageOpen(section?: string): void {
  if (section === ANET_TASKS_DESTINATION) {
    requestANetTasksOpen();
    return;
  }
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

// ---------------------------------------------------------------- Tasks destination

/** The deep-link name of the Tasks destination (requestANetPageOpen("tasks")). */
export const ANET_TASKS_DESTINATION = "tasks";
const OPEN_ANET_TASKS_EVENT = "anet-one:open-anet-tasks";

/** A session or task to select when the Tasks destination opens (a deep link). */
export interface ANetTasksTarget extends ANetTasksTargetRef {
  /** When the target was requested (ms); a target older than ANET_PAGE_FOCUS_TTL_MS is ignored. */
  readonly at: number;
}

let tasksTarget: ANetTasksTarget | null = null;
const tasksTargetListeners = new Set<() => void>();

function setTasksTarget(next: ANetTasksTarget | null): void {
  tasksTarget = next;
  for (const listener of tasksTargetListeners) listener();
}

function subscribeTasksTarget(onChange: () => void): () => void {
  tasksTargetListeners.add(onChange);
  return () => tasksTargetListeners.delete(onChange);
}

function currentTasksTarget(): ANetTasksTarget | null {
  return tasksTarget;
}

/**
 * Opens the Tasks destination, with a session or task selected when one is given. The Shell
 * switches the main view (addANetTasksOpenListener); the destination selects the target once its
 * list holds it.
 */
export function requestANetTasksOpen(target?: ANetTasksTargetRef): void {
  if (target) setTasksTarget({ ...target, at: Date.now() });
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(OPEN_ANET_TASKS_EVENT));
}

/** The Shell subscribes to requests to open the Tasks destination; returns the unsubscribe. */
export function addANetTasksOpenListener(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handleOpen = () => listener();
  window.addEventListener(OPEN_ANET_TASKS_EVENT, handleOpen);
  return () => window.removeEventListener(OPEN_ANET_TASKS_EVENT, handleOpen);
}

/** The pending deep-link target and a function that marks it handled. */
export function useANetTasksTarget(): readonly [ANetTasksTarget | null, () => void] {
  const current = useSyncExternalStore(
    subscribeTasksTarget,
    currentTasksTarget,
    currentTasksTarget,
  );
  const fresh = current && Date.now() - current.at <= ANET_PAGE_FOCUS_TTL_MS ? current : null;
  return [fresh, clearANetTasksTarget];
}

export function clearANetTasksTarget(): void {
  if (tasksTarget !== null) setTasksTarget(null);
}

/** A request or task to bring forward when the Tasks destination opens (a desktop notification's click). */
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

/**
 * Opens the Tasks destination with a request brought forward: the session or task it belongs to is
 * selected, or the request itself when it belongs to neither.
 */
export function requestANetRequestOpen(target: Omit<ANetPageFocus, "at">): void {
  setFocus({ ...target, at: Date.now() });
  requestANetTasksOpen();
}

/**
 * The pending focus and a function that marks it handled. The Tasks destination selects the row
 * that shows the request; the ANet page's Pending approvals brings it into view when that page is
 * the one open.
 */
export function useANetPageFocus(): readonly [ANetPageFocus | null, () => void] {
  const current = useSyncExternalStore(subscribeFocus, currentFocus, currentFocus);
  const fresh = current && Date.now() - current.at <= ANET_PAGE_FOCUS_TTL_MS ? current : null;
  return [fresh, clearANetPageFocus];
}

export function clearANetPageFocus(): void {
  if (focus !== null) setFocus(null);
}
