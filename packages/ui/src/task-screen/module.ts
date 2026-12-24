/**
 * task-screen 模块清单（architecture-governance managed 模块）。
 * Renderer：任务界面——标题栏与任务菜单、折叠句、请求、药丸行、单一按钮的输入框、新任务与运行位置。
 * 层序 contract → domain（纯函数）→ app（状态）→ ui（组件、index）。
 * 修改 requires 时同步更新 architecture-policy.yaml（检查器会校验两者一致）。
 */
export const taskScreenModule = {
  id: "task-screen",
  requires: ["ui", "shared", "task-list", "advanced-features", "anet-link"],
  provides: ["task-screen"],
  publicEntrypoints: ["index.ts", "contract.ts"],
} as const;
