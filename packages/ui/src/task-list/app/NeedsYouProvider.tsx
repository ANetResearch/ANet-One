import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useOptionalPlatform } from "@/hooks/usePlatform.js";
import { useANetOneStoreWithDefault } from "@/store/StoreProvider.js";
import { isRequestOpen, useNowSeconds } from "@/anet-link/sources.js";
import type { ANetInboxAsk, InboxAskRef, LocalRequestCounts } from "@/task-list/contract.js";
import { needsYouCount } from "@/task-list/domain/needsYou.js";
import {
  localOpenRequestsOf,
  localRequestKindOf,
  type LocalTaskFacts,
} from "@/task-list/domain/localTasks.js";
import {
  needsYouRowsOf,
  type LocalNeedsYouTask,
  type NeedsYouRow,
} from "@/task-list/domain/merge.js";
import {
  NeedsYouContext,
  type NeedsYouLocalSource,
  type NeedsYouState,
} from "@/task-list/app/useNeedsYou.js";
import { useANetTaskSources } from "@/task-list/app/ANetTaskSourcesProvider.js";
import { localTaskFactsOf, localTaskKeyOf } from "@/task-list/app/localTaskFacts.js";

/**
 * The clock ticks every 15 seconds, and every second only while an open request expires within the
 * next minute (EXPIRY_SOON_S), so that it leaves the count on time without a recount every second.
 */
const TICK_WITH_REQUESTS_MS = 1_000;
const TICK_MS = 15_000;
export const EXPIRY_SOON_S = 60;

/** Whether an open request expires within the next minute (the clock then ticks every second). */
export function expiresSoon(asks: readonly ANetInboxAsk[], nowSeconds: number): boolean {
  return asks.some(
    (ask) =>
      isRequestOpen(ask, nowSeconds) &&
      ask.expires > 0 &&
      ask.expires - nowSeconds <= EXPIRY_SOON_S,
  );
}

/** The pure part of the provider: the count and the rows from the local tasks and the panel. */
export function needsYouStateOf(input: {
  readonly local: readonly NeedsYouLocalSource[];
  readonly asks: Parameters<typeof needsYouRowsOf>[0]["asks"];
  readonly rows: Parameters<typeof needsYouRowsOf>[0]["rows"];
  readonly nowSeconds: number;
}): NeedsYouState {
  const seen = new Set<string>();
  const counts: LocalRequestCounts[] = [];
  const localTasks: LocalNeedsYouTask[] = [];
  const localByKey = new Map<string, NeedsYouLocalSource>();
  for (const source of input.local) {
    const key = localTaskKeyOf(source.task);
    if (seen.has(key)) continue;
    seen.add(key);
    const facts: LocalTaskFacts = localTaskFactsOf(source.task);
    counts.push({
      archived: facts.archived,
      permissionCount: facts.summary?.permissionCount ?? null,
      userInputCount: facts.summary?.userInputCount ?? null,
      pendingInteractions: facts.pendingInteraction ? 1 : 0,
    });
    const count = localOpenRequestsOf(facts);
    if (count <= 0) continue;
    localByKey.set(key, source);
    localTasks.push({
      key,
      title: source.task.title,
      project: source.project,
      kind: localRequestKindOf(facts),
      count,
      toolName: facts.pendingInteraction?.toolName ?? null,
      at: source.task.updatedAt,
    });
  }
  const refs: InboxAskRef[] = input.asks.map((ask) => ({
    id: ask.id,
    open: isRequestOpen(ask, input.nowSeconds),
    expired: false,
    inbox: ask.inbox,
    thread: ask.thread,
  }));
  const snapshot = needsYouCount(counts, refs);
  return {
    ...snapshot,
    rows: needsYouRowsOf({
      local: localTasks,
      asks: input.asks,
      rows: input.rows,
      nowSeconds: input.nowSeconds,
    }),
    localByKey,
  };
}

/**
 * Computes the one Needs you count of the window (2.4.3) and sends it to the Dock, the taskbar and
 * the tray through the existing window badge channel; the main process keeps the maximum across
 * windows. The task notification switch also switches the badge off, as before.
 */
export function NeedsYouProvider({
  local,
  children,
}: {
  local: readonly NeedsYouLocalSource[];
  children: ReactNode;
}) {
  const sources = useANetTaskSources();
  const asks = sources?.asks;
  const areaRows = sources?.rows;
  const [soon, setSoon] = useState(false);
  const nowSeconds = useNowSeconds(soon ? TICK_WITH_REQUESTS_MS : TICK_MS, true);
  const nextSoon = asks ? expiresSoon(asks, nowSeconds) : false;
  if (nextSoon !== soon) setSoon(nextSoon);
  const state = useMemo(
    () =>
      needsYouStateOf({
        local,
        asks: asks ?? [],
        rows: areaRows ?? [],
        nowSeconds,
      }),
    [local, asks, areaRows, nowSeconds],
  );
  // Only a change of the result reaches the consumers; the clock alone does not.
  const stable = useStableState(state);
  const platform = useOptionalPlatform();
  const notificationEnabled = useANetOneStoreWithDefault(
    (store) => store.notificationEnabled,
    true,
  );
  // The tray and Dock menu item "Needs you ({n})" always counts the open requests (2.4.3, 2.14);
  // Show notifications turns off only the Dock badge and the taskbar overlay.
  useEffect(() => {
    platform?.syncWindowUnreadCount(stable.count, notificationEnabled ? stable.count : 0);
  }, [platform, notificationEnabled, stable.count]);
  return <NeedsYouContext.Provider value={stable}>{children}</NeedsYouContext.Provider>;
}

function askSignature(ask: Pick<ANetInboxAsk, "inbox" | "id" | "state">): string {
  return `${ask.inbox}:${ask.id}:${ask.state}`;
}

function rowSignature(row: NeedsYouRow): string {
  const head = `${row.type}|${row.key}|${row.title}|${row.kind}|${row.count}|${row.at}`;
  switch (row.type) {
    case "local":
      return head;
    case "ask":
      return `${head}|${askSignature(row.ask)}`;
    case "task":
      return `${head}|${row.subtask ?? ""}|${row.asks.map(askSignature).join(";")}`;
  }
}

function useStableState(state: NeedsYouState): NeedsYouState {
  const signature = `${state.count}/${state.localCount}/${state.inboxCount}/${state.rows
    .map(rowSignature)
    .join(",")}/${[...state.localByKey.keys()].join(",")}`;
  // The signature names everything consumers render; the object is kept while it holds.
  const [kept, setKept] = useState({ signature, state });
  if (kept.signature !== signature) {
    setKept({ signature, state });
    return state;
  }
  return kept.state;
}
