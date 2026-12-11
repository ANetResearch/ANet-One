import type { ANetOneProtocolAgentServer } from "./server.js";

/** Interval of the resident-session housekeeping pass. */
export const PROTOCOL_HOUSEKEEPING_INTERVAL_MS = 60_000;

interface HousekeepingTimerHandle {
  unref?(): void;
}

export interface ProtocolHousekeepingTimer {
  setInterval(callback: () => void, intervalMs: number): HousekeepingTimerHandle;
  clearInterval(handle: HousekeepingTimerHandle): void;
}

export interface ProtocolHousekeeping {
  stop(): void;
}

const defaultTimer: ProtocolHousekeepingTimer = {
  setInterval: (callback, intervalMs) => setInterval(callback, intervalMs),
  clearInterval: (handle) => clearInterval(handle as ReturnType<typeof setInterval>),
};

/**
 * Periodic fallback housekeeping for the protocol server. Resident sessions normally converge
 * when each request releases its operation lease; this pass also evicts transient events that a
 * single-turn subagent session would otherwise keep, and releases detached child publishers that
 * reached a terminal state. The timer is unref'd and never keeps the process alive.
 */
export function startProtocolHousekeeping(
  server: Pick<
    ANetOneProtocolAgentServer,
    "rebalanceResidentSessions" | "pruneSessionEventStores" | "pruneDetachedChildPublishers"
  >,
  timer: ProtocolHousekeepingTimer = defaultTimer,
): ProtocolHousekeeping {
  const handle = timer.setInterval(() => {
    try {
      server.rebalanceResidentSessions();
    } catch {
      // A failed pass is retried on the next tick.
    }
    try {
      server.pruneSessionEventStores();
      server.pruneDetachedChildPublishers();
    } catch {
      // A failed pass is retried on the next tick.
    }
  }, PROTOCOL_HOUSEKEEPING_INTERVAL_MS);
  handle.unref?.();
  let stopped = false;
  return {
    stop: () => {
      if (stopped) return;
      stopped = true;
      timer.clearInterval(handle);
    },
  };
}
