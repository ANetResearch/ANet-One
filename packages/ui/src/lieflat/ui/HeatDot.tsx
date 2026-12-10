/**
 * 日历热力的单元（lieflat L17 Calendar Heat / F10 Dot Heat）：一格一天，点面积随档位递增
 * （半径按平方根换算，面积才与档位成正比），静默的一天留一粒小点；峰值加品牌红虚线圈。
 * 单元自身是正方形的 SVG，网格与提示由调用方排布。
 */

import type { HeatDotProps, HeatLevel } from "@/lieflat/contract.js";
import { LIEFLAT_COLOR, lieflatToneColor } from "@/lieflat/domain/tokens.js";
import { cn } from "@/components/lib/utils.js";

/** 档位 → 灰阶：越忙越重（lieflat：最重要 = 最黑，深色主题里反转为最亮）。 */
const LEVEL_TONE: Record<Exclude<HeatLevel, 0>, number> = { 1: 4, 2: 2, 3: 1, 4: 0 };

/** 档位 → 半径（viewBox 10×10）：r = 1.2 + 1.75·√level，最大 4.7，留出峰值圈的位置。 */
export function heatDotRadius(level: HeatLevel): number {
  return level === 0 ? 0.8 : 1.2 + Math.sqrt(level) * 1.75;
}

export function HeatDot({ level, emphasis = false, className }: HeatDotProps) {
  const radius = heatDotRadius(level);
  return (
    <svg
      aria-hidden="true"
      className={cn("block size-full overflow-visible", className)}
      data-level={level}
      focusable="false"
      viewBox="0 0 10 10"
    >
      <circle
        cx={5}
        cy={5}
        fill={level === 0 ? LIEFLAT_COLOR.grid : lieflatToneColor(LEVEL_TONE[level])}
        r={radius}
      />
      {emphasis ? (
        <circle
          cx={5}
          cy={5}
          data-testid="lieflat-heat-peak"
          fill="none"
          r={radius + 1.4}
          stroke={LIEFLAT_COLOR.emphasis}
          strokeDasharray="1.3 1"
          strokeWidth={0.9}
        />
      ) : null}
    </svg>
  );
}
