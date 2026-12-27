import { useCallback, useEffect, useRef, useState } from "react";
import type { BidStudioOverview, IBidStudioService } from "@/bid-studio/contract.js";
import { useOptionalBaseWorkspaceServices } from "@/hooks/useWorkspaceServices.js";

/** 标书评审只在桌面本机 Host 提供；远端工作区、Web 与手机返回 null。 */
export function useBidStudioService(): IBidStudioService | null {
  return useOptionalBaseWorkspaceServices()?.bidStudioService ?? null;
}

const POLL_MS = 1500;

export interface BidStudioController {
  readonly service: IBidStudioService;
  readonly overview: BidStudioOverview | null;
  readonly error: string | null;
  readonly clearError: () => void;
  readonly showError: (reason: unknown) => void;
  /** 作业结束或数据变化时递增，明细据此重新读取。 */
  readonly revision: number;
  /** 执行一次修改并刷新；失败时显示原因并返回 false。 */
  readonly run: (action: () => Promise<unknown>) => Promise<boolean>;
}

export function useBidStudio(service: IBidStudioService): BidStudioController {
  const [overview, setOverview] = useState<BidStudioOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const running = overview?.job?.state === "running";
  // 轮询与修改后的刷新可能交错返回：只采用最后发起的一次读取。
  const latest = useRef(0);

  const refresh = useCallback(async () => {
    latest.current += 1;
    const serial = latest.current;
    const next = await service.getOverview();
    if (serial === latest.current) setOverview(next);
  }, [service]);

  useEffect(() => {
    refresh().catch((reason: unknown) => setError(messageOf(reason)));
    setRevision((value) => value + 1);
    if (!running) return;
    const timer = setInterval(() => {
      refresh().catch(() => {
        // 单次读取失败由下一次轮询恢复。
      });
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [refresh, running]);

  const run = useCallback(
    async (action: () => Promise<unknown>) => {
      setError(null);
      try {
        await action();
        await refresh();
        setRevision((value) => value + 1);
        return true;
      } catch (reason) {
        setError(messageOf(reason));
        return false;
      }
    },
    [refresh],
  );
  const clearError = useCallback(() => setError(null), []);
  const showError = useCallback((reason: unknown) => setError(messageOf(reason)), []);
  return { service, overview, error, clearError, showError, revision, run };
}

const messageOf = (reason: unknown): string =>
  reason instanceof Error ? reason.message : String(reason);
