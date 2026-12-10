import type { AppUsageHeatmapCell } from "@anet-one/shared";
import { ControlHintTooltip } from "@/ControlHintTooltip.js";
import { cn } from "@/components/lib/utils.js";
import { HeatDot } from "@/lieflat/index.js";

export type TokenActivityMode = "daily" | "weekly" | "cumulative";

export interface HeatmapDisplayCell {
  key: string;
  tooltipTitle?: string;
  level: AppUsageHeatmapCell["level"];
  hasUsage: boolean;
  columnHover: boolean;
  /** 整张热力图唯一的峰值（最忙的一天），以品牌红虚线圈标出。 */
  peak?: boolean;
}

export interface HeatmapDisplayColumn {
  key: string;
  monthDate: string;
  tooltipTitle: string | null;
  cells: HeatmapDisplayCell[];
}

export function HeatmapColumn({
  column,
  mode,
}: {
  column: HeatmapDisplayColumn;
  mode: TokenActivityMode;
}) {
  const node = (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-1",
        mode !== "daily" && "group/usage-heatmap-column",
      )}
    >
      {column.cells.map((cell) => (
        <HeatmapCell key={cell.key} cell={cell} />
      ))}
    </div>
  );

  if (!column.tooltipTitle) {
    return node;
  }

  return <ControlHintTooltip title={column.tooltipTitle}>{node}</ControlHintTooltip>;
}

/**
 * 一格一天（lieflat L17 Calendar Heat）：点面积随档位递增，静默的一天留一粒小点，
 * 峰值加品牌红虚线圈；格子本身仍是网格里的正方形，提示与悬停照旧。
 */
function HeatmapCell({ cell }: { cell: HeatmapDisplayCell }) {
  const node = (
    <div
      className={cn(
        "aspect-square w-full min-w-0 rounded-full p-px transition-transform hover:scale-110 hover:bg-surface-hover",
        cell.columnHover && "group-hover/usage-heatmap-column:bg-surface-hover",
      )}
      data-usage-heatmap-cell={cell.hasUsage ? "used" : "quiet"}
    >
      <HeatDot level={cell.level} {...(cell.peak ? { emphasis: true } : {})} />
    </div>
  );

  if (cell.tooltipTitle) {
    return <ControlHintTooltip title={cell.tooltipTitle}>{node}</ControlHintTooltip>;
  }

  return node;
}
