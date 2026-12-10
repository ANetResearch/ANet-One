/**
 * lieflat 模块清单（architecture-governance managed 模块）。
 * Renderer：图表与数据表的统一画法（lieflat-charts 的 Mono 语法映射到 ANet One 令牌）。
 * 层序 contract → domain（令牌、刻度与版面的纯函数）→ ui（组件、index）。
 */
export const lieflatModule = {
  id: "lieflat",
  requires: ["ui"],
  provides: ["lieflat-charts", "lieflat-ledger-table"],
  publicEntrypoints: ["index.ts", "contract.ts"],
} as const;
