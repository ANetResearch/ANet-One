/**
 * anet-services 模块清单（architecture-governance managed 模块）。
 * Renderer：ANet 页本机核心的分区（设备、服务、模型、数据、诊断），经本机核心接口（specs/anet-local-core-link.md）。
 * 层序 contract → domain（纯函数）→ app（状态与轮询）→ ui（组件、分区、文案、index）。
 */
export const anetServicesModule = {
  id: "anet-services",
  requires: ["anet-link", "services", "shared", "ui"],
  provides: ["anet-services-sections"],
  publicEntrypoints: ["index.ts", "contract.ts"],
} as const;
