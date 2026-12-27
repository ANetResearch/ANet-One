/**
 * bid-studio 模块清单（architecture-governance managed 模块）。
 * 层：adapters（模型服务、本地存储）；engine 为评审、校准、归纳、改写与守护检查的算法。
 */
export const bidStudioModule = {
  id: "bid-studio",
  requires: ["services", "shared"],
  provides: ["bid-studio-service"],
  publicEntrypoints: ["index.ts", "contract.ts", "node.ts"],
} as const;
