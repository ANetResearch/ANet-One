/**
 * task-list 模块清单（architecture-governance managed 模块）。
 * Renderer：任务列表与「需要你」——四种状态、需要你的计数、合并规则、侧栏与视图（docs/anet/task-states.rst）。
 * 层序 contract → domain（纯函数）→ app（来源与计数的 provider）→ ui（组件、index）。
 * 修改 requires 时同步更新 architecture-policy.yaml（检查器会校验两者一致）。
 */
export const taskListModule = {
  id: "task-list",
  requires: ["services", "shared", "ui", "anet-link"],
  provides: ["task-list"],
  publicEntrypoints: ["index.ts", "contract.ts"],
} as const;
