/**
 * anet-components 模块清单（architecture-governance managed 模块）。
 * 层：adapters（读写本人的目录、运行组件自带的命令、经 Unix 套接字请 ANet Local 退出或登记登录项）。
 * 修改 requires 时同步更新 architecture-policy.yaml。
 */
export const anetComponentsModule = {
  id: "anet-components",
  requires: ["services", "shared"],
  provides: ["anet-components-service"],
  publicEntrypoints: ["index.ts", "contract.ts", "node.ts"],
} as const;
