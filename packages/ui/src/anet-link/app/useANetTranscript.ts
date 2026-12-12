import { useCallback, useEffect, useRef, useState } from "react";
import type { ANetInboxTranscriptEntryDetail, IANetInboxService } from "@anet-one/services";
import { logger } from "@/logger.js";
import {
  ANET_TRANSCRIPT_CATCH_UP_PAGES,
  ANET_TRANSCRIPT_PAGE_LIMIT,
  applyTranscriptPage,
  EMPTY_TRANSCRIPT,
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
  /** Reads a tool entry in full, once. */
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
 * The compact transcript of a session (specs/anet-inbox-link.md, "Sessions"; contract 1.2
 * "Device behaviour"): read only while the owner has the conversation view open and the window is
 * visible; the newest page first, older pages on scroll, and `after=last` at the foreground tick
 * while the session works. A computer whose Inbox reports the switch off has its fetched
 * transcripts removed from the page's memory.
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

  const update = useCallback(
    (forKey: string, next: (state: TranscriptViewState) => TranscriptViewState) => {
      setState((previous) => {
        const base = previous.key === forKey ? previous : initialState(forKey, cache);
        const updated = next(base);
        if (updated.transcript !== base.transcript) cache.set(forKey, updated.transcript);
        return updated;
      });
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

  const stateRef = useRef(current);
  stateRef.current = current;

  // The newest page when the owner opens the conversation (and again when the window returns).
  useEffect(() => {
    if (!readable || key === null) return;
    let cancelled = false;
    const run = async () => {
      while (busy.current) {
        await new Promise((resolve) => setTimeout(resolve, 50));
        if (cancelled) return;
      }
      busy.current = true;
      update(key, (s) => ({ ...s, loading: s.transcript.entries.length === 0 }));
      try {
        await readPage("newest", stateRef.current.transcript);
      } finally {
        busy.current = false;
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [key, readable, readPage, update]);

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
      await readPage("older", from);
    } finally {
      busy.current = false;
    }
  }, [key, readPage, readable, update]);

  const expand = useCallback(
    (seq: number) => {
      if (key === null || session === null) return;
      const forKey = key;
      const known = stateRef.current.details.get(seq);
      if (known && (known.loading || known.detail)) return;
      const setDetail = (view: ANetTranscriptEntryView) =>
        update(forKey, (s) => {
          const details = new Map(s.details);
          details.set(seq, view);
          return { ...s, details };
        });
      setDetail({ loading: true, detail: null, reason: null });
      void service
        .getTranscriptEntry({ ...(computer ? { computer } : {}), session, seq })
        .then((reply) => {
          if (reply.state !== "connected") {
            setDetail({ loading: false, detail: null, reason: "offline" });
          } else {
            setDetail({ loading: false, detail: reply.entry, reason: reply.reason });
          }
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
