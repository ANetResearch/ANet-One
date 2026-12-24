import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import type {
  ANetInboxAnswerRequest,
  ANetInboxAnswerResult,
  ANetInboxAsk,
  ANetInboxRecipient,
  ANetInboxSendResult,
  IANetInboxService,
} from "@anet-one/services";
import { logger } from "@/logger.js";
import {
  firstPollDelay,
  pollingClassOf,
  pollingPlanOf,
  type ANetPollKind,
} from "@/anet-link/domain/polling.js";
import {
  INITIAL_ANET_VIEW_STATE,
  reduceANetView,
  type ANetViewEvent,
  type ANetViewState,
} from "@/anet-link/domain/state.js";
import { useDocumentVisible } from "@/anet-link/app/useDocumentVisible.js";

/** An answer: an option, or a composed contract 1.1 answer; hold confirms a high-risk allow. */
export type ANetAnswerInput = Pick<
  ANetInboxAnswerRequest,
  "choice" | "choices" | "values" | "text" | "scope" | "hold"
>;

export type ANetActionResult<T> =
  | { readonly kind: "done"; readonly result: T }
  | { readonly kind: "offline" }
  | { readonly kind: "failed" };

export interface ANetInboxController {
  readonly state: ANetViewState;
  /** 正在回答、按钮应停用的请求 id。 */
  readonly answering: ReadonlySet<string>;
  answer(
    ask: ANetInboxAsk,
    input: ANetAnswerInput,
  ): Promise<ANetActionResult<ANetInboxAnswerResult>>;
  send(to: ANetInboxRecipient, text: string): Promise<ANetActionResult<ANetInboxSendResult>>;
  /** 立即重新检查状态（「再次检查」）。 */
  recheck(): void;
}

const POLL_KINDS: readonly ANetPollKind[] = ["status", "devices", "panel"];

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * ANet 页的状态所有者（specs/anet-inbox-link.md「Polling」）。
 *
 * - 页面可见（active 且窗口可见）时按档位轮询；隐藏即清除所有计时器。
 * - 每类读取在上一次结束后才排下一次，调用不重叠；乱序到达的旧应答按请求序号丢弃。
 * - 回答期间该请求的按钮停用，直到面板刷新反映新状态。
 * - 不保存任何 Inbox 数据到磁盘；状态只存在于页面打开期间。
 */
export function useANetInbox(
  service: IANetInboxService,
  active: boolean,
  /**
   * panel: false reads only the status and the devices (the ANet page shows no requests);
   * devices: false leaves out the devices (the window's task sources show none).
   */
  options: { readonly panel?: boolean; readonly devices?: boolean } = {},
): ANetInboxController {
  const readPanel = options.panel !== false;
  const readDevices = options.devices !== false;
  const documentVisible = useDocumentVisible();
  const [state, dispatch] = useReducer(reduceANetView, INITIAL_ANET_VIEW_STATE);
  const [answering, setAnswering] = useState<ReadonlySet<string>>(() => new Set());
  const requested = useRef<Record<ANetPollKind, number>>({ status: 0, devices: 0, panel: 0 });
  const applied = useRef<Record<ANetPollKind, number>>({ status: 0, devices: 0, panel: 0 });
  const settledAt = useRef<Record<ANetPollKind, number | null>>({
    status: null,
    devices: null,
    panel: null,
  });
  // RPC 层失败（如 Host 重启）只在由好变坏时记一条，2 秒轮询不刷日志。
  const readFailing = useRef(false);

  // 离线会清空页面数据：恢复连接后每类读取都应立即进行，而不是等上次读取后的剩余间隔。
  const applyOffline = useCallback((event: ANetViewEvent) => {
    settledAt.current = { status: null, devices: null, panel: null };
    dispatch(event);
  }, []);

  const read = useCallback(
    async (kind: ANetPollKind): Promise<void> => {
      const sequence = ++requested.current[kind];
      let event: Exclude<ANetViewEvent, { type: "offline" }>;
      try {
        event =
          kind === "status"
            ? { type: "status", reply: await service.getStatus() }
            : kind === "devices"
              ? { type: "devices", reply: await service.listDevices() }
              : { type: "panel", reply: await service.getPanel() };
        readFailing.current = false;
      } catch (error) {
        if (!readFailing.current) {
          logger.warn("[ANet] 读取 ANet Inbox 服务失败，下次轮询重试", {
            kind,
            error: errorText(error),
          });
        }
        readFailing.current = true;
        return;
      } finally {
        settledAt.current[kind] = Date.now();
      }
      if (sequence < applied.current[kind]) return;
      applied.current[kind] = sequence;
      if (event.reply.state !== "connected") applyOffline(event);
      else dispatch(event);
    },
    [applyOffline, service],
  );

  const pollingClass = pollingClassOf({
    visible: active && documentVisible,
    connection: state.connection,
  });

  useEffect(() => {
    const plan = pollingPlanOf(pollingClass);
    const timers = new Set<ReturnType<typeof setTimeout>>();
    let disposed = false;
    for (const kind of POLL_KINDS) {
      const interval = plan[kind];
      if (
        interval === null ||
        (kind === "panel" && !readPanel) ||
        (kind === "devices" && !readDevices)
      ) {
        continue;
      }
      const arm = (delay: number) => {
        const timer = setTimeout(() => {
          timers.delete(timer);
          void read(kind).then(() => {
            if (!disposed) arm(interval);
          });
        }, delay);
        timers.add(timer);
      };
      arm(
        firstPollDelay({
          intervalMs: interval,
          lastSettledAt: settledAt.current[kind],
          now: Date.now(),
        }),
      );
    }
    return () => {
      disposed = true;
      for (const timer of timers) clearTimeout(timer);
      timers.clear();
    };
  }, [pollingClass, read, readPanel, readDevices]);

  const answer = useCallback(
    async (
      ask: ANetInboxAsk,
      input: ANetAnswerInput,
    ): Promise<ANetActionResult<ANetInboxAnswerResult>> => {
      setAnswering((current) => new Set(current).add(ask.id));
      try {
        const reply = await service.answerAsk({ ...input, id: ask.id, inbox: ask.inbox });
        if (reply.state !== "connected") {
          applyOffline({ type: "offline", offline: reply });
          return { kind: "offline" };
        }
        // 面板刷新后再恢复按钮，避免在旧状态上重复回答。
        await read("panel");
        return { kind: "done", result: reply.answer };
      } catch (error) {
        logger.warn("[ANet] 回答请求失败", { error: errorText(error) });
        return { kind: "failed" };
      } finally {
        setAnswering((current) => {
          const next = new Set(current);
          next.delete(ask.id);
          return next;
        });
      }
    },
    [applyOffline, read, service],
  );

  const send = useCallback(
    async (
      to: ANetInboxRecipient,
      text: string,
    ): Promise<ANetActionResult<ANetInboxSendResult>> => {
      try {
        const reply = await service.sendMessage({ to, text });
        if (reply.state !== "connected") {
          applyOffline({ type: "offline", offline: reply });
          return { kind: "offline" };
        }
        await read("panel");
        return { kind: "done", result: reply.sent };
      } catch (error) {
        logger.warn("[ANet] 发送消息失败", { error: errorText(error) });
        return { kind: "failed" };
      }
    },
    [applyOffline, read, service],
  );

  const recheck = useCallback(() => {
    void read("status");
  }, [read]);

  // One object while nothing changed, so that the window's consumers re-render only on a change.
  return useMemo(
    () => ({ state, answering, answer, send, recheck }),
    [state, answering, answer, send, recheck],
  );
}
