import type { IANetLocalService } from "@anet-one/services";
import { useOptionalBaseWorkspaceServices } from "@/hooks/useWorkspaceServices.js";

/**
 * 本机核心 ANet Local 的服务：只取窗口 base attachment（本机 Host）上的服务，远端 workspace
 * 激活时也不变——ANet Local 属于这台电脑。连接未声明该能力时返回 null，分区不出现。
 */
export function useANetLocalService(): IANetLocalService | null {
  return useOptionalBaseWorkspaceServices()?.anetLocalService ?? null;
}
