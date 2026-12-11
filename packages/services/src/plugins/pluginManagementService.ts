// 设置页插件管理薄服务实现——plugins/* 旧协议词的唯一 host 侧消费点。
// 插件安装/市场/启停的事实源在 anet-one-cli 进程（读写 ~/.anet-one 插件目录并热更新
// 运行态），host 无副本，故实现保持 agent 协议往返；收敛价值在 UI 层不再直触
// IANetOneAgentService，词表消费面从 UI 散点收拢到本文件一处。
import type { IANetOneAgentService } from "../anet-one-agent/anetOneAgent.js";
import type { IPluginManagementService } from "./pluginManagement.js";

/** 插件管理变更成功的信号（Window Host 侧）。 */
export interface PluginMutationSucceededEvent {
  /** install、uninstall、update、restore、configure、reset_config、enable、disable、source_* 等。 */
  action: string;
  pluginId?: string;
  scope?: "user" | "workspace";
}

export interface PluginManagementServiceDependencies {
  /**
   * 插件清单「变了」的 Window Host 侧信号：安装、卸载、启停、配置等变更成功返回后调用。
   * 扩展进程据此重读插件清单（docs/plugins/extension-host.md §3.4、§13）；配置与重置还通知该插件的
   * settings.onDidChange（§16.7）。dryRun 不触发。
   */
  onMutationSucceeded?: (event: PluginMutationSucceededEvent) => void;
  anetOneAgentService: Pick<
    IANetOneAgentService,
    | "listPlugins"
    | "getPluginReferenceCatalog"
    | "resolveSuggestedPluginReference"
    | "onDynamicPluginOperationProgress"
    | "getPluginsOverview"
    | "addPluginMarketplace"
    | "removePluginMarketplace"
    | "updatePluginMarketplace"
    | "installPlugin"
    | "cancelPluginOperation"
    | "uninstallPlugin"
    | "updatePlugin"
    | "restoreBuiltinPlugin"
    | "configurePlugin"
    | "resetPluginConfig"
    | "validatePlugin"
    | "describePlugin"
    | "setPluginEnabled"
    | "setWorkspacePluginTrust"
  >;
}

export function createPluginManagementService(
  dependencies: PluginManagementServiceDependencies,
): IPluginManagementService {
  const agent = dependencies.anetOneAgentService;
  type Params =
    import("../anet-one-agent/anetOneAgentPluginParams.js").ANetOneAgentWorkspaceTarget & {
      pluginId?: string;
      scope?: "user" | "workspace";
      dryRun?: boolean;
    };
  const runMutation = async <T>(
    action: string,
    params: Params,
    invoke: () => Promise<T>,
  ): Promise<T> => {
    const result = await invoke();
    if (!params.dryRun) {
      // 通知方故障不能改变已成功的业务返回。
      try {
        dependencies.onMutationSucceeded?.({
          action,
          ...(params.pluginId ? { pluginId: params.pluginId } : {}),
          ...(params.scope ? { scope: params.scope } : {}),
        });
      } catch {
        /* 观察者自行记录错误。 */
      }
    }
    return result;
  };
  return {
    listPlugins: (params) => agent.listPlugins(params),
    getPluginReferenceCatalog: (params) => agent.getPluginReferenceCatalog(params),
    resolveSuggestedPluginReference: (params) => agent.resolveSuggestedPluginReference(params),
    onDynamicPluginOperationProgress: (operationId) =>
      agent.onDynamicPluginOperationProgress(operationId),
    getPluginsOverview: (params) => agent.getPluginsOverview(params),
    addPluginMarketplace: (params) =>
      runMutation("source_add", params, () => agent.addPluginMarketplace(params)),
    removePluginMarketplace: (params) =>
      runMutation("source_remove", params, () => agent.removePluginMarketplace(params)),
    updatePluginMarketplace: (params) =>
      runMutation("source_refresh", params, () => agent.updatePluginMarketplace(params)),
    installPlugin: (params) => runMutation("install", params, () => agent.installPlugin(params)),
    cancelPluginOperation: (params) => agent.cancelPluginOperation(params),
    uninstallPlugin: (params) =>
      runMutation("uninstall", params, () => agent.uninstallPlugin(params)),
    updatePlugin: (params) => runMutation("update", params, () => agent.updatePlugin(params)),
    restoreBuiltinPlugin: (params) =>
      runMutation("restore", params, () => agent.restoreBuiltinPlugin(params)),
    configurePlugin: (params) =>
      runMutation("configure", params, () => agent.configurePlugin(params)),
    resetPluginConfig: (params) =>
      runMutation("reset_config", params, () => agent.resetPluginConfig(params)),
    validatePlugin: (params) => agent.validatePlugin(params),
    describePlugin: (params) => agent.describePlugin(params),
    setPluginEnabled: (params) =>
      runMutation(params.enabled ? "enable" : "disable", params, () =>
        agent.setPluginEnabled(params),
      ),
    setWorkspacePluginTrust: (params) => agent.setWorkspacePluginTrust(params),
  };
}
