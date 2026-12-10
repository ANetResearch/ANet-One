// 通用状态圆点：tone 映射样式，spinning 用旋转 loader。复用于设置页多处状态指示
// (McpServerList 的连接态、Computer Use 的权限 / Helper 运行态)，统一圆点样式，避免各处重写。
// 品牌标准不以颜色表达状态：正常为实心前景色，提示为实心次要色，错误为空心圆；旁边的文字说明含义。
import { CircleIcon, LoaderCircle } from "lucide-react";

export type StatusDotTone = "green" | "amber" | "red" | "muted" | "subtle";

const TONE_CLASS: Record<StatusDotTone, string> = {
  green: "text-foreground fill-current",
  amber: "text-foreground-subtle fill-current",
  red: "text-foreground fill-transparent",
  muted: "text-muted-foreground fill-current",
  subtle: "text-foreground-subtle fill-current",
};

export function StatusDot({ tone, spinning }: { tone: StatusDotTone; spinning?: boolean }) {
  const color = TONE_CLASS[tone];
  if (spinning) {
    return <LoaderCircle className={`size-3 animate-spin ${color}`} />;
  }
  return <CircleIcon className={`size-2 ${color}`} />;
}
