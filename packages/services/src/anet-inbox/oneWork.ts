import type {
  ANetInboxDelegation,
  ANetInboxDelegationState,
  ANetInboxOwnerComputer,
  ANetInboxWorkOrigin,
} from "./oneContract.js";
import type { ANetInboxSessionTarget } from "./routerSupport.js";
import type { WireComputer, WireDelegation, WireOneWork } from "./oneWire.js";
import type { ANetInboxTextLocale } from "./taskMapping.js";

/** Pure helpers of the contract 1.3 link (oneLink.ts): work texts and origins, and the mapping of
 * delegations and computers from the wire. */

/** contract.MaxEntryRunes: the result text of a task. */
export const RESULT_CHARACTERS = 4000;
export const TITLE_BYTES = 120;

export const TEXTS = {
  en: {
    fromComputer: "Subtask from {computer}",
    forTask: "Part of the task: {title}",
    noProject: "The project is no longer available on this computer.",
    notStarted: "The task could not be started on this computer.",
    done: "Done.",
    failed: "The task ended with an error.",
    stopped: "Stopped on the computer.",
    deleted: "The task was deleted on the computer.",
  },
  zh: {
    fromComputer: "来自 {computer} 的子任务",
    forTask: "所属任务：{title}",
    noProject: "这台电脑上已没有该项目。",
    notStarted: "无法在这台电脑上开始该任务。",
    done: "已完成。",
    failed: "任务因错误结束。",
    stopped: "已在电脑上停止。",
    deleted: "该任务已在电脑上删除。",
  },
} as const;

export function clipCharacters(value: string, max: number): string {
  const characters = [...value];
  return characters.length <= max ? value : `${characters.slice(0, max - 1).join("")}…`;
}

export function clipBytes(value: string, max: number): string {
  let out = "";
  for (const character of value) {
    if (Buffer.byteLength(out + character, "utf8") > max) break;
    out += character;
  }
  return out;
}

/** The first message of a session that works on a task taken from the Inbox. */
export function workTextOf(work: WireOneWork, locale: ANetInboxTextLocale): string {
  const text = work.text.trim();
  if (work.kind !== "delegate") return text;
  // A delegated brief is marked with its origin: it was written by an agent, not by the owner.
  const lines = [TEXTS[locale].fromComputer.replace("{computer}", work.from || "?")];
  if (work.parent_title) lines.push(TEXTS[locale].forTask.replace("{title}", work.parent_title));
  return `${lines.join("\n")}\n\n${text}`;
}

export function workOriginOf(work: WireOneWork, at: number): ANetInboxWorkOrigin {
  return work.kind === "delegate"
    ? {
        kind: "computer",
        name: work.from,
        parentTitle: work.parent_title || null,
        notify: work.notify,
        taskId: work.id,
        at,
      }
    : { kind: "device", name: work.from, taskId: work.id, at };
}

const DELEGATION_STATES: readonly ANetInboxDelegationState[] = [
  "sent",
  "accepted",
  "refused",
  "done",
  "failed",
  "cancelled",
  "unstarted",
];

export function mapDelegation(wire: WireDelegation): ANetInboxDelegation {
  const state = (DELEGATION_STATES as readonly string[]).includes(wire.state)
    ? (wire.state as ANetInboxDelegationState)
    : "failed";
  return {
    id: wire.id,
    target: wire.target,
    title: wire.title,
    state,
    reason: wire.reason || null,
    remoteTask: wire.remote_task || null,
    step: wire.step || null,
    result: wire.result || null,
    notify: wire.notify,
    parentTask: wire.parent_task || null,
    parentSession: wire.parent_session || null,
    created: wire.created,
    updated: wire.updated,
  };
}

export function mapOwnerComputer(wire: WireComputer): ANetInboxOwnerComputer {
  return {
    aid: wire.aid,
    name: wire.name || wire.aid,
    via: wire.via === "upstream" || wire.via === "device" ? wire.via : "other",
    acceptsWork: wire.accept,
    takesWork: wire.takes,
    lastSeen: wire.last_seen > 0 ? wire.last_seen : null,
  };
}

export function isOpenDelegation(state: ANetInboxDelegationState): boolean {
  return state === "sent" || state === "accepted";
}

/** What one window last reported of itself (presence, spec-base 6.3). */
export interface WindowPresence {
  readonly visible: boolean;
  readonly focused: boolean;
  readonly target: ANetInboxSessionTarget | null;
  readonly at: number;
}

/** A window that has not reported for this long counts as gone. */
export const PRESENCE_STALE_MS = 150_000;

/**
 * The computer's presence from its windows: visible when any window is, and the window that
 * decides what is shown (a focused one; among equals, the latest report). Windows silent for
 * longer than PRESENCE_STALE_MS are removed from the map.
 */
export function shownWindowOf(
  windows: Map<string, WindowPresence>,
  nowMs: number,
): { visible: boolean; shown: WindowPresence | null } {
  const cutoff = nowMs - PRESENCE_STALE_MS;
  let visible = false;
  let shown: WindowPresence | null = null;
  for (const [id, window] of windows) {
    if (window.at < cutoff) {
      windows.delete(id);
      continue;
    }
    if (!window.visible) continue;
    visible = true;
    const better =
      !shown ||
      (window.focused && !shown.focused) ||
      (window.focused === shown.focused && window.at >= shown.at);
    if (better) shown = window;
  }
  return { visible, shown };
}
