import type { ReactNode } from "react";
import { cn } from "@/components/lib/utils.js";

interface ThemeHeroPalette {
  panel: string;
  heading: string;
  description: string;
}

/**
 * 展示区域（登录页、引导页、插件详情页头）的配色：品牌标准的点阵画布，文字取主题前景色，
 * 深浅主题共用同一组令牌（见 anet-brand.css）。
 */
const THEME_HERO_PALETTE: ThemeHeroPalette = {
  panel: "anet-dot-grid",
  heading: "text-foreground",
  description: "text-foreground-subtle",
};

export function useResolvedThemeHeroPalette(): ThemeHeroPalette {
  return THEME_HERO_PALETTE;
}

export function ThemeHeroVisual(props: {
  className?: string;
  contentClassName?: string;
  children?: ReactNode;
}) {
  const palette = useResolvedThemeHeroPalette();

  return (
    <div className={cn("relative overflow-hidden", palette.panel, props.className)}>
      {props.children ? (
        <div className={cn("relative z-10", props.contentClassName)}>{props.children}</div>
      ) : null}
    </div>
  );
}
