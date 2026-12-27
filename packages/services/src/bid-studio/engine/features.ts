/** 预测用的候选指标：固定短名单。加指标会增加偶然选中的机会，不要随手添加。 */
import type { Features } from "./calibration.js";
import type { JudgeReport } from "./judge.js";

const mean = (values: readonly number[]) => values.reduce((a, b) => a + b, 0) / values.length;

export const FEATURE_NAMES = ["volume", "breadth", "depth", "points"] as const;

export const contentCharacters = (bid: string): number => bid.replace(/\s/gu, "").length;

export function bidFeatures(bid: string, reports: readonly JudgeReport[]): Features {
  const each = (pick: (report: JudgeReport) => number) => mean(reports.map(pick));
  return {
    // 对数：从 3 万字增到 4 万字，与从 4.5 万字增到 6 万字同等看待。
    volume: Math.log(Math.max(1, contentCharacters(bid))),
    breadth: each((r) => mean(r.items.map((i) => i.breadth))),
    depth: each((r) => mean(r.items.map((i) => i.depth))),
    points: each((r) => Math.log(1 + r.items.reduce((s, i) => s + i.points, 0))),
  };
}
