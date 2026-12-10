/**
 * anet-inbox 模块清单（architecture-governance managed 模块）。
 * 层：adapters（经 Unix 套接字调用本机 ANet Inbox）。修改 requires 时同步更新 architecture-policy.yaml。
 */
export const anetInboxModule = {
  id: "anet-inbox",
  requires: ["rpc", "services", "shared"],
  provides: ["anet-inbox-service"],
  publicEntrypoints: ["index.ts", "contract.ts", "node.ts"],
} as const;
