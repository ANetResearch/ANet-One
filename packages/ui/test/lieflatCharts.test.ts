import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { AppUsageSnapshot } from "@anet-one/shared";
import type { ArtifactItem } from "@/app-shell/workflow-artifacts/presets/apply.js";
import { applyArtifactItems } from "@/app-shell/workflow-artifacts/presets/apply.js";
import {
  ArtifactChartView,
  chartPlotPropsEqual,
  toHairlineData,
} from "@/app-shell/workflow-artifacts/presets/ArtifactChartView.js";
import {
  ArtifactTable,
  numericColumnFlags,
} from "@/app-shell/workflow-artifacts/presets/ArtifactTable.js";
import type { PresetLabels } from "@/app-shell/workflow-artifacts/presets/parts.js";
import { ANetOneIntlProvider } from "@/i18n/IntlProvider.js";
import { computeHairlineLayout, findPeak } from "@/lieflat/domain/hairlineLayout.js";
import { allocateUnits, linearAxis, logAxis, pickVisibleLabels } from "@/lieflat/domain/scale.js";
import {
  HairlineChart,
  HeatDot,
  LedgerBody,
  LedgerCell,
  LedgerHead,
  LedgerHeader,
  LedgerRow,
  LedgerTable,
  TickBar,
  TickDonut,
  type HairlinePoint,
  type HairlineSeries,
} from "@/lieflat/index.js";
import { UsageMeter } from "@/resource-manager/resourceUsageParts.js";
import {
  AppUsageDailyModelTrendChart,
  buildAppUsageDailyModelChartViewModel,
} from "@/settings/usage-stats/AppUsageDailyModelTrendChart.js";
import { AppUsageModelUsagePieChart } from "@/settings/usage-stats/AppUsageModelUsagePieChart.js";
import { buildAppUsageModelPieChartViewModel } from "@/settings/usage-stats/appUsageModelPieChartViewModel.js";
import { UsageHeatmap } from "@/settings/usage-stats/UsageHeatmap.js";

/*
 * 图表与数据表按 lieflat-charts 绘制（packages/ui/src/lieflat/CONTRACT.md）：
 * 刻度与单位分配的纯函数、版面计算，以及每个改画过的组件的静态渲染。
 */

const EMPHASIS = "var(--anet-emphasis, #e60000)";
const count = (html: string, pattern: RegExp) => html.match(pattern)?.length ?? 0;

function withIntl(element: ReactElement): string {
  return renderToStaticMarkup(
    createElement(ANetOneIntlProvider, { initialLocale: "en-US" }, element),
  );
}

const labels: PresetLabels = {
  otherColumn: "Other",
  empty: "No data yet",
  itemsCount: (n) => `${n} items`,
};

function items(rows: Record<string, unknown>[]): ArtifactItem[] {
  return rows.map((item, index) => ({ sequence: index + 1, siteId: "s", ordinal: index, item }));
}

const usageSnapshot = {
  range: "7d",
  generatedAt: 1,
  models: [
    { modelId: "alpha", totalTokens: 9000 },
    { modelId: "beta", totalTokens: 3000 },
  ],
  dailyModelUsage: [
    { date: "2026-12-08", models: [{ modelId: "alpha", totalTokens: 4000 }] },
    {
      date: "2026-12-09",
      models: [
        { modelId: "alpha", totalTokens: 5000 },
        { modelId: "beta", totalTokens: 3000 },
      ],
    },
  ],
} as unknown as AppUsageSnapshot;

describe("lieflat scales and units", () => {
  it("extends a linear axis to whole steps and includes zero", () => {
    expect(linearAxis(3, 97)).toEqual({ domain: [0, 100], ticks: [0, 20, 40, 60, 80, 100] });
    expect(linearAxis(-4, 6).domain[0]).toBeLessThanOrEqual(-4);
    expect(linearAxis(0.1, 0.3).ticks.every((tick) => String(tick).length <= 4)).toBe(true);
  });

  it("puts log ticks on powers of ten", () => {
    expect(logAxis(3, 4000).ticks).toEqual([10, 100, 1000]);
  });

  it("allocates exactly the requested units by largest remainder", () => {
    const units = allocateUnits([0.37, 0.28, 0.21, 0.14], 100);
    expect(units).toEqual([37, 28, 21, 14]);
    expect(allocateUnits([1, 1, 1], 100).reduce((a, b) => a + b, 0)).toBe(100);
    expect(allocateUnits([0.999, 0.001], 100)).toEqual([100, 0]);
    expect(allocateUnits([0.999, 0.001], 100, { atLeastOne: true })).toEqual([99, 1]);
  });

  it("keeps the first and last tick label when labels would overlap", () => {
    const positions = Array.from({ length: 30 }, (_, index) => index * 10);
    const widths = positions.map(() => 36);
    const visible = pickVisibleLabels(positions, widths, 8, true);
    expect(visible[0]).toBe(0);
    expect(visible.at(-1)).toBe(29);
    for (let index = 1; index < visible.length; index += 1) {
      expect(positions[visible[index]!]! - positions[visible[index - 1]!]!).toBeGreaterThanOrEqual(
        44,
      );
    }
  });
});

describe("lieflat hairline layout", () => {
  const series: HairlineSeries[] = [
    { key: "a", label: "A", tone: 0 },
    { key: "b", label: "B", tone: 1 },
  ];
  const points: HairlinePoint[] = [
    { id: 1, x: 0, label: "Mon", values: { a: 2, b: 5 } },
    { id: 2, x: 1, label: "Tue", values: { a: 9, b: null } },
    { id: 3, x: 2, label: "Wed", values: { a: 9, b: 1 } },
  ];
  const base = {
    width: 300,
    height: 200,
    kind: "line" as const,
    series,
    points,
    xType: "category" as const,
    yScale: "linear" as const,
    showXAxis: true,
    showYAxis: true,
    yAxisWidth: 44,
    fontPx: 12,
    minLabelGap: 16,
    preserveEnds: false,
    formatXTick: String,
    formatYTick: String,
    padding: { top: 8, right: 8, bottom: 0, left: 0 },
  };

  it("places one band per category and maps values onto the plot", () => {
    const layout = computeHairlineLayout(base);
    expect(layout.xs).toHaveLength(3);
    expect(layout.xs[0]).toBeGreaterThan(layout.plot.left);
    expect(layout.y(layout.yDomain[0])).toBeCloseTo(layout.plot.bottom);
    expect(layout.y(layout.yDomain[1])).toBeCloseTo(layout.plot.top);
    expect(layout.xLabels.map((label) => label.label)).toEqual(["Mon", "Tue", "Wed"]);
  });

  it("marks the single highest reading, preferring the later point on ties", () => {
    expect(findPeak(series, points)).toEqual({ pointIndex: 2, seriesKey: "a", value: 9 });
  });

  it("keeps a given domain on log axes", () => {
    const layout = computeHairlineLayout({ ...base, yScale: "log", yDomain: [1, 1000] });
    expect(layout.yDomain).toEqual([1, 1000]);
    expect(layout.yTicks.map((tick) => tick.value)).toEqual([1, 10, 100, 1000]);
  });
});

describe("lieflat components render", () => {
  const series: HairlineSeries[] = [{ key: "a", label: "Latency", unit: "ms", tone: 0 }];
  const points: HairlinePoint[] = [1, 4, 2].map((value, index) => ({
    id: index,
    x: index,
    label: `P${index}`,
    values: { a: value },
  }));

  it("draws a focusable hairline line chart with one emphasised peak", () => {
    const html = renderToStaticMarkup(
      createElement(HairlineChart, {
        kind: "line",
        series,
        points,
        height: 200,
        ariaLabel: "Latency trend",
        peak: { tone: "emphasis", label: (value) => `Max · ${value}` },
      }),
    );
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-label="Latency trend"');
    expect(html).toContain('tabindex="0"');
    expect(html).toContain("Max · 4");
    expect(count(html, new RegExp(EMPHASIS.replace(/[()]/g, "\\$&"), "g"))).toBe(2);
    expect(html).toContain('aria-live="polite"');
  });

  it("draws rung bars and plumb scatter marks, and hides the compact form from assistive technology", () => {
    const bars = renderToStaticMarkup(
      createElement(HairlineChart, { kind: "bar", series, points, height: 200, ariaLabel: "Bars" }),
    );
    expect(count(bars, /<path d="M[^"]*h/g)).toBeGreaterThanOrEqual(3);
    const scatter = renderToStaticMarkup(
      createElement(HairlineChart, {
        kind: "scatter",
        series,
        points,
        height: 200,
        ariaLabel: "S",
      }),
    );
    expect(count(scatter, /opacity="0.6"/g)).toBe(3);
    const compact = renderToStaticMarkup(
      createElement(HairlineChart, {
        kind: "line",
        series,
        points,
        height: 56,
        compact: true,
        ariaLabel: "C",
      }),
    );
    expect(compact).toContain('aria-hidden="true"');
    expect(compact).not.toContain("tabindex");
  });

  it("draws a tick donut of exactly one hundred ticks with one emphasised slice", () => {
    const html = renderToStaticMarkup(
      createElement(TickDonut, {
        ariaLabel: "Model usage",
        formatShare: (share: number) => `${Math.round(share * 100)}%`,
        slices: [
          { key: "a", label: "A", share: 0.75, tone: 0, emphasis: true },
          { key: "b", label: "B", share: 0.25, tone: 1 },
        ],
      }),
    );
    expect(count(html, /<line /g)).toBe(100);
    expect(count(html, /stroke="var\(--anet-emphasis, #e60000\)"/g)).toBe(75);
  });

  it("draws a tick bar of one hundred units and never rounds a non-zero reading away", () => {
    const html = renderToStaticMarkup(
      createElement(TickBar, {
        ariaLabel: "CPU",
        segments: [
          { key: "app", share: 0.003, tone: 0 },
          { key: "rest", share: 0.4, tone: 3 },
        ],
      }),
    );
    expect(html).toContain('role="img"');
    expect(count(html, /<line /g)).toBe(100);
    expect(count(html, /stroke="var\(--color-usage-chart-1\)"/g)).toBe(1);
    expect(count(html, /stroke="var\(--color-usage-chart-4\)"/g)).toBe(39);
  });

  it("sizes heat dots by level and rings the peak", () => {
    const quiet = renderToStaticMarkup(createElement(HeatDot, { level: 0 }));
    const busy = renderToStaticMarkup(createElement(HeatDot, { level: 4, emphasis: true }));
    expect(quiet).toContain('r="0.8"');
    expect(busy).toContain('r="4.7"');
    expect(busy).toContain('data-testid="lieflat-heat-peak"');
  });

  it("renders ledger table rules on cells", () => {
    const html = renderToStaticMarkup(
      createElement(
        LedgerTable,
        null,
        createElement(
          LedgerHeader,
          null,
          createElement("tr", null, createElement(LedgerHead, { numeric: true }, "Tokens")),
        ),
        createElement(
          LedgerBody,
          null,
          createElement(LedgerRow, null, createElement(LedgerCell, { numeric: true }, "12")),
        ),
      ),
    );
    expect(html).toContain('scope="col"');
    expect(html).toContain("border-dotted");
    expect(html).toContain("text-right tabular-nums");
  });
});

describe("converted components", () => {
  const spec = {
    title: "Latency",
    type: "line" as const,
    x: { field: "round" },
    y: [
      { field: "ms", label: "Latency", unit: "ms" },
      { field: "mb", label: "Memory" },
    ],
  };
  const rows = items([
    { round: 1, ms: 120, mb: 30 },
    { round: 2, ms: 95, mb: 32 },
  ]);

  it("maps the artifact chart model to hairline data without changing values", () => {
    const model = applyArtifactItems("chart", spec, rows);
    const data = toHairlineData(model);
    expect(data.series.map((entry) => [entry.key, entry.tone, entry.unit])).toEqual([
      ["y0", 0, "ms"],
      ["y1", 1, undefined],
    ]);
    expect(data.points.map((point) => point.values)).toEqual([
      { y0: 120, y1: 30 },
      { y0: 95, y1: 32 },
    ]);
    expect(
      chartPlotPropsEqual(
        { model, compact: false, ariaLabel: "a" },
        { model: { ...model }, compact: false, ariaLabel: "a" },
      ),
    ).toBe(true);
    expect(
      chartPlotPropsEqual(
        { model, compact: false, ariaLabel: "a" },
        { model, compact: true, ariaLabel: "a" },
      ),
    ).toBe(false);
  });

  it("renders the artifact chart with its legend, latest values and a hairline plot", () => {
    const html = renderToStaticMarkup(
      createElement(ArtifactChartView, { spec, items: rows, labels }),
    );
    expect(count(html, /data-testid="artifact-chart-legend-item"/g)).toBe(2);
    expect(html).toContain("95 ms");
    expect(html).toContain('data-slot="lieflat-chart"');
    expect(html).toContain('aria-label="Latency"');
    expect(html).not.toContain("recharts");
  });

  it("renders the artifact table as a ledger table with numeric columns right-aligned", () => {
    expect(numericColumnFlags(2, [{ cells: ["alpha", "110"] }, { cells: ["beta", ""] }])).toEqual([
      false,
      true,
    ]);
    const html = renderToStaticMarkup(
      createElement(ArtifactTable, {
        spec: { columns: [{ field: "name" }, { field: "ms", unit: "ms" }] },
        items: items([{ name: "alpha", ms: 110 }]),
        labels,
      }),
    );
    expect(html).toContain('data-slot="ledger-table"');
    expect(count(html, /data-testid="artifact-table-row"/g)).toBe(1);
    expect(html).toContain("text-right tabular-nums");
  });

  it("renders the daily usage trend with a captioned maximum", () => {
    const html = withIntl(createElement(AppUsageDailyModelTrendChart, { snapshot: usageSnapshot }));
    expect(html).toContain("Token usage trend by day across 2 days.");
    expect(html).toContain("Max · ");
    expect(html).toContain('data-slot="lieflat-chart"');
  });

  it("keeps the daily usage view model: per-model values and the visible peak", () => {
    const intl = { formatMessage: ({ id }: { id: string }) => id } as never;
    const model = buildAppUsageDailyModelChartViewModel({
      intl,
      locale: "en-US",
      snapshot: usageSnapshot,
    });
    expect(model.maxTokens).toBe(5000);
    expect(model.points.map((point) => point.values)).toEqual([
      { model0: 4000, model1: 0 },
      { model0: 5000, model1: 3000 },
    ]);
  });

  it("renders model usage as a tick donut that names its leader", () => {
    const intl = { formatMessage: ({ id }: { id: string }) => id };
    const { chartData } = buildAppUsageModelPieChartViewModel({ intl, snapshot: usageSnapshot });
    expect(chartData.map((slice) => [slice.tone, slice.other, slice.share])).toEqual([
      [0, false, 0.75],
      [1, false, 0.25],
    ]);
    const html = withIntl(createElement(AppUsageModelUsagePieChart, { snapshot: usageSnapshot }));
    expect(html).toContain("alpha currently has the highest share at about 75%.");
    expect(html).toContain('data-slot="lieflat-tick-donut"');
  });

  it("renders the token heatmap as dots with the busiest day ringed and captioned", () => {
    const weeks = [
      {
        weekIndex: 0,
        days: [
          { date: "2026-12-06", level: 0, totalTokens: 0, turnCount: 0, toolCallCount: 0 },
          { date: "2026-12-07", level: 4, totalTokens: 8000, turnCount: 3, toolCallCount: 0 },
          { date: "2026-12-08", level: 2, totalTokens: 3000, turnCount: 1, toolCallCount: 0 },
          null,
          null,
          null,
          null,
        ],
      },
    ] as unknown as Parameters<typeof UsageHeatmap>[0]["weeks"];
    const html = withIntl(
      createElement(UsageHeatmap, {
        locale: "en-US",
        intl: { formatMessage: () => "" } as never,
        weeks,
      }),
    );
    expect(count(html, /data-testid="lieflat-heat-peak"/g)).toBe(1);
    expect(count(html, /data-usage-heatmap-cell=/g)).toBe(52 * 7);
  });

  it("renders the resource meter as a labelled tick bar", () => {
    const html = renderToStaticMarkup(
      createElement(UsageMeter, {
        testId: "cpu",
        label: "CPU",
        appValue: "3%",
        systemValue: "40%",
        appPercent: 3,
        systemPercent: 40,
        appLabel: "ANet One",
        systemLabel: "System",
      }),
    );
    expect(html).toContain('aria-label="ANet One 3%, System 40%"');
    expect(html).toContain('data-slot="lieflat-tick-bar"');
  });
});
