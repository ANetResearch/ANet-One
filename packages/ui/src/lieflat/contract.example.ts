/**
 * lieflat 标准用法：调用方准备好已翻译的文字与已格式化的数值，组件只负责画。
 */
import { createElement, type ReactElement } from "react";
import type { HairlineChartProps, HairlineSeries } from "@/lieflat/contract.js";
import { HairlineChart } from "@/lieflat/index.js";

const series: HairlineSeries[] = [{ key: "tokens", label: "Tokens", tone: 0 }];

export function ExampleDailyTrend(): ReactElement {
  const props: HairlineChartProps = {
    kind: "line",
    series,
    points: [
      { id: "2026-12-08", x: 0, label: "Dec 8", values: { tokens: 1200 } },
      { id: "2026-12-09", x: 1, label: "Dec 9", values: { tokens: 3400 } },
    ],
    height: 240,
    showYAxis: false,
    yDomain: [0, 3400],
    peak: { tone: "emphasis", label: (value) => `Peak day · ${value.toLocaleString()}` },
    ariaLabel: "Daily token trend chart",
  };
  return createElement(HairlineChart, props);
}
