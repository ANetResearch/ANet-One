import { useCallback, useEffect, useRef, useState } from "react";
import type { ANetInboxTranscriptEntryDetail, IANetInboxService } from "@anet-one/services";
import { logger } from "@/logger.js";
import {
  ANET_TRANSCRIPT_CATCH_UP_PAGES,
  ANET_TRANSCRIPT_PAGE_LIMIT,
  applyTranscriptPage,
  EMPTY_TRANSCRIPT,
  isUnreachableReason,
  sessionRowKey,
  transcriptPollIntervalOf,
  transcriptQueryOf,
  type ANetSessionStatus,
  type ANetTranscriptPageKind,
  type ANetTranscriptState,
} from "@/anet-link/domain/sessions.js";

/** Transcripts fetched while the page is open, by computer and session; never written to disk. */
export type ANetTranscriptCache = Map<string, ANetTranscriptState>;

export interface ANetTranscriptTarget {
  /** null for this computer; else the other computer's AID. */
  readonly computer: string | null;
  readonly session: string;
}

/** One tool entry in full, read when the owner expands it. */
export interface ANetTranscriptEntryView {
  readonly loading: boolean;
  readonly detail: ANetInboxTranscriptEntryDetail | null;
  readonly reason: string | null;
  /** The tool's state when the detail was read; a detail read while it ran is read again. */
  readonly toolState?: string | null;
}

export interface ANetTranscriptController {
  readonly transcript: ANetTranscriptState;
  /** The newest page is being read and nothing was fetched before. */
  readonly loading: boolean;
  readonly loadingOlder: boolean;
  /** Why the transcript cannot be read: transcript_off, transcript_gone, unknown_session, unsupported. */
  readonly reason: string | null;
  /** The latest read failed (timeout, unreachable, offline); what was fetched stays, with its time. */
  readonly readFailure: string | null;
  readonly details: ReadonlyMap<number, ANetTranscriptEntryView>;
  loadOlder(): Promise<void>;
  /** Reads a tool entry in full: once when it has finished, again after it was read while running. */
  expand(seq: number): void;
}

const BLOCKING = new Set(["transcript_off", "transcript_gone", "unknown_session", "unsupported"]);

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

interface TranscriptViewState {
  readonly key: string | null;
  readonly transcript: ANetTranscriptState;
  readonly loading: boolean;
  readonly loadingOlder: boolean;
  readonly reason: string | null;
  readonly readFailure: string | null;
  readonly details: ReadonlyMap<number, ANetTranscriptEntryView>;
}

function initialState(key: string | null, cache: ANetTranscriptCache): TranscriptViewState {
  return {
    key,
    transcript: (key && cache.get(key)) || EMPTY_TRANSCRIPT,
    loading: false,
    loadingOlder: false,
    reason: null,
    readFailure: null,
    details: new Map(),
  };
}

/**
 * The compact transcript of a session (specs/anet-inbox-link.md, "Sessions" and "Conversation log
 * store"): while the conversation is on screen, the stored copy is shown first, then the entries
 * after its last one are read (`after=last`, up to five pages; the newest page when more remain);
 * older pages come from the store, else from ANet Inbox, on scroll; `after=last` follows at the
 * foreground tick while the session works. An expanded tool entry is read from the store when it
 * is there. A computer whose Inbox reports the switch off has its fetched transcripts removed from
 * the page's memory (the Host deletes its stored ones).
 */
export function useANetTranscript(
  service: IANetInboxService,
  target: ANetTranscriptTarget | null,
  options: {
    /** The conversation view is open. */
    readonly open: boolean;
    /** The page and the window are visible. */
    readonly visible: boolean;
    readonly status: ANetSessionStatus;
    /** The session says this computer may not read its transcript now: nothing is fetched. */
    readonly blockedBySession: boolean;
    readonly cache: ANetTranscriptCache;
  },
): ANetTranscriptController {
  const { cache } = options;
  const key = target ? sessionRowKey(target.computer, target.session) : null;
  const [state, setState] = useState<TranscriptViewState>(() => initialState(key, cache));
  const current = state.key === key ? state : initialState(key, cache);
  const busy = useRef(false);
  const keyRef = useRef(key);
  keyRef.current = key;
  const computer = target?.computer ?? null;
  const session = target?.session ?? null;
  const readable = options.open && options.visible && !options.blockedBySession;

  // The latest state, also between an update and the render that shows it: the reads below decide
  // what to ask from what was just applied (the stored copy, the page just read), not from the
  // last render.
  const stateRef = useRef(current);
  stateRef.current = current;

  const update = useCallback(
    (forKey: string, next: (state: TranscriptViewState) => TranscriptViewState) => {
      const previous = stateRef.current;
      const base = previous.key === forKey ? previous : initialState(forKey, cache);
      const updated = next(base);
      if (updated.transcript !== base.transcript) cache.set(forKey, updated.transcript);
      stateRef.current = updated;
      setState(updated);
    },
    [cache],
  );

  /** Reads one page; returns whether the Inbox reports more pages of that kind. */
  const readPage = useCallback(
    async (requested: ANetTranscriptPageKind, from: ANetTranscriptState): Promise<boolean> => {
      if (session === null || key === null) return false;
      const forKey = key;
      // Nothing fetched yet: a request for newer entries is a read of the newest page.
      const kind = requested === "newer" && from.last === null ? "newest" : requested;
      const query = transcriptQueryOf(from, kind);
      if (query === null) return false;
      try {
        const reply = await service.getTranscript({
          ...(computer ? { computer } : {}),
          session,
          ...query,
          limit: ANET_TRANSCRIPT_PAGE_LIMIT,
        });
        if (keyRef.current !== forKey) return false;
        if (reply.state !== "connected") {
          update(forKey, (s) => ({
            ...s,
            loading: false,
            loadingOlder: false,
            readFailure: "offline",
          }));
          return false;
        }
        const page = reply.page;
        if (!page) {
          const reason = reply.reason ?? "unknown_session";
          if (reason === "transcript_off") {
            // The switch is off for this computer: what was fetched from it is dropped.
            const prefix = `${computer ?? "this"}~`;
            // Deleting the current key while iterating a Map is safe.
            for (const cached of cache.keys()) {
              if (cached.startsWith(prefix)) cache.delete(cached);
            }
          }
          update(forKey, (s) =>
            BLOCKING.has(reason)
              ? {
                  ...s,
                  transcript: reason === "transcript_off" ? EMPTY_TRANSCRIPT : s.transcript,
                  loading: false,
                  loadingOlder: false,
                  reason,
                  readFailure: null,
                }
              : { ...s, loading: false, loadingOlder: false, readFailure: reason },
          );
          return false;
        }
        const fetchedAt = Math.floor(Date.now() / 1000);
        update(forKey, (s) => ({
          ...s,
          transcript: applyTranscriptPage(s.transcript, page, kind, fetchedAt),
          loading: false,
          loadingOlder: false,
          reason: null,
          readFailure: null,
        }));
        return kind === "newer" && page.more;
      } catch (error) {
        logger.warn("[ANet] 读取会话记录失败", { error: errorText(error) });
        update(forKey, (s) => ({ ...s, loading: false, loadingOlder: false }));
        return false;
      }
    },
    [cache, computer, key, service, session, update],
  );

  // When the owner opens the conversation (and again when the window returns): the stored copy at
  // once, then what is new since its last entry; the newest page when nothing is known.
  useEffect(() => {
    if (!readable || key === null || session === null) return;
    let cancelled = false;
    const run = async () => {
      while (busy.current) {
        await new Promise((resolve) => setTimeout(resolve, 50));
        if (cancelled) return;
      }
      busy.current = true;
      try {
        if (stateRef.current.transcript.entries.length === 0) {
          try {
            const { transcript: stored } = await service.readStoredTranscript({
              ...(computer ? { computer } : {}),
              session,
            });
            if (stored && stored.page.entries.length > 0 && keyRef.current === key) {
              const page = stored.page;
              update(key, (s) =>
                s.transcript.entries.length > 0
                  ? s
                  : {
                      ...s,
                      transcript: {
                        entries: page.entries,
                        first: page.first,
                        last: page.last,
                        olderMore: page.more,
                        fetchedAt: stored.syncedAt,
                      },
                    },
              );
              await new Promise((resolve) => setTimeout(resolve, 0));
            }
          } catch (error) {
            logger.debug("[ANet] stored transcript not read", { error: errorText(error) });
          }
        }
        if (cancelled) return;
        update(key, (s) => ({ ...s, loading: s.transcript.entries.length === 0 }));
        if (stateRef.current.transcript.last === null) {
          await readPage("newest", stateRef.current.transcript);
          return;
        }
        let more = true;
        for (let page = 0; more && page < ANET_TRANSCRIPT_CATCH_UP_PAGES && !cancelled; page += 1) {
          more = await readPage("newer", stateRef.current.transcript);
          await new Promise((resolve) => setTimeout(resolve, 0));
        }
        // Too far behind: the newest page replaces what is shown.
        if (more && !cancelled) await readPage("newest", stateRef.current.transcript);
      } finally {
        busy.current = false;
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [computer, key, readable, readPage, service, session, update]);

  const blocked = current.reason !== null && BLOCKING.has(current.reason);
  const interval = transcriptPollIntervalOf({
    open: options.open,
    visible: options.visible,
    status: options.status,
    remote: computer !== null,
    blocked: blocked || options.blockedBySession,
  });

  // `after=last` while the session works and the conversation is on screen.
  useEffect(() => {
    if (interval === null || key === null) return;
    let disposed = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const tick = async () => {
      if (!busy.current) {
        busy.current = true;
        try {
          for (let page = 0; page < ANET_TRANSCRIPT_CATCH_UP_PAGES && !disposed; page += 1) {
            if (!(await readPage("newer", stateRef.current.transcript))) break;
            // Let React apply the page before the next bound is taken.
            await new Promise((resolve) => setTimeout(resolve, 0));
          }
        } finally {
          busy.current = false;
        }
      }
      if (!disposed) timer = setTimeout(() => void tick(), interval);
    };
    timer = setTimeout(() => void tick(), interval);
    return () => {
      disposed = true;
      if (timer) clearTimeout(timer);
    };
  }, [interval, key, readPage]);

  const loadOlder = useCallback(async () => {
    if (key === null || busy.current || !readable) return;
    const from = stateRef.current.transcript;
    if (transcriptQueryOf(from, "older") === null) return;
    busy.current = true;
    update(key, (s) => ({ ...s, loadingOlder: true }));
    try {
      // Older entries from the store when it holds them; else from ANet Inbox.
      if (session !== null && from.first !== null) {
        try {
          const { transcript: stored } = await service.readStoredTranscript({
            ...(computer ? { computer } : {}),
            session,
            before: from.first,
          });
          if (stored && stored.page.entries.length > 0 && keyRef.current === key) {
            const page = stored.page;
            update(key, (s) => ({
              ...s,
              loadingOlder: false,
              transcript: applyTranscriptPage(
                s.transcript,
                page,
                "older",
                s.transcript.fetchedAt ?? stored.syncedAt ?? Math.floor(Date.now() / 1000),
              ),
            }));
            return;
          }
        } catch (error) {
          logger.debug("[ANet] stored transcript not read", { error: errorText(error) });
        }
      }
      await readPage("older", from);
    } finally {
      busy.current = false;
    }
  }, [computer, key, readPage, readable, service, session, update]);

  const expand = useCallback(
    (seq: number) => {
      if (key === null || session === null) return;
      const forKey = key;
      const known = stateRef.current.details.get(seq);
      if (known?.loading) return;
      if (known?.detail && known.toolState !== "running") return;
      const toolState =
        stateRef.current.transcript.entries.find((entry) => entry.seq === seq)?.tool?.state ?? null;
      const setDetail = (view: ANetTranscriptEntryView) =>
        update(forKey, (s) => {
          const details = new Map(s.details);
          details.set(seq, view);
          return { ...s, details };
        });
      setDetail({ loading: true, detail: known?.detail ?? null, reason: null, toolState });
      const target = { ...(computer ? { computer } : {}), session, seq };
      const stored = () =>
        service
          .readStoredTranscriptEntry(target)
          .then(({ entry }) => entry)
          .catch(() => null);
      // ANet Inbox first (the Host stores what it answers, so a finished tool's output replaces
      // what was read while it ran, and output no longer shared is not shown); the store when the
      // Inbox or the computer cannot be reached.
      void service
        .getTranscriptEntry(target)
        .then(async (reply) => {
          const live = reply.state === "connected" && !isUnreachableReason(reply.reason);
          if (live) {
            setDetail({ loading: false, detail: reply.entry, reason: reply.reason, toolState });
            return;
          }
          const kept = await stored();
          setDetail(
            kept
              ? { loading: false, detail: kept, reason: null, toolState }
              : {
                  loading: false,
                  detail: null,
                  reason: reply.state === "connected" ? reply.reason : "offline",
                  toolState,
                },
          );
        })
        .catch((error: unknown) => {
          logger.warn("[ANet] 读取会话记录条目失败", { error: errorText(error) });
          setDetail({ loading: false, detail: null, reason: "failed" });
        });
    },
    [computer, key, service, session, update],
  );

  return {
    transcript: current.transcript,
    loading: current.loading,
    loadingOlder: current.loadingOlder,
    reason: current.reason,
    readFailure: current.readFailure,
    details: current.details,
    loadOlder,
    expand,
  };
}
