import type { ANetComponentsNoticeProps } from "@/anet-components/contract.js";
import { useANetComponentsNotice } from "@/anet-components/app/useANetComponentsNotice.js";

/**
 * 首次启动提示（specs/anet-components.md「First launch」）：Host 自动安装组件时显示一条不阻塞的提示，
 * 链接到「设置 › ANet › 组件」（ia-spec 2.8.5）。只渲染提示，不占布局；每个窗口挂载一次。
 */
export function ANetComponentsNotice({ service, onOpenComponents }: ANetComponentsNoticeProps) {
  useANetComponentsNotice(service, onOpenComponents);
  return null;
}
