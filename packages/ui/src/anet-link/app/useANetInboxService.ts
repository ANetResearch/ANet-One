import type { IANetInboxService } from "@anet-one/services";
import { useOptionalBaseWorkspaceServices } from "@/hooks/useWorkspaceServices.js";

/**
 * 本机 ANet Inbox 服务：只取窗口 base attachment（本机 Host）上的服务，远端 workspace 激活时
 * 也不变——Inbox 属于这台电脑。手机远控连接声明该能力，得到 Host 的受限实例（不能允许高风险
 * 请求）。连接未声明该能力时（远端 Host）返回 null，入口隐藏。
 */
export function useANetInboxService(): IANetInboxService | null {
  return useOptionalBaseWorkspaceServices()?.anetInboxService ?? null;
}
