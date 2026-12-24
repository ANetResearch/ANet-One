/**
 * agent-host 模块清单（architecture-governance managed 模块）。
 * 层：adapters（本机 SQLite 与 Host 的会话命令端口）。修改 requires 时同步更新 architecture-policy.yaml。
 */
export const agentHostModule = {
  id: "agent-host",
  requires: ["rpc", "services", "shared"],
  provides: ["agent-host-service"],
  publicEntrypoints: ["index.ts", "contract.ts", "node.ts"],
} as const;
