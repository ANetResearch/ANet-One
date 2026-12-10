/**
 * lieflat-charts 的 Mono 令牌在 ANet One 里的取值。
 *
 * 结构与 lieflat-charts 的 `mono-tokens.js` 一一对应：墨（主数据）、次级文字、来源行、网格发丝、
 * 纸（标签光晕）与 6 级灰阶 ladder；颜色全部取自主题令牌（`anet-brand.css`），因此深浅两套主题
 * 不需要任何分支。品牌红 `#E60000` 只作为**一个**主角的强调色，从不表示状态。
 *
 * 动效按 ANet 规则取 150 / 250 毫秒与同一条曲线，替换 lieflat 原有的 900 毫秒入场。
 */

import type { LieflatTone } from "@/lieflat/contract.js";

/** 灰阶 ladder 的级数 = 一张图最多可区分的序列数。 */
export const LIEFLAT_TONE_COUNT = 6;

export const LIEFLAT_COLOR = {
  /** 墨：主数据、图内数值。 */
  ink: "var(--color-foreground)",
  /** 次级文字：轴标签、图例名。 */
  muted: "var(--color-foreground-subtle)",
  /** 来源行、辅助刻度、静默单位。 */
  faint: "var(--color-foreground-subtlest)",
  /** 网格发丝、地板、点线分隔。 */
  grid: "var(--color-border)",
  /** 纸：图内数字的光晕底色；容器可用 `--lieflat-paper` 改成自己的底色。 */
  paper: "var(--lieflat-paper, var(--color-background))",
  /** 唯一的强调色（品牌红），只给一个主角。 */
  emphasis: "var(--anet-emphasis, #e60000)",
} as const;

/** 第 tone 级灰阶（0 = 最重）。超出级数时循环，调用方负责不让两条序列落在同一级。 */
export function lieflatToneColor(tone: number): string {
  const index = ((Math.trunc(tone) % LIEFLAT_TONE_COUNT) + LIEFLAT_TONE_COUNT) % LIEFLAT_TONE_COUNT;
  return `var(--color-usage-chart-${index + 1})`;
}

/** 任一着墨的颜色：灰阶级、品牌红或辅助灰。 */
export function lieflatColor(tone: LieflatTone): string {
  if (tone === "emphasis") return LIEFLAT_COLOR.emphasis;
  if (tone === "faint") return LIEFLAT_COLOR.faint;
  return lieflatToneColor(tone);
}

/**
 * 每级的线型：颜色之外的第二条身份线索。6 级灰阶在色觉差异下不两两可分，
 * 所以线型、点形与图例文字始终同时在场（DESIGN.md：状态与身份不只靠颜色）。
 */
const TONE_DASH: readonly (string | undefined)[] = [
  undefined,
  "6 3",
  "2 3",
  "9 3 2 3",
  "1 3",
  "12 4",
];

export function lieflatToneDash(tone: number): string | undefined {
  return TONE_DASH[Math.abs(Math.trunc(tone)) % TONE_DASH.length];
}

export const LIEFLAT_MARKERS = [
  "circle",
  "cross",
  "diamond",
  "square",
  "triangle",
  "star",
] as const;
export type LieflatMarker = (typeof LIEFLAT_MARKERS)[number];

/** 每级的点形：散点、折线逐点与柱顶都用它，第三条身份线索。 */
export function lieflatToneMarker(tone: number): LieflatMarker {
  return LIEFLAT_MARKERS[Math.abs(Math.trunc(tone)) % LIEFLAT_MARKERS.length]!;
}

/** 动效：ANet 的两档时长与同一条曲线；减少动态效果时整段关闭（由组件的类名负责）。 */
export const LIEFLAT_MOTION = {
  fastMs: 150,
  baseMs: 250,
  ease: "cubic-bezier(0.22, 1, 0.36, 1)",
} as const;

/** 新出现的单位（点、档、刻度）淡入一次；稳定 key 保证老单位不重播。 */
export const LIEFLAT_REVEAL_CLASS =
  "animate-in fade-in duration-fast ease-smooth-out motion-reduce:animate-none";

/**
 * 确定性伪随机（lieflat `rnd`）：刻度长短与透明度的抖动必须每次渲染都一样，
 * 否则实时追加数据时整张图会跟着闪。
 */
export function lieflatJitter(i: number, k: number): number {
  return Math.abs(((i * 73856093) ^ (k * 19349663)) % 1000) / 1000;
}
