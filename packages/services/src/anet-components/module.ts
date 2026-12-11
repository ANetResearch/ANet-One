/**
 * anet-components 模块清单（architecture-governance managed 模块）。
 * 层：adapters（读写本人的目录、运行组件自带的命令、写入并载入本机核心的 LaunchAgent，经 anet-local
 * 的 coreControl 请核心退出、读取与清除独立应用的登录项）。
 * 修改 requires 时同步更新 architecture-policy.yaml。
 */
export const anetComponentsModule = {
  id: "anet-components",
  requires: ["services", "shared", "anet-local"],
  provides: ["anet-components-service"],
  publicEntrypoints: ["index.ts", "contract.ts", "node.ts"],
} as const;
