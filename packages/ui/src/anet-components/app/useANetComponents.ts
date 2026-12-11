import { useCallback, useEffect, useRef, useState } from "react";
import type {
  ANetComponentAction,
  ANetComponentActionResult,
  ANetComponentsStatus,
  ANetCoreAction,
  ANetCoreActionResult,
  ANetInstallableComponentId,
  IANetComponentsService,
} from "@/anet-components/contract.js";
import { ANET_COMPONENTS_ACTIVE_REFRESH_MS } from "@/anet-components/domain/components.js";
import { logger } from "@/logger.js";

export interface ANetComponentsController {
  readonly status: ANetComponentsStatus | null;
  /** 最近一次读取失败的原因；成功读取后清除。 */
  readonly loadError: string | null;
  /** 进行中的本人操作；同一时刻只有一个。 */
  readonly pending:
    | { readonly id: ANetInstallableComponentId; readonly action: ANetComponentAction }
    | { readonly id: "core"; readonly action: ANetCoreAction | "restore" }
    | null;
  readonly savingAutomatic: boolean;
  readonly savingKeepRunning: boolean;
  /** 每个组件最近一次操作的结果（分区打开期间）。 */
  readonly results: Partial<Record<ANetInstallableComponentId, ANetComponentActionResult>>;
  /** 本机核心最近一次操作的结果（分区打开期间）。 */
  readonly coreResult: ANetCoreActionResult | null;
  readonly refresh: () => void;
  readonly run: (id: ANetInstallableComponentId, action: ANetComponentAction) => Promise<void>;
  readonly setAutomatic: (enabled: boolean) => Promise<void>;
  readonly controlCore: (action: ANetCoreAction | "restore") => Promise<void>;
  readonly setKeepRunning: (enabled: boolean) => Promise<void>;
  readonly openPermissionSettings: (permission: string) => Promise<void>;
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * 「组件」分区的状态（specs/anet-components.md）：可见时读取一次；Host 正在自动运行或本机核心正在启动时
 * 每 2 秒再读，结束即停。旧请求的应答按序号丢弃。操作结束后立即重读。
 */
export function useANetComponents(
  service: IANetComponentsService,
  active: boolean,
): ANetComponentsController {
  const [status, setStatus] = useState<ANetComponentsStatus | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pending, setPending] = useState<ANetComponentsController["pending"]>(null);
  const [savingAutomatic, setSavingAutomatic] = useState(false);
  const [savingKeepRunning, setSavingKeepRunning] = useState(false);
  const [results, setResults] = useState<ANetComponentsController["results"]>({});
  const [coreResult, setCoreResult] = useState<ANetCoreActionResult | null>(null);
  const sequence = useRef(0);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const load = useCallback(async () => {
    const current = ++sequence.current;
    try {
      const next = await service.getStatus();
      if (!mounted.current || current !== sequence.current) return;
      setStatus(next);
      setLoadError(null);
    } catch (error) {
      if (!mounted.current || current !== sequence.current) return;
      logger.warn("[anet-components] status unavailable", { error: messageOf(error) });
      setLoadError(messageOf(error));
    }
  }, [service]);

  useEffect(() => {
    if (active) void load();
  }, [active, load]);

  // 自动运行进行中或本机核心正在启动时每 2 秒重读，结束即停。
  const automaticRunning =
    status?.activity?.state === "running" || status?.core.state === "starting";
  useEffect(() => {
    if (!active || !automaticRunning) return undefined;
    const timer = window.setTimeout(() => void load(), ANET_COMPONENTS_ACTIVE_REFRESH_MS);
    return () => window.clearTimeout(timer);
  }, [active, automaticRunning, load, status]);

  const run = useCallback(
    async (id: ANetInstallableComponentId, action: ANetComponentAction) => {
      setPending({ id, action });
      try {
        const result =
          action === "install"
            ? await service.install({ id })
            : action === "repair"
              ? await service.repair({ id })
              : await service.uninstall({ id });
        if (mounted.current) setResults((previous) => ({ ...previous, [id]: result }));
      } catch (error) {
        logger.warn("[anet-components] action failed", { id, action, error: messageOf(error) });
        if (mounted.current) {
          setResults((previous) => ({
            ...previous,
            [id]: {
              id,
              action,
              outcome: "failed",
              steps: [
                { step: "check", outcome: "failed", code: "io-error", detail: messageOf(error) },
              ],
            },
          }));
        }
      } finally {
        if (mounted.current) setPending(null);
        await load();
      }
    },
    [load, service],
  );

  const setAutomatic = useCallback(
    async (enabled: boolean) => {
      setSavingAutomatic(true);
      try {
        await service.setAutomatic({ enabled });
      } catch (error) {
        logger.warn("[anet-components] automatic setting not saved", { error: messageOf(error) });
      } finally {
        if (mounted.current) setSavingAutomatic(false);
        await load();
      }
    },
    [load, service],
  );

  const controlCore = useCallback(
    async (action: ANetCoreAction | "restore") => {
      setPending({ id: "core", action });
      try {
        const result =
          action === "restore"
            ? await service.restoreStandalone()
            : await service.controlCore({ action });
        if (mounted.current) setCoreResult(result);
      } catch (error) {
        logger.warn("[anet-components] local core action failed", {
          action,
          error: messageOf(error),
        });
        if (mounted.current && status) {
          setCoreResult({
            action,
            outcome: "failed",
            steps: [
              { step: "start-core", outcome: "failed", code: "io-error", detail: messageOf(error) },
            ],
            core: status.core,
          });
        }
      } finally {
        if (mounted.current) setPending(null);
        await load();
      }
    },
    [load, service, status],
  );

  const setKeepRunning = useCallback(
    async (enabled: boolean) => {
      setSavingKeepRunning(true);
      try {
        await service.setCoreKeepRunning({ enabled });
      } catch (error) {
        logger.warn("[anet-components] keep-running setting not saved", {
          error: messageOf(error),
        });
      } finally {
        if (mounted.current) setSavingKeepRunning(false);
        await load();
      }
    },
    [load, service],
  );

  const openPermissionSettings = useCallback(
    async (permission: string) => {
      try {
        await service.openCorePermissionSettings({ permission });
      } catch (error) {
        logger.warn("[anet-components] system settings not opened", {
          permission,
          error: messageOf(error),
        });
      }
    },
    [service],
  );

  const refresh = useCallback(() => void load(), [load]);

  return {
    status,
    loadError,
    pending,
    savingAutomatic,
    savingKeepRunning,
    results,
    coreResult,
    refresh,
    run,
    setAutomatic,
    controlCore,
    setKeepRunning,
    openPermissionSettings,
  };
}
