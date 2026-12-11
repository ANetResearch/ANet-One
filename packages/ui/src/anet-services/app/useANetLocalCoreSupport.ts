import { useEffect, useState } from "react";
import type { IANetLocalService } from "@/anet-services/contract.js";
import { logger } from "@/logger.js";

export type ANetLocalCoreSupport = "unknown" | "supported" | "unsupported";

/**
 * 本机核心是否在这台电脑的 Host 上存在（只读一次 getCore：不支持的系统不连接、立即应答）。
 * 手机远控时同样问的是电脑的 Host。
 */
export function useANetLocalCoreSupport(service: IANetLocalService | null): ANetLocalCoreSupport {
  const [support, setSupport] = useState<ANetLocalCoreSupport>("unknown");
  useEffect(() => {
    if (!service) return undefined;
    let cancelled = false;
    void service.getCore().then(
      (reply) => {
        if (!cancelled) setSupport(reply.state === "unsupported" ? "unsupported" : "supported");
      },
      (error: unknown) => {
        logger.warn("[ANet] 无法判断本机核心是否可用", {
          error: error instanceof Error ? error.message : String(error),
        });
        if (!cancelled) setSupport("supported");
      },
    );
    return () => {
      cancelled = true;
    };
  }, [service]);
  return support;
}
