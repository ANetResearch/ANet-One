import type { InboxAskRef, LocalRequestCounts, NeedsYouSnapshot } from "@/task-list/contract.js";

/**
 * Whether an Inbox request is the copy of a request of this computer's own ANet One tasks (a
 * permission bridged to the Inbox). Such a copy is not counted and not listed in Needs you, so that
 * the request is counted once, as the local one. The rule is the one the Host applies to its
 * notifications and the one `isOwnInboxAsk` of `anet-link` applies to the asks it lists; the test
 * `taskStates.test.ts` keeps the two equal.
 */
export function isOwnInboxRequest(ask: Pick<InboxAskRef, "inbox" | "thread">): boolean {
  const thread = ask.thread ?? "";
  return ask.inbox === "" && (thread === "anet-one" || thread.startsWith("anet-one:"));
}

/** Open requests of one local task: the summary counts when present, else one per pending interaction. */
export function localRequestCountOf(task: LocalRequestCounts): number {
  if (task.archived) return 0;
  if (task.permissionCount !== null || task.userInputCount !== null) {
    return nonNegative(task.permissionCount) + nonNegative(task.userInputCount);
  }
  return nonNegative(task.pendingInteractions);
}

/**
 * The one count of Needs you on this computer: open requests of local tasks that are not archived,
 * plus the open, unexpired Inbox requests that are not copies of local ones. Request ids are distinct
 * across the two parts, so the sum counts every request once. The sidebar, the Dock, the taskbar and
 * the tray all show this number.
 */
export function needsYouCount(
  local: readonly LocalRequestCounts[],
  asks: readonly InboxAskRef[],
): NeedsYouSnapshot {
  const localCount = local.reduce((sum, task) => sum + localRequestCountOf(task), 0);
  const inboxCount = asks.filter(
    (ask) => ask.open && !ask.expired && !isOwnInboxRequest(ask),
  ).length;
  return { count: localCount + inboxCount, localCount, inboxCount };
}

function nonNegative(value: number | null): number {
  return value !== null && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
}
