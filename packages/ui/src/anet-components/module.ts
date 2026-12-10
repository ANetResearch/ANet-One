/**
 * anet-components 界面模块清单（architecture-governance managed 模块）。
 * Renderer：ANet 页的「组件」分区与首次启动提示（specs/anet-components.md）。
 * 层序 contract → domain（纯函数）→ app（状态、轮询与提示）→ ui（组件、index）。
 */
export const anetComponentsUiModule = {
  id: "anet-components-ui",
  requires: ["services", "shared", "ui"],
  provides: ["anet-components-section", "anet-components-notice"],
  publicEntrypoints: ["index.ts", "contract.ts"],
} as const;
