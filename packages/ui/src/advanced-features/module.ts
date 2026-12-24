/**
 * advanced-features 模块清单（architecture-governance managed 模块）。
 * Renderer：设置「高级功能」的四个开关——编程工具、智能体详情、自动化详情、连接——读取它们的 hook、
 * 一次性迁移与侧栏视图的迁移；之后加入「高级功能」与「通知」设置页。
 * 层序 contract → domain（纯函数）→ app（迁移的运行）→ ui（hook、组件、index）。
 * 修改 requires 时同步更新 architecture-policy.yaml（检查器会校验两者一致）。
 */
export const advancedFeaturesModule = {
  id: "advanced-features",
  requires: ["ui", "shared"],
  provides: ["advanced-features"],
  publicEntrypoints: ["index.ts", "contract.ts"],
} as const;
