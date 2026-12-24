import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  ANetInboxComputerRef,
  ANetInboxRemoteSendResult,
  ANetInboxResumeResult,
  ANetInboxSession,
  ANetInboxSessionTurn,
  ANetInboxTaskMessageResult,
  IANetInboxService,
} from "@anet-one/services";
import { logger } from "@/logger.js";
import type { ANetActionResult } from "@/anet-link/app/useANetInbox.js";
import { keepIfSame } from "@/anet-link/app/useANetTasks.js";
import {
  ANET_REMOTE_SESSIONS_MIN_GAP_MS,
  mergeSessionTurns,
  olderTurnsBound,
  sessionDetailPollIntervalOf,
  sessionsPollIntervalOf,
  type ANetComputerReach,
  type ANetSessionComposer,
} from "@/anet-link/domain/sessions.js";

/** The sessions one computer listed, and what the page knows about reaching it. */
export interface ANetSessionSourceState {
  /** null while unknown; false for an Inbox (or a computer) without sessions (contract 1.1). */
  readonly supported: boolean | null;
  /** The last list read; kept, with its time, while the computer cannot be reached. */
  readonly sessions: readonly ANetInboxSession[] | null;
  readonly reach: ANetComputerReach;
}

/** The session the owner opened. */
export interface ANetSessionSelection {
  /** null for this computer; else the other computer's AID. */
  readonly computer: string | null;
  readonly id: string;
  /** The session from the list (or built from its turns), shown until the session is read. */
  readonly summary: ANetInboxSession;
  /** The Inbox has not listed the session; it was built from the turns the task lists carry. */
  readonly derived: boolean;
  /** The session as last read with its turns; null before the first read. */
  readonly session: ANetInboxSession | null;
  /** Turns read so far, newest first. */
  readonly turns: readonly ANetInboxSessionTurn[];
  /** Turns known from the task lists (a derived session), shown until the session is read. */
  readonly fallbackTurns: readonly ANetInboxSessionTurn[];
  /** Older turns exist. */
  readonly more: boolean;
  /** Older pages of turns were read (the newest page then no longer decides `more`). */
  readonly pagedOlder: boolean;
  readonly loaded: boolean;
  readonly loadingOlder: boolean;
  /** Why the latest read failed (unknown_session, unsupported, timeout, unreachable, offline). */
  readonly reason: string | null;
  /** Unix seconds of the last successful read (or of the stored copy shown until then). */
  readonly fetchedAt: number | null;
  /** What is shown comes from the conversation log store; no live read has succeeded yet. */
  readonly stored: boolean;
}

/** The outcome of the session's message box. */
export type ANetSessionSendResult =
  | { readonly kind: "message"; readonly result: ANetInboxTaskMessageResult }
  | { readonly kind: "remote"; readonly result: ANetInboxRemoteSendResult }
  | { readonly kind: "resume"; readonly result: ANetInboxResumeResult };

export interface ANetSessionsController {
  /** By computer: "" for this computer, else the AID. */
  readonly sources: ReadonlyMap<string, ANetSessionSourceState>;
  readonly selected: ANetSessionSelection | null;
  open(
    computer: string | null,
    session: ANetInboxSession,
    derived: boolean,
    fallbackTurns?: readonly ANetInboxSessionTurn[],
  ): void;
  /**
   * Opens a session known only by its key (a deep link): the stored copy, else a live read, gives
   * its summary. Resolves false when neither knows the session.
   */
  /**
   * Opens a session that no list holds (a deep link). `current` says whether the owner's selection is
   * still the one that asked; when it is not, the session is found but not opened.
   */
  openById(computer: string | null, id: string, current?: () => boolean): Promise<boolean>;
  close(): void;
  /** Reads the open session and its computer's sessions again. */
  refresh(): Promise<void>;
  loadOlderTurns(): Promise<void>;
  send(
    computer: string | null,
    composer: ANetSessionComposer,
    text: string,
  ): Promise<ANetActionResult<ANetSessionSendResult>>;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

const nowSeconds = () => Math.floor(Date.now() / 1000);
const NO_REACH: ANetComputerReach = { lastOkAt: null, failing: null };

/**
 * Sessions of contract 1.2 in the Tasks destination (specs/anet-inbox-link.md, "Sessions"): the
 * recent sessions of this computer and of the owner's other computers, and the turns of the session
 * the owner opened. The conversation log store is read first (at once, also while ANet Inbox or the
 * computer cannot be reached), then the live reads replace it; live reads run only while the
 * destination is visible. Another person's computer is not asked: its Inbox answers only the
 * owner's own devices.
 */
export function useANetSessions(
  service: IANetInboxService,
  active: boolean,
  computers: readonly ANetInboxComputerRef[],
): ANetSessionsController {
  const [sources, setSources] = useState<ReadonlyMap<string, ANetSessionSourceState>>(
    () => new Map(),
  );
  const [selected, setSelected] = useState<ANetSessionSelection | null>(null);
  const supportedRef = useRef(new Map<string, boolean | null>());
  const lastReadRef = useRef(new Map<string, number>());
  const failingRef = useRef(new Set<string>());
  // The time of each computer's last successful read; it enters the state only when a read fails
  // (the stale list is then labelled with it), so that unchanged reads change nothing.
  const lastOkRef = useRef(new Map<string, number>());
  const seededRef = useRef(new Set<string>());
  const ownAids = computers
    .filter((computer) => !computer.peer)
    .map((computer) => computer.aid)
    .sort()
    .join(",");
  const selectedComputer = selected?.computer ?? null;
  const selectedId = selected?.id ?? null;

  /** Reads one computer's sessions; returns the delay before the next read. */
  const readSource = useCallback(
    async (computer: string | null): Promise<number> => {
      const key = computer ?? "";
      const remote = computer !== null;
      lastReadRef.current.set(key, Date.now());
      // An answer that changes nothing keeps the same map: the window's consumers do not re-render.
      const update = (
        next: (current: ANetSessionSourceState | undefined) => ANetSessionSourceState,
      ) =>
        setSources((current) => {
          const previous = current.get(key);
          const value = next(previous);
          if (previous !== undefined && keepIfSame(previous, value) === previous) return current;
          const map = new Map(current);
          map.set(key, value);
          return map;
        });
      try {
        const reply = await service.listSessions({
          ...(computer ? { computer } : {}),
          state: "recent",
        });
        failingRef.current.delete(key);
        if (reply.state !== "connected") {
          // ANet Inbox itself is not available: the page shows why; what was read or stored stays,
          // labelled with its time.
          supportedRef.current.set(key, null);
          update((current) => ({
            supported: null,
            sessions: current?.sessions ?? null,
            reach: {
              lastOkAt: lastOkRef.current.get(key) ?? current?.reach.lastOkAt ?? null,
              failing: "offline",
            },
          }));
          return sessionsPollIntervalOf({ remote, supported: null });
        }
        if (!reply.supported) {
          supportedRef.current.set(key, false);
          update(() => ({ supported: false, sessions: null, reach: NO_REACH }));
          return sessionsPollIntervalOf({ remote, supported: false });
        }
        supportedRef.current.set(key, true);
        if (reply.reason) {
          // The other computer did not answer: the last list stays, labelled with its time.
          const reason = reply.reason;
          update((current) => ({
            supported: true,
            sessions: current?.sessions ?? null,
            reach: {
              lastOkAt: lastOkRef.current.get(key) ?? current?.reach.lastOkAt ?? null,
              failing: reason,
            },
          }));
          return sessionsPollIntervalOf({ remote, supported: true });
        }
        lastOkRef.current.set(key, nowSeconds());
        update((current) => ({
          supported: true,
          sessions: reply.sessions,
          // While reads succeed the time is not shown; it is kept from the first success on.
          reach: {
            lastOkAt:
              current?.reach.failing === null && current.reach.lastOkAt !== null
                ? current.reach.lastOkAt
                : nowSeconds(),
            failing: null,
          },
        }));
        return sessionsPollIntervalOf({ remote, supported: true });
      } catch (error) {
        if (!failingRef.current.has(key)) {
          logger.warn("[ANet] 读取会话失败，下次轮询重试", { error: errorText(error) });
        }
        failingRef.current.add(key);
        return sessionsPollIntervalOf({ remote, supported: supportedRef.current.get(key) ?? null });
      }
    },
    [service],
  );

  /** The stored list of one computer, shown until the first live read answers. */
  const seedSource = useCallback(
    async (computer: string | null) => {
      const key = computer ?? "";
      if (seededRef.current.has(key)) return;
      seededRef.current.add(key);
      try {
        const stored = await service.readStoredSessions(computer ? { computer } : {});
        if (stored.sessions.length === 0) return;
        setSources((current) => {
          const existing = current.get(key);
          if (existing?.sessions) return current;
          const map = new Map(current);
          map.set(key, {
            supported: existing?.supported ?? null,
            sessions: stored.sessions,
            reach: {
              lastOkAt: existing?.reach.lastOkAt ?? stored.syncedAt,
              failing: existing?.reach.failing ?? null,
            },
          });
          return map;
        });
      } catch (error) {
        logger.debug("[ANet] stored sessions not read", { error: errorText(error) });
      }
    },
    [service],
  );

  const readDetail = useCallback(
    async (computer: string | null, id: string, before: number | null) => {
      const same = (current: ANetSessionSelection | null) =>
        current?.computer === computer && current.id === id;
      if (before !== null) {
        setSelected((current) => (same(current) ? { ...current!, loadingOlder: true } : current));
      }
      try {
        const reply = await service.getSession({
          ...(computer ? { computer } : {}),
          id,
          ...(before !== null ? { before } : {}),
        });
        setSelected((current) => {
          if (!same(current)) return current;
          const base = { ...current!, loaded: true, loadingOlder: false };
          if (reply.state !== "connected") return { ...base, reason: "offline" };
          if (!reply.detail) return { ...base, reason: reply.reason ?? "unknown_session" };
          const detail = reply.detail;
          return {
            ...base,
            stored: false,
            session: detail.session,
            turns: mergeSessionTurns(base.turns, detail.turns),
            // The newest page tells about older turns only until older pages are read.
            more: before !== null || !base.pagedOlder ? detail.more : base.more,
            pagedOlder: base.pagedOlder || before !== null,
            reason: null,
            fetchedAt: nowSeconds(),
          };
        });
      } catch (error) {
        logger.warn("[ANet] 读取会话详情失败", { error: errorText(error) });
        setSelected((current) => (same(current) ? { ...current!, loadingOlder: false } : current));
      }
    },
    [service],
  );

  useEffect(() => {
    if (!active) return;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    let disposed = false;
    const schedule = (run: () => void, delay: number) => {
      const timer = setTimeout(() => {
        timers.delete(timer);
        run();
      }, delay);
      timers.add(timer);
    };
    const loopSource = (computer: string | null) => {
      const run = () => {
        void readSource(computer).then((delay) => {
          if (!disposed) schedule(run, delay);
        });
      };
      run();
    };
    const aids = ownAids ? ownAids.split(",") : [];
    for (const computer of [null, ...aids]) void seedSource(computer);
    loopSource(null);
    for (const aid of aids) loopSource(aid);
    // A change of the panel (new requests, progress of mirrored tasks) reads the other computers'
    // sessions again, at most every ten seconds each; asking costs a query to that computer.
    const subscription = service.onDidChangePanel(() => {
      if (disposed) return;
      for (const aid of aids) {
        if (supportedRef.current.get(aid) === false) continue;
        const last = lastReadRef.current.get(aid) ?? 0;
        if (Date.now() - last >= ANET_REMOTE_SESSIONS_MIN_GAP_MS) void readSource(aid);
      }
    });
    return () => {
      disposed = true;
      subscription.dispose();
      for (const timer of timers) clearTimeout(timer);
    };
  }, [active, ownAids, readSource, seedSource, service]);

  useEffect(() => {
    if (!active || selectedId === null) return;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    let disposed = false;
    const interval = sessionDetailPollIntervalOf({ remote: selectedComputer !== null });
    const run = () => {
      void readDetail(selectedComputer, selectedId, null).then(() => {
        if (disposed) return;
        const timer = setTimeout(() => {
          timers.delete(timer);
          run();
        }, interval);
        timers.add(timer);
      });
    };
    run();
    return () => {
      disposed = true;
      for (const timer of timers) clearTimeout(timer);
    };
  }, [active, readDetail, selectedComputer, selectedId]);

  const refresh = useCallback(async () => {
    if (selectedId === null) return;
    await Promise.all([
      readDetail(selectedComputer, selectedId, null),
      readSource(selectedComputer),
    ]);
  }, [readDetail, readSource, selectedComputer, selectedId]);

  const loadOlderTurns = useCallback(async () => {
    if (!selected || !selected.more || selected.loadingOlder) return;
    const bound = olderTurnsBound(selected.turns);
    if (bound === null || bound <= 1) return;
    await readDetail(selected.computer, selected.id, bound);
  }, [readDetail, selected]);

  const open = useCallback(
    (
      computer: string | null,
      session: ANetInboxSession,
      derived: boolean,
      fallbackTurns: readonly ANetInboxSessionTurn[] = [],
    ) => {
      setSelected({
        computer,
        id: session.id,
        summary: session,
        derived,
        session: null,
        turns: [],
        fallbackTurns,
        more: false,
        pagedOlder: false,
        loaded: false,
        loadingOlder: false,
        reason: null,
        fetchedAt: null,
        stored: false,
      });
      // The stored turns are shown at once; the live read replaces them.
      void service
        .readStoredSession({ ...(computer ? { computer } : {}), id: session.id })
        .then(({ detail }) => {
          if (!detail) return;
          setSelected((current) => {
            if (current?.computer !== computer || current.id !== session.id) return current;
            if (current.session !== null || current.turns.length > 0) return current;
            return {
              ...current,
              session: detail.session,
              turns: detail.turns,
              more: detail.more,
              fetchedAt: detail.syncedAt,
              stored: true,
            };
          });
        })
        .catch((error: unknown) => {
          logger.debug("[ANet] stored session not read", { error: errorText(error) });
        });
    },
    [service],
  );

  const openById = useCallback(
    async (computer: string | null, id: string, current?: () => boolean): Promise<boolean> => {
      const target = { ...(computer ? { computer } : {}), id };
      try {
        let summary = (await service.readStoredSession(target)).detail?.session ?? null;
        if (!summary) {
          const live = await service.getSession(target);
          summary = live.state === "connected" ? (live.detail?.session ?? null) : null;
        }
        if (!summary) return false;
        if (current && !current()) return true;
        open(computer, summary, false);
        return true;
      } catch (error) {
        logger.warn("[ANet] 打开会话失败", { error: errorText(error) });
        return false;
      }
    },
    [open, service],
  );

  const send = useCallback(
    async (
      computer: string | null,
      composer: ANetSessionComposer,
      text: string,
    ): Promise<ANetActionResult<ANetSessionSendResult>> => {
      if (composer.kind === "none") return { kind: "failed" };
      try {
        let result: ANetSessionSendResult;
        if (composer.kind === "resume") {
          const reply = await service.resumeSession({
            ...(computer ? { computer } : {}),
            task: composer.task,
            text,
          });
          if (reply.state !== "connected") return { kind: "offline" };
          result = { kind: "resume", result: reply.sent };
        } else if (computer) {
          const reply = await service.sendRemoteTaskMessage({ computer, id: composer.task, text });
          if (reply.state !== "connected") return { kind: "offline" };
          result = { kind: "remote", result: reply.sent };
        } else {
          const reply = await service.sendTaskMessage({ id: composer.task, text });
          if (reply.state !== "connected") return { kind: "offline" };
          result = { kind: "message", result: reply.sent };
        }
        await refresh();
        return { kind: "done", result };
      } catch (error) {
        logger.warn("[ANet] 会话消息发送失败", { error: errorText(error) });
        return { kind: "failed" };
      }
    },
    [refresh, service],
  );

  const close = useCallback(() => setSelected(null), []);
  // One object while nothing changed, so that the window's consumers re-render only on a change.
  return useMemo(
    (): ANetSessionsController => ({
      sources,
      selected,
      open,
      openById,
      close,
      refresh,
      loadOlderTurns,
      send,
    }),
    [sources, selected, open, openById, close, refresh, loadOlderTurns, send],
  );
}
