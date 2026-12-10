/**
 * 发丝坐标图（lieflat Basics：F2 Hairline Line、F1 Rung Bars、F8 Plumb Scatter）的版面计算。
 * 纯函数：输入数据与尺寸，输出每个点的像素位置、刻度与峰值；渲染层只照着画。
 */

import type { HairlineChartKind, HairlinePoint, HairlineSeries } from "@/lieflat/contract.js";
import {
  estimateTextWidth,
  linearAxis,
  linearTicksWithin,
  logAxis,
  pickVisibleLabels,
  scaleValue,
} from "@/lieflat/domain/scale.js";

export type HairlineLayoutInput = {
  width: number;
  height: number;
  kind: HairlineChartKind;
  series: readonly HairlineSeries[];
  points: readonly HairlinePoint[];
  xType: "category" | "number";
  yScale: "linear" | "log";
  /** 调用方给定的纵轴上下限（不再取整）；缺席时按数据自动取整。 */
  yDomain?: readonly [number, number] | undefined;
  showXAxis: boolean;
  showYAxis: boolean;
  yAxisWidth: number;
  fontPx: number;
  minLabelGap: number;
  preserveEnds: boolean;
  formatXTick: (value: number) => string;
  formatYTick: (value: number) => string;
  padding: { top: number; right: number; bottom: number; left: number };
};

export type HairlineTick = { value: number; y: number; label: string };
export type HairlineXLabel = { x: number; label: string };
export type HairlinePeak = { pointIndex: number; seriesKey: string; value: number };

export type HairlineLayout = {
  plot: { left: number; right: number; top: number; bottom: number };
  /** 每个点的横坐标（与 points 同序）。 */
  xs: number[];
  /** 分类轴的槽宽；数值轴为相邻点的平均间距。 */
  band: number;
  yDomain: [number, number];
  yTicks: HairlineTick[];
  xLabels: HairlineXLabel[];
  /** 柱的起点：线性轴的 0，对数轴的下限。 */
  floorY: number;
  peak?: HairlinePeak;
  y: (value: number) => number;
};

export const HAIRLINE_X_LABEL_HEIGHT = 20;

export function seriesValue(point: HairlinePoint, key: string): number | null {
  const value = point.values[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/** 最高的一个读数（并列时取较晚的点）：lieflat 只放大一个峰值并标数。 */
export function findPeak(
  series: readonly HairlineSeries[],
  points: readonly HairlinePoint[],
): HairlinePeak | undefined {
  let peak: HairlinePeak | undefined;
  points.forEach((point, pointIndex) => {
    for (const entry of series) {
      const value = seriesValue(point, entry.key);
      if (value === null) continue;
      if (!peak || value >= peak.value) peak = { pointIndex, seriesKey: entry.key, value };
    }
  });
  return peak;
}

function dataRange(
  series: readonly HairlineSeries[],
  points: readonly HairlinePoint[],
): [number, number] | undefined {
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (const point of points) {
    for (const entry of series) {
      const value = seriesValue(point, entry.key);
      if (value === null) continue;
      min = Math.min(min, value);
      max = Math.max(max, value);
    }
  }
  return min <= max ? [min, max] : undefined;
}

function resolveYAxis(input: HairlineLayoutInput): { domain: [number, number]; ticks: number[] } {
  const range = dataRange(input.series, input.points) ?? [0, 1];
  if (input.yScale === "log") {
    const [min, max] = input.yDomain ?? range;
    const axis = logAxis(min, max);
    return input.yDomain && input.yDomain[0] > 0 && input.yDomain[1] > input.yDomain[0]
      ? { domain: [input.yDomain[0], input.yDomain[1]], ticks: axis.ticks }
      : axis;
  }
  if (input.yDomain && input.yDomain[1] > input.yDomain[0]) {
    return {
      domain: [input.yDomain[0], input.yDomain[1]],
      ticks: linearTicksWithin(input.yDomain[0], input.yDomain[1]),
    };
  }
  return linearAxis(range[0], range[1]);
}

export function computeHairlineLayout(input: HairlineLayoutInput): HairlineLayout {
  const { width, height, points, padding } = input;
  const yAxis = resolveYAxis(input);
  const plot = {
    left: padding.left + (input.showYAxis ? input.yAxisWidth : 0),
    right: Math.max(padding.left + 1, width - padding.right),
    top: padding.top,
    bottom: Math.max(
      padding.top + 1,
      height - padding.bottom - (input.showXAxis ? HAIRLINE_X_LABEL_HEIGHT : 0),
    ),
  };
  const plotWidth = plot.right - plot.left;
  const categorical = input.kind === "bar" || input.xType === "category";
  const count = points.length;

  let xs: number[];
  let band: number;
  if (categorical || count === 0) {
    band = count > 0 ? plotWidth / count : plotWidth;
    xs = points.map((_, index) => plot.left + band * (index + 0.5));
  } else {
    const xMin = Math.min(...points.map((point) => point.x));
    const xMax = Math.max(...points.map((point) => point.x));
    xs = points.map((point) => scaleValue(point.x, [xMin, xMax], [plot.left, plot.right]));
    band = count > 1 ? plotWidth / (count - 1) : plotWidth;
  }

  const y = (value: number) =>
    scaleValue(value, yAxis.domain, [plot.bottom, plot.top], input.yScale);
  const yTicks: HairlineTick[] = yAxis.ticks
    .filter((value) => value >= yAxis.domain[0] && value <= yAxis.domain[1] * (1 + 1e-9))
    .map((value) => ({ value, y: y(value), label: input.formatYTick(value) }));

  let xLabels: HairlineXLabel[] = [];
  if (input.showXAxis && count > 0) {
    let candidates: { x: number; label: string }[];
    if (categorical) {
      candidates = points.map((point, index) => ({ x: xs[index]!, label: point.label }));
    } else {
      const xMin = Math.min(...points.map((point) => point.x));
      const xMax = Math.max(...points.map((point) => point.x));
      candidates = (xMax > xMin ? linearTicksWithin(xMin, xMax) : [xMin]).map((value) => ({
        x: scaleValue(value, [xMin, xMax], [plot.left, plot.right]),
        label: input.formatXTick(value),
      }));
    }
    const widths = candidates.map((entry) => estimateTextWidth(entry.label, input.fontPx));
    // 首尾标签先收进画布（居中锚点不变，只把中心挪到不越界的位置，文字不会被 SVG 边界裁掉），
    // 再按收进后的位置挑选可见标签，挪动过的首尾标签因此不会压到相邻标签。
    const positions = candidates.map((entry, index) => {
      const half = widths[index]! / 2;
      return Math.min(Math.max(entry.x, half), width - half);
    });
    const visible = pickVisibleLabels(positions, widths, input.minLabelGap, input.preserveEnds);
    xLabels = visible.map((index) => ({ x: positions[index]!, label: candidates[index]!.label }));
  }

  const floorValue =
    input.yScale === "log"
      ? yAxis.domain[0]
      : Math.min(Math.max(0, yAxis.domain[0]), yAxis.domain[1]);
  const peak = findPeak(input.series, points);
  return {
    plot,
    xs,
    band,
    yDomain: yAxis.domain,
    yTicks,
    xLabels,
    floorY: y(floorValue),
    ...(peak ? { peak } : {}),
    y,
  };
}

/** 指针或键盘落点：离横坐标最近的点序号。xs 按从左到右排列。 */
export function nearestPointIndex(xs: readonly number[], x: number): number | null {
  if (xs.length === 0) return null;
  let low = 0;
  let high = xs.length - 1;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (xs[middle]! < x) low = middle;
    else high = middle;
  }
  return Math.abs(xs[low]! - x) <= Math.abs(xs[high]! - x) ? low : high;
}
