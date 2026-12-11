import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import type {
  ANetLocalCardSettings,
  ANetLocalCardSettingsChange,
  ANetLocalCheckResult,
  ANetLocalDeviceChange,
  ANetLocalEngineChange,
  ANetLocalInferenceChange,
  ANetLocalMemoryMatch,
  ANetLocalNodeAction,
  ANetLocalOffline,
  ANetLocalOutcome,
  ANetLocalPairOffer,
  ANetLocalProviderChange,
  ANetLocalProviderId,
  ANetLocalServiceChange,
  ANetLocalSetupRequest,
  ANetLocalSetupStep,
  ANetLocalStorageChange,
  ANetLocalTryRequest,
  ANetLocalTryResult,
  IANetLocalService,
} from "@anet-one/services";
import { logger } from "@/logger.js";
import {
  ANET_LOCAL_CHANGES_RETRY_MS,
  ANET_LOCAL_READ_KINDS,
  ANET_LOCAL_USAGE_POLL_MS,
  changesActionOf,
  firstPollDelay,
  pollingClassOf,
  pollingPlanOf,
  type ANetLocalReadKind,
  type ANetLocalSectionId,
} from "@/anet-services/domain/polling.js";
import {
  INITIAL_ANET_LOCAL_VIEW_STATE,
  inferenceBusyOf,
  pairingActiveOf,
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
  /**
   * 正在进行的修改：service:<key>、inference、node、try:<capability>、devices、device:<id>、
   * card:<id>、provider:<id>、test:<id>、engine:<id>、storage、search、node-action。
   */
  readonly pending: ReadonlySet<string>;
  changeService(change: ANetLocalServiceChange): Promise<ANetLocalActionResult<ANetLocalOutcome>>;
  changeInference(
    change: ANetLocalInferenceChange,
  ): Promise<ANetLocalActionResult<ANetLocalOutcome>>;
  setupNode(request?: ANetLocalSetupRequest): Promise<ANetLocalActionResult<ANetLocalSetupResult>>;
  tryService(request: ANetLocalTryRequest): Promise<ANetLocalActionResult<ANetLocalTryResult>>;
  /** 设备与配对；创建手机配对码时 offer 为新的配对码（含二维码），否则为 null。 */
  changeDevices(change: ANetLocalDeviceChange): Promise<
    ANetLocalActionResult<{
      readonly result: ANetLocalOutcome;
      readonly offer: ANetLocalPairOffer | null;
    }>
  >;
  readCardSettings(id: string): Promise<ANetLocalActionResult<ANetLocalCardSettings | null>>;
  changeCardSettings(change: ANetLocalCardSettingsChange): Promise<
    ANetLocalActionResult<{
      readonly result: ANetLocalOutcome;
      readonly card: ANetLocalCardSettings | null;
    }>
  >;
  /** 服务商的设置与密钥。密钥只经此发送一次，控制器不保存它，状态中只有核心读回的「已配置」。 */
  changeProvider(change: ANetLocalProviderChange): Promise<ANetLocalActionResult<ANetLocalOutcome>>;
  testProvider(
    provider: ANetLocalProviderId,
  ): Promise<
    ANetLocalActionResult<ANetLocalCheckResult<{ readonly reply: string; readonly ms: number }>>
  >;
  changeEngine(change: ANetLocalEngineChange): Promise<ANetLocalActionResult<ANetLocalOutcome>>;
  changeStorage(change: ANetLocalStorageChange): Promise<ANetLocalActionResult<ANetLocalOutcome>>;
  searchMemory(
    query: string,
  ): Promise<
    ANetLocalActionResult<ANetLocalCheckResult<{ readonly items: readonly ANetLocalMemoryMatch[] }>>
  >;
  changeNode(action: ANetLocalNodeAction): Promise<ANetLocalActionResult<ANetLocalOutcome>>;
  /** 立即重新检查核心（「再次检查」）。 */
  recheck(): void;
}

type ReadEvent = Exclude<ANetLocalViewEvent, { type: "offline" | "usage" | "attention" }>;

type Reader = (service: IANetLocalService, options: { usageHours: number }) => Promise<ReadEvent>;

const READERS: Readonly<Record<ANetLocalReadKind, Reader>> = {
  core: async (service) => ({ type: "core", reply: await service.getCore() }),
  services: async (service) => ({ type: "services", reply: await service.getServices() }),
  inference: async (service) => ({ type: "inference", reply: await service.getInference() }),
  node: async (service) => ({ type: "node", reply: await service.getNode() }),
  providers: async (service) => ({ type: "providers", reply: await service.getProviders() }),
  engines: async (service) => ({ type: "engines", reply: await service.getEngines() }),
  devices: async (service) => ({ type: "devices", reply: await service.getDevices() }),
  storage: async (service) => ({ type: "storage", reply: await service.getStorage() }),
  diagnostics: async (service) => ({
    type: "diagnostics",
    reply: await service.getDiagnostics(),
  }),
  usageReport: async (service, options) => ({
    type: "usageReport",
    reply: await service.getUsage({ hours: options.usageHours }),
  }),
};

const emptySettled = (): Record<ANetLocalReadKind, number | null> => ({
  core: null,
  services: null,
  inference: null,
  node: null,
  providers: null,
  engines: null,
  devices: null,
  storage: null,
  diagnostics: null,
  usageReport: null,
});

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * 本机核心分区的状态所有者（specs/anet-local-core-link.md「Reading」）。
 *
 * - 分区可见时按计划读取本分区需要的数据；展开的服务另读用量。不可见即清除所有计时器。
 * - 核心提供变化通知时以长轮询等待变化，变化立即触发本分区的重读；固定间隔放慢为兜底。
 * - 每类读取在上一次结束后才排下一次；乱序到达的旧应答按请求序号丢弃。
 * - 修改发送给核心，界面显示返回的读回值，不保留自己的副本；服务商密钥不进入任何状态。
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
    /** 诊断分区的用量时段（小时），缺省 24。 */
    readonly usageHours?: number;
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
          logger.warn("[ANet] 读取本机核心失败，下次读取时重试", {
            slot,
            error: errorText(error),
          });
        }
        readFailing.current = true;
        return;
      }
      if (sequence < (applied.current[slot] ?? 0)) return;
      applied.current[slot] = sequence;
      if (
        event.type !== "offline" &&
        event.type !== "attention" &&
        event.reply.state !== "connected"
      ) {
        applyOffline(event.reply);
        return;
      }
      dispatch(event);
    },
    [applyOffline],
  );

  const usageHours = options.usageHours ?? 24;
  const read = useCallback(
    async (kind: ANetLocalReadKind) => {
      try {
        await runRead(kind, () => READERS[kind](service, { usageHours }));
      } finally {
        settledAt.current[kind] = Date.now();
      }
    },
    [runRead, service, usageHours],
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
  const pairingActive = pairingActiveOf(state);
  const changesSupported = state.core?.features.changes === true;

  useEffect(() => {
    const plan = pollingPlanOf({
      pollingClass,
      section: options.section,
      inferenceBusy,
      pairingActive,
      changes: changesSupported,
    });
    const timers = new Set<ReturnType<typeof setTimeout>>();
    let disposed = false;
    for (const kind of ANET_LOCAL_READ_KINDS) {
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
  }, [changesSupported, inferenceBusy, options.section, pairingActive, pollingClass, read]);

  // 变化通知（0.3.0）：长轮询等待核心的变化，变化或核心重新启动时立即重读本分区的数据。
  useEffect(() => {
    if (pollingClass !== "online" || !changesSupported) return undefined;
    let disposed = false;
    let seq: number | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const reads = pollingPlanOf({
      pollingClass,
      section: options.section,
      inferenceBusy: false,
    });
    const reload = () => {
      for (const kind of ANET_LOCAL_READ_KINDS) {
        if (reads[kind] !== null) void read(kind);
      }
    };
    const loop = async (): Promise<void> => {
      while (!disposed) {
        try {
          const reply = await service.waitForChanges({ since: seq });
          if (disposed) return;
          if (reply.state !== "connected" || reply.changes === null) return;
          const { changes } = reply;
          if (
            changesActionOf({ previousSeq: seq, seq: changes.seq, changed: changes.changed }) ===
            "reload"
          ) {
            reload();
          }
          seq = changes.seq;
          dispatch({ type: "attention", attention: changes.attention });
        } catch (error) {
          if (disposed) return;
          logger.warn("[ANet] 本机核心的变化通知中断，稍后重试", { error: errorText(error) });
          seq = null;
          await new Promise<void>((resolve) => {
            timer = setTimeout(resolve, ANET_LOCAL_CHANGES_RETRY_MS);
          });
        }
      }
    };
    void loop();
    return () => {
      disposed = true;
      if (timer) clearTimeout(timer);
    };
  }, [changesSupported, options.section, pollingClass, read, service]);

  // 诊断分区换了用量时段：立即按新的时段读取（只在时段改变时；定时读取由上面的计划负责）。
  const usageSection = options.section === "diagnostics";
  const readHours = useRef(usageHours);
  useEffect(() => {
    if (readHours.current === usageHours) return;
    readHours.current = usageHours;
    if (pollingClass === "online" && usageSection) void read("usageReport");
  }, [pollingClass, read, usageHours, usageSection]);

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
        logger.warn("[ANet] 本机核心的修改失败", { slot, error: errorText(error) });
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

  const changeDevices = useCallback(
    (change: ANetLocalDeviceChange) =>
      runChange(
        "id" in change ? `device:${change.id}` : "devices",
        () => service.changeDevices(change),
        (reply) => {
          dispatch({ type: "devices", reply: { state: "connected", devices: reply.devices } });
          return { result: reply.result, offer: reply.offer };
        },
      ),
    [runChange, service],
  );

  const readCardSettings = useCallback(
    (id: string) =>
      runChange(
        `card:${id}`,
        () => service.getCardSettings({ id }),
        (reply) => reply.card,
      ),
    [runChange, service],
  );

  const changeCardSettings = useCallback(
    (change: ANetLocalCardSettingsChange) =>
      runChange(
        `card:${change.id}`,
        () => service.changeCardSettings(change),
        (reply) => ({ result: reply.result, card: reply.card }),
      ),
    [runChange, service],
  );

  // 密钥只作为参数经过这里发往 Host；应答中没有密钥，状态只写入读回的服务商设置。
  const changeProvider = useCallback(
    (change: ANetLocalProviderChange) =>
      runChange(
        `provider:${change.provider}`,
        () => service.changeProvider(change),
        (reply) => {
          dispatch({
            type: "providers",
            reply: { state: "connected", providers: reply.providers },
          });
          return reply.result;
        },
      ),
    [runChange, service],
  );

  const testProvider = useCallback(
    (provider: ANetLocalProviderId) =>
      runChange(
        `test:${provider}`,
        () => service.testProvider({ provider }),
        (reply) => reply.result,
      ),
    [runChange, service],
  );

  const changeEngine = useCallback(
    (change: ANetLocalEngineChange) =>
      runChange(
        `engine:${change.engine}`,
        () => service.changeEngine(change),
        (reply) => {
          dispatch({ type: "engines", reply: { state: "connected", engines: reply.engines } });
          return reply.result;
        },
      ),
    [runChange, service],
  );

  const changeStorage = useCallback(
    (change: ANetLocalStorageChange) =>
      runChange(
        "storage",
        () => service.changeStorage(change),
        (reply) => {
          dispatch({ type: "storage", reply: { state: "connected", storage: reply.storage } });
          return reply.result;
        },
      ),
    [runChange, service],
  );

  const searchMemory = useCallback(
    (query: string) =>
      runChange(
        "search",
        () => service.searchMemory({ query }),
        (reply) => reply.result,
      ),
    [runChange, service],
  );

  const changeNode = useCallback(
    (action: ANetLocalNodeAction) =>
      runChange(
        "node-action",
        () => service.changeNode({ action }),
        (reply) => {
          dispatch({ type: "node", reply: { state: "connected", node: reply.node } });
          void read("diagnostics");
          return reply.result;
        },
      ),
    [read, runChange, service],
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
    changeDevices,
    readCardSettings,
    changeCardSettings,
    changeProvider,
    testProvider,
    changeEngine,
    changeStorage,
    searchMemory,
    changeNode,
    recheck,
  };
}
