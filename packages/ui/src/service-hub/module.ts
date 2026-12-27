/**
 * service-hub 模块清单（architecture-governance managed 模块）。
 * Renderer：主导航「专业服务」的目录页。每项服务是独立模块，在 useServiceEntries 登记。
 */
export const serviceHubModule = {
  id: "service-hub",
  requires: ["bid-studio-ui", "ui"],
  provides: ["service-hub-page"],
  publicEntrypoints: ["index.ts", "contract.ts"],
} as const;
