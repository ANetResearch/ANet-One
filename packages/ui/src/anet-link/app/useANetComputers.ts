import { useCallback, useEffect, useRef, useState } from "react";
import type {
  ANetInboxComputer,
  ANetInboxComputerActionResult,
  ANetInboxComputerCheck,
  IANetInboxService,
} from "@anet-one/services";
import { logger } from "@/logger.js";
import type { ANetActionResult } from "@/anet-link/app/useANetInbox.js";

/** The list is a local read of ANet Inbox; it is read again every 10 seconds while visible. */
const LIST_INTERVAL_MS = 10_000;

export type ANetComputersLoad =
  | { readonly kind: "loading" }
  | { readonly kind: "offline" }
  | { readonly kind: "unsupported" }
  | { readonly kind: "ready"; readonly computers: readonly ANetInboxComputer[] };

/** The last check or refresh of one computer during this page's life, or the one in progress. */
export interface ANetComputerActivity {
  readonly busy: "check" | "refresh" | null;
  readonly check: ANetInboxComputerCheck | null;
  readonly refresh: ANetInboxComputerActionResult | null;
  /** When the last result arrived (ms). */
  readonly at: number | null;
}

export interface ANetComputersController {
  readonly load: ANetComputersLoad;
  /** This computer's node AID (for the pairing text check and for collaborators). */
  readonly ownAid: string | null;
  readonly ownName: string | null;
  readonly activity: ReadonlyMap<string, ANetComputerActivity>;
  reload(): void;
  join(text: string): Promise<ANetActionResult<ANetInboxComputerActionResult>>;
  addPeer(aid: string, name: string): Promise<ANetActionResult<ANetInboxComputerActionResult>>;
  check(aid: string): Promise<void>;
  refresh(aid: string): Promise<void>;
  remove(aid: string): Promise<ANetActionResult<ANetInboxComputerActionResult>>;
}

const IDLE: ANetComputerActivity = { busy: null, check: null, refresh: null, at: null };

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * The Computers tab's state (specs/anet-inbox-link.md, "Other computers"). The list is read while
 * the tab is visible; checks and refreshes contact the other computer through ANet Inbox, which
 * waits for it at most 20 seconds, and their results live only while the page is open. Nothing is
 * stored by ANet One.
 */
export function useANetComputers(
  service: IANetInboxService,
  active: boolean,
): ANetComputersController {
  const [load, setLoad] = useState<ANetComputersLoad>({ kind: "loading" });
  const [identity, setIdentity] = useState<{ aid: string; name: string } | null>(null);
  const [activity, setActivity] = useState<ReadonlyMap<string, ANetComputerActivity>>(
    () => new Map(),
  );
  const [generation, setGeneration] = useState(0);
  const readFailing = useRef(false);

  const readList = useCallback(async () => {
    try {
      const reply = await service.listComputers();
      readFailing.current = false;
      if (reply.state !== "connected") {
        setLoad({ kind: "offline" });
        return;
      }
      setLoad(
        reply.supported ? { kind: "ready", computers: reply.computers } : { kind: "unsupported" },
      );
    } catch (error) {
      if (!readFailing.current) {
        logger.warn("[ANet] reading the other computers failed; retrying", {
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
      void readList().then(() => {
        if (!disposed) timer = setTimeout(run, LIST_INTERVAL_MS);
      });
    };
    run();
    void service
      .getStatus()
      .then((reply) => {
        if (!disposed && reply.state === "connected") {
          setIdentity({ aid: reply.inbox.aid, name: reply.inbox.name });
        }
      })
      .catch(() => undefined);
    return () => {
      disposed = true;
      clearTimeout(timer);
    };
  }, [active, generation, readList, service]);

  const update = useCallback(
    (aid: string, change: (current: ANetComputerActivity) => ANetComputerActivity) =>
      setActivity((current) => {
        const next = new Map(current);
        next.set(aid, change(current.get(aid) ?? IDLE));
        return next;
      }),
    [],
  );

  const act = useCallback(
    async (
      call: () => ReturnType<IANetInboxService["joinComputer"]>,
    ): Promise<ANetActionResult<ANetInboxComputerActionResult>> => {
      try {
        const reply = await call();
        if (reply.state !== "connected") return { kind: "offline" };
        await readList();
        return { kind: "done", result: reply.action };
      } catch (error) {
        logger.warn("[ANet] action on another computer failed", { error: errorText(error) });
        return { kind: "failed" };
      }
    },
    [readList],
  );

  const refresh = useCallback(
    async (aid: string) => {
      update(aid, (current) => ({ ...current, busy: "refresh" }));
      let result: ANetInboxComputerActionResult | null = null;
      try {
        const reply = await service.refreshComputer({ aid });
        if (reply.state === "connected") result = reply.action;
      } catch (error) {
        logger.warn("[ANet] refreshing another computer failed", { error: errorText(error) });
      }
      update(aid, (current) => ({
        ...current,
        busy: null,
        refresh: result ?? current.refresh,
        at: result ? Date.now() : current.at,
      }));
      if (result) await readList();
    },
    [readList, service, update],
  );

  const check = useCallback(
    async (aid: string) => {
      update(aid, (current) => ({ ...current, busy: "check" }));
      let result: ANetInboxComputerCheck | null = null;
      try {
        const reply = await service.checkComputer({ aid });
        if (reply.state === "connected") result = reply.check;
      } catch (error) {
        logger.warn("[ANet] checking another computer failed", { error: errorText(error) });
      }
      update(aid, (current) => ({
        ...current,
        busy: null,
        check: result ?? current.check,
        at: result ? Date.now() : current.at,
      }));
    },
    [service, update],
  );

  return {
    load,
    ownAid: identity?.aid ?? null,
    ownName: identity?.name ?? null,
    activity,
    reload: () => setGeneration((value) => value + 1),
    join: async (text) => {
      const outcome = await act(() => service.joinComputer({ text }));
      // A new member's mirror is filled from the other computer's task list at once.
      if (outcome.kind === "done" && outcome.result.computer) {
        void refresh(outcome.result.computer.aid);
      }
      return outcome;
    },
    addPeer: async (aid, name) => {
      const outcome = await act(() => service.addPeerComputer({ aid, name }));
      if (outcome.kind === "done" && outcome.result.computer) {
        void refresh(outcome.result.computer.aid);
      }
      return outcome;
    },
    check,
    refresh,
    remove: async (aid) => {
      const outcome = await act(() => service.removeComputer({ aid }));
      if (outcome.kind === "done" && outcome.result.outcome === "done") {
        setActivity((current) => {
          const next = new Map(current);
          next.delete(aid);
          return next;
        });
      }
      return outcome;
    },
  };
}
