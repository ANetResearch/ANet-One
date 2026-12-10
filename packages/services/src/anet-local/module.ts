/**
 * anet-local 模块清单（architecture-governance managed 模块）。
 * 层：adapters（经 Unix 套接字调用本机核心 ANet Local）。修改 requires 时同步更新 architecture-policy.yaml。
 */
export const anetLocalModule = {
  id: "anet-local",
  requires: ["services", "shared"],
  provides: ["anet-local-service"],
  publicEntrypoints: ["index.ts", "contract.ts", "node.ts"],
} as const;
