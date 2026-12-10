/**
 * `chart` 预置渲染器的**实现**：lieflat-charts 的发丝坐标图（`@/lieflat`）。
 *
 * 入口仍是 `ArtifactChart.tsx` 的 `lazy()` 封装（spec「预置渲染器」行的硬要求），图表代码因此留在首屏之外。
 *
 * 两种形态：
 * - `compact`：run 侧板卡片里的**无轴迷你图 + 最新值**；
 * - 全尺寸：`workflow-artifact` tab 里的带轴图 + 图例 + 参考线 + 逐点读数（指针或键盘）。
 */

import { memo, useMemo } from "react";
import {
  applyArtifactItems,
  type ArtifactItem,
  type ChartModel,
} from "@/app-shell/workflow-artifacts/presets/apply.js";
import {
  fieldHeading,
  PresetEmpty,
  PresetHeading,
  REVEAL_ANIMATION_CLASS,
  type PresetLabels,
} from "@/app-shell/workflow-artifacts/presets/parts.js";
import type { ChartSpec } from "@/app-shell/workflow-artifacts/presets/spec.js";
import { cn } from "@/components/lib/utils.js";
import {
  HairlineChart,
  LIEFLAT_TONE_COUNT,
  SeriesSwatch,
  type HairlinePoint,
  type HairlineSeries,
} from "@/lieflat/index.js";

/** 一张图最多画几条序列 = 灰阶级数；超出的 y 字段不画（宁可少画也不让两条序列长得一样）。 */
const ARTIFACT_CHART_MAX_SERIES = LIEFLAT_TONE_COUNT;
/** 点多到这个数以上就不逐点画点形了：一条挤满点的线比没有点更难读。 */
const MAX_VISIBLE_DOTS = 60;
const MAX_COMPACT_DOTS = 24;
/** 与原 h-56 / h-14 容器同高。 */
const FULL_HEIGHT = 224;
const COMPACT_HEIGHT = 56;

/**
 * 真正的绘图体，`memo` 且带自定义比较：**只在点数 / 定义域 / 序列构成变化时重渲染**。
 * 条目只追加，所以「点数 + 首尾 sequence + 定义域」足以判定数据是否真的变了；父组件每次 render
 * 都换一份 data 引用时，图不跟着重画。
 */
type PlotProps = { model: ChartModel; compact: boolean; ariaLabel: string };

/**
 * `memo` 的比较谓词（`true` = 跳过重渲染）。单独导出是为了能直接测——「什么时候不重画」
 * 是这张图的性能契约本身，把它藏在 memo 的第二实参里就没法钉住了。
 */
export function chartPlotPropsEqual(previous: PlotProps, next: PlotProps): boolean {
  if (previous.compact !== next.compact || previous.ariaLabel !== next.ariaLabel) {
    return false;
  }
  const a = previous.model;
  const b = next.model;
  if (a.type !== b.type || a.scale !== b.scale || a.x.numeric !== b.x.numeric) {
    return false;
  }
  if (a.series.length !== b.series.length) {
    return false;
  }
  if (a.series.some((series, index) => series.label !== b.series[index]?.label)) {
    return false;
  }
  if (a.points.length !== b.points.length) {
    return false;
  }
  // 首尾 sequence：点数没变但整批条目被替换过（冷恢复重取）时也能认出来。
  if (a.points[0]?.sequence !== b.points[0]?.sequence) {
    return false;
  }
  if (a.points.at(-1)?.sequence !== b.points.at(-1)?.sequence) {
    return false;
  }
  if (a.baseline?.value !== b.baseline?.value) {
    return false;
  }
  return (
    a.domain?.xMin === b.domain?.xMin &&
    a.domain?.xMax === b.domain?.xMax &&
    a.domain?.yMin === b.domain?.yMin &&
    a.domain?.yMax === b.domain?.yMax
  );
}

/** 视图模型 → 发丝图的序列与点（纯函数，供测试直接校验）。 */
export function toHairlineData(model: ChartModel): {
  series: HairlineSeries[];
  points: HairlinePoint[];
} {
  const series = model.series.map((entry) => ({
    key: entry.key,
    label: entry.label,
    ...(entry.unit ? { unit: entry.unit } : {}),
    tone: entry.colorIndex,
  }));
  const points = model.points.map((point) => {
    const values: Record<string, number | null> = {};
    for (const entry of model.series) {
      const value = point[entry.key];
      values[entry.key] = typeof value === "number" ? value : null;
    }
    return { id: point.sequence, x: point.x, label: point.xLabel, values };
  });
  return { series, points };
}

const formatPlainValue = (value: number) => value.toLocaleString();

const ArtifactChartPlot = memo(function ArtifactChartPlot({
  model,
  compact,
  ariaLabel,
}: PlotProps) {
  const { series, points } = useMemo(() => toHairlineData(model), [model]);
  // 数值 x 才配数值轴；bar 天然是分类比较，一律走分类轴。
  const categoricalX = model.type === "bar" || !model.x.numeric;
  const yDomain = useMemo<[number, number] | undefined>(
    () =>
      model.scale === "log" && model.domain ? [model.domain.yMin, model.domain.yMax] : undefined,
    [model.scale, model.domain],
  );
  const peak = useMemo(
    () => ({
      tone: "ink" as const,
      label: (value: number, entry: HairlineSeries) =>
        entry.unit ? `${value.toLocaleString()} ${entry.unit}` : value.toLocaleString(),
    }),
    [],
  );
  const readoutTitle = useMemo(
    () => (point: HairlinePoint) => fieldHeading(point.label, model.x.unit),
    [model.x.unit],
  );

  return (
    <HairlineChart
      ariaLabel={ariaLabel}
      compact={compact}
      dots={points.length <= (compact ? MAX_COMPACT_DOTS : MAX_VISIBLE_DOTS)}
      formatValue={formatPlainValue}
      height={compact ? COMPACT_HEIGHT : FULL_HEIGHT}
      kind={model.type}
      points={points}
      // 与原先的横轴一致：放不下时跳过中间刻度，最后一个刻度始终保留（这里首尾都保留）。
      preserveEnds
      readoutTitle={readoutTitle}
      series={series}
      xType={categoricalX ? "category" : "number"}
      yScale={model.scale}
      {...(yDomain ? { yDomain } : {})}
      {...(model.baseline && !compact
        ? { baseline: { value: model.baseline.value, label: model.baseline.label } }
        : {})}
      {...(compact ? {} : { peak })}
    />
  );
}, chartPlotPropsEqual);

/**
 * 图例。**永远在场（≥1 条序列）**，且每条除了灰阶还带自己的线型、点形与最新值——
 * 身份从不只由颜色承担（灰阶在色觉差异下不两两可分，见 `@/lieflat` 的令牌说明）。
 */
function ChartLegendRow({ model }: { model: ChartModel }) {
  const latest = model.points.at(-1);
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1" role="list">
      {model.series.map((series) => {
        const value = latest?.[series.key];
        return (
          <span
            className="flex min-w-0 items-center gap-1.5 text-ui-sm"
            data-testid="artifact-chart-legend-item"
            key={series.key}
            role="listitem"
          >
            <SeriesSwatch tone={series.colorIndex} />
            <span className="truncate text-foreground-subtle">{series.label}</span>
            {typeof value === "number" ? (
              // 直接标注最新值：图例不只是一块色块 + 名字，它同时是这条序列此刻的读数。
              <span className="shrink-0 font-mono text-ui-xs text-foreground tabular-nums">
                {series.unit ? `${value} ${series.unit}` : String(value)}
              </span>
            ) : null}
          </span>
        );
      })}
    </div>
  );
}

/** compact 形态右侧的「最新值」——sparkline 自己不带轴，数值得由它来交代。 */
function CompactLatestValue({ model }: { model: ChartModel }) {
  const series = model.series[0];
  const latest = model.points.at(-1);
  const value = series && latest ? latest[series.key] : undefined;
  if (typeof value !== "number") {
    return null;
  }
  return (
    <span className="flex shrink-0 items-baseline gap-1" data-testid="artifact-chart-latest">
      <span
        className={cn(
          "font-mono text-ui-base font-medium text-foreground tabular-nums",
          REVEAL_ANIMATION_CLASS,
        )}
        key={`latest-${latest?.sequence ?? "none"}`}
      >
        {value}
      </span>
      {series?.unit ? (
        <span className="text-ui-xs text-foreground-subtle">{series.unit}</span>
      ) : null}
    </span>
  );
}

export function ArtifactChartView({
  spec,
  items,
  compact = false,
  labels,
  className,
}: {
  spec: ChartSpec;
  items: readonly ArtifactItem[];
  compact?: boolean;
  labels: PresetLabels;
  className?: string;
}) {
  const model = useMemo(() => {
    const built = applyArtifactItems("chart", spec, items);
    // 色槽只有 6 个，多出来的序列不画——循环复用颜色会让两条序列长得一模一样。
    return built.series.length > ARTIFACT_CHART_MAX_SERIES
      ? { ...built, series: built.series.slice(0, ARTIFACT_CHART_MAX_SERIES) }
      : built;
  }, [spec, items]);

  // 图的无障碍名称：作者写的标题；没有标题时用序列名（都是作者在 spec 里给的文字）。
  const ariaLabel =
    spec.title ?? `${model.series.map((series) => series.label).join(", ")} / ${model.x.label}`;

  if (model.points.length === 0) {
    return (
      <div className={className}>
        {compact ? null : (
          <PresetHeading className="mb-3" description={spec.description} title={spec.title} />
        )}
        <PresetEmpty compact={compact} label={labels.empty} />
      </div>
    );
  }

  if (compact) {
    return (
      <div
        className={cn("flex min-w-0 items-center gap-2", className)}
        data-testid="artifact-chart-compact"
      >
        <div className="min-w-0 flex-1">
          <ArtifactChartPlot ariaLabel={ariaLabel} compact model={model} />
        </div>
        <CompactLatestValue model={model} />
      </div>
    );
  }

  return (
    <div className={cn("min-w-0", className)} data-testid="artifact-chart">
      <PresetHeading className="mb-2" description={spec.description} title={spec.title} />
      <div className="mb-2">
        <ChartLegendRow model={model} />
      </div>
      <ArtifactChartPlot ariaLabel={ariaLabel} compact={false} model={model} />
      <div className="mt-1 text-center text-ui-xs text-foreground-subtlest">
        {fieldHeading(model.x.label, model.x.unit)}
      </div>
    </div>
  );
}

export default ArtifactChartView;
