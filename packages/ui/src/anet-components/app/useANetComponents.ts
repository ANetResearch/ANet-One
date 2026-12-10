import { useCallback, useEffect, useRef, useState } from "react";
import type {
  ANetComponentAction,
  ANetComponentActionResult,
  ANetComponentId,
  ANetComponentsStatus,
  IANetComponentsService,
} from "@/anet-components/contract.js";
import { ANET_COMPONENTS_ACTIVE_REFRESH_MS } from "@/anet-components/domain/components.js";
import { logger } from "@/logger.js";

export interface ANetComponentsController {
  readonly status: ANetComponentsStatus | null;
  /** 最近一次读取失败的原因；成功读取后清除。 */
  readonly loadError: string | null;
  /** 进行中的本人操作；同一时刻只有一个。 */
  readonly pending: { readonly id: ANetComponentId; readonly action: ANetComponentAction } | null;
  readonly savingAutomatic: boolean;
  /** 每个组件最近一次操作的结果（分区打开期间）。 */
  readonly results: Partial<Record<ANetComponentId, ANetComponentActionResult>>;
  readonly refresh: () => void;
  readonly run: (id: ANetComponentId, action: ANetComponentAction) => Promise<void>;
  readonly setAutomatic: (enabled: boolean) => Promise<void>;
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * 「组件」分区的状态（specs/anet-components.md）：可见时读取一次；Host 正在自动安装时每 2 秒再读，
 * 结束即停。旧请求的应答按序号丢弃。操作结束后立即重读。
 */
export function useANetComponents(
  service: IANetComponentsService,
  active: boolean,
): ANetComponentsController {
  const [status, setStatus] = useState<ANetComponentsStatus | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pending, setPending] = useState<ANetComponentsController["pending"]>(null);
  const [savingAutomatic, setSavingAutomatic] = useState(false);
  const [results, setResults] = useState<ANetComponentsController["results"]>({});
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

  const automaticRunning = status?.activity?.state === "running";
  useEffect(() => {
    if (!active || !automaticRunning) return undefined;
    const timer = window.setTimeout(() => void load(), ANET_COMPONENTS_ACTIVE_REFRESH_MS);
    return () => window.clearTimeout(timer);
  }, [active, automaticRunning, load, status]);

  const run = useCallback(
    async (id: ANetComponentId, action: ANetComponentAction) => {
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

  const refresh = useCallback(() => void load(), [load]);

  return { status, loadError, pending, savingAutomatic, results, refresh, run, setAutomatic };
}
