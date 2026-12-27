// Descriptors & collection (browser-safe)
export { type ServiceDescriptor, createServiceDescriptor } from "./descriptors.js";
export { ServiceCollection, type ServiceExposurePolicy } from "./collection.js";
export {
  IModelSelectionService,
  IProviderSettingsService,
  type ModelSelectionView,
  type ModelSelectionViewInput,
  type ProviderSettingsProviderView,
  type ProviderSettingsView,
} from "./model-provider/providerFacadeServices.js";
export { IProviderProvisioningTargetService } from "./model-provider/providerProvisioning.js";

// Accessor
export type { IServiceAccessor } from "./accessor.js";
export {
  ConversationShareServiceError,
  createUnsupportedConversationShareService,
  IConversationShareService,
} from "./conversation-share/conversationShare.js";
export type {
  ConversationShareSelection,
  ConversationSharePublishProgress,
  ConversationShareImportProgress,
  ImportConversationShareInput,
  ImportConversationShareResult,
  ImportedConversationShare,
  ConversationShareServiceErrorKind,
  ConversationShareFailureIssue,
  ConversationShareFailureIssueCode,
  ConversationSharePreflightInput,
  ConversationSharePreflightResult,
  ConversationShareAllowedArtifact,
  ConversationShareTurnPreflightResult,
  PublishTextConversationInput,
} from "./conversation-share/conversationShare.js";
// Conversation share 的具体实现依赖 Node 文件系统，只能从 @anet-one/services/node 引入；
// 根入口必须保持 browser-safe，避免 renderer 解析到 node:* 模块。

// File service — IFileService is both a type (interface) and value (descriptor)
export { IFileService } from "./file/file.js";
export { IMediaPreviewService } from "./media-preview/mediaPreview.js";
export type { MediaPreviewPreparation } from "./media-preview/mediaPreview.js";

// Git service — IGitService is both a type (interface) and value (descriptor)
export { IGitService } from "./git/git.js";
export { IGitCheckpointService } from "./git/gitCheckpoint.js";

// System service — ISystemService is both a type (interface) and value (descriptor)
export { ISystemService } from "./system/system.js";

// Terminal service — ITerminalService is both a type (interface) and value (descriptor)
export { ITerminalService } from "./terminal/terminal.js";

// Setting service — ISettingService is both a type (interface) and value (descriptor)
export { ISettingService } from "./setting/setting.js";

// Credential service — ICredentialService is both a type (interface) and value (descriptor)
export { ICredentialService } from "./credential/credential.js";
export { ISourceServerWorkspaceService } from "./source-server-workspace/sourceServerWorkspace.js";
export {
  ISourceServerManagementService,
  type UpdateConnectionProfileInput,
} from "./source-server-management/sourceServerManagement.js";

// Broadcast service — IBroadcastService is both a type (interface) and value (descriptor)
export { IBroadcastService } from "./broadcast/broadcast.js";

// 首次引导结论服务（仅本地持久化）
export { IOnboardingRecordService } from "./onboarding/onboardingRecord.js";
export type {
  CreateOnboardingRecordServiceOptions,
  OnboardingRecordServiceFactory,
} from "./onboarding/onboardingRecord.js";
// 这里只能导出 descriptor 和类型。根 index 会被 renderer 经 value import 拉进浏览器包，
// 若 value 导出 createOnboardingRecordService，会连带 fs/atomicFileUtils → @anet-one/shared/node →
// node:timers/promises 整条 Node 链进浏览器，模块加载直接抛错导致整个应用黑屏。
// 工厂函数由 host 侧（node.ts）与测试从实现文件路径直接导入，与 createSettingService 同惯例。
export type {
  BroadcastClaimAcquireResult,
  BroadcastClaimLease,
  BroadcastMessage,
} from "./broadcast/broadcast.js";

// ANet One task wrapper service — task 列表/置顶/归档等 app 侧包装状态入口。
export { IANetOneTaskService } from "./session/anetOneTaskService.js";
export type {
  ANetOneArchivedTaskDeletionResult,
  ANetOneModelTrajectory,
  ANetOneModelTrajectoryCallSource,
  ANetOneModelTrajectoryCallSourceKind,
  ANetOneModelTrajectoryContentPart,
  ANetOneModelTrajectoryMessage,
  ANetOneModelTrajectoryRecord,
  ANetOneModelTrajectoryUsage,
  ANetOneTaskListKind,
  ANetOneTaskListQuery,
  ANetOneTaskListResult,
  ANetOneTaskListSortBy,
  ANetOneTaskListWorkspaceScope,
  ANetOneTaskReadyOutcome,
} from "./session/anetOneTaskService.js";
export type { ANetOneTaskListItem } from "./session/anetOneTaskListTypes.js";

export {
  IWindowControllerService,
  isArchivedTaskDeletionBatchUnsupported,
} from "./window-controller/windowController.js";
export {
  IWindowProjectService,
  IWindowRemoteProjectService,
  IWindowProjectChangesService,
  type WindowProjectDirectoryServices,
} from "#src/window-project-directory/contract.js";
export {
  createWebRemoteProjectTreeActivityBridge,
  createWindowProjectChangesService,
  type WebRemoteProjectTask,
} from "#src/window-project-directory/index.js";
export type {
  ProjectDisplayOrderKey,
  WindowHostControllerFrame,
  WindowHostControllerMutation,
  WindowHostControllerTaskListItem,
  WindowHostControllerTaskListResult,
  WindowHostTaskUnreadSignal,
  WindowHostTasksRemovedSignal,
} from "./window-controller/windowController.js";

// ANet One agent service — IANetOneAgentService is both a type (interface) and value (descriptor)
export {
  IANetOneAgentService,
  type ANetOneAgentLocalRuntimeChildProcesses,
  ANET_ONE_AGENT_RUNTIME_UNAVAILABLE_CODE,
} from "./anet-one-agent/anetOneAgent.js";
// Host 内被动 sessions-index 观察器：Window Controller 与 ANet Inbox 任务路由共用。
export {
  createSessionsIndexObserver,
  type SessionsIndexAgentService,
  type SessionsIndexObserver,
} from "./anet-one-agent/sessionsIndexObserver.js";
export {
  isANetOneAgentModelSelectionBasisUnsupportedError,
  ANetOneAgentModelSelectionBasisUnsupportedError,
  isANetOneAgentMcpStatusModeUnsupportedError,
  ANET_ONE_AGENT_MCP_STATUS_MODE_UNSUPPORTED_ERROR_CODE,
  ANetOneAgentMcpStatusModeUnsupportedError,
} from "./anet-one-agent/anetOneAgentErrors.js";
export {
  createANetOneAgentConnectionScope,
  readTrustedANetOneAgentV4Connection,
} from "./anet-one-agent/anetOneAgentConnectionScope.js";
export type {
  ANetOneAgentConnectionScope,
  ANetOneAgentV4ClientMode,
  ANetOneAgentV4ConnectionContext,
} from "./anet-one-agent/anetOneAgentConnectionScope.js";
export type {
  ANetOneAgentAttachmentBeginParams,
  ANetOneAgentAttachmentChunkParams,
  ANetOneAgentAttachmentTerminalParams,
  ANetOneAgentCreateSessionParams,
  ANetOneAgentCuaPermissionObservation,
  ANetOneAgentInitializeResult,
  ANetOneAgentStorageStartupSnapshot,
  ANetOneAgentRuntimeExitedEvent,
  ANetOneAgentRuntimeLifecycleEvent,
  ANetOneAgentRuntimePolicy,
  ANetOneAgentReadSessionParams,
  ANetOneAgentResumeSessionParams,
  ANetOneAgentRunAutomationNowResult,
  ANetOneAgentSavedWorkflowTarget,
  ANetOneAgentSendPromptParams,
  ANetOneAgentServiceEvent,
  ANetOneAgentSessionSubscribeParams,
  ANetOneAgentSessionTarget,
  ANetOneAgentSetModeParams,
  ANetOneAgentSetModelParams,
  ANetOneAgentSetThoughtLevelParams,
  ANetOneAgentWorkspaceTarget,
} from "./anet-one-agent/anetOneAgent.js";

// ANet One session service — app-facing session facade without ANet One Agent naming.
export { IANetOneSessionService } from "./anet-one-session/anetOneSession.js";
export type {
  ANetOneSessionCreateParams,
  ANetOneSessionEventsParams,
  ANetOneSessionInitializeResult,
  ANetOneSessionListParams,
  ANetOneSessionMessagesParams,
  ANetOneSessionReadParams,
  ANetOneSessionResumeParams,
  ANetOneSessionServiceEvent,
  ANetOneSessionSetModeParams,
  ANetOneSessionSetModelParams,
  ANetOneSessionSetThoughtLevelParams,
  ANetOneSessionSubscribeParams,
  ANetOneTaskTarget,
  ANetOneSessionWorkspaceTarget,
} from "./anet-one-session/anetOneSession.js";

// Bots service — IBotsService is both a type (interface) and value (descriptor).
export { IBotsService } from "./bots/bots.js";
export type {
  BotRemoteWorkspaceResolver,
  BotRemoteWorkspaceResolution,
  BotBindCodeResult,
  BotCreateBindCodeParams,
  BotListWorkspaceRefsParams,
  BotSaveBotParams,
  BotStorageIssue,
  BotTestResult,
} from "./bots/bots.js";

// Hooks service — IHooksService is both a type (interface) and value (descriptor).
export { IHooksService } from "./hooks/hooks.js";

// Memory service — IMemoryService is both a type (interface) and value (descriptor).
export {
  IMemoryService,
  PROJECT_MEMORY_FILE_CHANGED_ERROR_CODE,
  PROJECT_MEMORY_PREVIEW_LIMIT_EXCEEDED_ERROR_CODE,
} from "./memory/memory.js";
export type { ProjectMemoryFileSummary, ProjectMemoryWorkspaceSummary } from "./memory/memory.js";

// OutputStyle service — IOutputStyleService is both a type (interface) and value (descriptor).
export { IOutputStyleService } from "./output-style/outputStyle.js";
export type { SessionRealtimePort } from "./session/sessionRealtimePort.js";

// FileWatcher service — IFileWatcherService is both a type (interface) and value (descriptor)
export { IFileWatcherService } from "./fileWatcher/fileWatcher.js";

// OAuth service — IOAuthService is both a type (interface) and value (descriptor)
export { IOAuthService } from "./oauth/oauth.js";

// UsageStats service — IUsageStatsService is both a type (interface) and value (descriptor)
export { IUsageStatsService } from "./usage-stats/usageStats.js";

// Storage（资源管理器「存储」tab）：数据类型在 @anet-one/shared；这里只导出服务接口与卷分组纯函数
// StorageRootSpec 随契约再导出：desktop 的 Worker 协议按 contract.ts 的口径只从 services 入口取类型。
export type { IStorageService, StorageRootSpec } from "./storage/contract.js";

export {
  IClientScenesService,
  type ClientSceneConfig,
  type ClientSceneItem,
  type ClientSceneOption,
  type ClientSceneResponseBody,
  type ClientScenesResponse,
} from "./client-scenes/clientScenes.js";
export { isValidCronExpr } from "./session/automationCronValidation.js";

// Skills service — ISkillsService is both a type (interface) and value (descriptor)
export { ISkillsService } from "./skills/skills.js";
export { ISkillSyncService } from "./skill-sync/skillSync.js";
export { IDeviceSyncStateService, IUserConfigSyncService } from "./data-sync/index.js";
export type { IDataSyncCategoryService } from "./data-sync/index.js";
export { IProviderProvisioningStatusService } from "./provider-provisioning-status/index.js";
// ANet Inbox（specs/anet-inbox-link.md）：浏览器安全的合同与数据类型。
export {
  ANET_INBOX_LOG_STORE_DEFAULT_LIMIT_MB,
  ANET_INBOX_LOG_STORE_LIMIT_CHOICES_MB,
  ANET_INBOX_LOG_STORE_MAX_LIMIT_MB,
  logStoreLimitMbOf,
  ANET_INBOX_REMOTE_HIGH_RISK_REFUSAL,
  ANET_INBOX_REMOTE_READ_ONLY_REFUSAL,
  ANET_INBOX_SESSION_REFUSALS,
  ANET_ONE_INBOX_CONTRACT,
  ANET_ONE_INBOX_FEATURES,
  ANET_ROUTING_CLASSES,
  cleanInboxName,
  clipUtf8,
  IANetInboxService,
  inboxSupportsTasks,
  isComputerNameValid,
  isInboxAid,
  isThreadName,
  readInboxJoinText,
  ANET_INBOX_GRANT_DEFAULT_DAYS,
  ANET_INBOX_GRANT_MAX_DAYS,
  ANET_INBOX_GRANT_MAX_THREADS,
  ANET_INBOX_PEER_MAYS,
  grantRequestProblems,
  scopeANetInboxServiceForRemoteControl,
} from "./anet-inbox/index.js";
// 本机 Agent 协调器（spec-base 5.3）：窗口读取的只读服务、规则常量与数据类型。
export {
  AGENT_HOST_FEEDBACK,
  IAgentHostService,
  MAX_AGENT_QUEUE_DEPTH,
  MAX_WORKING_AGENTS_PER_COMPUTER,
  MAX_WORKING_SUBTASKS_PER_TASK,
  agentHostSessionKey,
} from "./agent-host/index.js";
export type {
  AgentHostChange,
  AgentHostComputer,
  AgentHostComputerLoad,
  AgentHostSessionRef,
  AgentHostTaskActivity,
} from "./agent-host/index.js";
// ANet 组件（specs/anet-components.md）：浏览器安全的合同与数据类型。
export {
  ANET_COMPONENT_IDS,
  ANET_HOOK_PROFILES,
  ANET_INSTALLABLE_COMPONENT_IDS,
  IANetComponentsService,
} from "./anet-components/index.js";
export type {
  ANetAgentConnectionAction,
  ANetAgentConnectionPlan,
  ANetAgentConnectionPreview,
  ANetAgentConnectionRequest,
  ANetAgentConnectionResult,
  ANetAgentConnections,
  ANetAgentConnectionsAvailability,
  ANetAgentConnectionTarget,
  ANetAgentHookAddition,
  ANetAgentHookEntry,
  ANetHookProfile,
  ANetHookProfileState,
  ANetComponentAction,
  ANetCoreAction,
  ANetCoreActionResult,
  ANetCoreBackup,
  ANetCoreRun,
  ANetCorePermission,
  ANetCoreState,
  ANetCoreStatus,
  ANetInstallableComponentId,
  ANetComponentActionResult,
  ANetComponentComparison,
  ANetComponentId,
  ANetComponentKind,
  ANetComponentRequest,
  ANetComponentStatus,
  ANetComponentStep,
  ANetComponentStepId,
  ANetComponentsActivity,
  ANetComponentsActivityItem,
  ANetComponentsActivityReply,
  ANetComponentsAvailability,
  ANetComponentsStatus,
} from "./anet-components/index.js";
// 标书评审（specs/bid-studio.md）：浏览器安全的合同与数据类型。
export { IBidStudioService } from "./bid-studio/index.js";
export type * from "./bid-studio/types.js";
// 本机核心（specs/anet-local-core-link.md）：浏览器安全的合同、数据类型与手机只读包装。
export {
  ANET_LOCAL_READ_METHODS,
  ANET_LOCAL_READ_ONLY,
  ANET_LOCAL_TRY_CAPABILITIES,
  IANetLocalService,
  scopeANetLocalServiceForMobile,
} from "./anet-local/index.js";
export type * from "./anet-local/types.js";
export type {
  ANetLocalCardSettingsChange,
  ANetLocalCheckResult,
  ANetLocalDeviceChange,
  ANetLocalEngineChange,
  ANetLocalInferenceChange,
  ANetLocalNodeAction,
  ANetLocalProviderChange,
  ANetLocalServiceChange,
  ANetLocalStorageChange,
  ANetLocalTryRequest,
} from "./anet-local/index.js";
export type {
  ANetInboxComputer,
  ANetInboxComputerActionResult,
  ANetInboxComputerCheck,
  ANetInboxComputerRef,
  ANetInboxJoinText,
  ANetInboxJoinTextProblem,
  ANetInboxGrant,
  ANetInboxGrantProblem,
  ANetInboxGrantRequest,
  ANetInboxGrantResult,
  ANetInboxGrantRevokeResult,
  ANetInboxPeerMay,
  ANetInboxPanelChange,
  ANetInboxRemoteAsk,
  ANetInboxRemoteSendResult,
  ANetInboxRemoteSent,
  ANetInboxRemoteTask,
  ANetInboxRemoteTaskDetail,
  ANetInboxLogStoreClearResult,
  ANetInboxLogStoreStatus,
  ANetInboxStoredSessionDetail,
  ANetInboxStoredSessions,
  ANetInboxStoredTranscript,
  ANetInboxResumeResult,
  ANetInboxSession,
  ANetInboxSessionDetail,
  ANetInboxSessionLast,
  ANetInboxSessionState,
  ANetInboxSessionStep,
  ANetInboxSessionTurn,
  ANetInboxTranscriptEntry,
  ANetInboxTranscriptEntryDetail,
  ANetInboxTranscriptPage,
  ANetInboxTranscriptRole,
  ANetInboxTranscriptToolState,
  ANetInboxAnswerRequest,
  ANetInboxAnswerResult,
  ANetInboxAsk,
  ANetInboxAskOutcome,
  ANetInboxAttention,
  ANetInboxInteractionAnswer,
  ANetInboxQuestion,
  ANetInboxRouting,
  ANetInboxRoutingAgentRule,
  ANetInboxRoutingChange,
  ANetInboxRoutingQuiet,
  ANetInboxRoutingResult,
  ANetInboxRoutingSwitches,
  ANetInboxSessionRef,
  ANetInboxTask,
  ANetInboxTaskActionResult,
  ANetInboxTaskAsk,
  ANetInboxTaskDetail,
  ANetInboxTaskInput,
  ANetInboxTaskListState,
  ANetInboxTaskMessageResult,
  ANetInboxTaskProgress,
  ANetRoutingClass,
  ANetRoutingDecisionMode,
  ANetRoutingProgressMode,
  ANetRoutingQuietAsks,
  ANetInboxDevice,
  ANetInboxFailure,
  ANetInboxIdentity,
  ANetInboxMessage,
  ANetInboxOffline,
  ANetInboxPanel,
  ANetInboxPermissionAnswer,
  ANetInboxRecipient,
  ANetInboxReply,
  ANetInboxSendRequest,
  ANetInboxSendResult,
  ANetInboxUpstream,
  ANetInboxVerdict,
} from "./anet-inbox/index.js";
// ANet Inbox contract 1.3 (specs/anet-inbox-link.md, "Contract 1.3: ANet One on the Inbox").
export type {
  ANetInboxAcceptWorkResult,
  ANetInboxDelegateRequest,
  ANetInboxDelegateResult,
  ANetInboxDelegation,
  ANetInboxDelegationState,
  ANetInboxOneSessionRef,
  ANetInboxOneStatus,
  ANetInboxOwnerComputer,
  ANetInboxPresenceReport,
  ANetInboxWorkOrigin,
} from "./anet-inbox/index.js";
// ANet page: pairing and device removal (ia-spec 2.8.2, 2.8.3).
export { ANET_INBOX_PAIRING_MAX_MINUTES } from "./anet-inbox/index.js";
export type {
  ANetInboxDeviceRemoveResult,
  ANetInboxPairing,
  ANetInboxPairingResult,
} from "./anet-inbox/index.js";
export {
  IExtensionGrantsService,
  IExtensionsService,
  IExtensionViewsService,
  type ExtensionsContributionsMessage,
} from "./extensions/index.js";
export { IMcpSyncService } from "./mcp-sync/mcpSync.js";
export { IPluginSyncService } from "./plugin-sync/pluginSync.js";
export {
  ICuaPermissionService,
  type CuaPermissionState,
  type CuaPermissionRestartOptions,
  type CuaPermissionStatus,
  type CuaPermissionStatusQueryOptions,
  type CuaPermissionStatusResult,
  type CuaPermissionStatusUnavailable,
  isCuaPermissionStatusAvailable,
} from "./cua-permission-broker/cuaPermissionService.js";
export {
  ICuaPipSessionService,
  type CuaPipSessionService,
} from "./cua-permission-broker/cuaPipSession.js";

// Plugins service — IPluginsService is both a type (interface) and value (descriptor)
export { IPluginsService } from "./plugins/plugins.js";
// 设置页插件管理薄服务（UI 平台能力面不再直触 anetOneAgentService）
export { IPluginManagementService } from "./plugins/pluginManagement.js";

// Subagents service — ISubagentsService is both a type (interface) and value (descriptor)
export { ISubagentsService } from "./subagents/subagents.js";

// Commands service — ICommandsService is both a type (interface) and value (descriptor)
export { ICommandsService } from "./commands/commands.js";

export { ISettingsSyncService } from "./settings-sync/settingsSync.js";

export { IPromptAttachmentTransferService } from "./prompt-attachment-transfer/promptAttachmentTransfer.js";
export type {
  PromptAttachmentStageParams,
  PromptAttachmentStageResult,
  PromptAttachmentTransferPhase,
  PromptAttachmentTransferProgress,
} from "./prompt-attachment-transfer/promptAttachmentTransfer.js";

export { IProjectService, LEGACY_SINGLE_ROOT_PROJECT_PREFIX } from "#src/project/contract.js";
export {
  IManagedWorktreeInventoryService,
  IManagedWorktreeService,
  type ManagedWorktreeWorkspace,
  type StartManagedWorktreeCreationResult,
} from "#src/managed-worktree-tasks/contract.js";
export type {
  ProjectTree,
  ProjectTask,
  ProjectTaskRef,
  VirtualProject,
  ProjectRoot,
  SaveProjectInput,
  ProjectDirectories,
} from "#src/project/contract.js";

export { IRemoteProjectService } from "#src/remote-projects/contract.js";
export type {
  RemoteProjectHost,
  RemoteProjectEntry,
  RemoteProjectCache,
  RemoteProjectDirectory,
  RemoteProjectHostUpdateOutcome,
  RemoteProjectHostUpdateResult,
} from "#src/remote-projects/contract.js";

export { readProjectCatalog, projectSelectionId } from "#src/project-catalog/index.js";
export type { ProjectCatalogPort, ProjectCatalogSnapshot } from "#src/project-catalog/contract.js";

// 插件 UI 桥：描述符、参数类型与工厂；App-Provided Tools 另有独立描述符。
export {
  createPluginUiBridgeService,
  createPluginUiAppToolsService,
  createPluginUiSamplingService,
  IPluginUiSamplingService,
  type PluginUiSamplingParams,
  type PluginUiCancelSamplingParams,
  PluginUiBridgeError,
  IPluginUiAppToolsService,
  type PluginUiAppToolInstanceParams,
  type PluginUiAppToolCallParams,
  type PluginUiAppToolAcceptedResult,
  type PluginUiRegisterAppToolsParams,
  type PluginUiRegisterAppToolsResult,
  type PluginUiResolveAppToolCallParams,
} from "./plugin-ui-bridge/index.js";
export {
  IPluginUiBridgeService,
  type PluginUiCallToolParams,
  type PluginUiCallToolResult,
  type PluginUiPrepareSandboxParams,
  type PluginUiReadResourceParams,
  type PluginUiReadResourceResult,
  type PluginUiPluginScope,
  type PluginUiListResourcesParams,
  type PluginUiListResourcesResult,
  type PluginUiListResourceTemplatesResult,
  type PluginUiResourceSubscriptionParams,
  type PluginUiSurfaceEntry,
  type PluginUiWorkspaceTarget,
} from "./plugin-ui-bridge/contract.js";
export { IClientConfigService } from "./client-config/clientConfig.js";

export { IGenUiService } from "./gen-ui/contract.js";
export type { GenUiPrepareParams } from "./gen-ui/contract.js";

export { ITaskGroupService } from "#src/task-groups/contract.js";
export type {
  TaskGroup,
  TaskGroupColor,
  TaskGroupStructure,
  GroupTaskRef,
  GroupNode,
  MoveGroupNode,
} from "#src/task-groups/contract.js";
