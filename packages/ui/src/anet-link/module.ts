/**
 * anet-link 模块清单（architecture-governance managed 模块）。
 * Renderer：主导航「ANet」页——连接状态、设备、待决请求、会话（specs/anet-inbox-link.md）。
 * 层序 contract → domain（纯函数）→ app（状态与轮询）→ ui（组件、index）。
 */
export const anetLinkModule = {
  id: "anet-link",
  requires: ["services", "shared", "ui"],
  provides: ["anet-link-page"],
  publicEntrypoints: ["index.ts", "contract.ts"],
} as const;
