import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  ANetInboxReply,
  ANetInboxTask,
  ANetInboxTaskActionResult,
  ANetInboxTaskDetail,
  ANetInboxTaskMessageResult,
  IANetInboxService,
} from "@anet-one/services";
import { logger } from "@/logger.js";
import { mergeTaskLists } from "@/anet-link/domain/tasks.js";
import type { ANetActionResult } from "@/anet-link/app/useANetInbox.js";

/** Open tasks are read every 4 seconds while the page is visible, ended ones every 20 seconds. */
const OPEN_INTERVAL_MS = 4_000;
const ENDED_INTERVAL_MS = 20_000;
const DETAIL_INTERVAL_MS = 3_000;
const ENDED_SHOWN = 8;

export interface ANetTasksState {
  /** null while unknown; false for an Inbox without tasks (0.1.0). */
  readonly supported: boolean | null;
  readonly tasks: readonly ANetInboxTask[] | null;
}

export interface ANetTaskDetailState {
  readonly id: string;
  readonly detail: ANetInboxTaskDetail | null;
  /** Why the detail is missing: unknown_task, unsupported, offline. */
  readonly reason: string | null;
}

export interface ANetTasksController {
  readonly state: ANetTasksState;
  readonly selected: ANetTaskDetailState | null;
  open(id: string): void;
  close(): void;
  /** Reads the list and the open detail again (after an answer or an action). */
  refresh(): Promise<void>;
  sendMessage(id: string, text: string): Promise<ANetActionResult<ANetInboxTaskMessageResult>>;
  cancel(id: string): Promise<ANetActionResult<ANetInboxTaskActionResult>>;
  startHeld(id: string): Promise<ANetActionResult<ANetInboxTaskActionResult>>;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

const NO_TASKS: readonly ANetInboxTask[] = [];

/** The next list, or the current one when the answer is the same: no change, no re-render. */
export function keepIfSame<T>(current: T, next: T): T {
  return current === next || JSON.stringify(current) === JSON.stringify(next) ? current : next;
}

/**
 * The Tasks destination's state (specs/anet-inbox-link.md, "Tasks destination"): the tasks of every agent
 * and the detail of the task the owner opened. Reads only while the section is visible and the
 * Inbox is connected; nothing is kept after the page closes.
 */
export function useANetTasks(service: IANetInboxService, active: boolean): ANetTasksController {
  const [open, setOpen] = useState<readonly ANetInboxTask[] | null>(null);
  const [ended, setEnded] = useState<readonly ANetInboxTask[]>(NO_TASKS);
  const [supported, setSupported] = useState<boolean | null>(null);
  const [selected, setSelected] = useState<ANetTaskDetailState | null>(null);
  const selectedId = selected?.id ?? null;
  const readFailing = useRef(false);

  const readList = useCallback(
    async (state: "open" | "ended") => {
      try {
        const reply = await service.listTasks({ state });
        readFailing.current = false;
        if (reply.state !== "connected") {
          setOpen(null);
          setEnded(NO_TASKS);
          setSupported(null);
          return;
        }
        setSupported(reply.supported);
        if (state === "open") setOpen((current) => keepIfSame(current, reply.tasks));
        else setEnded((current) => keepIfSame(current, reply.tasks));
      } catch (error) {
        if (!readFailing.current) {
          logger.warn("[ANet] 读取任务失败，下次轮询重试", { error: errorText(error) });
        }
        readFailing.current = true;
      }
    },
    [service],
  );

  const readDetail = useCallback(
    async (id: string) => {
      try {
        const reply = await service.getTask({ id });
        setSelected((current) =>
          current?.id !== id
            ? current
            : reply.state === "connected"
              ? { id, detail: reply.detail, reason: reply.reason }
              : { id, detail: null, reason: "offline" },
        );
      } catch (error) {
        logger.warn("[ANet] 读取任务详情失败", { error: errorText(error) });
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
    if (selectedId) loop(() => readDetail(selectedId), DETAIL_INTERVAL_MS);
    return () => {
      disposed = true;
      for (const timer of timers) clearTimeout(timer);
    };
  }, [active, readDetail, readList, selectedId]);

  const refresh = useCallback(async () => {
    await Promise.all([readList("open"), selectedId ? readDetail(selectedId) : undefined]);
  }, [readDetail, readList, selectedId]);

  const act = useCallback(
    async <T>(
      call: () => Promise<ANetInboxReply<{ readonly value: T }>>,
    ): Promise<ANetActionResult<T>> => {
      try {
        const reply = await call();
        if (reply.state !== "connected") return { kind: "offline" };
        await refresh();
        return { kind: "done", result: reply.value };
      } catch (error) {
        logger.warn("[ANet] 任务操作失败", { error: errorText(error) });
        return { kind: "failed" };
      }
    },
    [refresh],
  );

  // Stable, so that a section can open a task from an effect.
  const openTask = useCallback((id: string) => setSelected({ id, detail: null, reason: null }), []);

  const close = useCallback(() => setSelected(null), []);
  const state = useMemo(
    (): ANetTasksState => ({
      supported,
      tasks: open === null ? null : mergeTaskLists(open, ended, ENDED_SHOWN),
    }),
    [supported, open, ended],
  );
  // One object while nothing changed, so that the window's consumers re-render only on a change.
  return useMemo(
    (): ANetTasksController => ({
      state,
      selected,
      open: openTask,
      close,
      refresh,
      sendMessage: (id, text) =>
        act(async () => {
          const reply = await service.sendTaskMessage({ id, text });
          return reply.state === "connected" ? { state: reply.state, value: reply.sent } : reply;
        }),
      cancel: (id) =>
        act(async () => {
          const reply = await service.cancelTask({ id });
          return reply.state === "connected" ? { state: reply.state, value: reply.action } : reply;
        }),
      startHeld: (id) =>
        act(async () => {
          const reply = await service.startHeldMessages({ id });
          return reply.state === "connected" ? { state: reply.state, value: reply.action } : reply;
        }),
    }),
    [state, selected, openTask, close, refresh, act, service],
  );
}
