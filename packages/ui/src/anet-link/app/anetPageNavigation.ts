import { useSyncExternalStore } from "react";
import {
  ANET_OVERVIEW_SECTION,
  ANET_TASKS_SECTION,
  anetPageDestinationOf,
  isANetPageSectionId,
  type ANetPageSectionId,
  type ANetSettingsPageId,
} from "@/anet-link/domain/sections.js";
import type { ANetTasksTargetRef } from "@/anet-link/domain/taskList.js";

/**
 * Navigation of the ANet page (ia-spec 2.8.5).
 *
 * - The page has four sections in one column; a request for one of them opens the page scrolled
 *   to it. The request is kept in this window's memory only.
 * - Old section ids keep working: `tasks` opens Needs you, and the sections that left the page
 *   open their Settings > ANet page (anetPageDestinationOf).
 * - The computer panel's actions "New task on {name}" and "Show its tasks" are requests that other
 *   modules answer (New task with Run on, the sidebar's Computer filter); a control appears only
 *   while a module listens (ia-spec 0.2).
 */

const OPEN_ANET_PAGE_EVENT = "anet-one:open-anet-page";
const OPEN_ANET_SETTINGS_EVENT = "anet-one:open-anet-settings";

let selected = ANET_OVERVIEW_SECTION;
const listeners = new Set<() => void>();

function notify(set: ReadonlySet<() => void>): void {
  for (const listener of set) listener();
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

/** The section last requested in this window (This computer when none was). */
export function getANetPageSection(): string {
  return selected;
}

/** Selects a section; ill-formed ids are ignored. */
export function selectANetPageSection(section: string): void {
  if (!isANetPageSectionId(section) || section === selected) return;
  selected = section;
  notify(listeners);
}

/** The section last requested and a function that selects another. */
export function useANetPageSection(): readonly [string, (section: string) => void] {
  const current = useSyncExternalStore(subscribe, getANetPageSection, getANetPageSection);
  return [current, selectANetPageSection];
}

/** A request to scroll the page to a section; a new request for the same section scrolls again. */
export interface ANetPageScrollRequest {
  readonly section: ANetPageSectionId;
  readonly serial: number;
}

let scrollRequest: ANetPageScrollRequest | null = null;
const scrollListeners = new Set<() => void>();

function subscribeScroll(onChange: () => void): () => void {
  scrollListeners.add(onChange);
  return () => scrollListeners.delete(onChange);
}

function currentScrollRequest(): ANetPageScrollRequest | null {
  return scrollRequest;
}

/** The pending scroll request of this window; the page clears it once it has scrolled. */
export function useANetPageScrollRequest(): ANetPageScrollRequest | null {
  return useSyncExternalStore(subscribeScroll, currentScrollRequest, currentScrollRequest);
}

/** The page has handled the request (a later visit to the page does not scroll again). */
export function clearANetPageScrollRequest(serial: number): void {
  if (scrollRequest?.serial !== serial) return;
  scrollRequest = { section: scrollRequest.section, serial: -serial };
  notify(scrollListeners);
}

/**
 * A request to open Pair a device on the page (`anet-one://anet/pair`, ia-spec 2.12.2); kept in
 * this window's memory until the page has handled it.
 */
let pairRequest = 0;
const pairListeners = new Set<() => void>();

function subscribePair(onChange: () => void): () => void {
  pairListeners.add(onChange);
  return () => pairListeners.delete(onChange);
}

function currentPairRequest(): number {
  return pairRequest;
}

/** The pending request to open Pair a device (a serial; 0 when none is pending). */
export function getANetPairRequest(): number {
  return pairRequest;
}

/** The pending request to open Pair a device, for the page. */
export function useANetPairRequest(): number {
  return useSyncExternalStore(subscribePair, currentPairRequest, currentPairRequest);
}

/** The page has handled the request: it opened Pair a device, or cannot (no Inbox, the phone). */
export function clearANetPairRequest(serial: number): void {
  if (pairRequest !== serial || serial === 0) return;
  pairRequest = 0;
  notify(pairListeners);
}

let pairSerial = 0;

/**
 * Opens the ANet page, or the place an old section id now leads to (ia-spec 2.8.5):
 *
 * - `overview`, `computers`, `devices`, `collaborators`: the page, scrolled to the section;
 * - `pair`: the page with Pair a device open (ia-spec 2.12.2);
 * - `tasks`: Needs you (requestANetTasksOpen);
 * - `routing`: Settings > ANet > Delivery; `services`, `models`: Services; `components`:
 *   Components; `data`, `diagnostics`: Diagnostics;
 * - anything else, or nothing: the page as it was.
 */
export function requestANetPageOpen(section?: string): void {
  const destination = anetPageDestinationOf(section);
  if (destination.kind === "needs-you") {
    requestANetTasksOpen();
    return;
  }
  if (destination.kind === "settings") {
    requestANetSettingsOpen(destination.page);
    return;
  }
  if (destination.kind === "pair") {
    pairSerial += 1;
    pairRequest = pairSerial;
    notify(pairListeners);
  } else if (destination.section !== null) {
    selectANetPageSection(destination.section);
    scrollRequest = {
      section: destination.section,
      serial: Math.abs(scrollRequest?.serial ?? 0) + 1,
    };
    notify(scrollListeners);
  }
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(OPEN_ANET_PAGE_EVENT));
}

/** The Shell subscribes to requests to open the ANet page; returns the unsubscribe. */
export function addANetPageOpenListener(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handleOpen = () => listener();
  window.addEventListener(OPEN_ANET_PAGE_EVENT, handleOpen);
  return () => window.removeEventListener(OPEN_ANET_PAGE_EVENT, handleOpen);
}

/** Opens a Settings > ANet page (the Shell opens Settings through addANetSettingsOpenListener). */
export function requestANetSettingsOpen(page: ANetSettingsPageId): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<ANetSettingsPageId>(OPEN_ANET_SETTINGS_EVENT, { detail: page }),
  );
}

/** The Shell subscribes to requests to open a Settings > ANet page; returns the unsubscribe. */
export function addANetSettingsOpenListener(
  listener: (page: ANetSettingsPageId) => void,
): () => void {
  if (typeof window === "undefined") return () => {};
  const handleOpen = (event: Event) => {
    const page = (event as CustomEvent<unknown>).detail;
    if (
      page === "anetDelivery" ||
      page === "anetServices" ||
      page === "anetComponents" ||
      page === "anetDiagnostics"
    ) {
      listener(page);
    }
  };
  window.addEventListener(OPEN_ANET_SETTINGS_EVENT, handleOpen);
  return () => window.removeEventListener(OPEN_ANET_SETTINGS_EVENT, handleOpen);
}

// ---------------------------------------------------------------- computer panel actions

/** One of the owner's other computers, as the computer panel's actions name it. */
export interface ANetComputerTarget {
  readonly aid: string;
  readonly name: string;
}

type ComputerListener = (computer: ANetComputerTarget) => void;

/** Requests that another module answers; the control exists only while a listener does. */
function computerRequest() {
  const handlers = new Set<ComputerListener>();
  const watchers = new Set<() => void>();
  const available = () => handlers.size > 0;
  return {
    request(computer: ANetComputerTarget): boolean {
      if (handlers.size === 0) return false;
      for (const handler of handlers) handler(computer);
      return true;
    },
    listen(handler: ComputerListener): () => void {
      handlers.add(handler);
      notify(watchers);
      return () => {
        if (handlers.delete(handler)) notify(watchers);
      };
    },
    useAvailable(): boolean {
      return useSyncExternalStore(
        (onChange) => {
          watchers.add(onChange);
          return () => watchers.delete(onChange);
        },
        available,
        available,
      );
    },
  };
}

const newTaskOn = computerRequest();
const showComputerTasks = computerRequest();

/**
 * "New task on {name}": New task opens with Run on set to that computer (ia-spec 2.7). Returns
 * false when no module answers; the panel then offers the ANet task dialog for that computer.
 */
export const requestNewTaskOn = newTaskOn.request;
/** New task (Run on) answers "New task on {name}"; returns the unsubscribe. */
export const addNewTaskOnListener = newTaskOn.listen;
export const useNewTaskOnAvailable = newTaskOn.useAvailable;

/** "Show its tasks": the sidebar's Computer filter is set to that computer (ia-spec 2.3.1). */
export const requestShowComputerTasks = showComputerTasks.request;
/** The task list answers "Show its tasks"; returns the unsubscribe. While none does, it is absent. */
export const addShowComputerTasksListener = showComputerTasks.listen;
export const useShowComputerTasksAvailable = showComputerTasks.useAvailable;

// ---------------------------------------------------------------- Tasks destination

/** The deep-link name of the Tasks destination (requestANetPageOpen("tasks")). */
export const ANET_TASKS_DESTINATION = ANET_TASKS_SECTION;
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
 * that shows the request.
 */
export function useANetPageFocus(): readonly [ANetPageFocus | null, () => void] {
  const current = useSyncExternalStore(subscribeFocus, currentFocus, currentFocus);
  const fresh = current && Date.now() - current.at <= ANET_PAGE_FOCUS_TTL_MS ? current : null;
  return [fresh, clearANetPageFocus];
}

export function clearANetPageFocus(): void {
  if (focus !== null) setFocus(null);
}
