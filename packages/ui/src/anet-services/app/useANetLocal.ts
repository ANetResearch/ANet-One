import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import type {
  ANetLocalCorePage,
  ANetLocalInferenceChange,
  ANetLocalOffline,
  ANetLocalOutcome,
  ANetLocalServiceChange,
  ANetLocalSetupRequest,
  ANetLocalSetupStep,
  ANetLocalTryRequest,
  ANetLocalTryResult,
  IANetLocalService,
} from "@anet-one/services";
import { logger } from "@/logger.js";
import {
  ANET_LOCAL_USAGE_POLL_MS,
  firstPollDelay,
  pollingClassOf,
  pollingPlanOf,
  type ANetLocalReadKind,
  type ANetLocalSectionId,
} from "@/anet-services/domain/polling.js";
import {
  INITIAL_ANET_LOCAL_VIEW_STATE,
  inferenceBusyOf,
  reduceANetLocalView,
  type ANetLocalViewEvent,
  type ANetLocalViewState,
} from "@/anet-services/domain/state.js";

export type ANetLocalActionResult<T> =
  | { readonly kind: "done"; readonly result: T }
  | { readonly kind: "offline" }
  | { readonly kind: "failed" };

export interface ANetLocalSetupResult {
  readonly result: ANetLocalOutcome;
  /** 全部步骤已就绪或本次完成。 */
  readonly ok: boolean;
  readonly steps: readonly ANetLocalSetupStep[];
}

export interface ANetLocalController {
  readonly state: ANetLocalViewState;
  /**
   * 只读（手机远控）：分区只显示核心的值，修改控件停用或隐藏。Host 另行拒绝手机的修改
   * （specs/anet-local-core-link.md「Mobile remote control」）。
   */
  readonly readOnly: boolean;
  /** 正在进行的修改：service:<key>、inference、node、try:<capability>、page。 */
  readonly pending: ReadonlySet<string>;
  changeService(change: ANetLocalServiceChange): Promise<ANetLocalActionResult<ANetLocalOutcome>>;
  changeInference(
    change: ANetLocalInferenceChange,
  ): Promise<ANetLocalActionResult<ANetLocalOutcome>>;
  setupNode(request?: ANetLocalSetupRequest): Promise<ANetLocalActionResult<ANetLocalSetupResult>>;
  tryService(request: ANetLocalTryRequest): Promise<ANetLocalActionResult<ANetLocalTryResult>>;
  openCorePage(page: ANetLocalCorePage): Promise<ANetLocalActionResult<ANetLocalOutcome>>;
  /** 立即重新检查核心（「再次检查」）。 */
  recheck(): void;
}

const READ_KINDS: readonly ANetLocalReadKind[] = [
  "core",
  "services",
  "inference",
  "node",
  "providers",
];

type ReadEvent = Exclude<ANetLocalViewEvent, { type: "offline" | "usage" }>;

const READERS: Readonly<
  Record<ANetLocalReadKind, (service: IANetLocalService) => Promise<ReadEvent>>
> = {
  core: async (service) => ({ type: "core", reply: await service.getCore() }),
  services: async (service) => ({ type: "services", reply: await service.getServices() }),
  inference: async (service) => ({ type: "inference", reply: await service.getInference() }),
  node: async (service) => ({ type: "node", reply: await service.getNode() }),
  providers: async (service) => ({ type: "providers", reply: await service.getProviders() }),
};

const emptySettled = (): Record<ANetLocalReadKind, number | null> => ({
  core: null,
  services: null,
  inference: null,
  node: null,
  providers: null,
});

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * 服务或模型分区的状态所有者（specs/anet-local-core-link.md「Reading」）。
 *
 * - 分区可见时按计划读取本分区需要的数据；展开的服务另读用量。不可见即清除所有计时器。
 * - 每类读取在上一次结束后才排下一次；乱序到达的旧应答按请求序号丢弃。
 * - 修改发送给核心，界面显示返回的读回值，不保留自己的副本。
 * - 不写磁盘、设置或数据库。
 */
export function useANetLocal(
  service: IANetLocalService,
  options: {
    readonly section: ANetLocalSectionId;
    readonly active: boolean;
    /** 展开的服务：读取它们最近 24 小时的用量。 */
    readonly expanded?: readonly string[];
    /** 只读（手机远控）：见 ANetLocalController.readOnly。 */
    readonly readOnly?: boolean;
  },
): ANetLocalController {
  const [state, dispatch] = useReducer(reduceANetLocalView, INITIAL_ANET_LOCAL_VIEW_STATE);
  const [pending, setPending] = useState<ReadonlySet<string>>(() => new Set());
  const requested = useRef<Record<string, number>>({});
  const applied = useRef<Record<string, number>>({});
  const settledAt = useRef(emptySettled());
  const readFailing = useRef(false);

  // 离线会清空分区数据：恢复后每类读取立即进行，而不是等上次读取后的剩余间隔。
  const applyOffline = useCallback((offline: ANetLocalOffline) => {
    settledAt.current = emptySettled();
    dispatch({ type: "offline", offline });
  }, []);

  /** 带序号的读取：旧应答被丢弃；RPC 层失败只在由好变坏时记一条日志。 */
  const runRead = useCallback(
    async (slot: string, load: () => Promise<ANetLocalViewEvent>): Promise<void> => {
      const sequence = (requested.current[slot] = (requested.current[slot] ?? 0) + 1);
      let event: ANetLocalViewEvent;
      try {
        event = await load();
        readFailing.current = false;
      } catch (error) {
        if (!readFailing.current) {
          logger.warn("[ANet] 读取 ANet Local 服务失败，下次读取时重试", {
            slot,
            error: errorText(error),
          });
        }
        readFailing.current = true;
        return;
      }
      if (sequence < (applied.current[slot] ?? 0)) return;
      applied.current[slot] = sequence;
      if (event.type !== "offline" && event.reply.state !== "connected") {
        applyOffline(event.reply);
        return;
      }
      dispatch(event);
    },
    [applyOffline],
  );

  const read = useCallback(
    async (kind: ANetLocalReadKind) => {
      try {
        await runRead(kind, () => READERS[kind](service));
      } finally {
        settledAt.current[kind] = Date.now();
      }
    },
    [runRead, service],
  );

  const readUsage = useCallback(
    (key: string) =>
      runRead(`usage:${key}`, async () => ({
        type: "usage",
        key,
        reply: await service.getServiceUsage({ key, hours: 24 }),
      })),
    [runRead, service],
  );

  const pollingClass = pollingClassOf({ visible: options.active, connection: state.connection });
  const inferenceBusy = inferenceBusyOf(state);

  useEffect(() => {
    const plan = pollingPlanOf({ pollingClass, section: options.section, inferenceBusy });
    const timers = new Set<ReturnType<typeof setTimeout>>();
    let disposed = false;
    for (const kind of READ_KINDS) {
      const interval = plan[kind];
      if (interval === null) continue;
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
  }, [inferenceBusy, options.section, pollingClass, read]);

  // 用量只读展开的服务，且只在核心声明了按服务的用量之后。
  const usageKeys = (options.expanded ?? []).join("\n");
  const usageSupported = state.core?.features.usage === true;
  useEffect(() => {
    if (pollingClass !== "online" || !usageSupported || usageKeys === "") return;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    let disposed = false;
    for (const key of usageKeys.split("\n")) {
      const arm = (delay: number) => {
        const timer = setTimeout(() => {
          timers.delete(timer);
          void readUsage(key).then(() => {
            if (!disposed) arm(ANET_LOCAL_USAGE_POLL_MS);
          });
        }, delay);
        timers.add(timer);
      };
      arm(0);
    }
    return () => {
      disposed = true;
      for (const timer of timers) clearTimeout(timer);
      timers.clear();
    };
  }, [pollingClass, readUsage, usageKeys, usageSupported]);

  /** 修改：标记进行中，离线时清空数据，RPC 失败记日志；成功时由 apply 写入读回的值。 */
  const runChange = useCallback(
    async <R extends { readonly state: "connected" }, T>(
      slot: string,
      call: () => Promise<R | ANetLocalOffline>,
      apply: (reply: R) => T,
    ): Promise<ANetLocalActionResult<T>> => {
      setPending((current) => new Set(current).add(slot));
      try {
        const reply = await call();
        if (reply.state !== "connected") {
          applyOffline(reply as ANetLocalOffline);
          return { kind: "offline" };
        }
        return { kind: "done", result: apply(reply as R) };
      } catch (error) {
        logger.warn("[ANet] ANet Local 修改失败", { slot, error: errorText(error) });
        return { kind: "failed" };
      } finally {
        setPending((current) => {
          const next = new Set(current);
          next.delete(slot);
          return next;
        });
      }
    },
    [applyOffline],
  );

  const changeService = useCallback(
    (change: ANetLocalServiceChange) =>
      runChange(
        `service:${change.key}`,
        () => service.changeService(change),
        (reply) => {
          dispatch({ type: "services", reply: { state: "connected", services: reply.services } });
          return reply.result;
        },
      ),
    [runChange, service],
  );

  const changeInference = useCallback(
    (change: ANetLocalInferenceChange) =>
      runChange(
        "inference",
        () => service.changeInference(change),
        (reply) => {
          dispatch({
            type: "inference",
            reply: { state: "connected", inference: reply.inference },
          });
          return reply.result;
        },
      ),
    [runChange, service],
  );

  const setupNode = useCallback(
    (request?: ANetLocalSetupRequest) =>
      runChange(
        "node",
        () => service.setupNode(request),
        (reply): ANetLocalSetupResult => {
          dispatch({ type: "node", reply: { state: "connected", node: reply.node } });
          return { result: reply.result, ok: reply.ok, steps: reply.steps };
        },
      ),
    [runChange, service],
  );

  const tryService = useCallback(
    (request: ANetLocalTryRequest) =>
      runChange(
        `try:${request.capability}`,
        () => service.tryService(request),
        (reply) => reply.result,
      ),
    [runChange, service],
  );

  const openCorePage = useCallback(
    (page: ANetLocalCorePage) =>
      runChange(
        "page",
        () => service.openCorePage({ page }),
        (reply) => reply.result,
      ),
    [runChange, service],
  );

  const recheck = useCallback(() => {
    void read("core");
  }, [read]);

  return {
    state,
    readOnly: options.readOnly === true,
    pending,
    changeService,
    changeInference,
    setupNode,
    tryService,
    openCorePage,
    recheck,
  };
}
