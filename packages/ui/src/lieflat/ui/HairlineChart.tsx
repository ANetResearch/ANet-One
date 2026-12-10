/**
 * 发丝坐标图：折线（F2 Hairline Line）、横档柱（F1 Rung Bars）、铅垂散点（F8 Plumb Scatter）。
 *
 * - 按容器真实像素排版（不缩放 viewBox），窄侧板里刻度字号不变；
 * - 序列身份同时由灰阶、线型与点形给出，品牌红只给一个峰值；
 * - 指针悬停或键盘左右键（Home / End 到两端，Esc 收起）逐点读数，读数同时进入礼貌播报区；
 * - 只有新挂载的点淡入一次（250 毫秒，减少动态效果时关闭），已有的点与折线不重画动画。
 */

import { useCallback, useMemo, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { HairlineChartProps, HairlineSeries } from "@/lieflat/contract.js";
import {
  computeHairlineLayout,
  nearestPointIndex,
  seriesValue,
} from "@/lieflat/domain/hairlineLayout.js";
import {
  ActiveMark,
  BaselineMark,
  CalendarFloor,
  LedgerGrid,
  LineMarks,
  PeakMark,
  PlumbMarks,
  RungMarks,
  XAxisLabels,
} from "@/lieflat/ui/HairlineMarks.js";
import {
  ChartLiveText,
  ChartReadout,
  readoutSpeech,
  type ChartReadoutRow,
} from "@/lieflat/ui/ChartReadout.js";
import { SeriesSwatch } from "@/lieflat/ui/SeriesSwatch.js";
import { useMeasuredWidth } from "@/lieflat/ui/useMeasuredWidth.js";
import { cn } from "@/components/lib/utils.js";

/** 首帧与测试环境的宽度（与原图表容器的初始尺寸一致）。 */
const FALLBACK_WIDTH = 320;
/** 刻度标签字号（text-ui-sm）：只用于避让估算。 */
const TICK_FONT_PX = 12;
const Y_AXIS_WIDTH = 44;

const defaultFormatValue = (value: number) => value.toLocaleString();
const defaultFormatTick = (value: number) => String(value);

/**
 * 量宽的盒子：`contain: inline-size` 让按像素画出的 SVG 不再撑大网格或弹性布局里的父级，
 * 否则父级会按上一次的图宽排版，图在窄布局里永远缩不回去。
 */
const MEASURED_BOX_CLASS = "relative w-full min-w-0 [contain:inline-size]";

export function HairlineChart({
  kind,
  series,
  points,
  xType = "category",
  yScale = "linear",
  yDomain,
  height,
  compact = false,
  showYAxis = !compact,
  minLabelGap = 16,
  preserveEnds = false,
  dots = true,
  baseline,
  peak,
  formatValue = defaultFormatValue,
  formatXTick = defaultFormatTick,
  formatYTick = defaultFormatTick,
  readoutTitle,
  readoutFilter,
  ariaLabel,
  className,
}: HairlineChartProps) {
  const [containerRef, width] = useMeasuredWidth<HTMLDivElement>(FALLBACK_WIDTH);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const layout = useMemo(
    () =>
      computeHairlineLayout({
        width,
        height,
        kind,
        series,
        points,
        xType,
        yScale,
        yDomain,
        showXAxis: !compact,
        showYAxis: !compact && showYAxis,
        yAxisWidth: Y_AXIS_WIDTH,
        fontPx: TICK_FONT_PX,
        minLabelGap,
        preserveEnds,
        formatXTick,
        formatYTick,
        padding: compact
          ? { top: 4, right: 4, bottom: 4, left: 4 }
          : { top: peak ? 18 : 8, right: 8, bottom: 0, left: 0 },
      }),
    [
      width,
      height,
      kind,
      series,
      points,
      xType,
      yScale,
      yDomain,
      compact,
      showYAxis,
      minLabelGap,
      preserveEnds,
      formatXTick,
      formatYTick,
      peak,
    ],
  );

  const activePoint = activeIndex === null ? undefined : points[activeIndex];
  const readoutRows = useMemo<ChartReadoutRow[]>(() => {
    if (!activePoint) return [];
    const rows: ChartReadoutRow[] = [];
    for (const entry of series) {
      const value = seriesValue(activePoint, entry.key);
      if (value === null || (readoutFilter && !readoutFilter(value, entry))) continue;
      rows.push({
        key: entry.key,
        swatch: <SeriesSwatch tone={entry.tone} />,
        label: entry.label,
        value: formatValue(value, entry),
      });
    }
    return rows;
  }, [activePoint, series, readoutFilter, formatValue]);
  const readoutHeading = activePoint
    ? (readoutTitle?.(activePoint) ?? activePoint.label)
    : undefined;

  const moveTo = useCallback(
    (index: number | null) => {
      if (index === null || points.length === 0) {
        setActiveIndex(null);
        return;
      }
      setActiveIndex(Math.min(points.length - 1, Math.max(0, index)));
    },
    [points.length],
  );

  const onPointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      moveTo(nearestPointIndex(layout.xs, event.clientX - rect.left));
    },
    [layout.xs, moveTo],
  );

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      const last = points.length - 1;
      if (last < 0) return;
      let next: number | null | undefined;
      switch (event.key) {
        case "ArrowRight":
        case "ArrowUp":
          next = activeIndex === null ? 0 : activeIndex + 1;
          break;
        case "ArrowLeft":
        case "ArrowDown":
          next = activeIndex === null ? last : activeIndex - 1;
          break;
        case "Home":
          next = 0;
          break;
        case "End":
          next = last;
          break;
        case "Escape":
          next = null;
          break;
        default:
          return;
      }
      event.preventDefault();
      moveTo(next);
    },
    [activeIndex, moveTo, points.length],
  );

  const peakSeries: HairlineSeries | undefined = layout.peak
    ? series.find((entry) => entry.key === layout.peak!.seriesKey)
    : undefined;

  const svg = (
    <svg
      aria-hidden="true"
      className="block overflow-visible"
      focusable="false"
      height={height}
      width={width}
    >
      <LedgerGrid compact={compact} layout={layout} showYAxis={!compact && showYAxis} />
      {!compact && kind !== "bar" ? <CalendarFloor layout={layout} /> : null}
      {baseline && !compact ? (
        <BaselineMark label={baseline.label} layout={layout} value={baseline.value} />
      ) : null}
      {kind === "bar" ? <RungMarks layout={layout} points={points} series={series} /> : null}
      {kind === "line" ? (
        <LineMarks compact={compact} dots={dots} layout={layout} points={points} series={series} />
      ) : null}
      {kind === "scatter" ? (
        <PlumbMarks compact={compact} layout={layout} points={points} series={series} />
      ) : null}
      {peak && peakSeries && !compact ? (
        <PeakMark
          emphasis={peak.tone === "emphasis"}
          label={peak.label(layout.peak!.value, peakSeries)}
          layout={layout}
          series={peakSeries}
          width={width}
        />
      ) : null}
      {activePoint && activeIndex !== null ? (
        <ActiveMark index={activeIndex} layout={layout} point={activePoint} series={series} />
      ) : null}
      {!compact ? <XAxisLabels height={height} layout={layout} /> : null}
    </svg>
  );

  if (compact) {
    return (
      <div
        aria-hidden="true"
        className={cn(MEASURED_BOX_CLASS, className)}
        data-slot="lieflat-chart"
        ref={containerRef}
        style={{ height }}
      >
        {svg}
      </div>
    );
  }

  const anchorX = activeIndex === null ? 0 : (layout.xs[activeIndex] ?? 0);
  return (
    <div
      aria-label={ariaLabel}
      className={cn(
        MEASURED_BOX_CLASS,
        "rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
        className,
      )}
      data-slot="lieflat-chart"
      onBlur={() => moveTo(null)}
      onKeyDown={onKeyDown}
      onPointerLeave={() => moveTo(null)}
      onPointerMove={onPointerMove}
      ref={containerRef}
      role="group"
      style={{ height }}
      tabIndex={0}
    >
      {svg}
      {activePoint && readoutRows.length > 0 ? (
        <ChartReadout
          anchorX={anchorX}
          containerWidth={width}
          rows={readoutRows}
          {...(readoutHeading ? { title: readoutHeading } : {})}
        />
      ) : null}
      <ChartLiveText text={activePoint ? readoutSpeech(readoutHeading, readoutRows) : ""} />
    </div>
  );
}
