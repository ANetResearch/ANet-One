// 平台能力面收敛：设置页「插件管理」的薄服务接口。
//
// 背景：pluginManagementStore / usePluginUninstall 过去直接注入 IANetOneAgentService，
// UI 层因此散布 13 个 plugins/* 旧协议词的消费点。收敛为独立薄 service 后，UI 只依赖
// 本接口；plugins/* 词表的 host 侧消费点收拢到 pluginManagementService 一处（插件的
// 事实源在 anet-one-cli 进程，服务实现仍经 agent 协议往返——plugins 词表的收口归属
// 插件能力面自身的协议演进，不在会话 v4 词表范围内）。
// 注意与既有 IPluginsService（已 retired 的 marketplace pluginStore 通道）区分：
// 那套接口按 pluginName+marketplace 寻址且方法语义过时，不复用避免签名冲突。
import type { Event } from "@anet-one/rpc";
import type {
  ANetOnePluginOperationProgressNotification,
  ANetOnePluginsConfigureResult,
  ANetOnePluginsCancelOperationResult,
  ANetOnePluginsDescribeResult,
  ANetOnePluginsInstallResult,
  ANetOnePluginsListResult,
  ANetOnePluginsMarketplaceMutationResult,
  ANetOnePluginsOverviewResult,
  ANetOnePluginsReferenceCatalogResult,
  ANetOnePluginsRestoreBuiltinResult,
  ANetOnePluginsSetEnabledResult,
  ANetOnePluginsWorkspaceTrustResult,
  ANetOnePluginsUninstallResult,
  ANetOnePluginsValidateResult,
} from "@anet-one/shared";
import { ServiceChannels } from "@anet-one/shared";
import { createServiceDescriptor } from "../descriptors.js";
import type {
  ANetOneAgentAddPluginMarketplaceParams,
  ANetOneAgentConfigurePluginParams,
  ANetOneAgentCancelPluginOperationParams,
  ANetOneAgentDescribePluginParams,
  ANetOneAgentInstallPluginParams,
  ANetOneAgentPluginReferenceCatalogParams,
  ANetOneAgentResolveSuggestedPluginReferenceParams,
  ANetOneAgentResetPluginConfigParams,
  ANetOneAgentPluginViewParams,
  ANetOneAgentRemovePluginMarketplaceParams,
  ANetOneAgentRestoreBuiltinPluginParams,
  ANetOneAgentSetPluginEnabledParams,
  ANetOneAgentSetWorkspacePluginTrustParams,
  ANetOneAgentUninstallPluginParams,
  ANetOneAgentUpdatePluginMarketplaceParams,
  ANetOneAgentUpdatePluginParams,
  ANetOneAgentValidatePluginParams,
} from "../anet-one-agent/anetOneAgentPluginParams.js";

export interface IPluginManagementService {
  listPlugins(params: ANetOneAgentPluginViewParams): Promise<ANetOnePluginsListResult>;
  /**
   * Plugin 对话引用 catalog：
   * 带 sessionId → session-owned 冻结 catalog；不带 → workspace 当前 catalog。
   * 实现路由到 workspace 级 agent client，不走插件管理独立进程。
   */
  getPluginReferenceCatalog(
    params: ANetOneAgentPluginReferenceCatalogParams,
  ): Promise<ANetOnePluginsReferenceCatalogResult>;
  resolveSuggestedPluginReference(
    params: ANetOneAgentResolveSuggestedPluginReferenceParams,
  ): Promise<import("@anet-one/shared").ANetOnePluginsResolveSuggestedReferenceResult>;
  onDynamicPluginOperationProgress(
    operationId: string,
  ): Event<ANetOnePluginOperationProgressNotification>;
  getPluginsOverview(params: ANetOneAgentPluginViewParams): Promise<ANetOnePluginsOverviewResult>;
  addPluginMarketplace(
    params: ANetOneAgentAddPluginMarketplaceParams,
  ): Promise<ANetOnePluginsMarketplaceMutationResult>;
  removePluginMarketplace(
    params: ANetOneAgentRemovePluginMarketplaceParams,
  ): Promise<ANetOnePluginsMarketplaceMutationResult>;
  updatePluginMarketplace(
    params: ANetOneAgentUpdatePluginMarketplaceParams,
  ): Promise<ANetOnePluginsMarketplaceMutationResult>;
  installPlugin(params: ANetOneAgentInstallPluginParams): Promise<ANetOnePluginsInstallResult>;
  cancelPluginOperation(
    params: ANetOneAgentCancelPluginOperationParams,
  ): Promise<ANetOnePluginsCancelOperationResult>;
  uninstallPlugin(params: ANetOneAgentUninstallPluginParams): Promise<ANetOnePluginsUninstallResult>;
  updatePlugin(params: ANetOneAgentUpdatePluginParams): Promise<ANetOnePluginsInstallResult>;
  restoreBuiltinPlugin(
    params: ANetOneAgentRestoreBuiltinPluginParams,
  ): Promise<ANetOnePluginsRestoreBuiltinResult>;
  configurePlugin(params: ANetOneAgentConfigurePluginParams): Promise<ANetOnePluginsConfigureResult>;
  resetPluginConfig(
    params: ANetOneAgentResetPluginConfigParams,
  ): Promise<ANetOnePluginsConfigureResult>;
  validatePlugin(params: ANetOneAgentValidatePluginParams): Promise<ANetOnePluginsValidateResult>;
  describePlugin(params: ANetOneAgentDescribePluginParams): Promise<ANetOnePluginsDescribeResult>;
  setPluginEnabled(params: ANetOneAgentSetPluginEnabledParams): Promise<ANetOnePluginsSetEnabledResult>;
  /** 信任项目目录插件：只写目标 Host 的用户域记录，对之后新建的会话生效。 */
  setWorkspacePluginTrust(
    params: ANetOneAgentSetWorkspacePluginTrustParams,
  ): Promise<ANetOnePluginsWorkspaceTrustResult>;
}

export const IPluginManagementService = createServiceDescriptor<IPluginManagementService>(
  ServiceChannels.PluginManagement,
);

/** 入口只附加观测上下文；RPC 方法由 Proxy 动态提供，不能通过对象展开复制。 */
export function withPluginTelemetry(
  service: IPluginManagementService,
  telemetry: NonNullable<ANetOneAgentInstallPluginParams["telemetry"]>,
): IPluginManagementService {
  const mutations = new Set<PropertyKey>([
    "addPluginMarketplace",
    "removePluginMarketplace",
    "updatePluginMarketplace",
    "installPlugin",
    "uninstallPlugin",
    "updatePlugin",
    "restoreBuiltinPlugin",
    "configurePlugin",
    "resetPluginConfig",
    "setPluginEnabled",
  ]);
  return new Proxy(service, {
    get(target, property) {
      const method = Reflect.get(target, property, target);
      if (typeof method !== "function") return method;
      if (!mutations.has(property)) return method.bind(target);
      return (params: ANetOneAgentInstallPluginParams) =>
        method.call(target, { ...params, telemetry });
    },
  });
}
