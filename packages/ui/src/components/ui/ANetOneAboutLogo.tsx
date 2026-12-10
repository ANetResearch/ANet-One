import { ANetBadge, ANetMark } from "@/components/ui/ANetMark.js";

/** 关于页与登录页的产品标志：ANet 对话气泡标志。 */
export function ANetOneAboutLogo({ className }: { className?: string }) {
  return <ANetMark className={className} />;
}

/** 横版标志：Agent Network 铭牌（品牌标准不允许重排字标）。 */
export function ANetOneWordmarkLogo({ className }: { className?: string }) {
  return <ANetBadge className={className} />;
}
