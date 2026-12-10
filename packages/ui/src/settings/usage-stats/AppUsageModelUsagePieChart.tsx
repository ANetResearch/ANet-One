import { useMemo } from "react";
import type { AppUsageSnapshot } from "@anet-one/shared";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { SeriesSwatch, TickDonut, type TickDonutSlice } from "@/lieflat/index.js";
import { buildAppUsageModelPieChartViewModel } from "@/settings/usage-stats/appUsageModelPieChartViewModel.js";
import {
  UsageEmptyState,
  formatCompactTokenUsage,
  formatPercent,
} from "@/settings/usage-stats/usageStatsUiParts.js";

/**
 * 模型用量的构成：lieflat 刻度环（一刻 = 1%），领先的单个模型用品牌红，副标题写明它是谁；
 * 右侧列表给出每一项的名称、占比与用量。
 */
export function AppUsageModelUsagePieChart({ snapshot }: { snapshot: AppUsageSnapshot }) {
  const { intl, locale } = useANetOneIntl();
  const { chartData, totalModelTokens } = useMemo(
    () => buildAppUsageModelPieChartViewModel({ intl, snapshot }),
    [intl, snapshot],
  );
  const tokenUnit = intl.formatMessage({ id: "settings.usage.tokenUnit" });
  // 主角：用量最高的单个模型（「其他模型」是合并项，不参与）。
  const leader = useMemo(
    () =>
      chartData
        .filter((slice) => !slice.other)
        .reduce<(typeof chartData)[number] | undefined>(
          (best, slice) => (!best || slice.totalTokens > best.totalTokens ? slice : best),
          undefined,
        ),
    [chartData],
  );
  const slices = useMemo<TickDonutSlice[]>(
    () =>
      chartData.map((slice) => ({
        key: slice.key,
        label: slice.label,
        share: slice.share,
        tone: slice.tone,
        ...(slice.key === leader?.key ? { emphasis: true } : {}),
        detail: `${formatCompactTokenUsage(locale, slice.totalTokens)} ${tokenUnit}`,
      })),
    [chartData, leader, locale, tokenUnit],
  );
  const title = intl.formatMessage({ id: "settings.usage.modelChartTitle" });

  return (
    <section className="space-y-3 rounded-xl bg-surface p-4">
      <div className="space-y-1">
        <h3 className="text-ui-base font-medium text-foreground">{title}</h3>
        {totalModelTokens > 0 && leader ? (
          <p className="text-ui-sm text-foreground-subtle">
            {intl.formatMessage(
              { id: "settings.usage.modelChartDescription" },
              { model: leader.label, share: formatPercent(locale, leader.share) },
            )}
          </p>
        ) : null}
      </div>
      {totalModelTokens <= 0 ? (
        <UsageEmptyState
          title={intl.formatMessage({ id: "settings.usage.emptyTitle" })}
          description={intl.formatMessage({
            id: "settings.usage.emptyDescription",
          })}
        />
      ) : (
        <div className="grid gap-4 px-3 py-3 md:grid-cols-2">
          <TickDonut
            ariaLabel={title}
            className="mx-auto h-56 w-full max-w-64 self-center md:h-64 md:max-w-72"
            formatShare={(share) => formatPercent(locale, share)}
            slices={slices}
          >
            <div className="max-w-full truncate text-ui-sm font-semibold text-foreground">
              {formatCompactTokenUsage(locale, totalModelTokens)}
            </div>
            <div className="max-w-full truncate text-ui-sm text-foreground-subtle">{tokenUnit}</div>
          </TickDonut>
          <div className="min-w-0 self-center" role="list">
            {chartData.map((slice) => (
              <div
                key={slice.key}
                className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 border-b border-dotted border-border py-2 last:border-b-0"
                role="listitem"
              >
                <SeriesSwatch
                  tone={slice.tone}
                  variant="block"
                  {...(slice.key === leader?.key ? { emphasis: true } : {})}
                />
                <span className="min-w-0 truncate font-mono text-ui-sm text-foreground">
                  {slice.label}
                </span>
                <span className="font-mono text-ui-sm text-foreground-subtle tabular-nums">
                  {formatPercent(locale, slice.share)}
                </span>
                <span className="col-start-2 min-w-0 truncate text-ui-sm text-foreground-subtle">
                  {formatCompactTokenUsage(locale, slice.totalTokens)} {tokenUnit}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
