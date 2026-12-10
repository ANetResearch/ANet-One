import type { ANetOneAppLogoProps } from "@/components/mobile-ui/contract.js";
import { cn } from "@/components/lib/utils.js";
import appLogoUrl from "@/assets/brand/anet-smiley-dark.svg";

/**
 * 应用标志：ANet 对话气泡标志（自带颜色，深浅主题通用）。
 * 装饰性图片：调用方负责在旁边给出可读的品牌文字，避免屏幕阅读器重复朗读。
 */
export function ANetOneAppLogo({ className }: ANetOneAppLogoProps) {
  return (
    <img
      src={appLogoUrl}
      alt=""
      aria-hidden="true"
      draggable={false}
      // 稳定的测试/E2E 钩子：打包器可能把 SVG 内联为 data URL，不能靠文件名断言。
      data-app-logo="anetone"
      className={cn("shrink-0 select-none object-contain", className)}
    />
  );
}
