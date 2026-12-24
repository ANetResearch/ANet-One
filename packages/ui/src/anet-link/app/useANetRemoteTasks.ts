import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  ANetInboxComputerRef,
  ANetInboxRemoteSendResult,
  ANetInboxRemoteTask,
  ANetInboxRemoteTaskDetail,
  ANetInboxReply,
  IANetInboxService,
} from "@anet-one/services";
import { logger } from "@/logger.js";
import { mergeTaskLists } from "@/anet-link/domain/tasks.js";
import { remoteTaskKey } from "@/anet-link/domain/remoteTasks.js";
import type { ANetActionResult } from "@/anet-link/app/useANetInbox.js";
import { keepIfSame } from "@/anet-link/app/useANetTasks.js";

const NO_REMOTE_TASKS: readonly ANetInboxRemoteTask[] = [];
const NO_COMPUTERS: readonly ANetInboxComputerRef[] = [];

/**
 * The mirror is a local read of ANet Inbox. The panel's change signal makes the list and the open
 * detail current at once; these intervals only cover a missed signal.
 */
const OPEN_INTERVAL_MS = 10_000;
const ENDED_INTERVAL_MS = 30_000;
const DETAIL_INTERVAL_MS = 5_000;
/** Several changes in a row lead to one read. */
const CHANGE_DEBOUNCE_MS = 250;
const ENDED_SHOWN = 8;

export interface ANetRemoteTasksState {
  /** null while unknown; false for an Inbox without other computers (0.2.0 and earlier). */
  readonly supported: boolean | null;
  readonly computers: readonly ANetInboxComputerRef[];
  readonly tasks: readonly ANetInboxRemoteTask[] | null;
}

export interface ANetRemoteTaskSelection {
  readonly computer: string;
  readonly id: string;
  readonly detail: ANetInboxRemoteTaskDetail | null;
  /** Why the detail is missing: unknown_request, offline and so on. */
  readonly reason: string | null;
  /** Reading the task from the other computer (at most about 20 seconds). */
  readonly reading: boolean;
  /** Why the last reading from the other computer failed; null after a success. */
  readonly readFailure: string | null;
}

export interface ANetRemoteTasksController {
  readonly state: ANetRemoteTasksState;
  readonly selected: ANetRemoteTaskSelection | null;
  open(computer: string, id: string): void;
  close(): void;
  /** Reads the task again from the other computer. */
  readFromComputer(): Promise<void>;
  refresh(): Promise<void>;
  sendMessage(
    computer: string,
    id: string,
    text: string,
  ): Promise<ANetActionResult<ANetInboxRemoteSendResult>>;
  cancel(computer: string, id: string): Promise<ANetActionResult<ANetInboxRemoteSendResult>>;
  submit(
    computer: string,
    thread: string,
    text: string,
  ): Promise<ANetActionResult<ANetInboxRemoteSendResult>>;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * The tasks of other computers in the Tasks destination (specs/anet-inbox-link.md, "Tasks of other
 * computers"): the mirror that ANet Inbox keeps of the computers this computer has joined, and the
 * detail of the task the owner opened. Reads only while the section is visible; the Inbox's change
 * signal is followed only then, and a stopped Inbox is never waited for.
 */
export function useANetRemoteTasks(
  service: IANetInboxService,
  active: boolean,
): ANetRemoteTasksController {
  const [open, setOpen] = useState<readonly ANetInboxRemoteTask[] | null>(null);
  const [ended, setEnded] = useState<readonly ANetInboxRemoteTask[]>(NO_REMOTE_TASKS);
  const [computers, setComputers] = useState<readonly ANetInboxComputerRef[]>(NO_COMPUTERS);
  const [supported, setSupported] = useState<boolean | null>(null);
  const [selected, setSelected] = useState<ANetRemoteTaskSelection | null>(null);
  const selectedComputer = selected?.computer ?? null;
  const selectedId = selected?.id ?? null;
  const readFailing = useRef(false);

  const readList = useCallback(
    async (state: "open" | "ended") => {
      try {
        const reply = await service.listRemoteTasks({ state });
        readFailing.current = false;
        if (reply.state !== "connected") {
          setOpen(null);
          setEnded(NO_REMOTE_TASKS);
          setSupported(null);
          return;
        }
        setSupported(reply.supported);
        setComputers((current) => keepIfSame(current, reply.computers));
        if (state === "open") setOpen((current) => keepIfSame(current, reply.tasks));
        else setEnded((current) => keepIfSame(current, reply.tasks));
      } catch (error) {
        if (!readFailing.current) {
          logger.warn("[ANet] 读取其他电脑的任务失败，下次轮询重试", { error: errorText(error) });
        }
        readFailing.current = true;
      }
    },
    [service],
  );

  const readDetail = useCallback(
    async (computer: string, id: string, fromComputer: boolean) => {
      const same = (current: ANetRemoteTaskSelection | null) =>
        current?.computer === computer && current.id === id;
      if (fromComputer) {
        setSelected((current) => (same(current) ? { ...current!, reading: true } : current));
      }
      try {
        const reply = await service.getRemoteTask({ computer, id, refresh: fromComputer });
        setSelected((current) => {
          if (!same(current)) return current;
          const base = { ...current!, reading: fromComputer ? false : current!.reading };
          if (reply.state !== "connected") {
            // Reading from the other computer can outlast the call's deadline: the copy stays.
            if (fromComputer && base.detail) {
              return {
                ...base,
                readFailure: reply.state === "unavailable" ? reply.reason : "offline",
              };
            }
            return { ...base, detail: null, reason: "offline" };
          }
          if (reply.detail) {
            return {
              ...base,
              detail: reply.detail,
              reason: null,
              ...(fromComputer ? { readFailure: null } : {}),
            };
          }
          // Reading from the other computer failed: the mirror's copy stays as it was.
          if (fromComputer && base.detail) return { ...base, readFailure: reply.reason };
          return {
            ...base,
            reason: reply.reason,
            ...(fromComputer ? { readFailure: reply.reason } : {}),
          };
        });
      } catch (error) {
        logger.warn("[ANet] 读取其他电脑的任务详情失败", { error: errorText(error) });
        if (fromComputer) {
          setSelected((current) => (same(current) ? { ...current!, reading: false } : current));
        }
      }
    },
    [service],
  );

  useEffect(() => {
    if (!active) return;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    let disposed = false;
    const loop = (read: () => Promise<void>, interval: number) => {
      const run = () => {
        void read().then(() => {
          if (disposed) return;
          const timer = setTimeout(() => {
            timers.delete(timer);
            run();
          }, interval);
          timers.add(timer);
        });
      };
      run();
    };
    loop(() => readList("open"), OPEN_INTERVAL_MS);
    loop(() => readList("ended"), ENDED_INTERVAL_MS);
    if (selectedComputer && selectedId) {
      loop(() => readDetail(selectedComputer, selectedId, false), DETAIL_INTERVAL_MS);
    }
    // The panel's change signal (new requests, mirrored task changes, acknowledgements).
    let pending: ReturnType<typeof setTimeout> | null = null;
    const subscription = service.onDidChangePanel(() => {
      if (disposed || pending) return;
      pending = setTimeout(() => {
        pending = null;
        if (disposed) return;
        void readList("open");
        void readList("ended");
        if (selectedComputer && selectedId) void readDetail(selectedComputer, selectedId, false);
      }, CHANGE_DEBOUNCE_MS);
    });
    return () => {
      disposed = true;
      subscription.dispose();
      if (pending) clearTimeout(pending);
      for (const timer of timers) clearTimeout(timer);
    };
  }, [active, readDetail, readList, selectedComputer, selectedId, service]);

  const refresh = useCallback(async () => {
    await Promise.all([
      readList("open"),
      selectedComputer && selectedId ? readDetail(selectedComputer, selectedId, false) : undefined,
    ]);
  }, [readDetail, readList, selectedComputer, selectedId]);

  const readFromComputer = useCallback(async () => {
    if (selectedComputer && selectedId) await readDetail(selectedComputer, selectedId, true);
  }, [readDetail, selectedComputer, selectedId]);

  const act = useCallback(
    async (
      call: () => Promise<ANetInboxReply<{ readonly sent: ANetInboxRemoteSendResult }>>,
    ): Promise<ANetActionResult<ANetInboxRemoteSendResult>> => {
      try {
        const reply = await call();
        if (reply.state !== "connected") return { kind: "offline" };
        await refresh();
        return { kind: "done", result: reply.sent };
      } catch (error) {
        logger.warn("[ANet] 其他电脑的任务操作失败", { error: errorText(error) });
        return { kind: "failed" };
      }
    },
    [refresh],
  );

  const openTask = useCallback(
    (computer: string, id: string) => {
      setSelected({ computer, id, detail: null, reason: null, reading: false, readFailure: null });
      // The mirror is shown at once; the task is also read from the other computer, which brings
      // the conversation up to date (Inbox waits for it at most 20 seconds).
      void readDetail(computer, id, false).then(() => readDetail(computer, id, true));
    },
    [readDetail],
  );

  const close = useCallback(() => setSelected(null), []);
  const state = useMemo(
    (): ANetRemoteTasksState => ({
      supported,
      computers,
      tasks: open === null ? null : mergeTaskLists(open, ended, ENDED_SHOWN, remoteTaskKey),
    }),
    [supported, computers, open, ended],
  );
  // One object while nothing changed, so that the window's consumers re-render only on a change.
  return useMemo(
    (): ANetRemoteTasksController => ({
      state,
      selected,
      open: openTask,
      close,
      readFromComputer,
      refresh,
      sendMessage: (computer, id, text) =>
        act(() => service.sendRemoteTaskMessage({ computer, id, text })),
      cancel: (computer, id) => act(() => service.cancelRemoteTask({ computer, id })),
      submit: (computer, thread, text) =>
        act(() => service.submitRemoteTask({ computer, thread, text })),
    }),
    [state, selected, openTask, close, readFromComputer, refresh, act, service],
  );
}
