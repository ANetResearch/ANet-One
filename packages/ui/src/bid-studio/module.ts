/**
 * bid-studio 界面模块清单（architecture-governance managed 模块）。
 * Renderer：标书评审工作台（specs/bid-studio.md）。
 * 层序 contract → domain（文件提取、格式）→ app（状态与轮询）→ ui（组件、index）。
 */
export const bidStudioUiModule = {
  id: "bid-studio-ui",
  requires: ["services", "shared", "ui"],
  provides: ["bid-studio-page"],
  publicEntrypoints: ["index.ts", "contract.ts"],
} as const;
