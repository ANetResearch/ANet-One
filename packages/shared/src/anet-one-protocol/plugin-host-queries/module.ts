/**
 * plugin-host-queries 模块清单（architecture-governance managed 模块）。
 * 范围：扩展进程 P2 的插件宿主查询——敏感选项私有存储与 plugins/readUserOptions（扩展进程 §16.7）、
 * plugins/mentionItems（§16.6）；线格式在本目录，CLI 侧实现在 adapters/bootstrap，App 侧客户端在 services。
 * 规格：apps/anet-one-cli/docs/design/v2/plugin-compat.md「Sensitive Option Storage」「Composer Mention Items」。
 * 层：app。修改 requires 时同步更新 architecture-policy.yaml（检查器会校验两者一致）。
 */
export const pluginHostQueriesModule = {
  id: "plugin-host-queries",
  requires: ["services", "shared", "anet-one-cli"],
  provides: ["plugin-host-queries"],
  publicEntrypoints: [
    "contract.ts",
    "../../../../../apps/anet-one-cli/packages/adapters/src/config/plugin-secrets.adapter.ts",
    "../../../../../apps/anet-one-cli/packages/bootstrap/src/plugin-secrets.ts",
    "../../../../../apps/anet-one-cli/packages/bootstrap/src/anet-one-protocol/plugin-user-options.ts",
    "../../../../../apps/anet-one-cli/packages/bootstrap/src/anet-one-protocol/plugin-mention-items.ts",
    "../../../../services/src/anet-one-agent/pluginHostQueriesClient.ts",
  ],
} as const;
