/**
 * anet-services 模块清单（architecture-governance managed 模块）。
 * Renderer：ANet 页的「服务」与「模型」分区，经本机核心 ANet Local（specs/anet-local-core-link.md）。
 * 层序 contract → domain（纯函数）→ app（状态与轮询）→ ui（组件、分区、文案、index）。
 */
export const anetServicesModule = {
  id: "anet-services",
  requires: ["anet-link", "services", "shared", "ui"],
  provides: ["anet-services-sections"],
  publicEntrypoints: ["index.ts", "contract.ts"],
} as const;
