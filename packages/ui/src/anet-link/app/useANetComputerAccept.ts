import { useCallback, useEffect, useRef, useState } from "react";
import type {
  ANetInboxAcceptWorkResult,
  ANetInboxOwnerComputer,
  IANetInboxService,
} from "@anet-one/services";
import { logger } from "@/logger.js";
import type { ANetActionResult } from "@/anet-link/app/useANetInbox.js";

/** The switches change only on this computer; read again every 30 seconds while visible. */
const LIST_INTERVAL_MS = 30_000;

export interface ANetComputerAcceptController {
  /**
   * The Inbox has the switch (contract 1.3, ANet Inbox 0.4, `GET /v1/computers`). False until a
   * read says so: the switch "Accept subtasks from {name}" is absent, never disabled (ia-spec 0.2).
   */
  readonly supported: boolean;
  /** The owner's other computers with their switch and last contact (contract 1.3). */
  readonly computers: readonly ANetInboxOwnerComputer[] | null;
  /** AIDs whose switch is being changed. */
  readonly pending: ReadonlySet<string>;
  set(aid: string, accept: boolean): Promise<ANetActionResult<ANetInboxAcceptWorkResult>>;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * The switch "Accept subtasks from {name}" of the computer panel (decision D4, off by default),
 * through the service's one accept-switch API: listOwnerComputers and setAcceptWork.
 */
export function useANetComputerAccept(
  service: IANetInboxService,
  active: boolean,
): ANetComputerAcceptController {
  const [supported, setSupported] = useState(false);
  const [computers, setComputers] = useState<readonly ANetInboxOwnerComputer[] | null>(null);
  const [pending, setPending] = useState<ReadonlySet<string>>(() => new Set());
  const readFailing = useRef(false);

  const read = useCallback(async () => {
    try {
      const reply = await service.listOwnerComputers();
      readFailing.current = false;
      // Offline keeps the last answer: the page shows it as possibly out of date.
      if (reply.state !== "connected") return;
      setSupported(reply.supported);
      setComputers(reply.supported ? reply.computers : null);
    } catch (error) {
      if (!readFailing.current) {
        logger.warn("[ANet] reading the accept switches failed; retrying", {
          error: errorText(error),
        });
      }
      readFailing.current = true;
    }
  }, [service]);

  useEffect(() => {
    if (!active) return;
    let disposed = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const run = () => {
      void read().then(() => {
        if (!disposed) timer = setTimeout(run, LIST_INTERVAL_MS);
      });
    };
    run();
    return () => {
      disposed = true;
      clearTimeout(timer);
    };
  }, [active, read]);

  const set = useCallback(
    async (aid: string, accept: boolean): Promise<ANetActionResult<ANetInboxAcceptWorkResult>> => {
      setPending((current) => new Set(current).add(aid));
      try {
        const reply = await service.setAcceptWork({ computer: aid, accept });
        if (reply.state !== "connected") return { kind: "offline" };
        if (reply.result.outcome === "done") {
          const changed = reply.result.computer;
          setComputers((current) =>
            current
              ? current.map((entry) => (entry.aid === changed.aid ? changed : entry))
              : current,
          );
        }
        return { kind: "done", result: reply.result };
      } catch (error) {
        logger.warn("[ANet] changing an accept switch failed", { error: errorText(error) });
        return { kind: "failed" };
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

  return { supported, computers, pending, set };
}
