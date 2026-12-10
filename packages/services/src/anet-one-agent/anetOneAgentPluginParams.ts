import type {
  ModelSelection,
  ANetOneAgentMcpServer,
  ANetOneAutomationScheduleRule,
  ANetOneMcpListMode,
} from "@anet-one/shared";
import type { McpAppsAppToolCallResult, McpAppsAppToolDescriptor } from "@anet-one/shared/mcp-apps";

export interface ANetOneAgentWorkspaceTarget {
  workspacePath: string;
  workspaceIdentity?: string;
  /** 远程 workspace 的运行时会话身份；只用于隔离/路由，不能替代 workspacePath。 */
  remoteSessionId?: string;
}

export interface ANetOneAgentPluginMutationTarget extends ANetOneAgentWorkspaceTarget {
  /** 仅 Host 观测使用；不会传给 CLI。 */
  telemetry?: {
    entry?:
      | "store_list"
      | "store_detail"
      | "side_pane_market"
      | "recommended_prompt"
      | "recommended_ui"
      | "component_settings";
    client_kind?: "desktop" | "mobile";
    trigger?: "user" | "automatic" | "dependency" | "restore" | "sync";
  };
}

export interface ANetOneAgentPluginViewParams extends ANetOneAgentWorkspaceTarget {
  configScope?: "user" | "workspace";
}

export interface ANetOneAgentListMcpServerStatusesParams extends ANetOneAgentWorkspaceTarget {
  mcpServers?: ANetOneAgentMcpServer[];
  mode?: ANetOneMcpListMode;
}

export interface ANetOneAgentAddPluginMarketplaceParams extends ANetOneAgentPluginMutationTarget {
  dryRun?: boolean;
  operationId?: string;
  source: string;
}

export interface ANetOneAgentRemovePluginMarketplaceParams extends ANetOneAgentPluginMutationTarget {
  marketplace: string;
}

export interface ANetOneAgentUpdatePluginMarketplaceParams extends ANetOneAgentPluginMutationTarget {
  marketplace?: string;
  operationId?: string;
}

export interface ANetOneAgentInstallPluginParams extends ANetOneAgentPluginMutationTarget {
  dryRun?: boolean;
  marketplace: string;
  operationId?: string;
  pluginName: string;
  scope?: "user" | "workspace";
}

export interface ANetOneAgentCancelPluginOperationParams {
  operationId: string;
}

export interface ANetOneAgentUninstallPluginParams extends ANetOneAgentPluginMutationTarget {
  marketplace?: string;
  pluginId?: string;
  pluginName?: string;
  removeCache?: boolean;
}

export interface ANetOneAgentUpdatePluginParams extends ANetOneAgentPluginMutationTarget {
  pluginId?: string;
  marketplace?: string;
}

export interface ANetOneAgentRestoreBuiltinPluginParams extends ANetOneAgentPluginMutationTarget {
  pluginId: string;
}

export interface ANetOneAgentConfigurePluginParams extends ANetOneAgentPluginMutationTarget {
  clearOptionKeys?: string[];
  dryRun?: boolean;
  options: Record<string, unknown>;
  pluginId: string;
  scope?: "user" | "workspace";
}

export interface ANetOneAgentResetPluginConfigParams extends ANetOneAgentPluginMutationTarget {
  pluginId: string;
  scope?: "user" | "workspace";
}

export interface ANetOneAgentValidatePluginParams extends ANetOneAgentWorkspaceTarget {
  marketplace?: string;
  pluginName?: string;
  source?: string;
}

export interface ANetOneAgentDescribePluginParams extends ANetOneAgentWorkspaceTarget {
  marketplace: string;
  pluginName: string;
}

export interface ANetOneAgentSetPluginEnabledParams extends ANetOneAgentPluginMutationTarget {
  enabled: boolean;
  operationId?: string;
  pluginId: string;
  scope?: "user" | "workspace";
}

/** 信任或撤销项目 `plugins.dirs` 声明的目录插件（docs/plugins/workspace-plugin-dir-trust.md）。 */
export interface ANetOneAgentSetWorkspacePluginTrustParams extends ANetOneAgentWorkspaceTarget {
  pluginRoot: string;
  declarationDigest: string;
  trusted: boolean;
}

// Plugin 对话引用 catalog：
// 带 sessionId → session-owned 冻结 catalog（必须路由到持有该 session 的 workspace client）；
// 不带 → workspace 当前 catalog（新建草稿 Picker）。
export interface ANetOneAgentPluginReferenceCatalogParams extends ANetOneAgentWorkspaceTarget {
  sessionId?: string;
}

// Composer Skill catalog：与 Plugin 引用相同，以 sessionId 区分 workspace 当前目录和
// resident Session runtime 快照；不参与 Settings 管理目录。
export interface ANetOneAgentSkillReferenceCatalogParams extends ANetOneAgentWorkspaceTarget {
  sessionId?: string;
}

/** 插件 UI：UI 发起的 `ui://` 资源读取。 */
export interface ANetOneAgentReadMcpResourceParams extends ANetOneAgentWorkspaceTarget {
  instance: import("@anet-one/shared/mcp-apps").McpAppInstance;
  sessionId: string;
  pluginId: string;
  serverName: string;
  uri: string;
}

/** 插件 UI 页面发起的 `resources/read`；参数与 readMcpResource 同形，结果受 8 MiB 与 mimeType 白名单约束。 */
export type ANetOneAgentReadMcpResourceForUiParams = ANetOneAgentReadMcpResourceParams;

/** 插件 UI：UI 回调本插件工具；不进审批流，归属由 agent 侧 catalog fail closed。 */
export interface ANetOneAgentCallMcpToolForUiParams extends ANetOneAgentWorkspaceTarget {
  instance: import("@anet-one/shared/mcp-apps").McpAppInstance;
  sessionId: string;
  pluginId: string;
  serverName: string;
  toolName: string;
  arguments?: Record<string, unknown>;
  /** 宿主生成的调用 id，配合 cancelMcpToolCallForUi。 */
  callId: string;
}
/** 插件 UI 页面发起的 resources/list、resources/templates/list、subscribe、unsubscribe。 */
export interface ANetOneAgentListMcpResourcesForUiParams extends ANetOneAgentWorkspaceTarget {
  instance: import("@anet-one/shared/mcp-apps").McpAppInstance;
  sessionId: string;
  pluginId: string;
  serverName: string;
  cursor?: string;
}
/** App-Provided Tools：实例身份 = 会话 + 沙箱作用域 + 代际。 */
export interface ANetOneAgentAppToolInstanceForUiParams extends ANetOneAgentWorkspaceTarget {
  instance: import("@anet-one/shared/mcp-apps").McpAppInstance;
  sessionId: string;
  pluginId: string;
  serverName: string;
  scopeId: string;
  generation: number;
}
export interface ANetOneAgentRegisterAppToolsForUiParams extends ANetOneAgentAppToolInstanceForUiParams {
  tools: McpAppsAppToolDescriptor[];
}
export interface ANetOneAgentAppToolCallForUiParams extends ANetOneAgentAppToolInstanceForUiParams {
  callId: string;
}
export interface ANetOneAgentResolveAppToolCallForUiParams extends ANetOneAgentAppToolCallForUiParams {
  result?: McpAppsAppToolCallResult;
  error?: { message: string };
}
export interface ANetOneAgentMcpResourceSubscriptionForUiParams extends ANetOneAgentWorkspaceTarget {
  instance: import("@anet-one/shared/mcp-apps").McpAppInstance;
  sessionId: string;
  pluginId: string;
  serverName: string;
  scopeId: string;
  generation: number;
  uri: string;
}
export interface ANetOneAgentCancelMcpToolCallForUiParams extends ANetOneAgentWorkspaceTarget {
  instance: import("@anet-one/shared/mcp-apps").McpAppInstance;
  sessionId: string;
  pluginId: string;
  serverName: string;
  callId: string;
}
export interface ANetOneAgentResolveSuggestedPluginReferenceParams extends ANetOneAgentWorkspaceTarget {
  stableId: string;
  operationId: string;
  clientMode: "desktop-continuous" | "web-remote-replayable";
  deliveryKind: "desktop-continuous" | "web-remote-replayable";
}

// ---- 定时任务(automation)管理参数 ----

export interface ANetOneAgentCreateAutomationParams extends ANetOneAgentWorkspaceTarget {
  projectId?: string | null;
  title: string;
  cronExpr: string;
  relativeDelayMinutes?: number;
  prompt: string;
  modelSelection?: ModelSelection;
  mode?: string;
  recurring?: boolean;
  maxRuns?: number;
  endAt?: number;
  scheduleRule?: ANetOneAutomationScheduleRule;
}

export interface ANetOneAgentUpdateAutomationParams extends ANetOneAgentWorkspaceTarget {
  automationId: string;
  title?: string;
  cronExpr?: string;
  prompt?: string;
  modelSelection?: ModelSelection | null;
  mode?: string | null;
  recurring?: boolean;
  maxRuns?: number | null;
  endAt?: number | null;
  scheduleRule?: ANetOneAutomationScheduleRule | null;
  scheduleEditedByUser?: boolean;
}

export interface ANetOneAgentAutomationIdParams extends ANetOneAgentWorkspaceTarget {
  automationId: string;
}

export interface ANetOneAgentSetAutomationEnabledParams extends ANetOneAgentWorkspaceTarget {
  automationId: string;
  enabled: boolean;
}

export interface ANetOneAgentDeleteAutomationRunParams extends ANetOneAgentWorkspaceTarget {
  runId: string;
}
