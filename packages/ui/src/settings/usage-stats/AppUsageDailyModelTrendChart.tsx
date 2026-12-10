import { useCallback, useMemo } from "react";
import type { AppUsageSnapshot } from "@anet-one/shared";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import {
  HairlineChart,
  SeriesSwatch,
  type HairlinePoint,
  type HairlineSeries,
} from "@/lieflat/index.js";
import {
  UsageEmptyState,
  formatCompactTokenUsage,
  formatDay,
  resolveModelLabel,
} from "@/settings/usage-stats/usageStatsUiParts.js";

/** 图高（与原 h-60 容器一致）。 */
const TREND_CHART_HEIGHT = 240;
/** 最多画几个模型：与灰阶级数一致，多出的模型只计入每日总量。 */
const MAX_TREND_MODELS = 6;

type DailyModelChartRow = {
  dateKey: string;
  label: string;
  tooltipLabel: string;
  total: number;
} & Record<string, number | string>;

type ModelChartKey = {
  modelId: string | null;
  key: string;
  tone: number;
  label: string;
};
type UsageIntl = ReturnType<typeof useANetOneIntl>["intl"];

export function resolveDailyModelTooltipTokenParts(
  locale: string,
  value: unknown,
  tokenUnit: string,
): { number: string; unit: string } {
  const numericValue = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numericValue)) {
    return { number: String(value), unit: "" };
  }
  return {
    number: formatCompactTokenUsage(locale, numericValue),
    unit: tokenUnit,
  };
}

function createEmptyChartRow(
  dateKey: string,
  label: string,
  tooltipLabel: string,
  modelKeys: ModelChartKey[],
) {
  const row: DailyModelChartRow = {
    dateKey,
    label,
    tooltipLabel,
    total: 0,
  };

  for (const model of modelKeys) {
    row[model.key] = 0;
  }

  return row;
}

function buildDailyModelChartData({
  snapshot,
  locale,
  modelKeys,
  modelKeyById,
}: {
  snapshot: AppUsageSnapshot;
  locale: string;
  modelKeys: ModelChartKey[];
  modelKeyById: Map<string, string>;
}): DailyModelChartRow[] {
  const rows = new Map<string, DailyModelChartRow>();

  // App Usage 的 30d 协议结果已经是每日序列，旧 all 分桶残留把
  // 30 天按周聚合成约 5 个点，导致“最近 30 天”没有连续每日趋势。
  for (const day of snapshot.dailyModelUsage) {
    const label = formatDay(locale, day.date);
    const row = rows.get(day.date) ?? createEmptyChartRow(day.date, label, label, modelKeys);

    for (const model of day.models) {
      const key = modelKeyById.get(model.modelId ?? "__unknown__");
      if (key) {
        row[key] = Number(row[key] ?? 0) + model.totalTokens;
      }
      row.total += model.totalTokens;
    }

    rows.set(day.date, row);
  }

  return [...rows.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([, row]) => row);
}

export function buildAppUsageDailyModelChartViewModel({
  intl,
  locale,
  snapshot,
}: {
  intl: UsageIntl;
  locale: string;
  snapshot: AppUsageSnapshot;
}) {
  const topModels = snapshot.models.slice(0, MAX_TREND_MODELS);
  const modelKeys = topModels.map((model, index) => ({
    modelId: model.modelId,
    key: `model${index}`,
    tone: index,
    label: resolveModelLabel(intl, model.modelId),
  }));
  const modelKeyById = new Map(
    modelKeys.map((model) => [model.modelId ?? "__unknown__", model.key]),
  );
  const chartData = buildDailyModelChartData({
    snapshot,
    locale,
    modelKeys,
    modelKeyById,
  });
  let maxTokens = 0;
  // 图中是独立折线而非堆叠图，使用每日总量会把多模型之和（以及未展示模型）
  // 当作 Y 轴上限，导致实际可见曲线被压在底部；坐标范围只应跟随可见序列的单点峰值。
  for (const row of chartData) {
    for (const model of modelKeys) {
      maxTokens = Math.max(maxTokens, Number(row[model.key] ?? 0));
    }
  }
  const series: HairlineSeries[] = modelKeys.map((model) => ({
    key: model.key,
    label: model.label,
    tone: model.tone,
  }));
  // 一点 = 一天（lieflat F2）：分类轴上逐日排开，点的身份是日期。
  const points: HairlinePoint[] = chartData.map((row, index) => {
    const values: Record<string, number> = {};
    for (const model of modelKeys) {
      values[model.key] = Number(row[model.key] ?? 0);
    }
    return { id: row.dateKey, x: index, label: row.label, values };
  });

  return {
    topModels,
    modelKeys,
    chartData,
    series,
    points,
    maxTokens,
  };
}

export function AppUsageDailyModelTrendChart({ snapshot }: { snapshot: AppUsageSnapshot }) {
  const { intl, locale } = useANetOneIntl();
  const { modelKeys, chartData, series, points, maxTokens } = useMemo(
    () => buildAppUsageDailyModelChartViewModel({ intl, locale, snapshot }),
    [intl, locale, snapshot],
  );
  const tokenUnit = intl.formatMessage({ id: "settings.usage.tokenUnit" });
  const rowById = useMemo(() => new Map(chartData.map((row) => [row.dateKey, row])), [chartData]);
  const readoutTitle = useCallback(
    (point: HairlinePoint) => {
      const row = rowById.get(String(point.id));
      const total = typeof row?.total === "number" ? row.total : 0;
      return `${row?.tooltipLabel ?? point.label} - ${formatCompactTokenUsage(locale, total)} ${tokenUnit}`;
    },
    [locale, rowById, tokenUnit],
  );
  const formatValue = useCallback(
    (value: number) => {
      const parts = resolveDailyModelTooltipTokenParts(locale, value, tokenUnit);
      return parts.unit ? `${parts.number} ${parts.unit}` : parts.number;
    },
    [locale, tokenUnit],
  );
  // 0 用量的模型没有可见的趋势点，读数里列出来会误导为悬停到了有效用量。
  const readoutFilter = useCallback((value: number) => value > 0, []);
  const maxLabel = intl.formatMessage({ id: "settings.usage.dailyChart.max" });
  const peak = useMemo(
    () => ({
      tone: "emphasis" as const,
      label: (value: number) => `${maxLabel} · ${formatCompactTokenUsage(locale, value)}`,
    }),
    [locale, maxLabel],
  );
  const yDomain = useMemo<[number, number]>(() => [0, maxTokens], [maxTokens]);
  const title = intl.formatMessage({ id: "settings.usage.dailyChartTitle" });

  return (
    <section className="space-y-3 rounded-xl bg-surface p-4">
      <div className="space-y-1">
        <h3 className="text-ui-base font-medium text-foreground">{title}</h3>
        {maxTokens > 0 ? (
          <p className="text-ui-sm text-foreground-subtle">
            {intl.formatMessage(
              { id: "settings.usage.dailyChartDescription" },
              { days: chartData.length },
            )}
          </p>
        ) : null}
      </div>
      {maxTokens <= 0 ? (
        <UsageEmptyState
          title={intl.formatMessage({ id: "settings.usage.emptyTitle" })}
          description={intl.formatMessage({
            id: "settings.usage.emptyDescription",
          })}
        />
      ) : (
        <div className="px-3 py-3">
          <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2" role="list">
            {modelKeys.map((model) => (
              <div
                key={model.modelId ?? "__unknown__"}
                className="flex min-w-0 items-center gap-2 text-ui-sm"
                role="listitem"
              >
                <SeriesSwatch tone={model.tone} />
                <span className="truncate text-foreground-subtle">{model.label}</span>
              </div>
            ))}
          </div>
          <HairlineChart
            ariaLabel={title}
            dots={points.length <= 31}
            formatValue={formatValue}
            height={TREND_CHART_HEIGHT}
            kind="line"
            minLabelGap={8}
            peak={peak}
            points={points}
            preserveEnds
            readoutFilter={readoutFilter}
            readoutTitle={readoutTitle}
            series={series}
            showYAxis={false}
            yDomain={yDomain}
          />
        </div>
      )}
    </section>
  );
}
