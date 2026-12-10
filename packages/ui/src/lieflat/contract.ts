import type { ReactNode } from "react";

/**
 * lieflat 模块合同：ANet One 的图表与数据表一律按 lieflat-charts 的视觉语法绘制
 * （发丝线、可数单位、灰阶 ladder、一个强调主角；见 CONTRACT.md）。
 *
 * 组件不读 i18n：所有文字（标签、读数格式、无障碍名称）由调用方翻译好再传入，
 * 因此同一组件可在设置页、侧板与产物页复用。
 */

/**
 * 着墨：灰阶级（0 = 最重，5 = 最轻）、唯一主角的品牌红，或「其余」合并项用的辅助灰。
 */
export type LieflatTone = number | "emphasis" | "faint";

/** line = 发丝折线（F2）；bar = 横档柱（F1，极窄时退化为发丝棒）；scatter = 铅垂散点（F8）。 */
export type HairlineChartKind = "line" | "bar" | "scatter";

export type HairlineSeries = {
  /** 数据键：`HairlinePoint.values` 里的键。 */
  readonly key: string;
  readonly label: string;
  readonly unit?: string;
  /** 灰阶级（0 = 最重），同时决定线型与点形。 */
  readonly tone: number;
};

export type HairlinePoint = {
  /** 稳定身份：只有新挂载的点播一次揭示动画。 */
  readonly id: string | number;
  /** 数值轴上的位置；分类轴上忽略。 */
  readonly x: number;
  /** 分类轴刻度与读数标题的默认文字。 */
  readonly label: string;
  readonly values: Readonly<Record<string, number | null | undefined>>;
};

export interface HairlineChartProps {
  readonly kind: HairlineChartKind;
  readonly series: readonly HairlineSeries[];
  readonly points: readonly HairlinePoint[];
  /** 柱图一律按分类轴排列。默认 "category"。 */
  readonly xType?: "category" | "number";
  readonly yScale?: "linear" | "log";
  /** 给定纵轴上下限（不再取整）。 */
  readonly yDomain?: readonly [number, number];
  /** 像素高度；宽度随容器。 */
  readonly height: number;
  /** 迷你形态：无轴、无读数、不可聚焦（数值由调用方在旁边用文字交代）。 */
  readonly compact?: boolean;
  readonly showYAxis?: boolean;
  /** 横向刻度标签之间的最小间距（像素）。 */
  readonly minLabelGap?: number;
  /** 刻度避让时保留首尾。 */
  readonly preserveEnds?: boolean;
  /** 逐点画点形；点太多时由调用方关掉。 */
  readonly dots?: boolean;
  /** 水平参考线（虚线）与它的标注。 */
  readonly baseline?: { readonly value: number; readonly label: string };
  /**
   * 峰值：放大最高的一个读数并标注。`emphasis` 用品牌红（每张图至多一个主角），`ink` 用墨色。
   */
  readonly peak?: {
    readonly tone: "emphasis" | "ink";
    readonly label: (value: number, series: HairlineSeries) => string;
  };
  readonly formatValue?: (value: number, series: HairlineSeries) => string;
  readonly formatXTick?: (value: number) => string;
  readonly formatYTick?: (value: number) => string;
  readonly readoutTitle?: (point: HairlinePoint) => string;
  /** 读数里列出哪些值（例如不列 0）。 */
  readonly readoutFilter?: (value: number, series: HairlineSeries) => boolean;
  /** 图的无障碍名称；键盘左右键逐点朗读读数。 */
  readonly ariaLabel: string;
  readonly className?: string;
}

export type TickDonutSlice = {
  readonly key: string;
  readonly label: string;
  /** 占总量的份额（0–1）。 */
  readonly share: number;
  readonly tone: number;
  /** 唯一主角用品牌红。 */
  readonly emphasis?: boolean;
  /** 读数第二行（已格式化的数量）。 */
  readonly detail?: string;
};

export interface TickDonutProps {
  readonly slices: readonly TickDonutSlice[];
  readonly ariaLabel: string;
  readonly formatShare: (share: number) => string;
  /** 环心内容（总量与单位）。 */
  readonly children?: ReactNode;
  readonly className?: string;
}

export type TickBarSegment = {
  readonly key: string;
  /** 占整条的份额（0–1）；各段之和不足 1 的部分画成未着墨的短刻度。 */
  readonly share: number;
  readonly tone: LieflatTone;
};

export interface TickBarProps {
  readonly segments: readonly TickBarSegment[];
  /** 刻度数，默认 100（一刻 = 1%）。 */
  readonly units?: number;
  /** 像素高度，默认 12。 */
  readonly height?: number;
  /** 给出时整条作为一张图朗读；缺席时视为装饰（数值由旁边的文字交代）。 */
  readonly ariaLabel?: string;
  readonly className?: string;
}

export type HeatLevel = 0 | 1 | 2 | 3 | 4;

export interface HeatDotProps {
  /** 0 = 静默的一天（一粒小点），1–4 = 点面积递增。 */
  readonly level: HeatLevel;
  /** 品牌红虚线圈：整张图唯一的峰值。 */
  readonly emphasis?: boolean;
  readonly className?: string;
}

export interface SeriesSwatchProps {
  readonly tone: LieflatTone;
  /** line = 线型 + 点形（折线、散点）；block = 实心短档（环、条）。 */
  readonly variant?: "line" | "block";
  readonly emphasis?: boolean;
  readonly className?: string;
}
