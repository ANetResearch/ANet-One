import type { IANetComponentsService } from "@anet-one/services";
import { useOptionalBaseWorkspaceServices } from "@/hooks/useWorkspaceServices.js";

/**
 * 本机 Host 的组件服务：只取窗口 base attachment 上的服务（组件装在这台电脑上），远端 workspace
 * 激活时也不变。连接未声明该能力时（Web、远端 Host、手机远控）返回 null，分区与提示都不显示。
 */
export function useANetComponentsService(): IANetComponentsService | null {
  return useOptionalBaseWorkspaceServices()?.anetComponentsService ?? null;
}
