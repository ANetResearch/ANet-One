import { useCallback, useEffect, useRef, useState } from "react";
import type { ANetInboxOwnerComputer, IANetInboxService } from "@anet-one/services";
import { logger } from "@/logger.js";

/** Read with the list of computers: every 10 seconds while the tab is visible. */
const READ_INTERVAL_MS = 10_000;

export interface ANetAcceptWorkController {
  /** The switch of a computer, or null when the Inbox does not know the computer as one of the
   * owner's computers (or predates contract 1.3). */
  of(aid: string): ANetInboxOwnerComputer | null;
  /** A change is being saved for this computer. */
  saving(aid: string): boolean;
  set(aid: string, accept: boolean): Promise<"done" | "refused" | "offline" | "failed">;
}

/**
 * The switch "Accept work from agents on <computer>" (decision D4, contract 1.3): off by default,
 * one per computer, kept by ANet Inbox. ANet One keeps nothing.
 */
export function useANetAcceptWork(
  service: IANetInboxService,
  active: boolean,
): ANetAcceptWorkController {
  const [computers, setComputers] = useState<ReadonlyMap<string, ANetInboxOwnerComputer>>(
    () => new Map(),
  );
  const [pending, setPending] = useState<ReadonlySet<string>>(() => new Set());
  const failing = useRef(false);

  const read = useCallback(async () => {
    try {
      const reply = await service.listOwnerComputers();
      failing.current = false;
      if (reply.state !== "connected" || !reply.supported) {
        setComputers(new Map());
        return;
      }
      setComputers(new Map(reply.computers.map((computer) => [computer.aid, computer])));
    } catch (error) {
      if (!failing.current) {
        logger.warn("[ANet] reading the owner's computers failed", {
          error: error instanceof Error ? error.message : String(error),
        });
      }
      failing.current = true;
    }
  }, [service]);

  useEffect(() => {
    if (!active) return;
    void read();
    const timer = window.setInterval(() => void read(), READ_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [active, read]);

  const set = useCallback(
    async (aid: string, accept: boolean) => {
      setPending((current) => new Set(current).add(aid));
      try {
        const reply = await service.setAcceptWork({ computer: aid, accept });
        if (reply.state !== "connected") return "offline" as const;
        if (reply.result.outcome !== "done") return "refused" as const;
        const updated = reply.result.computer;
        setComputers((current) => new Map(current).set(updated.aid, updated));
        return "done" as const;
      } catch {
        return "failed" as const;
      } finally {
        setPending((current) => {
          const next = new Set(current);
          next.delete(aid);
          return next;
        });
      }
    },
    [service],
  );

  return {
    of: (aid) => computers.get(aid) ?? null,
    saving: (aid) => pending.has(aid),
    set,
  };
}
