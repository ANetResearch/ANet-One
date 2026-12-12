import { useEffect, useState } from "react";
import type { IANetInboxService } from "@anet-one/services";
import { logger } from "@/logger.js";
import { waitingRequestCount } from "@/anet-link/domain/taskList.js";

/** Fallback read when no change signal arrives (the phone's service has none). */
export const ANET_WAITING_COUNT_POLL_MS = 30_000;
/** At most one read of the panel this often after change signals. */
const ANET_WAITING_COUNT_MIN_GAP_MS = 2_000;

/**
 * The number of requests that wait for the owner, for the badge of the Tasks entry in the
 * navigation (specs/anet-inbox-link.md, "Tasks destination"). Reads ANet Inbox's panel when the
 * window starts, when the panel's change signal fires (at most every two seconds) and every 30
 * seconds; while the window is hidden nothing is read. Returns 0 without a service or while ANet
 * Inbox is not available.
 */
export function useANetWaitingCount(service: IANetInboxService | null): number {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!service) {
      setCount(0);
      return;
    }
    let disposed = false;
    let reading = false;
    let lastRead = 0;
    let pending: ReturnType<typeof setTimeout> | null = null;
    const hidden = () => typeof document !== "undefined" && document.visibilityState === "hidden";
    const read = async () => {
      if (disposed || reading || hidden()) return;
      reading = true;
      lastRead = Date.now();
      try {
        const reply = await service.getPanel();
        if (disposed) return;
        setCount(
          reply.state === "connected"
            ? waitingRequestCount(reply.panel.asks, Math.floor(Date.now() / 1000))
            : 0,
        );
      } catch (error) {
        logger.debug("[ANet] waiting requests not read", {
          error: error instanceof Error ? error.message : String(error),
        });
      } finally {
        reading = false;
      }
    };
    const soon = () => {
      if (pending) return;
      const wait = Math.max(0, lastRead + ANET_WAITING_COUNT_MIN_GAP_MS - Date.now());
      pending = setTimeout(() => {
        pending = null;
        void read();
      }, wait);
    };
    void read();
    const timer = setInterval(() => void read(), ANET_WAITING_COUNT_POLL_MS);
    let subscription: { dispose(): void } | null = null;
    try {
      subscription = service.onDidChangePanel(() => soon());
    } catch {
      subscription = null;
    }
    const onVisible = () => {
      if (!hidden()) soon();
    };
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisible);
    return () => {
      disposed = true;
      clearInterval(timer);
      if (pending) clearTimeout(pending);
      subscription?.dispose();
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVisible);
      }
    };
  }, [service]);
  return count;
}
