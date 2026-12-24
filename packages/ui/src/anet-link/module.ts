/**
 * anet-link 模块清单（architecture-governance managed 模块）。
 * Renderer：主导航「ANet」页——连接状态、设备、待决请求、会话（specs/anet-inbox-link.md）。
 * 层序 contract → domain（纯函数）→ app（状态与轮询）→ ui（组件、index）。
 */
export const anetLinkModule = {
  id: "anet-link",
  // task-list、advanced-features：任务来源与高级功能开关；native-surfaces：通知的点击目标与文案。
  requires: ["services", "shared", "ui", "task-list", "advanced-features", "native-surfaces"],
  provides: ["anet-link-page"],
  // sources.ts：任务来源的叶子入口（不导出页面），避免 task-list ↔ anet-link 的文件环。
  publicEntrypoints: ["index.ts", "contract.ts", "sources.ts"],
} as const;
