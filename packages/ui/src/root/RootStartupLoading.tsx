import type { ReactNode } from "react";
import { ANetMark } from "@/components/ui/ANetMark.js";
import { cn } from "@/components/lib/utils.js";

interface RootStartupLoadingProps {
  label: string;
  children?: ReactNode;
  busy?: boolean;
}

export function RootStartupLoading({ label, children, busy = true }: RootStartupLoadingProps) {
  return (
    <div
      // Web 端全局 html/body/#root 为 Electron 透明背景让路，React 接管后会替换 HTML 启动壳。
      // 这里必须由阻塞态自身承接主题背景，否则远控链接会在 Root 恢复期间继续露出浏览器白底。
      className="flex h-full min-h-dvh flex-col items-center justify-center gap-6 bg-background text-foreground"
      role="status"
      aria-busy={busy}
      aria-label={label}
      data-testid="root-startup-loading"
    >
      <ANetOneStartupLogoBadge />
      {children}
    </div>
  );
}

/** 初始化、标题栏与引导共用的产品标志：ANet 对话气泡标志，不加底板。 */
export function ANetOneStartupLogoBadge({
  animated = true,
  size = "default",
}: {
  animated?: boolean;
  size?: "default" | "titlebar";
}) {
  return (
    <div
      data-desktop-logo-badge={size === "titlebar" ? "true" : undefined}
      className={cn(
        "relative flex items-center justify-center",
        size === "titlebar" ? "size-5" : "size-24",
      )}
    >
      <ANetMark
        className={cn(
          size === "titlebar" ? "size-5" : "size-20",
          animated && "motion-safe:animate-[pulse_1.8s_var(--anet-motion-ease)_3s_infinite]",
        )}
      />
    </div>
  );
}
