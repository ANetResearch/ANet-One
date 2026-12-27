import { ANET_ONE_PREINSTALLED_TOOLS_AVAILABLE_ENV } from "@anet-one/shared/preinstalled-tools";
import {
  createRemoteProjectService,
  IRemoteProjectService,
  projectWorkspaceSettings,
  readRemoteProjectDirectory,
} from "#src/remote-projects/index.js";
export {
  createRemoteProjectConnectionAdmission,
  releaseRemoteProjectProfileHost,
  findRemoteProjectHostIdForProfile,
  updateRemoteProjectHostServer,
  remoteProjectHostIdForProfile,
  remoteProjectHostIdForTarget,
  prepareRemoteServerConnection,
} from "#src/remote-projects/index.js";
import {
  createProjectDataPort,
  createProjectService,
  createTaskAutoArchiveScheduler,
  IProjectService,
  shouldRescanTaskAutoArchive,
} from "#src/project/index.js";
import {
  createManagedWorktreeServices,
  createWorktreeRemovalGate,
  IManagedWorktreeInventoryService,
  IManagedWorktreeService,
} from "#src/managed-worktree-tasks/index.js";
export {
  createManagedWorktreeRouter,
  type ManagedWorktreeRouter,
} from "#src/managed-worktree-tasks/index.js";
import { walkStorageRoot } from "./storage/adapters/fsWalker.js";
export { createLegacySingleRootProjectService } from "#src/project/index.js";
import { createAppControlService } from "#src/app-control/index.js";
import {
  createAppControlDiscoveryDirectory,
  type AppControlDiscoveryConnection,
} from "#src/app-control/discovery-directory.js";
import type {
  AppControlNavigationPort,
  AppControlService,
  AppControlServiceHandle,
} from "#src/app-control/contract.js";
export type {
  AppControlNavigationPort,
  AppControlBinding,
  AppControlServiceHandle,
} from "#src/app-control/contract.js";
export { createRemoteProjectService } from "#src/remote-projects/index.js";
import { getANetOneDataRootDir as projectDataRoot } from "#src/paths.js";
import { getDataBaseDir } from "#src/paths.js";
import { createGitWorktreeRepo } from "#src/git/managed-worktree/index.js";
import { createGitCommandProvider } from "#src/git/providers/gitCommandProvider.js";
import { HOST_WORKTREE_COMMAND } from "#src/anet-one-agent/anetOneAgent.js";
import { createTaskGroupService, ITaskGroupService, groupTaskKey } from "#src/task-groups/index.js";
import { IGenUiService } from "./gen-ui/contract.js";
import { createGenUiService } from "./gen-ui/node.js";
// import { channelReplyHostRequestSchema, channelReplyResultSchema } from "@anet-one/shared";
/* eslint-disable max-lines -- host process 服务注册和启动装配需要集中维护，拆散后会更难追踪依赖注入顺序 */
// Node.js service implementations — NOT safe to import in browser code
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { stat } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { prependPathEntries } from "#src/runtime-tools/runtimeToolResolver.js";
import {
  createNodeProviderRuntimePathEnv,
  NodeModelSelectionConfigRepository,
  PERSONAL_PROVIDER_CONFIG_FILE_NAME,
} from "@anet-one/provider-node";
import {
  getAppConfigDir as resolveAppConfigDir,
  getConversationLogStorePath,
  getCredentialsFilePath,
} from "./paths.js";
import {
  createSystemCredentialCipher,
  createServerCredentialCipher,
  type CredentialCipher,
} from "@anet-one/shared/credential-security";
import {
  createHasExistingLocalTask,
  hasAnyAgentSessionRow,
  resolveAgentSessionDbPath,
} from "./onboarding/localUsageEvidence.js";
import {
  buildLocalMediaPreviewUrl,
  type DynamicWorkflowMode,
  type ProviderProvisioningSourceTrigger,
} from "@anet-one/shared";

export {
  materializeANetOneBuiltinProviderConfig,
  ANET_ONE_BUILTIN_PROVIDER_CONFIG_FILE_ENV,
} from "@anet-one/provider-node";
import type { IChannel } from "@anet-one/rpc";
import {
  readTopicResourceFromRelay,
  validateTopicResourceFromRelay,
} from "./anet-one-agent/topicResourceRelayClient.js";
export {
  createTopicResourcePeers,
  type TopicResourcePeers,
} from "./anet-one-agent/topicResourcePeers.js";
export { createTopicResourceRelayChannel } from "./anet-one-agent/topicResourceRelayChannel.js";

export { createFileService } from "./file/fileService.js";
export {
  attributeHostProcessTree,
  createProcessResourceSampler,
  createProcessResourceTableReader,
  type HostResourceUsageAgent,
  type ProcessResourceSample,
  type ProcessResourceSampler,
} from "./process/processResourceSampler.js";
export { createMediaPreviewService } from "./media-preview/mediaPreview.js";
export type { CreateFileServiceOptions } from "./file/fileService.js";
export {
  defaultWorkspaceFileSearchFilter,
  type WorkspaceFileSearchDecision,
  type WorkspaceFileSearchEntry,
  type WorkspaceFileSearchFilter,
} from "./file/workspaceFileMentionFilter.js";
export {
  createFsFaultInjector,
  getProcessFsFaultInjector,
  maybeThrowInjectedFsFault,
  parseFsFaultRulesFromEnvValue,
  resetProcessFsFaultInjectorForTests,
  setFsFaultInjectorForTests,
  ANET_ONE_E2E_FS_FAULTS_ALLOW_ENV,
  ANET_ONE_E2E_FS_FAULTS_ENV,
} from "./fs/fsFaultInjection.js";
export type {
  FsFaultCheckInput,
  FsFaultHit,
  FsFaultInjector,
  FsFaultOperation,
  FsFaultRuleConfig,
  InjectedFsFaultError,
} from "./fs/fsFaultInjection.js";
// config.json 多写入方共用的「严格读取 + 写前重读 + 原子替换（0600）」（主进程 MCP 设置页也用）。
export {
  JsonObjectFileUnreadableError,
  readJsonObjectFileForUpdate,
  updateJsonObjectFile,
} from "./fs/atomicFileUtils.js";
export {
  setDataBaseDir,
  getDataBaseDir,
  getANetOneDataRootDir,
  getConversationWorkspaceDir,
  getAppConfigDir,
  getCredentialsFilePath,
  getExportLogStageDir,
  getExportLogDir,
  getGitCheckpointIndexRootDir,
  copyDataDirectory,
  validateDataBaseDirTarget,
  ANET_ONE_WINDOWS_APP_INSTALL_DIR_ENV,
} from "./paths.js";
export { createGitService } from "./git/gitService.js";
export { GitCommitMessageGenerator } from "./git/gitCommitMessageGenerator.js";
export { createGitCheckpointService } from "./git/gitCheckpointService.js";
export { createSystemService } from "./system/systemService.js";
export { listSSHConfigAliasesFromLocalConfig } from "./system/sshConfigAlias.js";
export { createTerminalService } from "./terminal/terminalService.js";
export {
  createSettingService,
  createSettingServiceWithMigrations,
} from "./setting/settingService.js";
export { createCredentialService } from "./credential/credentialService.js";
export { createBroadcastService } from "./broadcast/broadcastService.js";
export { createANetOneAgentService } from "./anet-one-agent/anetOneAgentService.js";
export type {
  PluginUserOptionsReader,
  ANetOneAgentPluginUserOptionsResult,
  ANetOneAgentReadPluginUserOptionsParams,
} from "./anet-one-agent/pluginHostQueriesClient.js";
export { createANetOneTaskServiceAdapter } from "./anet-one-agent/anetOneTaskServiceAdapter.js";
export { createANetOneSessionService } from "./anet-one-session/anetOneSessionService.js";
export {
  resolveDefaultANetOneAgentCommand,
  ANetOneAgentProcessManager,
} from "./anet-one-agent/anetOneAgentProcessManager.js";
export type {
  ANetOneAgentCommand,
  ANetOneAgentCommandResolver,
  ANetOneAgentCommandResolverContext,
  ANetOneAgentProcessManagerOptions,
} from "./anet-one-agent/anetOneAgentProcessManager.js";
export { ANetOneProtocolClient } from "./anet-one-agent/anetOneProtocolClient.js";
export type { ANetOneProtocolTransport } from "./anet-one-agent/anetOneProtocolTransport.js";
export { ANetOneStdioTransport } from "./anet-one-agent/anetOneStdioTransport.js";
export {
  getANetOneStdioTapDevLogDir,
  readANetOneStdioTapDevState,
  setANetOneStdioTapDevEnabled,
} from "./anet-one-agent/anetOneStdioTapDevConfig.js";
export type { ANetOneStdioTapDevState } from "@anet-one/shared";
export {
  createCuaHelperInstaller,
  requestHelperAccessibilityPermissionViaLaunchServices,
  requestHelperScreenRecordingPermissionViaLaunchServices,
} from "./cua-permission-broker/index.js";
export type {
  CuaHelperInstaller,
  CuaHelperInstallerOptions,
} from "./cua-permission-broker/index.js";
export { createProjectWorkspaceNavigation } from "#src/project-workspace-navigation/index.js";
export { createBotsService } from "./bots/botsService.js";
export { createFileWatcherService } from "./fileWatcher/fileWatcherService.js";
export { createOAuthService } from "./oauth/oauthService.js";
export { OAuthCredentialRepo } from "./oauth/repo/oauthCredentialRepo.js";
export { importLegacyPersonalProviderConfig } from "./model-provider/legacyPersonalProviderConfigImporter.js";
export {
  createProviderConfigRuntime,
  ProviderConfigRuntime,
} from "./model-provider/providerConfigRuntime.js";
export type { ProviderConfigRuntimeOptions } from "./model-provider/providerConfigRuntime.js";
export {
  createProviderRuntime,
  createProviderRuntimeFromConfigRuntime,
  ProviderRuntime,
} from "./model-provider/providerRuntime.js";
export type {
  ProviderRuntimeDependencies,
  ProviderRuntimeOptions,
} from "./model-provider/providerRuntime.js";
export {
  createProviderProvisioningSource,
  listProviderProvisioningCredentialKeys,
  type ProviderProvisioningSource,
  type ProviderProvisioningSourceOptions,
} from "./model-provider/providerProvisioningSource.js";
export {
  createProviderProvisioningTarget,
  type ProviderProvisioningTargetOptions,
} from "./model-provider/providerProvisioningTarget.js";
export {
  createModelSelectionService,
  createProviderSettingsService,
  IModelSelectionService,
  IProviderSettingsService,
} from "./model-provider/providerFacadeServices.js";
export { createSourceServerWorkspaceService } from "./source-server-workspace/sourceServerWorkspaceService.js";
export {
  SourceServerWorkspaceIdentityChannelServer,
  SourceServerWorkspaceIdentityMapper,
} from "./source-server-workspace/sourceServerWorkspaceIdentityChannelServer.js";
export {
  SourceServerWorkspaceAliasRepo,
  SourceServerWorkspaceIdentityConflictError,
} from "./session/sourceServerWorkspaceAliasRepo.js";
export { migrateControllerRemoteWorkspaceIdentity } from "./session/controllerRemoteIdentityMigration.js";
export type {
  ControllerRemoteIdentityMigrationOptions,
  ControllerRemoteIdentityMigrationReport,
} from "./session/controllerRemoteIdentityMigration.js";
export { createUsageStatsService } from "./usage-stats/usageStatsService.js";
// Storage：service 与 adapters 工厂；desktop host 负责组装（Worker runner 在 desktop 包内）
export { createStorageService } from "./storage/app/storageService.js";
// 组装方与工厂在同一入口取类型，避免 desktop main 为服务接口再引 browser 入口。
export type { IStorageService } from "./storage/contract.js";
export type {
  FsCleanerPort as StorageFsCleanerPort,
  RootsResolverPort as StorageRootsResolverPort,
  ScanRunnerPort as StorageScanRunnerPort,
  StorageScanProgress,
  StorageScanRunRequest,
} from "./storage/app/ports.js";
export { createFsStorageCleaner } from "./storage/adapters/fsCleaner.js";
export {
  createStorageRootsResolver,
  resolveStorageRoots,
} from "./storage/adapters/rootsResolver.js";
export { createFsVolumeProbe } from "./storage/adapters/volumeProbe.js";
export { runStorageScan } from "./storage/adapters/inProcessScanRunner.js";
export { createClientConfigService } from "./client-config/clientConfigService.js";
export { createClientScenesService } from "./client-scenes/clientScenesService.js";
export { createSkillsService } from "./skills/skillsService.js";
export { createSkillSyncService } from "./skill-sync/skillSyncService.js";
export { createDeviceSyncStateService, createUserConfigSyncService } from "./data-sync/node.js";
export { createHostProviderProvisioningStatus } from "./provider-provisioning-status/node.js";
export {
  ANET_INBOX_DIR_ENV,
  ANetInboxApiError,
  ANetInboxTransportError,
  createANetInboxClient,
  createANetInboxService,
  resolveANetInboxSocket,
  type ANetInboxClient,
  type ANetInboxServiceOptions,
} from "./anet-inbox/node.js";
export {
  ANET_ONE_COMPONENTS_BUNDLE_DIR_ENV,
  createANetComponentsHost,
  createANetComponentsService,
  quitLocalCoreOnAppQuit,
  type ANetComponentsHost,
  type ANetComponentsServiceOptions,
} from "./anet-components/node.js";
export {
  ANET_LOCAL_DIR_ENV,
  ANetLocalApiError,
  ANetLocalTransportError,
  createANetLocalClient,
  createANetLocalService,
  resolveANetLocalSocket,
  type ANetLocalClient,
  type ANetLocalServiceOptions,
} from "./anet-local/node.js";
export { createWindowHostExtensions, type WindowHostExtensions } from "./extensions/node.js";
export {
  clearLocalRecords,
  resolveLocalRecordLocations,
  type ClearLocalRecordsResult,
  type LocalRecordLocations,
} from "./local-records/clearLocalRecords.js";
export { createMcpSyncService } from "./mcp-sync/mcpSyncService.js";
export { createPluginSyncService } from "./plugin-sync/pluginSyncService.js";
export { createPluginsService } from "./plugins/pluginsService.js";
export { createPluginManagementService } from "./plugins/pluginManagementService.js";
export { createSubagentsService } from "./subagents/subagentsService.js";
export { createCommandsService } from "./commands/commandsService.js";
export { createHooksService } from "./hooks/hooksService.js";
export { createMemoryService } from "./memory/memoryService.js";
export { createOutputStyleService } from "./output-style/outputStyleService.js";
export { createSettingsSyncService } from "./settings-sync/settingsSyncService.js";
export { createLocalPromptAttachmentTransferService } from "./prompt-attachment-transfer/promptAttachmentTransferService.js";
export {
  createLocalConversationShareArtifactSource,
  createRemoteConversationShareArtifactSource,
} from "./conversation-share/conversationShareArtifactSource.js";
export { createNodeApiClient, NodeApiClient } from "./providers/api/nodeApiClient.js";
export {
  createHostApiNetworkTransport,
  type HostApiNetworkTransport,
} from "./providers/api/nodeApiNetwork.js";
export {
  buildRuntimeProcessEnvPatch,
  captureLoginShellEnvSnapshot,
  normalizeRuntimeProcessEnv,
  prepareRuntimeProcessEnvPatch,
} from "./runtime-tools/runtimeCommandEnv.js";

// 定时任务管理与 scheduler 共用同一套 node-only 存储和 cron 语义。
export {
  AutomationRepo,
  DISPATCH_RETRY_BASE_MS,
  DISPATCH_RETRY_CAP_MS,
  DISPATCH_MAX_ATTEMPTS,
  CLAIM_STALE_MS,
  computeRetryAt,
} from "./session/automationRepo.js";
export { AutomationService, InvalidCronExprError } from "./session/automationService.js";
export { createServiceLogger } from "./logger/serviceLogger.js";
export {
  computeAutomationNextRunAt,
  computeNextRunAt,
  computeScheduleRuleNextRunAt,
  isOneShotAutomation,
  isValidCronExpr,
} from "./session/automationCron.js";

import {
  buildServerRemoteWorkspaceIdentity,
  DEFAULT_APP_TOOL_SEARCH_MODE,
  remoteHostIdFromWorkspaceIdentity,
} from "@anet-one/shared";
import { SourceServerWorkspaceAliasRepo } from "./session/sourceServerWorkspaceAliasRepo.js";
import { SourceServerWorkspaceIdentityMapper } from "./source-server-workspace/sourceServerWorkspaceIdentityChannelServer.js";
import { ServiceCollection } from "./collection.js";
import { IFileService } from "./file/file.js";
import { IMediaPreviewService } from "./media-preview/mediaPreview.js";
import { IGitService } from "./git/git.js";
import { IGitCheckpointService } from "./git/gitCheckpoint.js";
import { ISystemService } from "./system/system.js";
import { ITerminalService } from "./terminal/terminal.js";
import { ISettingService } from "./setting/setting.js";
import { IOnboardingRecordService } from "./onboarding/onboardingRecord.js";
import { ICredentialService } from "./credential/credential.js";
import { IBroadcastService } from "./broadcast/broadcast.js";
import { IANetOneTaskService } from "./session/anetOneTaskService.js";
import { IANetOneAgentService } from "./anet-one-agent/anetOneAgent.js";
import type { CuaOperationStateReporter } from "./anet-one-agent/cuaOperationTurnTracker.js";
import { IANetOneSessionService } from "./anet-one-session/anetOneSession.js";
import {
  createUnsupportedConversationShareService,
  IConversationShareService,
  type IConversationShareService as IConversationShareServiceType,
} from "./conversation-share/conversationShare.js";
import {
  ConversationShareService,
  conversationShareConnectionScopeFactory,
} from "./conversation-share/conversationShareService.js";
import { createLocalConversationShareArtifactSource } from "./conversation-share/conversationShareArtifactSource.js";
import { ConversationShareHttpClient } from "./conversation-share/conversationShareHttpClient.js";
import { IBotsService } from "./bots/bots.js";
import { IFileWatcherService } from "./fileWatcher/fileWatcher.js";
import { IOAuthService } from "./oauth/oauth.js";
import { ISourceServerWorkspaceService } from "./source-server-workspace/sourceServerWorkspace.js";
import { IUsageStatsService } from "./usage-stats/usageStats.js";
import { IANetInboxService } from "./anet-inbox/index.js";
import {
  createANetInboxLogStore,
  createANetInboxLogSync,
  createANetInboxPermissionBridge,
  createANetInboxService,
  createANetInboxTaskRouter,
  resolveANetInboxSocket,
  type ANetInboxLogStore,
  type ANetInboxLogSync,
  type ANetInboxPermissionBridge,
  type ANetInboxTaskRouter,
  createANetInboxOneHostPorts,
  createANetInboxOneLink,
  type ANetInboxOneLink,
  type ANetInboxOwnerActivity,
} from "./anet-inbox/node.js";
import { logStoreLimitMbOf } from "./anet-inbox/index.js";
import { readBotGroupRuntimeSnapshot } from "./anet-one-agent/groupRuntimeSnapshot.js";
import {
  createSessionsIndexObserver,
  type SessionsIndexObserver,
} from "./anet-one-agent/sessionsIndexObserver.js";
import { createHostCommandEnvelope } from "./anet-one-agent/anetOneV4HostCommand.js";
import {
  agentHostInteractionObserver,
  composeInteractionObservers,
  createHostAgentCoordinator,
  forEachSessionsListener,
} from "./agentHostWiring.js";
import { IAgentHostService } from "./agent-host/index.js";
import type { AgentHostCoordinator } from "./agent-host/node.js";
import type { ANetOneAgentInteractionObserver } from "./anet-one-agent/interactionObserver.js";
import { IANetComponentsService } from "./anet-components/index.js";
import { createANetComponentsService } from "./anet-components/node.js";
import { IANetLocalService } from "./anet-local/index.js";
import { createANetLocalService } from "./anet-local/node.js";
import { IBidStudioService } from "./bid-studio/index.js";
import { createBidStudioService } from "./bid-studio/node.js";
import { IClientScenesService } from "./client-scenes/clientScenes.js";
import { ISkillsService } from "./skills/skills.js";
import { ISkillSyncService } from "./skill-sync/skillSync.js";
import { IMcpSyncService } from "./mcp-sync/mcpSync.js";
import { IPluginSyncService } from "./plugin-sync/pluginSync.js";
import { IUserConfigSyncService } from "./data-sync/contract.js";
import { createUserConfigSyncService } from "./data-sync/userConfigSyncService.js";
import { IPluginsService } from "./plugins/plugins.js";
import { IPluginManagementService } from "./plugins/pluginManagement.js";
import { ISubagentsService } from "./subagents/subagents.js";
import { ICommandsService } from "./commands/commands.js";
import { IHooksService } from "./hooks/hooks.js";
import { IMemoryService } from "./memory/memory.js";
import { IOutputStyleService } from "./output-style/outputStyle.js";
import { ISettingsSyncService } from "./settings-sync/settingsSync.js";
import { IPromptAttachmentTransferService } from "./prompt-attachment-transfer/promptAttachmentTransfer.js";
import { createFileService } from "./file/fileService.js";
import { createMediaPreviewService } from "./media-preview/mediaPreview.js";
import type { WorkspaceFileSearchFilter } from "./file/workspaceFileMentionFilter.js";
import { createGitService } from "./git/gitService.js";
import { GitCommitMessageGenerator } from "./git/gitCommitMessageGenerator.js";
import { createGitCheckpointService } from "./git/gitCheckpointService.js";
import { getWorkspaceCheckpointDirectory } from "./git/repo/gitCheckpointStore.js";
import { createSystemService } from "./system/systemService.js";
import { createTerminalService } from "./terminal/terminalService.js";
import {
  createSettingService,
  createSettingServiceWithMigrations,
} from "./setting/settingService.js";
import { createOnboardingRecordService } from "./onboarding/onboardingRecordService.js";
import { createObservableSettingService } from "./setting/observableSettingService.js";
import { createCredentialService } from "./credential/credentialService.js";
import { createBroadcastService } from "./broadcast/broadcastService.js";
import {
  createANetOneAgentService,
  getInProcessPluginUserOptionsReader,
} from "./anet-one-agent/anetOneAgentService.js";
import type { PluginUserOptionsReader } from "./anet-one-agent/pluginHostQueriesClient.js";
import type { ANetOneAgentCommandResolver } from "./anet-one-agent/anetOneAgentProcessManager.js";
import { resolveANetOneAgentPresentationSurface } from "./anet-one-agent/anetOneAgentPresentationSurface.js";
import { createANetOneTaskServiceAdapter } from "./anet-one-agent/anetOneTaskServiceAdapter.js";
import { createANetOneSessionService } from "./anet-one-session/anetOneSessionService.js";
import { createANetOneTaskIndexSyncer } from "./anet-one-agent/anetOneTaskIndexSyncer.js";
import { TaskIndexRepo } from "./session/taskIndexRepo.js";
import { AutomationRepo } from "#src/session/automationRepo.js";
import type { AppSettings } from "@anet-one/shared";
import { createBotsService } from "./bots/botsService.js";
import { BotsRepo } from "#src/bots/repo.js";
import {
  createBotProjectRuntime,
  type BotProjectConnection,
} from "#src/bot-project-runtime/index.js";
export type { BotProjectConnection } from "#src/bot-project-runtime/contract.js";
import type { SessionMessageSendRequested } from "#src/session/sessionMailbox.js";
import { createFileWatcherService } from "./fileWatcher/fileWatcherService.js";
import { createOAuthService } from "./oauth/oauthService.js";
import {
  LINKED_ACCOUNT_CREDENTIAL_KEY,
  OAuthCredentialRepo,
} from "./oauth/repo/oauthCredentialRepo.js";
import { readLegacyANetOneConfigProviders } from "./model-provider/legacyANetOneConfigProviderReader.js";
import { createProviderConfigRuntime } from "./model-provider/providerConfigRuntime.js";
import { fetchANetOneBuiltinRemoteRelease } from "./model-provider/anetOneBuiltinRemoteConfig.js";
import {
  createProviderRuntimeFromConfigRuntime,
  type ProviderRuntime,
} from "./model-provider/providerRuntime.js";
import {
  IModelSelectionService,
  IProviderSettingsService,
} from "./model-provider/providerFacadeServices.js";
import { createProviderSettingsConnectivityTester } from "./model-provider/providerSettingsConnectivity.js";
import {
  createProviderProvisioningSource,
  listProviderProvisioningCredentialKeys,
  PROVIDER_PROVISIONING_OAUTH_CREDENTIAL_KEYS,
  type ProviderProvisioningSource,
} from "./model-provider/providerProvisioningSource.js";
import { createProviderProvisioningTarget } from "./model-provider/providerProvisioningTarget.js";
import { IProviderProvisioningTargetService } from "./model-provider/providerProvisioning.js";
import { resolveClientConfigPlatform } from "./runtime-tools/clientPlatform.js";
import { createSourceServerWorkspaceService } from "./source-server-workspace/sourceServerWorkspaceService.js";
import { createUsageStatsService } from "./usage-stats/usageStatsService.js";
import { createClientConfigService } from "./client-config/clientConfigService.js";
import { IClientConfigService } from "./client-config/clientConfig.js";
import { resolveConfigServiceUrl } from "@anet-one/shared";
import {
  resolveProtectionState,
  resolveRecordState,
  setProtectionState,
  setRecordState,
} from "@anet-one/shared";
import { installPromptOverrideFileSource } from "@anet-one/shared/prompts/node";
import { createClientScenesService } from "./client-scenes/clientScenesService.js";
import { createSkillsService } from "./skills/skillsService.js";
import { createSkillSyncService } from "./skill-sync/skillSyncService.js";
import { createMcpSyncService } from "./mcp-sync/mcpSyncService.js";
import {
  IPluginUiAppToolsService,
  IPluginUiSamplingService,
  createPluginUiSamplingService,
  IPluginUiBridgeService,
  createPluginUiAppToolsService,
  createPluginUiBridgeService,
} from "./plugin-ui-bridge/index.js";
import type { PluginSandboxHandle, PluginSandboxRegisterInput } from "@anet-one/shared/mcp-apps";
import { createPluginSyncService } from "./plugin-sync/pluginSyncService.js";
import { createPluginsService } from "./plugins/pluginsService.js";
import { createPluginManagementService } from "./plugins/pluginManagementService.js";
import { createSubagentsService } from "./subagents/subagentsService.js";
import { createCommandsService } from "./commands/commandsService.js";
import { createHooksService } from "./hooks/hooksService.js";
import { createMemoryService } from "./memory/memoryService.js";
import { createOutputStyleService } from "./output-style/outputStyleService.js";
import { createSettingsSyncService } from "./settings-sync/settingsSyncService.js";
import { createLocalPromptAttachmentTransferService } from "./prompt-attachment-transfer/promptAttachmentTransferService.js";
import { createNodeApiClient } from "./providers/api/nodeApiClient.js";
import {
  createHostApiNetworkTransport,
  type HostApiNetworkTransport,
} from "./providers/api/nodeApiNetwork.js";
import type {
  RuntimeProcessLifecycleReporter,
  RuntimeTaskReporter,
} from "#src/process/runtimeProcessLifecycle.js";
import { initializeRuntimeProcessEnv } from "./runtime-tools/runtimeCommandEnv.js";
import { buildAgentRuntimeEnv } from "./runtime-tools/agentProxyEnv.js";
import { ensureAppCaCert } from "./runtime-tools/appCaCert.js";
import {
  buildHelperOpenArgs,
  createCuaHelperInstaller,
  isCuaLocalDevelopmentRuntime,
} from "@anet-one/anet-one-cua/broker/server";
import { createServiceLogger, type ServiceLogger } from "#src/logger/serviceLogger.js";
import {
  BROKER_SOCKET_ENV,
  BROKER_UNAVAILABLE_ENV,
  createCuaPipSessionService,
  createCuaProductMcpServerResolver,
  createProductCuaHelperHost,
  CuaHelperLifecycleManager,
  ICuaPermissionService,
  ICuaPipSessionService,
  isOfficialCuaPluginEnabledForWorkspace,
  isPotentialANetOneCuaAgentMcpServer,
  isScreenCaptureProbeSuccess,
  reapOrphanedHelpers,
  resolveStandaloneStatusLaunchAppPath,
  shouldRunCuaScreenCaptureProbe,
  type CuaHelperHost,
  type CuaHelperTransportRestartOptions,
  type CuaHelperTransportRestartResult,
  type ManagedCuaProductHelperHost,
  type CuaProductMcpServerResolver,
  type CuaProductMcpServerResolverContext,
  type CuaPermissionRestartOptions,
  type CuaPermissionRestartResult,
  type CuaPermissionState,
  type CuaPermissionStatusQueryOptions,
  type CuaPermissionStatusResult,
} from "#src/cua-permission-broker/index.js";
import {
  resolveWindowsCuaRuntime,
  WindowsCuaDevRuntimeResolutionError,
  type WindowsCuaRuntime,
} from "#src/cua-permission-broker/windowsCuaDevRuntime.js";
import { WindowsCuaHelperHost } from "#src/cua-permission-broker/windowsCuaDevHelperHost.js";
import {
  getStableCuaPipeName,
  resolveStableCuaWinRecipe,
} from "#src/cua-permission-broker/stableCuaTransport.js";
import { HELPER_APP_NAME } from "@anet-one/anet-one-cua/broker/helperConstants";
import { resolveBrokerSocketPath } from "@anet-one/anet-one-cua/broker/socketPath";
import {
  DEFAULT_ANET_ONE_MODEL_CONTEXT_BUDGET_STRATEGY,
  formatLogPrefix,
  type ServiceAuthorityMode,
  type BrowserBackendDescriptor,
  type BrowserClientMode,
  type BrowserCommand,
  isANetOneCuaMcpCommand,
  isANetOneCuaMcpPackageArg,
  isANetOneCuaInternalFeatureEnabled,
  ANET_ONE_CUA_PLUGIN_AUTHORITY_ENV_KEY,
  type ANetOneAutomation,
  type ANetOneAutomationRun,
  ANET_ONE_DESKTOP_CONTEXT_PROMPT_ENABLED_ENV,
  ANET_ONE_VERSION,
  resolveConversationShareEndpoints,
  resolveRuntimeANetOneProductServices,
  resolveWebRemoteControlEndpoints,
} from "@anet-one/shared";

// 这些 conversation-share 实现依赖 Node 文件系统；仅通过 @anet-one/services/node 暴露，
// 防止 browser-safe 根入口把 node:* 依赖带进 renderer。
export {
  ConversationShareService,
  ConversationShareHttpClient,
  conversationShareConnectionScopeFactory,
};

import { createPluginUiAccountBindings } from "./plugin-ui-bridge/instanceAccounts.js";
interface ServiceWithDisposeAll {
  disposeAll: () => void;
}

interface ServiceWithDisposeAllAndWait {
  disposeAllAndWait: () => Promise<void>;
}

// Bug A: the Helper's first cold launch (large Node SEA + first-time Gatekeeper/notarization
// assessment) routinely exceeds the old 5s health budget; warm it is <1s. Give the cold path
// plenty of headroom.
const CUA_HELPER_HEALTH_TIMEOUT_MS = 30_000;

type DefaultCuaProductHelper = {
  host: ManagedCuaProductHelperHost;
  macPermissionHost?: CuaHelperHost;
  resolver: CuaProductMcpServerResolver;
};

type ManagedDefaultCuaProductHelper = {
  helper: DefaultCuaProductHelper;
  seedContext?: CuaProductMcpServerResolverContext;
};

function hasDisposeAll(instance: unknown): instance is ServiceWithDisposeAll {
  return (
    typeof instance === "object" &&
    instance !== null &&
    "disposeAll" in instance &&
    typeof (instance as { disposeAll?: unknown }).disposeAll === "function"
  );
}

function hasDisposeAllAndWait(instance: unknown): instance is ServiceWithDisposeAllAndWait {
  return (
    typeof instance === "object" &&
    instance !== null &&
    typeof (instance as { disposeAllAndWait?: unknown }).disposeAllAndWait === "function"
  );
}

interface ManagedCuaHelperHostDispose {
  stop(): Promise<void>;
}

// 默认 Computer Use Helper 是长生命周期的独立 TCC 授权进程（持 broker socket + Accessibility/Screen Recording）。
// 它不是 IPC 服务，不进 ServiceCollection 的 disposeAll 列表，但 host 释放时必须显式终止它，否则会以
// 已授权主体常驻、甚至在 services 重建时再起一个 → 多实例/孤儿/权限主体泄漏。用与 ServiceCollection 绑定
// 的 WeakMap 侧表登记，dispose 时统一终止（best-effort，不阻断其它资源回收）。
const managedCuaHelperHosts = new WeakMap<ServiceCollection, ManagedCuaHelperHostDispose>();
const providerRuntimes = new WeakMap<ServiceCollection, ProviderRuntime>();
const providerProvisioningSources = new WeakMap<ServiceCollection, ProviderProvisioningSource>();
const providerProvisioningTriggerDisposers = new WeakMap<
  ServiceCollection,
  readonly (() => void)[]
>();
// 自动归档定时扫描器不是 IPC 服务，随 services 释放时停掉定时器与设置监听。
const taskAutoArchiveDisposers = new WeakMap<ServiceCollection, () => void>();
// ANet Inbox 权限桥与任务路由：释放时停止长轮询、尽力撤回仍在等待的设备请求并结束打开的任务。
const anetInboxLinks = new WeakMap<ServiceCollection, { dispose(): void }>();
// TaskIndexRepo 等各自持有 tasks-index.sqlite 的连接句柄；
// dispose 链必须统一关闭：Windows 上句柄悬着会让宿主回收后临时目录 rm 撞 EBUSY
// （stdioDesktopPresentationSurface 单测稳定复现），Linux 的 unlink-while-open 语义掩盖了泄漏。
// 与其它侧表一样按 ServiceCollection 登记并在 dispose 时统一 close。
const sharedSqliteRepos = new WeakMap<ServiceCollection, ReadonlyArray<{ close(): void }>>();

/** Local Host 进程内的 Provisioning Source；不会把凭据通过通用 RPC 暴露给 Renderer。 */
export function getProviderProvisioningSource(
  services: ServiceCollection,
): ProviderProvisioningSource | undefined {
  return providerProvisioningSources.get(services);
}

const pluginUserOptionsReaders = new WeakMap<ServiceCollection, PluginUserOptionsReader>();

/**
 * Local Host 进程内：扩展 settings 能力读本插件 user 层有效值（含敏感值，docs/plugins/extension-host.md
 * §16.7）。不登记为服务、不挂在任何服务对象上，所以不会随 ServiceCollection 暴露到任何 RPC 频道
 * （桌面 Renderer、手机远控、远程 workspace）。Window Host 把它作为依赖交给扩展网关，网关只给调用方
 * 自己的插件。只有 createLocalServices 的集合有值；其他集合返回 undefined（调用方按「不支持」处理）。
 */
export function getPluginUserOptionsReader(
  services: ServiceCollection,
): PluginUserOptionsReader | undefined {
  return pluginUserOptionsReaders.get(services);
}
const managedHostApiNetworkTransports = new WeakMap<ServiceCollection, HostApiNetworkTransport>();

export function registerManagedCuaHelperHostForDispose(
  services: ServiceCollection,
  host: ManagedCuaHelperHostDispose,
): void {
  managedCuaHelperHosts.set(services, host);
}

export function registerHostApiNetworkTransportForDispose(
  services: ServiceCollection,
  transport: HostApiNetworkTransport,
): void {
  managedHostApiNetworkTransports.set(services, transport);
}

export function shouldEnableDefaultCuaProductHelper(
  options: {
    platform?: NodeJS.Platform;
    env?: NodeJS.ProcessEnv;
  } = {},
): boolean {
  // CUA 已随正式版默认开启（isANetOneCuaInternalFeatureEnabled 默认 ON，仅显式 0/false/off 关闭；2026-08 注释更正——旧注释称默认关闭已过期）。显式开启后 macOS 使用既有产品 Helper，Windows 使用安装包内 runtime；
  // 两端都保持按需启动。关闭时不创建 host、不探测资源、不产生子进程或权限提示。
  const env = options.env ?? process.env;
  if (!isANetOneCuaInternalFeatureEnabled(env)) return false;
  const platform = options.platform ?? process.platform;
  return platform === "darwin" || platform === "win32";
}

/**
 * 是否在当前 host 创建默认 CUA product Helper。Computer Use Helper 只能由**桌面本地** authority 创建：
 * - desktop-attached-remote 与 standalone-server 都绝不自动创建，避免远端 workspace 在错误的
 *   host 上启动 Helper，破坏 shared-host attachment 与权限边界；
 * - 已显式注入 resolver 时不重复创建。
 * 平台/环境层面的启用与否另由 shouldEnableDefaultCuaProductHelper 决定。
 */
export function shouldCreateDefaultCuaProductHelper(opts: {
  serviceAuthorityMode?: ServiceAuthorityMode;
  hasRemoteWorkspaceIdentity?: boolean;
  hasInjectedResolver: boolean;
  hasBuiltInCuaPlugin: boolean;
}): boolean {
  return (
    opts.hasBuiltInCuaPlugin &&
    opts.serviceAuthorityMode === "desktop-local" &&
    !opts.hasRemoteWorkspaceIdentity &&
    !opts.hasInjectedResolver
  );
}

export function shouldUseCuaPermissionService(opts: {
  platform?: NodeJS.Platform;
  cuaEnabled: boolean;
}): boolean {
  const platform = opts.platform ?? process.platform;
  return (platform === "darwin" || platform === "win32") && opts.cuaEnabled;
}

export function shouldRetainDefaultCuaProductHelper(): boolean {
  // CUA 开关只门控后续 Agent admission；已创建的 Helper 只在 Host/App dispose 时停止。
  return true;
}

export function shouldEnableCuaOperationStateReporter(opts: {
  serviceAuthorityMode?: ServiceAuthorityMode;
  hasReporter: boolean;
}): boolean {
  // CUA 操作状态属于物理桌面投影；远端 workspace/server 不得把自己的 turn 投影到本机屏幕。
  return opts.hasReporter && opts.serviceAuthorityMode === "desktop-local";
}

export async function runCuaScreenCaptureReadinessProbe(
  host: Pick<CuaHelperHost, "queryScreenCaptureProbe">,
  screenRecording: "granted" | "denied" | "unknown",
  queryOptions?: CuaPermissionStatusQueryOptions,
): Promise<boolean> {
  if (!shouldRunCuaScreenCaptureProbe(screenRecording, queryOptions)) {
    return false;
  }
  try {
    return isScreenCaptureProbeSuccess(await host.queryScreenCaptureProbe());
  } catch {
    return false;
  }
}

/**
 * Screen Recording 的展示态取值：优先短命 Helper 读到的 TCC 真值，拿不到才沿用常驻 Helper 的报告。
 *
 * 为什么不能直接信常驻 Helper：macOS 撤销 Screen Recording 对**已运行进程**不生效 ——
 * 进程在退出前保留已获得的录屏能力，`CGPreflightScreenCaptureAccess()` 也继续返回撤销前的值。
 * 于是用户在系统设置里关掉授权后，常驻 broker Helper 会一直报 granted 直到它自己重启，
 * 设置页跟着显示「已授权」；而下一次 Helper 重启 CUA 就真的不可用了。
 * 授予方向同样陈旧：刚授权完常驻 Helper 仍可能报 denied。
 *
 * fail-open 是刻意的：预检失败（open 失败 / 超时 / 结果不合法）时沿用报告值，
 * 不比不做预检更糟。硬报 denied 会把已授权用户推进一次无意义的授权引导。
 */
export async function resolveCuaScreenRecordingState(
  host: Pick<CuaHelperHost, "queryScreenRecordingPreflight">,
  reported: "granted" | "denied" | "unknown",
): Promise<"granted" | "denied" | "unknown"> {
  // unknown 表示连 CGPreflight 符号都没拿到（macOS 10.15 前）。预检跑的是同一个 native 调用，
  // 换个进程也只会得到 unknown，不值得花一次 LaunchServices 冷启。
  if (reported === "unknown") return reported;
  try {
    return (await host.queryScreenRecordingPreflight()) ?? reported;
  } catch {
    return reported;
  }
}

export function createDynamicCuaProductMcpServerResolver(options: {
  isPluginEnabled: (context?: CuaProductMcpServerResolverContext) => boolean;
  getResolver: (
    context?: CuaProductMcpServerResolverContext,
  ) => CuaProductMcpServerResolver | undefined | Promise<CuaProductMcpServerResolver | undefined>;
  isResolverCurrent?: (
    resolver: CuaProductMcpServerResolver,
    context?: CuaProductMcpServerResolverContext,
  ) => boolean;
}): CuaProductMcpServerResolver {
  return {
    async resolveMcpServers(servers, context) {
      if (!options.isPluginEnabled(context)) return servers;
      const resolver = await options.getResolver(context);
      if (!resolver) return servers;
      const resolved = await resolver.resolveMcpServers(servers, context);
      // delegate 可能跨过 Helper start/health await；dispose 在等待中置 terminal 时，不能把旧代际
      // 刚注入的 socket/token 交给晚到 Agent。移除 CUA candidate，保持其它 MCP 原样。
      return options.isResolverCurrent?.(resolver, context) === false
        ? servers?.filter((server) => !isPotentialANetOneCuaAgentMcpServer(server))
        : resolved;
    },
    async restart() {
      // 委托到底层真实 resolver（由 ICuaPermissionService.restartHelper 经此调用）。
      const resolver = await options.getResolver();
      if (!resolver) {
        throw new Error("ANet One Computer Use is not enabled (plugin off or not product mode).");
      }
      await resolver.restart();
    },
    async restartAfterPermissionGrant(onboardingSessionId) {
      // 授权完成后的 restart 必须保留 session id，才能复用底层的幂等与时序保障。
      const resolver = await options.getResolver();
      if (!resolver) {
        throw new Error("ANet One Computer Use is not enabled (plugin off or not product mode).");
      }
      await resolver.restartAfterPermissionGrant(onboardingSessionId);
    },
  };
}

let orphanHelperReaperHasRun = false;

type CreateDefaultCuaProductHelperOptions = {
  // 转发给 resolver，restart 前用来判断是否有活跃 turn（见 cuaProductMcpResolver.ts）。
  // desktop-local agent service 会提供真实的 CUA turn 状态；其他调用方没有该状态时才回退为 false。
  hasActiveTurn?: () => boolean;
  platform?: NodeJS.Platform;
  env?: NodeJS.ProcessEnv;
  resourcesPath?: string;
  arch?: NodeJS.Architecture;
  electronVersion?: string;
  resolveWindowsRuntime?: () => Promise<WindowsCuaRuntime>;
  createMacHost?: () => CuaHelperHost;
  createWindowsHost?: (runtime: WindowsCuaRuntime) => ManagedCuaProductHelperHost;
};

/**
 * Windows 侧 Helper 宿主的懒解析包装：把「解析安装包运行时」推迟到首次 start()/checkHealth()，
 * 并把解析结果缓存（含 rejection）。
 *
 * resolveWindowsCuaRuntime 可能因 missing-native-addon、artifact-integrity-mismatch、
 * incompatible-runtime-manifest 等原因失败。若只向调用方抛错而没有诊断记录，设置页的
 * 「未加载」状态无法说明具体原因。因此在这里记录一条带 reason 的
 * error 日志，且因为 rejection 被缓存、日志挂在同一条 promise 链上，重复 start() 不会刷屏。
 * 载荷只有 reason/artifact/errorName/message：解析发生在 mint token 与命名管道之前，天然不含密钥。
 */
export function createWindowsCuaHelperHost(options: {
  resolveRuntime: () => Promise<WindowsCuaRuntime>;
  createHost: (runtime: WindowsCuaRuntime) => ManagedCuaProductHelperHost;
  logger?: ServiceLogger;
}): ManagedCuaProductHelperHost {
  let host: ManagedCuaProductHelperHost | undefined;
  let resolving: Promise<ManagedCuaProductHelperHost> | undefined;
  let stopped = false;
  let lifecycleEpoch = 0;
  let stopDrain: Promise<void> | undefined;
  const logResolutionFailure = (error: unknown): void => {
    if (!options.logger) return;
    const resolutionError =
      error instanceof WindowsCuaDevRuntimeResolutionError ? error : undefined;
    const artifact = resolutionError?.artifact;
    options.logger.error(undefined, "Windows CUA Helper runtime resolution failed", {
      reason: resolutionError?.reason ?? "unknown",
      ...(artifact ? { artifact } : {}),
      errorName: error instanceof Error ? error.name : typeof error,
      message: error instanceof Error ? error.message : String(error),
    });
  };
  const assertActive = (epoch: number): void => {
    if (stopped || epoch !== lifecycleEpoch) {
      throw new Error("Windows Computer Use Helper startup stopped");
    }
  };
  const getHost = async (epoch: number): Promise<ManagedCuaProductHelperHost> => {
    assertActive(epoch);
    if (host) return host;
    resolving ??= options
      .resolveRuntime()
      // catch 只包住 resolveRuntime 本身：下面 then 里的 assertActive 抛出是 stop() 竞态，不是解析失败，
      // 不能混进同一条诊断日志。
      .catch((error: unknown) => {
        logResolutionFailure(error);
        throw error;
      })
      .then((runtime) => {
        // stop() 会同步推进 epoch。运行时解析完成后必须再次检查，防止 dispose 返回后才构造并启动孤儿 Helper。
        assertActive(epoch);
        const nextHost = options.createHost(runtime);
        assertActive(epoch);
        host = nextHost;
        return nextHost;
      });
    const resolvedHost = await resolving;
    assertActive(epoch);
    return resolvedHost;
  };
  const withActiveHost = async <T>(
    operation: (activeHost: ManagedCuaProductHelperHost) => Promise<T>,
  ): Promise<T> => {
    const epoch = lifecycleEpoch;
    const activeHost = await getHost(epoch);
    assertActive(epoch);
    return operation(activeHost);
  };
  return {
    get running() {
      return host?.running ?? false;
    },
    get socketPath() {
      return host?.socketPath ?? null;
    },
    get pluginAuthority() {
      return host?.pluginAuthority ?? null;
    },
    async start() {
      return withActiveHost((activeHost) => activeHost.start());
    },
    async checkHealth(timeoutMs?: number) {
      return withActiveHost((activeHost) => activeHost.checkHealth(timeoutMs));
    },
    async waitForTransport(timeoutMs?: number) {
      return withActiveHost((activeHost) => {
        if (!activeHost.waitForTransport) {
          // 兼容旧注入 Host：没有两阶段接口时，完整 start handle 就是唯一可用 tuple。
          return activeHost.start().then((handle) => ({
            socketPath: handle.socketPath,
            pluginAuthority: handle.pluginAuthority,
          }));
        }
        return activeHost.waitForTransport(timeoutMs);
      });
    },
    async restart() {
      return withActiveHost((activeHost) => activeHost.restart());
    },
    async restartAfterCurrentStart() {
      return withActiveHost((activeHost) => activeHost.restartAfterCurrentStart());
    },
    async restartAfterCurrentStartPreservingTransport(
      restartOptions?: CuaHelperTransportRestartOptions,
    ): Promise<CuaHelperTransportRestartResult> {
      return withActiveHost((activeHost) => {
        if (activeHost.restartAfterCurrentStartPreservingTransport) {
          return activeHost.restartAfterCurrentStartPreservingTransport(restartOptions);
        }
        // 兼容旧注入 Host：wrapper 一旦暴露 preserving 接口，就必须代为提交 fresh-start
        // marker；否则 producer 会在新 tuple 已启动后判定 fail-closed 契约被破坏。
        restartOptions?.beforeFreshStart?.();
        return activeHost.restartAfterCurrentStart().then((handle) => ({ handle, reused: false }));
      });
    },
    async stop() {
      if (stopDrain) return stopDrain;
      stopped = true;
      lifecycleEpoch += 1;
      const pendingResolution = resolving;
      stopDrain = (async () => {
        // 等待已开始的解析落定，确保它观察到 terminal epoch；否则 dispose 之后仍可能晚到地启动 Helper。
        await pendingResolution?.catch(() => undefined);
        await host?.stop();
      })();
      return stopDrain;
    },
  };
}

export function createDefaultCuaProductHelper(
  options: CreateDefaultCuaProductHelperOptions,
): DefaultCuaProductHelper | undefined {
  const platform = options.platform ?? process.platform;
  const env = options.env ?? process.env;
  if (!shouldEnableDefaultCuaProductHelper({ platform, env })) {
    return undefined;
  }
  const logger = createServiceLogger("cua-product-helper");
  // Best-effort, once per process: reap Helpers orphaned by prior sessions before minting a
  // fresh one. Complements the per-Helper launcher-pid watchdog (helperMain); the reaper never
  // throws, so it cannot block startup.
  if (platform === "darwin" && !orphanHelperReaperHasRun) {
    orphanHelperReaperHasRun = true;
    reapOrphanedHelpers({ logger, env });
  }
  let macPermissionHost: CuaHelperHost | undefined;
  let host: ManagedCuaProductHelperHost;
  if (platform === "darwin") {
    const bundledHelperAppPath = resolveBundledCuaHelperAppPath();
    if (!bundledHelperAppPath) {
      logger.error(
        undefined,
        "CUA product Helper is unavailable: packaged Resources path was not resolved",
      );
      return undefined;
    }
    macPermissionHost =
      options.createMacHost?.() ??
      createProductCuaHelperHost({
        logger,
        env: process.env,
        helperInstaller: createCuaHelperInstaller({
          logger,
          env: process.env,
          bundledAppPath: bundledHelperAppPath,
        }),
        // 冲突解决原则：macOS 继续严格消费应用内置 Helper，不能退回下载源；
        // Windows 才走下方独立的安装包 runtime 解析链路。
        bundledHelperAppPath,
        // tolerate the Helper's cold first-launch instead of the 5s default.
        healthTimeoutMs: CUA_HELPER_HEALTH_TIMEOUT_MS,
        // producer product factory 统一固定 ghost cursor/PiP=true、background=false。
        // consumer 不再传伪动态 getter，避免两个仓库各保存一份产品策略。
      });
    host = macPermissionHost;
  } else {
    host = createWindowsCuaHelperHost({
      resolveRuntime:
        options.resolveWindowsRuntime ??
        (() =>
          resolveWindowsCuaRuntime({
            platform,
            env,
            resourcesPath: options.resourcesPath,
            arch: options.arch,
            electronVersion: options.electronVersion,
          })),
      createHost:
        options.createWindowsHost ??
        ((runtime) =>
          new WindowsCuaHelperHost({
            runtime,
            logger,
            mintSocketPath: () => getStableCuaPipeName(),
          })),
      logger,
    });
  }
  const resolver = createCuaProductMcpServerResolver(host, {
    hasActiveTurn: options.hasActiveTurn,
  });
  return {
    host,
    ...(macPermissionHost ? { macPermissionHost } : {}),
    resolver,
  };
}

export const ANET_ONE_CUA_BUNDLED_HELPER_APP_PATH_ENV = "ANET_ONE_CUA_BUNDLED_HELPER_APP_PATH";

export function resolveBundledCuaHelperAppPath(
  env: NodeJS.ProcessEnv = process.env,
): string | undefined {
  const injectedPath = env[ANET_ONE_CUA_BUNDLED_HELPER_APP_PATH_ENV]?.trim();
  if (injectedPath) {
    return injectedPath;
  }
  const resourcesPath = (
    process as NodeJS.Process & { resourcesPath?: string }
  ).resourcesPath?.trim();
  return resourcesPath ? join(resourcesPath, "cua-helper", HELPER_APP_NAME) : undefined;
}

export { isOfficialCuaPluginEnabledForWorkspace };

export function hasGlobalCliANetOneCuaServer(env: NodeJS.ProcessEnv = process.env): boolean {
  const home = env.HOME?.trim() || homedir();
  const configPath = join(home, ".anet-one", "cli", "config.json");
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(configPath, "utf8"));
  } catch {
    return false;
  }
  if (!isRecord(parsed)) return false;
  if (isRecord(parsed.features) && parsed.features.mcp === false) return false;
  if (!isRecord(parsed.mcp) || !isRecord(parsed.mcp.servers)) return false;
  return Object.entries(parsed.mcp.servers).some(([name, config]) =>
    isGlobalCliANetOneCuaServer(name, config),
  );
}

function isGlobalCliANetOneCuaServer(name: string, config: unknown): boolean {
  if (!isRecord(config)) return false;
  if (config.enabled === false) return false;
  if (typeof config.type === "string" && config.type !== "stdio") return false;
  if (name === "computer-use") return true;
  // 与 desktop/services resolver 和 CLI bootstrap 共用 @anet-one/shared 的单一事实源，避免第三处
  // 判定漂移：git/.git/本地路径形态的 anet-one-cua 若这里漏判，全局 CLI env 注入不会带 broker
  // socket/token，agent 会回退成 Python/uvx 自己持有 macOS TCC（违反 product broker 边界）。
  if (typeof config.command === "string" && isANetOneCuaMcpCommand(config.command)) {
    return true;
  }
  return (
    Array.isArray(config.args) &&
    config.args.some((arg) => typeof arg === "string" && isANetOneCuaMcpPackageArg(arg))
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * 创建包含所有本地服务的 ServiceCollection
 *
 * @param options.parentPort - Electron host process 的 parentPort，
 *        用于 BroadcastService 跨窗口中转。传 null 则广播为空操作。
 */
export function createLocalServices(options: {
  /** Desktop 注入 Main 的私有加解密桥；系统主密钥不进入 Host/CLI。 */
  credentialCipherProvider?: CredentialCipher;
  /** 已鉴权 Desktop stdio 连接提供的私有回查频道；不作为公共 service 暴露。 */
  topicResourceRelayChannel?: (request: unknown) => IChannel;
  parentPort?: Parameters<typeof createBroadcastService>[0];
  /** Desktop Window Host 提供当前 Source 身份和线路，其他宿主不推断 Desktop 状态。 */
  resolveBotRemoteWorkspace?: (target: {
    workspacePath: string;
    workspaceIdentity: string;
  }) => Promise<{ workspacePath: string; workspaceIdentity: string } | null>;
  /** Host 装配层注入的设置权威；与网络 transport 必须来自同一 Window Host 生命周期。 */
  settingService?: ISettingService;
  setWorkspaceProjection?: ReturnType<
    typeof createSettingServiceWithMigrations
  >["setWorkspaceProjection"];
  /** 注入后由 ServiceCollection 接管释放，并供 Host 其它 app-managed 下载复用。 */
  hostApiNetworkTransport?: HostApiNetworkTransport;
  /** Desktop Host 注入 Main 推送的 Agent 回复语言（null 为未设置）；远端与 Web 不注入，CLI 读到 null。 */
  resolveReplyLanguage?: () => string | null;
  /**
   * The owner's activity at this computer, pushed by Main (input idle time, lock state, arrival
   * time); the ANet Inbox link reports the owner's presence from it. Only the desktop Host injects
   * it; where Main reads none (Linux) it stays null and the link keeps the window rule of 5.0.0.
   */
  resolveOwnerActivity?: () => ANetInboxOwnerActivity | null;
  /** Desktop Host 请求 Main 登记 Agent 已授权的精确本地视频路径。 */
  authorizeLocalMediaPreviewPath?: (path: string) => Promise<string>;
  /**
   * 动态工作流用户选择变化后的转发口（docs/dynamic-workflow/launch.md「The user's choice」）：
   * Desktop Host 把本机设置里的选择推给本窗口所有在线的 desktop-attached remote Host。
   */
  forwardDynamicWorkflowUserMode?: (mode: DynamicWorkflowMode | undefined) => void;
  /** Desktop Host 请求 Main 登记已校验的插件 UI HTML，换取沙箱句柄。 */
  registerPluginSandbox?: (input: PluginSandboxRegisterInput) => Promise<PluginSandboxHandle>;
  /**
   * 插件管理变更成功返回（Window Host 侧信号），桌面 Host 用它重推扩展进程的插件清单，
   * 配置与重置还通知该插件的扩展设置订阅者（docs/plugins/extension-host.md §16.7）。
   */
  onPluginManagementMutated?: (
    event: import("./plugins/pluginManagementService.js").PluginMutationSucceededEvent,
  ) => void;
  processLifecycleReporter?: RuntimeProcessLifecycleReporter;
  taskRuntimeReporter?: RuntimeTaskReporter;
  /**
   * 正在进行的受管 worktree 操作清单变化（docs/git/worktree.md §6.4）：桌面 Host 按类型计数为阻止退出事项，
   * 转发给 main 汇总确认；Source Server Core 列入上报给 Supervisor 的运行中任务清单。
   */
  worktreeActivityReporter?: {
    onDidChangeWorktreeActivities(
      activities: readonly import("@anet-one/shared").ManagedWorktreeActivity[],
    ): void;
  };
  /** workspace 文件搜索默认使用内置过滤器；后续规则来源只需在 Host 装配时注入最终实现。 */
  workspaceFileSearchFilter?: WorkspaceFileSearchFilter;
  forwardSessionMessageSendRequested?: (
    request: SessionMessageSendRequested,
  ) => Promise<void> | void;
  /** desktop local host 在 manual run 落库后直接派发，不经过 scheduler 正常路径。 */
  onAutomationManualRunRequested?: (params: {
    automation: ANetOneAutomation;
    run: ANetOneAutomationRun;
  }) => Promise<void>;
  // 注入点：默认 resolver 已能覆盖 dev/桌面/SSH 远端三类形态；
  // 测试或特殊宿主想强制走自定义 binary/参数时从这里注入。
  anetOneAgentCommandResolver?: ANetOneAgentCommandResolver;
  /** Desktop Main 提前异步采集的本机 runtime 环境；Local Host 注入后不再同步启动 login shell。 */
  runtimeProcessEnvPatch?: Record<string, string>;
  /** 仅桌面 Local Host 有本机发布目标时注入；安装前路径固定，仅定位程序，不下发给远端或 Web。 */
  preinstalledToolsBinDir?: string;
  /** 本地桌面上次 workspace 缺失时，仅用于 Agent 子进程 spawn.cwd 兜底。 */
  anetOneAgentSpawnFallbackCwd?: string;
  /** desktop-attached remote server 从 Desktop Host 收到的一次性 Agent 网络配置。 */
  remoteAgentNetwork?: {
    httpProxy?: string;
    noProxy?: string;
  };
  /** 所属 Environment 的 ANet One Built-in Provider Config 物理路径。 */
  anetOneBuiltinProviderConfigFilePath: string;
  /** HTTP Server 只有在调用方明确配置认证时才暴露跨 Environment Provisioning target。 */
  providerProvisioningTargetEnabled?: boolean;
  /** Desktop Host 私有通知；只在 Source 成功持久化后请求 Main 调度远端镜像。 */
  onProviderProvisioningSourceChanged?: (trigger: ProviderProvisioningSourceTrigger) => void;
  serviceAuthorityMode?: ServiceAuthorityMode;
  /** 可信 Server Core 注入，区分物理持库 Host 与历史 workspace canonical route。 */
  projectStorageHostId?: string;
  sourceServerWorkspaceService?: ISourceServerWorkspaceService;
  resolveProjectHostService?: (hostId: string) => Promise<IProjectService>;
  /** 只取已在线来源的原始项目快照，不触发 identity 迁移、连接或 Agent 启动。 */
  resolveAppControlDiscoverySource?: (hostId: string) => Promise<AppControlDiscoveryConnection>;
  /** Bot 复用窗口已有 Source 连接；不经 main 创建 workspace attachment。 */
  resolveBotProjectConnection?: (hostId: string) => BotProjectConnection | undefined;
  remoteProjectConnection?: Pick<
    Parameters<typeof createRemoteProjectService>[0],
    "connectHost" | "updateHost" | "readConnectionStates"
  >;
  cuaProductMcpServerResolver?: CuaProductMcpServerResolver;
  /** Where this host runs the agent; drives the agent's presentation surface. */
  agentRuntimeSurface?: "desktop_local_host" | "remote_workspace_host";
  /** 窄 App 导航端口，由实际窗口/手机导航 owner 注入；缺席返回 unavailable。 */
  appControlNavigation?: AppControlNavigationPort;
  /**
   * 把本 Host 的 AppControlService 交给进程内的可信组件（扩展网关的会话能力，
   * docs/plugins/extension-host.md §17.2）。它不注册进 ServiceCollection，也不在任何 RPC 频道上。
   */
  onAppControlServiceCreated?: (handle: AppControlServiceHandle) => void;
  /** browser-use 执行桥（host→main WebContentsView+CDP）；desktop host 注入，缺省则 browser 不可用。 */
  browserControlExecutor?: {
    list(input: {
      requestId: string;
      sessionId: string;
      turnId?: string;
      workspaceKey: string;
      workspacePath: string;
      workspaceIdentity?: string;
      remoteSessionId?: string;
      clientMode: BrowserClientMode;
      sessionContext: "live" | "cached";
    }): Promise<BrowserBackendDescriptor[]>;
    execute(input: {
      requestId: string;
      browserId?: string;
      browserGeneration?: number;
      sessionId: string;
      turnId?: string;
      workspaceKey: string;
      workspacePath: string;
      workspaceIdentity?: string;
      remoteSessionId?: string;
      clientMode: BrowserClientMode;
      sessionContext: "live" | "cached";
      command: BrowserCommand;
    }): Promise<{ ok: boolean; [k: string]: unknown }>;
  };
  /** Windows desktop-local Host 的 CUA turn 状态投影；其它 authority 会在装配层拒绝。 */
  cuaOperationStateReporter?: CuaOperationStateReporter;
}): ServiceCollection {
  const isDesktopAttachedRemote = options?.serviceAuthorityMode === "desktop-attached-remote";
  // host / remote server 以前直接沿用当前进程环境启动后续服务。
  // GUI 启动的 desktop、SSH/WSL/Docker 拉起的 remote server 往往拿不到用户 login shell 里的 PATH，
  // 导致 bun 这类只在 shell profile 里追加的命令在 ANet One Agent/终端里不可见。
  // 这里在所有本地服务启动前统一修正运行时环境，并顺带把内置 rg 注入 PATH，
  // 让 ANet One Agent、终端、认证 runtime 共用同一套命令解析结果。
  initializeRuntimeProcessEnv(options?.runtimeProcessEnvPatch);

  const desktopContextPromptEnabledRaw =
    process.env[ANET_ONE_DESKTOP_CONTEXT_PROMPT_ENABLED_ENV]?.trim();
  const desktopContextPromptEnabled =
    desktopContextPromptEnabledRaw === "1"
      ? true
      : desktopContextPromptEnabledRaw === "0"
        ? false
        : undefined;

  // app 自签 CA：首次启动生成一份根 CA（幂等），供 agent 子进程经 NODE_EXTRA_CA_CERTS 信任、
  // 出口代理用其私钥重签。生成失败不应阻断启动（例如只读文件系统），仅记录日志后继续。
  try {
    ensureAppCaCert();
  } catch (error) {
    console.error(formatLogPrefix("appCaCert", process.pid), "ensure app CA cert failed:", error);
  }

  const localSettings = options?.settingService ? null : createSettingServiceWithMigrations();
  const settingService = createObservableSettingService(
    options?.settingService ?? localSettings!.service,
  );
  // Settings > Security and control（docs/anet/control.rst）：本 Host 进程的保护状态只来自本 Host 的
  // 设置权威，启动时读取一次，之后随 protections 的提交更新；Agent 服务据此推给它启动的 CLI。
  // 读取完成前与读取失败时保持缺省（全部开启）。
  const refreshProtectionState = async (): Promise<void> => {
    try {
      setProtectionState(resolveProtectionState((await settingService.get()).protections));
    } catch (error) {
      console.warn(formatLogPrefix("protections", process.pid), "read failed:", error);
    }
  };
  void refreshProtectionState();
  settingService.onDidUpdate((event) => {
    if (event.keys.includes("protections")) void refreshProtectionState();
  });
  // Records on this computer（docs/anet/control.rst）：同一来源；读取完成前与读取失败时什么都不记录。
  const refreshRecordState = async (): Promise<void> => {
    try {
      setRecordState(resolveRecordState((await settingService.get()).records));
    } catch (error) {
      console.warn(formatLogPrefix("records", process.pid), "read failed:", error);
    }
  };
  void refreshRecordState();
  settingService.onDidUpdate((event) => {
    if (event.keys.includes("records")) void refreshRecordState();
  });
  // Developer > Prompts（docs/anet/developer-mode.rst）：本 Host 组装的提示词按 <appConfigDir>/prompts 的
  // 覆盖文件读取，保存后下一次组装即生效。
  installPromptOverrideFileSource(() => join(resolveAppConfigDir(), "prompts"));
  let invalidatePluginUiAccounts: (() => void) | undefined;
  const provisioningOAuthKeys = new Set<string>(PROVIDER_PROVISIONING_OAUTH_CREDENTIAL_KEYS);
  const credentialCipherProvider =
    options.credentialCipherProvider ??
    createSystemCredentialCipher({ filePath: getCredentialsFilePath() });
  const credentialService = createCredentialService({
    cipherProvider: credentialCipherProvider,
    onDidMutate: ({ keys, operation }) => {
      if (operation === "recover") {
        invalidatePluginUiAccounts?.();
        options.onProviderProvisioningSourceChanged?.("credential");
        return;
      }
      if (
        keys.some((key) => key === "oauth:active_provider" || /^oauth:[^:]+:user_info$/.test(key))
      )
        invalidatePluginUiAccounts?.();
      if (keys.some((key) => provisioningOAuthKeys.has(key))) {
        options.onProviderProvisioningSourceChanged?.("credential");
      }
    },
  });
  const broadcastService = createBroadcastService(options?.parentPort ?? null);
  const gitCheckpointService = createGitCheckpointService();
  const hostApiNetworkTransport =
    options?.hostApiNetworkTransport ??
    createHostApiNetworkTransport(async () => {
      const settings = await settingService.get();
      return {
        httpProxy: settings.httpProxy,
        noProxy: settings.httpProxyNoProxy,
        caCertPath: settings.httpProxyCaCertPath,
      };
    });
  // 不提供厂商账号登录：API 客户端不再观察 401 以退出登录或刷新账号关联。
  const apiClient = createNodeApiClient({ fetchImpl: hostApiNetworkTransport.fetch });
  const systemService = createSystemService();
  // onboarding 资格与任务列表共用同一份全局 tasks-index；repo 懒加载数据库，提前构造不会
  // 增加启动 I/O，后续 session syncer 也继续复用这一实例。
  const taskIndexRepo = new TaskIndexRepo(undefined, options?.projectStorageHostId);
  // 首次引导结论：只记录本机是否已结束引导，不含身份或作答内容。
  const onboardingEvidenceLogger = createServiceLogger("onboardingRecordService");
  const onboardingRecordService = createOnboardingRecordService({
    // 老用户使用证据不能只查 tasks-index：索引是 session 同步器的衍生投影，同步器在
    // agent/provider 就绪后才回填，而判定在登录完成、主界面挂载时执行，早于回填——
    // 2026-10 线上误弹：索引重建后登录瞬间判定看到空索引，老用户被当成新用户弹出引导
    // （取证：判定时刻全部历史任务行还在 WAL 未落库）。会话库与旧版快照目录是磁盘级
    // 持久事实，与同步时序无关；includeDeleted 让清空过任务列表的存量用户也不失去
    // 资格。会话证据必须查 cli/db/db.sqlite 的 session 表（评审 CR-01：cli/sessions
    // 是工作流输出目录，且文件存在性不代表有会话）。
    hasExistingLocalTask: createHasExistingLocalTask({
      listIndexTasks: () => taskIndexRepo.listTaskMetas({ includeDeleted: true }),
      // 解析结果 null（相对路径/project 覆盖等无法镜像的配置）→ 跳过会话证据源，
      // 继续旧版快照检查；不得猜默认路径，否则自定义会话库的存量用户被漏判。
      // 跳过/命中各留一条 debug（评审 SG-02）：判定每登录一次至多一条，线上复核
      // "走了哪个证据源"有据可依；不记录完整路径，避免 home 路径进日志。
      hasAgentSessionRow: async () => {
        const sessionDbPath = await resolveAgentSessionDbPath();
        if (sessionDbPath === null) {
          onboardingEvidenceLogger.debug(
            "onboarding 会话证据源跳过：会话库路径不可镜像（相对路径或 project 级覆盖）",
          );
          return false;
        }
        const hasRow = await hasAnyAgentSessionRow(sessionDbPath);
        onboardingEvidenceLogger.debug("onboarding 会话证据源已查询", { hasRow });
        return hasRow;
      },
      resolveLegacyTaskSessionsDir: () => join(resolveAppConfigDir(), "sessions"),
    }),
  });
  const oauthCredentialRepo = new OAuthCredentialRepo(credentialService);
  const providerConfigLog = createServiceLogger("provider-config");
  const clientConfigPlatform = resolveClientConfigPlatform();
  const providerConfigRuntime = createProviderConfigRuntime({
    anetOneBuiltinFilePath: options.anetOneBuiltinProviderConfigFilePath,
    anetOneBuiltinEnvironment: {
      environmentConfigRoot: resolveAppConfigDir(),
      platform: clientConfigPlatform,
      appVersion: ANET_ONE_VERSION,
      resolveConfigServiceUrl: () => resolveConfigServiceUrl(process.env),
      onRefreshResult: (event) => {
        if (event.result === "updated")
          providerConfigLog.info(undefined, "ANet One Built-in CDN 配置已更新", event);
        else providerConfigLog.debug(undefined, "ANet One Built-in 刷新检查", event);
      },
      fetchRelease: (configServiceUrl, signal, { reuseUrl }) =>
        fetchANetOneBuiltinRemoteRelease({
          apiClient,
          configServiceUrl,
          signal,
          appVersion: ANET_ONE_VERSION,
          platform: clientConfigPlatform,
          reuseUrl,
        }),
    },
    onANetOneBuiltinRefreshError: (error) => {
      providerConfigLog.warn(undefined, "ANet One Built-in Config 远端刷新失败", { error });
    },
    onPersonalConfigRecovery: (event) => {
      providerConfigLog.warn(
        undefined,
        "Personal Provider Config 加载失败，已保留磁盘状态并以内存空配置降级",
        {
          error: event.error,
        },
      );
    },
    onPersonalConfigPollingError: (error) => {
      // 轮询错误只在进入失败状态时回调一次；下一轮仍会自行重试，避免持续故障刷盘。
      providerConfigLog.warn(undefined, "Personal Provider Config 轮询暂时失败，将继续重试", {
        error,
      });
    },
    // 已发布 config.json 保存的是 ANet One 用户配置；清理第三方 ACP 不能移除这条升级路径。
    // Repository 仅在新 Personal 配置不存在时导入，并保留旧文件以便回滚。
    readLegacyProviders: () => readLegacyANetOneConfigProviders(),
  });
  const modelSelectionConfiguredDefaultSource = new NodeModelSelectionConfigRepository({
    personalRepository: providerConfigRuntime.personalRepository,
  });
  const providerProvisioningSource = createProviderProvisioningSource({
    cipherProvider: credentialCipherProvider,
    personalRepository: providerConfigRuntime.personalRepository,
    credentialFilePath: getCredentialsFilePath(),
    personalConfigFilePath: join(resolveAppConfigDir(), PERSONAL_PROVIDER_CONFIG_FILE_NAME),
  });
  const providerProvisioningDisposers = [
    providerConfigRuntime.configService.onDidChange((reason) => {
      // 每个 Window Host 都会轮询同一文件；只把本进程成功提交的 updated
      // 作为同步触发，避免其它 Host 的 poll-changed 把一次保存重复计入多个代际。
      if (reason === "personal:updated") {
        options.onProviderProvisioningSourceChanged?.("personal-config");
      }
    }),
  ];
  let providerConnectivityAgentService:
    | Pick<IANetOneAgentService, "testModelConnectivity">
    | undefined;
  const providerRuntime = createProviderRuntimeFromConfigRuntime({
    configRuntime: providerConfigRuntime,
    modelSelectionConfiguredDefaultSource,
    disposeModelSelectionConfiguredDefaultSource: () =>
      modelSelectionConfiguredDefaultSource.dispose(),
    testConnectivity: createProviderSettingsConnectivityTester({
      testModelConnectivity: async (input) => {
        if (!providerConnectivityAgentService) {
          throw new Error("Agent Service 尚未完成模型连通性测试装配");
        }
        return providerConnectivityAgentService.testModelConnectivity(input);
      },
    }),
  });
  const sourceServerWorkspaceService =
    options.sourceServerWorkspaceService ?? createSourceServerWorkspaceService();
  // mcpSync/hooks 里引用 anetOneAgentService 的闭包是惰性调用，声明顺序不影响初始化。
  const skillsService = createSkillsService({ isDesktopRuntime: true });
  const mcpSyncService = createMcpSyncService({
    // mcp/list 的 host 消费点收拢到 mcpSync 服务；真实状态检查仍在 agent 进程。
    listMcpServerStatuses: (params) => anetOneAgentService.listMcpServerStatuses(params),
    setWorkspaceMcpTrust: (params) => anetOneAgentService.setWorkspaceMcpTrust(params),
  });
  const pluginSyncService = createPluginSyncService();
  const pluginUiAccounts = createPluginUiAccountBindings({
    async readAccount() {
      const provider = await oauthCredentialRepo.loadActiveProvider();
      const profile = provider ? await oauthCredentialRepo.loadUserProfile(provider) : null;
      return [provider, profile?.id ?? null];
    },
    open: (params) => anetOneAgentService.openMcpUiInstance(params),
    close: (params) => anetOneAgentService.closeMcpUiInstance(params),
  });
  invalidatePluginUiAccounts = () => pluginUiAccounts.invalidate();
  const pluginUiBridgeService = createPluginUiBridgeService({
    openInstance: (params) => pluginUiAccounts.open(params),
    closeInstance: (params) => pluginUiAccounts.close(params),
    validateInstance: (params) => anetOneAgentService.validateMcpUiInstance(params),
    recycleInstance: (params) => anetOneAgentService.recycleMcpUiInstance(params),
    // 插件 UI：资源读取与 UI 工具调用都发生在 session 所在的 agent 进程；host 只做校验与登记。
    readMcpResource: (params) => anetOneAgentService.readMcpResource(params),
    callMcpToolForUi: (params) => anetOneAgentService.callMcpToolForUi(params),
    cancelMcpToolCallForUi: (params) => anetOneAgentService.cancelMcpToolCallForUi(params),
    readMcpResourceForUi: (params) => anetOneAgentService.readMcpResourceForUi(params),
    listMcpResourcesForUi: (params) => anetOneAgentService.listMcpResourcesForUi(params),
    listMcpResourceTemplatesForUi: (params) =>
      anetOneAgentService.listMcpResourceTemplatesForUi(params),
    subscribeMcpResourceForUi: (params) => anetOneAgentService.subscribeMcpResourceForUi(params),
    unsubscribeMcpResourceForUi: (params) =>
      anetOneAgentService.unsubscribeMcpResourceForUi(params),
    listPluginUiSurfaces: (params) => anetOneAgentService.listPluginUiSurfaces(params),
    registerSandbox: options?.registerPluginSandbox,
  });
  // App-Provided Tools：页面工具登记与模型调用的认领 / 回传都发生在 session 所在的 agent 进程。
  const pluginUiSamplingService = createPluginUiSamplingService({
    sample: (params) => anetOneAgentService.sampleMcpApp(params),
    cancelSampling: (params) => anetOneAgentService.cancelMcpAppSampling(params),
  });
  const pluginUiAppToolsService = createPluginUiAppToolsService({
    registerAppToolsForUi: (params) => anetOneAgentService.registerAppToolsForUi(params),
    unregisterAppToolsForUi: (params) => anetOneAgentService.unregisterAppToolsForUi(params),
    claimAppToolCallForUi: (params) => anetOneAgentService.claimAppToolCallForUi(params),
    resolveAppToolCallForUi: (params) => anetOneAgentService.resolveAppToolCallForUi(params),
  });
  const subagentsService = createSubagentsService({
    isDesktopRuntime: true,
  });
  const commandsService = createCommandsService({ isDesktopRuntime: true });
  const hooksService = createHooksService({
    grantWorkspaceHookTrust: (params) => anetOneAgentService.grantWorkspaceHookTrust(params),
  });
  const memoryService = createMemoryService();
  // 只要当前进程已经装配 Provider Runtime，就由该 Environment 自己的 Selection View
  // 决定执行就绪状态。Desktop-attached remote 也读取远端自己的 Config/Account Facts。
  const modelSelectionReadinessSource = providerRuntime.modelSelection;
  // ===== Computer Use Helper lifecycle 层（port 自 feat）=====
  // 约束：lifecycle coordinator 懒获取 + 代际 fence（dispose 仅来自显式 workspace 生命周期）；
  // 不创建定时健康探测；Helper restart 尽可能复用 host transport，既有 Agent 的 session、
  // 进程与 MCP stream 保持不变。
  // P1-a mitigation：createDefaultCuaProductHelper() 在 anetOneAgentService 存在之前就要组装 resolver，
  // 但"是否有活跃 turn"这个信号只有 anetOneAgentService 建好之后才能查询。用前向引用占位——resolver 真正
  // 调用 hasActiveTurn() 发生在后续某次 resolveMcpServers（异步），那时 hasActiveTurnRef 早已被赋值。
  // 先用前向引用连接 agent service 的 CUA turn tracker，避免在活跃 CUA 请求中途重启 Helper；
  // service 创建完成后再赋值。Helper recovery 始终不能回收 Agent。
  let hasActiveTurnRef: (() => boolean) | undefined;
  const isCuaEnabledForContext = (context?: CuaProductMcpServerResolverContext): boolean =>
    // 保留 main 原有 gate 行为（避免回归）：dev/internal 特性开启时（ANET_ONE_CUA_DEV_MODE=1 或
    // ANET_ONE_CUA_PRODUCT_HELPER=1）即视为启用，不依赖 config.json 显式 enable——main 的 bootstrap
    // 用 isANetOneCuaInternalFeatureEnabled 门控 bundled plugin，与 feat 的 workspace enablement 不同。
    // 生产路径（dev mode off）回落到官方插件 workspace enablement 判定（与 feat 一致）。
    isANetOneCuaInternalFeatureEnabled(process.env) ||
    isOfficialCuaPluginEnabledForWorkspace({
      env: process.env,
      workingDirectory: context?.workspacePath,
    });
  const defaultCuaProductHelperLifecycle =
    new CuaHelperLifecycleManager<ManagedDefaultCuaProductHelper>(async (managed) => {
      await managed.helper.host.stop();
    });
  const createManagedDefaultCuaProductHelper = (
    context?: CuaProductMcpServerResolverContext,
  ): ManagedDefaultCuaProductHelper | undefined => {
    const helper = createDefaultCuaProductHelper({
      // 转发活跃-turn 查询（前向引用，anetOneAgentService 建好后赋值）。
      hasActiveTurn: () => hasActiveTurnRef?.() ?? false,
    });
    if (!helper) return undefined;

    // 历史默认装配启动 10 秒周期 watchdog；空闲期一次 broker_info 超时就会在后台
    // 调用 resolver.restart()。Helper 不是 Agent runtime owner，且无需在没有 CUA 需求时自愈；
    // 健康检查保留在 spawn env / resolver request boundary，避免后台 timer 干扰其他模块。
    return {
      helper,
      ...(context ? { seedContext: context } : {}),
    };
  };
  const getOrCreateDefaultCuaProductHelper = async (
    context?: CuaProductMcpServerResolverContext,
  ): Promise<DefaultCuaProductHelper | undefined> => {
    const managed = await defaultCuaProductHelperLifecycle.acquire({
      isAdmitted: () =>
        shouldCreateDefaultCuaProductHelper({
          serviceAuthorityMode: options?.serviceAuthorityMode,
          hasRemoteWorkspaceIdentity: Boolean(context?.workspaceIdentity?.trim()),
          hasInjectedResolver: Boolean(options?.cuaProductMcpServerResolver),
          hasBuiltInCuaPlugin: isCuaEnabledForContext(context),
        }),
      shouldRetainCurrent: shouldRetainDefaultCuaProductHelper,
      create: () => createManagedDefaultCuaProductHelper(context),
    });
    return managed?.helper;
  };
  const isDefaultCuaProductHelperCurrent = (helper: DefaultCuaProductHelper): boolean =>
    defaultCuaProductHelperLifecycle.peek()?.helper === helper;
  // Helper 懒启动：宿主启动时仅探测稳定 socket 上是否有一个
  // 自启动（SDK 首调拉起）的 Helper。只 ping，绝不拉起；300ms 预算。probe 结果仅用于
  // 状态展示 / PiP 凭据发现；权限详情与 onboarding 仍走显式 host 流。
  const probeStableCuaHelperSocket = async (): Promise<string | null> => {
    const socketPath =
      process.platform === "win32" ? getStableCuaPipeName() : resolveBrokerSocketPath();
    try {
      const { createConnection } = await import("node:net");
      return await new Promise<string | null>((resolve) => {
        const socket = createConnection(socketPath);
        const finish = (value: string | null): void => {
          socket.destroy();
          resolve(value);
        };
        const timer = setTimeout(() => finish(null), 300);
        socket.on("connect", () => {
          clearTimeout(timer);
          socket.write(`{"id":0,"method":"ping","params":{}}\n`);
          let buffer = "";
          socket.on("data", (chunk: Buffer) => {
            buffer += chunk.toString("utf8");
            if (buffer.includes("\n")) {
              try {
                const nl = buffer.indexOf("\n");
                const reply = JSON.parse(buffer.slice(0, nl)) as { ok?: boolean };
                finish(reply.ok === true ? socketPath : null);
              } catch {
                finish(null);
              }
            }
          });
        });
        socket.on("error", () => {
          clearTimeout(timer);
          finish(null);
        });
      });
    } catch {
      return null;
    }
  };

  // 按需启动：拉起 standalone Helper（稳定 socket）。dev 场景（本 Helper 构建内嵌 dev
  // policy）成对带 unsigned-launcher/external-escape argv，让 ad-hoc 签名的本进程也能过
  // 签名门查询；产品 Helper 不嵌 dev policy，这对 argv 无效（产品签名天然过 Team 门）。
  // 拉起后轮询 ping（5s/100ms），就绪返回 socket 路径，否则 null。
  //
  // dev 判定直接用上游的 isCuaLocalDevelopmentRuntime（@anet-one/anet-one-cua/broker/server，
  // 即本文件已经用来 import buildHelperOpenArgs 的那个 subpath，可正常导入）。
  //
  // 行为等价性（别误读成安全加固）：上游是 `COMPILED_LOCAL_DEVELOPMENT_RUNTIME &&
  // ANET_ONE_RUNTIME_ENV!=="production"`，而那个编译期常量只有 scripts/build-cua-helper-app.mjs
  // 会用 define 折叠（Helper bundle）；desktop host bundle 没有该 define，于是回退成
  // `process.env.NODE_ENV !== "production"` —— 正是复制品写的那一项。所以在**当前**打包形态下
  // 两者逐字等价，关门靠的是 ANET_ONE_RUNTIME_ENV=production（打包态显式注入且不传 NODE_ENV）。
  //
  // 换成上游的收益是消除漂移面：折叠点、因子个数与 fail-closed 方向都由上游一处决定，
  // 哪天 host bundle 也补上 __ANET_ONE_LOCAL_DEVELOPMENT_RUNTIME__ define（Helper 侧已经有），
  // 编译期门自动生效，不需要再回来改这里。

  const cuaStatusLaunchLog = createServiceLogger("cua-status-launch");
  const launchStandaloneCuaHelperForStatus = async (): Promise<string | null> => {
    if (process.platform !== "darwin") return null;
    const { existsSync } = await import("node:fs");
    const { execFile } = await import("node:child_process");
    const { promisify } = await import("node:util");
    const socketPath = resolveBrokerSocketPath();
    let appPath: string | null;
    try {
      appPath = await resolveStandaloneStatusLaunchAppPath({
        env: process.env,
        bundledAppPath: resolveBundledCuaHelperAppPath(),
        exists: existsSync,
        ensureInstalled: (bundledAppPath) =>
          createCuaHelperInstaller({
            logger: cuaStatusLaunchLog,
            env: process.env,
            bundledAppPath,
          }).ensureInstalled(),
      });
    } catch (error) {
      cuaStatusLaunchLog.warn(undefined, "CUA Helper install before status launch failed", {
        error: error instanceof Error ? error.message : String(error),
      });
      return null;
    }
    if (!appPath) return null;
    // Helper 启动参数统一由 buildHelperOpenArgs 构造，避免多处手写导致漏传或漂移。
    // 设置页只读权限探测不承载 PiP，不传 --launcher-pid 和 --pip-mode；
    // exit-log 使用 .settings.exit.log。新增参数应定义在 HelperLaunchSpec 中供调用方共用。
    // ghostCursorOverlay 必须传：overlay 是进程级开关，Helper 常驻，设置页先拉起后
    // 真实 CUA 动作会复用同一进程 —— 漏传则整轮操作没有虚拟光标（2026-10-27 本机实测，
    // 第 6 次 argv 漏传，见 docs/cua/producer/ghost-cursor-revival-and-polish.md §0）。
    // PiP 不同：它依赖 --launcher-pid 的生命周期绑定，按原设计仍不传。
    const args = buildHelperOpenArgs({
      appPath,
      socketPath,
      exitLogPath: `${socketPath}.settings.exit.log`,
      ghostCursorOverlay: true,
      ...(isCuaLocalDevelopmentRuntime(process.env)
        ? { allowUnsignedLauncherLocalDev: true, allowExternalBrokerClientLocalDev: true }
        : {}),
    });
    try {
      await promisify(execFile)("/usr/bin/open", args, { timeout: 5_000 });
    } catch {
      // LaunchServices 已接单也可能超时；继续等 ping。
    }
    for (let attempt = 0; attempt < 50; attempt += 1) {
      const ready = await probeStableCuaHelperSocket();
      if (ready) return ready;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    return null;
  };

  const launchWindowsCuaHelperForStatus = async (): Promise<string | null> => {
    try {
      const managed = await getOrCreateDefaultCuaProductHelper(undefined);
      if (managed) void managed.host.start().catch(() => {});
    } catch {}
    for (let attempt = 0; attempt < 50; attempt += 1) {
      const ready = await probeStableCuaHelperSocket();
      if (ready) return ready;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    return null;
  };

  // enabled 与 onCuaPipSessionLifecycle 是否挂上，都由 serviceAuthorityMode 单点决定；
  // 提出来命名，避免下面的启动期诊断与真实取值漂移。
  const cuaPipSessionEnabled =
    process.platform === "darwin" && options?.serviceAuthorityMode === "desktop-local";
  const cuaPipSessionService = createCuaPipSessionService({
    enabled: cuaPipSessionEnabled,
    resolveCredentials: async () => {
      const host = defaultCuaProductHelperLifecycle.peek()?.helper.macPermissionHost;
      // PiP 客户端以 role=presentation 声明，资格由 Helper 按对端（ANet One 主进程）签名 identifier 裁决。
      if (host?.running && host.socketPath) {
        return {
          socketPath: host.socketPath,
        };
      }
      // 懒启动：无托管 host 时探测稳定 socket 上自启动的 Helper（probe-only，不拉起）。
      const stable = await probeStableCuaHelperSocket();
      return stable ? { socketPath: stable } : undefined;
    },
  });
  // 启动期就把 PiP 投递链的接线状态写出来。dev 实测 PiP 事件一条都没投，而
  // 「enabled=false」与「lifecycle 回调没挂（tracker 整体 undefined、accept 全程 no-op）」
  // 这两种成因在运行期都不产生任何日志，只能靠这行在启动时分辨——重启即可判定，
  // 不必先跑一轮 CUA。scope 沿用 cua-pip-session：已验证该 logger 的 info 会进宿主日志。
  createServiceLogger("cua-pip-session").info(undefined, "[cua-pip-session] wiring resolved", {
    enabled: cuaPipSessionEnabled,
    platform: process.platform,
    serviceAuthorityMode: options?.serviceAuthorityMode ?? null,
    lifecycleWired: options?.serviceAuthorityMode === "desktop-local",
  });
  // Computer Use Helper macOS 权限状态服务：renderer 经 host RPC 查询当前 Helper 的运行态与权限，并在
  // 用户授权后从明确入口精确重启一次 Helper。重启**必须走 resolver.restart()**（不是裸 host.restart），
  // 因为 resolver 优先复用既有 socket/token；裸 host.restart() 可能 fresh 新凭据，使已有 Agent
  // 继续持有旧 transport，无法连接新的 broker。
  const cuaPermissionService: ICuaPermissionService = {
    async getStatus(
      workspacePath: string,
      workspaceIdentity?: string,
      queryOptions?: CuaPermissionStatusQueryOptions,
    ): Promise<CuaPermissionStatusResult> {
      if (process.platform !== "darwin" && process.platform !== "win32") {
        return {
          available: false,
          reason: "CUA permissions are only available on macOS and Windows.",
        };
      }
      const context = workspacePath ? { workspacePath, workspaceIdentity } : undefined;
      // 插件关闭只门控后续 Agent；权限页刷新不得进入 acquire，否则会把仍被已有 Agent 使用的 Helper 停掉。
      if (
        !shouldUseCuaPermissionService({
          cuaEnabled: isCuaEnabledForContext(context),
        })
      ) {
        return {
          available: false,
          reason: "ANet One Computer Use is not enabled (plugin off or not product mode).",
        };
      }
      // 懒启动：状态查询绝不拉起 Helper。托管 host 在（如刚完成授权流）→ 全量查询；
      // 否则探测稳定 socket 上自启动的 Helper（probe-only）；都没有 → 未运行（首次使用时自动启动）。
      const peeked = defaultCuaProductHelperLifecycle.peek()?.helper;
      const helper = peeked && isDefaultCuaProductHelperCurrent(peeked) ? peeked : undefined;
      const host = helper ? helper.macPermissionHost : undefined;
      if (!host || !host.running) {
        // Helper 按需启动：设置页查询 = 拉起 standalone Helper（稳定 socket、
        // 无 launcher-pid → 300s 无访问自动休眠，不进托管体系）。拉起后经稳定 socket 查真值。
        let stable = await probeStableCuaHelperSocket();
        if (!stable) {
          stable =
            process.platform === "darwin"
              ? await launchStandaloneCuaHelperForStatus()
              : await launchWindowsCuaHelperForStatus();
        }
        if (!stable) {
          return {
            available: false,
            reason:
              "ANet One Computer Use is not running; it will start automatically on first Computer Use use.",
            idle: true,
          } satisfies { available: false; reason: string; idle: true };
        }
        // standalone Helper 上直接查权限真值（身份模式，无 token）。
        try {
          const { callBrokerMethod } = await import("@anet-one/anet-one-cua/broker/helperHealth");
          const report = await callBrokerMethod<{
            grant_owner: string;
            owner?: { display_name?: string };
            accessibility: CuaPermissionState;
            accessibility_probe_ok?: boolean;
            screen_recording: CuaPermissionState;
          }>({
            socketPath: stable,
            method: "permission_status",
            timeoutMs: 3000,
          });
          return {
            grantOwner: report.grant_owner,
            grantOwnerDisplayName: report.owner?.display_name ?? report.grant_owner,
            accessibility: report.accessibility,
            accessibilityProbeOk: report.accessibility_probe_ok === true,
            screenRecording: report.screen_recording,
            screenCaptureProbeOk: false,
          };
        } catch {
          return {
            available: false,
            reason: "ANet One Computer Use is starting up; retry in a moment.",
            idle: true,
          } satisfies { available: false; reason: string; idle: true };
        }
      }
      try {
        const report = await host.queryPermissionStatus();
        if (!helper || !isDefaultCuaProductHelperCurrent(helper)) {
          return {
            available: false,
            reason: "ANet One Computer Use lifecycle is disposed.",
          };
        }
        // Screen Recording 的真值必须来自一个新进程：撤销对已运行的常驻 Helper 不生效，
        // 它会一直报撤销前的 granted。拿不到真值时 fail-open 沿用 report 值。
        const screenRecording = await resolveCuaScreenRecordingState(host, report.screen_recording);
        if (!isDefaultCuaProductHelperCurrent(helper)) {
          return {
            available: false,
            reason: "ANet One Computer Use lifecycle is disposed.",
          };
        }
        // 真实 screen-capture 探针：TCC screen_recording === "granted" 只说明系统记录了授权，并不保证
        // WindowServer 已对本进程放行像素（wallpaper-frame / SR-not-live 背离）。只有真的抓到非空像素
        // 才算 screen 端到端可用——UI 的"就绪/自动关闭"据此判定。fail-closed：探测抛错/超时一律 false。
        // 用预检后的 state 做门控：预检已判 denied 时没有必要再花一次抓屏。
        const screenCaptureProbeOk = await runCuaScreenCaptureReadinessProbe(
          host,
          screenRecording,
          queryOptions,
        );
        if (!isDefaultCuaProductHelperCurrent(helper)) {
          return {
            available: false,
            reason: "ANet One Computer Use lifecycle is disposed.",
          };
        }
        const reportedOwnerDisplayName =
          typeof report.owner?.display_name === "string" ? report.owner.display_name : undefined;
        return {
          grantOwner: report.grant_owner,
          grantOwnerDisplayName: reportedOwnerDisplayName ?? report.grant_owner,
          accessibility: report.accessibility,
          accessibilityProbeOk:
            report.accessibility_probe?.ok === true &&
            report.accessibility_probe?.classification === "functional",
          screenRecording,
          screenCaptureProbeOk,
        };
      } catch (error) {
        return {
          available: false,
          reason: `Could not read Computer Use Helper permission status: ${
            error instanceof Error ? error.message : String(error)
          }`,
        };
      }
    },
    async restartHelper(
      workspacePath: string,
      workspaceIdentity?: string,
      restartOptions?: CuaPermissionRestartOptions,
    ): Promise<CuaPermissionRestartResult> {
      if (process.platform !== "darwin") {
        return {
          ok: false,
          reason: "CUA permissions are only available on macOS.",
        };
      }
      const context = workspacePath ? { workspacePath, workspaceIdentity } : undefined;
      // 与 getStatus 一致：插件关闭时不触碰现有 Helper，避免设置页动作改变已有 Agent runtime。
      if (
        !shouldUseCuaPermissionService({
          cuaEnabled: isCuaEnabledForContext(context),
        })
      ) {
        return {
          ok: false,
          reason: "ANet One Computer Use is not enabled (plugin off or not product mode).",
        };
      }
      // 走 resolver.restart()，让 host 尽可能复用 transport；不得通过 disposeWorkspace
      // 重建正在运行的 Agent。
      const helper = await getOrCreateDefaultCuaProductHelper(context);
      const resolver =
        helper && helper.macPermissionHost && isDefaultCuaProductHelperCurrent(helper)
          ? helper.resolver
          : undefined;
      if (!resolver) {
        return {
          ok: false,
          reason: "ANet One Computer Use is not enabled (plugin off or not product mode).",
        };
      }
      try {
        if (restartOptions?.reason === "permission_granted") {
          await resolver.restartAfterPermissionGrant(restartOptions.onboardingSessionId);
        } else {
          await resolver.restart();
        }
        if (!helper || !isDefaultCuaProductHelperCurrent(helper)) {
          return {
            ok: false,
            reason: "ANet One Computer Use lifecycle is disposed.",
          };
        }
        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          reason: `Failed to restart ANet One Computer Use: ${
            error instanceof Error ? error.message : String(error)
          }`,
        };
      }
    },
  };
  // 动态工作流的用户选择（docs/dynamic-workflow/launch.md「The user's choice」）：本机设置文件是唯一来源，
  // 每次使用时读取。desktop-attached remote Host 读不到桌面的设置，选择由 desktop 推送
  // （anetOneAgentService.syncDynamicWorkflowUserMode），这里不注入。读取失败按「跟随」处理。
  const resolveDynamicWorkflowUserMode = isDesktopAttachedRemote
    ? undefined
    : async () => (await settingService.get()).dynamicWorkflowMode;
  const clientConfigService = createClientConfigService({
    apiClient,
    resolveRequestContext: () => ({
      configServiceUrl: resolveConfigServiceUrl(process.env),
      appVersion: ANET_ONE_VERSION,
      platform: `${process.platform}-${process.arch}`,
    }),
    ...(resolveDynamicWorkflowUserMode ? { resolveDynamicWorkflowUserMode } : {}),
  });
  const setWorkspaceProjection =
    options?.setWorkspaceProjection ?? localSettings?.setWorkspaceProjection;
  setWorkspaceProjection?.(async (settings) => {
    const db = await taskIndexRepo.getOrganizationDatabase();
    const repository = await taskIndexRepo.getProjectRepository();
    db.exec("BEGIN");
    try {
      const directory =
        !options?.projectStorageHostId || options.projectStorageHostId === "local"
          ? readRemoteProjectDirectory(db)
          : { hosts: [], entries: [] };
      const projection = projectWorkspaceSettings(
        repository.readTree({ includeTasks: false }).projects,
        directory,
        settings,
      );
      db.exec("COMMIT");
      return projection;
    } catch (error) {
      if (db.isTransaction) db.exec("ROLLBACK");
      throw error;
    }
  });
  const publishProjectChange = async () => {
    // SQLite 已提交；旧字段只能在设置 owner 的锁内从最新目录派生。
    if (setWorkspaceProjection) await settingService.update({});
    await broadcastService.send({ channel: "state:projects", payload: {} });
  };
  const remoteProjectService = createRemoteProjectService({
    ...options?.remoteProjectConnection,
    controller: !options?.projectStorageHostId || options.projectStorageHostId === "local",
    database: () => taskIndexRepo.getOrganizationDatabase(),
    afterChange: publishProjectChange,
  });
  const projectService = createProjectService({
    directories: {
      home: async () => (await systemService.info()).homedir,
      read: (params) => fileService.readdir(params),
    },
    ownerHostId: options?.projectStorageHostId,
    resolveHost: options?.resolveProjectHostService,
    repository: () => taskIndexRepo.getProjectRepository(),
    workspaceDirectory: join(projectDataRoot(), "workspace"),
    afterChange: publishProjectChange,
    // anetOneAgentService 在下方创建；端口只在命令执行时取用它。
    data: {
      repository: () => taskIndexRepo.getProjectDataRepository(),
      port: createProjectDataPort({
        agent: {
          measure: (params) => {
            if (!anetOneAgentService.measureSessionData)
              throw new Error("project.data-unavailable");
            return anetOneAgentService.measureSessionData(params);
          },
          purge: (params) => {
            if (!anetOneAgentService.purgeSessionData) throw new Error("project.data-unavailable");
            return anetOneAgentService.purgeSessionData(params);
          },
        },
        checkpointDirectory: (workspacePath) => getWorkspaceCheckpointDirectory(workspacePath),
      }),
    },
  });
  const taskGroupService = createTaskGroupService({
    database: () => taskIndexRepo.getOrganizationDatabase(),
    resolveTasks: async (refs) => {
      // 只读所属 Host 的权威目录；项目路由不会为分组建立连接或启动 Agent。
      const hostIds = [...new Set(refs.map((task) => task.hostId))];
      const results = await Promise.all(
        hostIds.map(async (hostId) => {
          const tree = await projectService.readTree({ hostId, includeDeletedTasks: true });
          const facts = new Map(
            [
              ...tree.tasks,
              ...(tree.deletedTasks ?? []).map((task) => ({ ...task, deleted: true })),
            ].map((task) => [groupTaskKey(task), task]),
          );
          return refs
            .filter((ref) => ref.hostId === hostId)
            .flatMap((ref) => {
              const fact = facts.get(groupTaskKey(ref));
              return fact && fact.hostId === ref.hostId && fact.workspacePath === ref.workspacePath
                ? [{ ...fact, ...ref }]
                : [];
            });
        }),
      );
      return results.flat();
    },
    afterChange: () => broadcastService.send({ channel: "state:task-groups", payload: {} }),
  });
  const prepareProjectExecution = async (projectId: string) => ({
    ...(await projectService.prepareSession({ projectId })),
    hostId: options?.projectStorageHostId ?? "local",
    workspaceIdentity: undefined,
  });
  let appControlService: AppControlService | undefined;
  // 受管 worktree 的删除租约：worktree 服务取得，Agent 服务与终端服务据此拒绝新操作（§8.3）。
  // 租约只在本 Host 内生效，前提是一台机器只有一个本地 Host：应用持有单实例锁，主窗口只经
  // primaryWindowCoordinator 创建并复用已有窗口，renderer 刷新复用原 Host。以后支持多个主窗口时，
  // 删除需要改由 main 跨 Host 协调（docs/git/worktree.md §8.3）。
  const worktreeRemovalGate = createWorktreeRemovalGate();
  // ANet Inbox 任务路由（specs/anet-inbox-link.md「Task routing」）：与 Inbox 服务同在桌面本机 Host
  // 与独立 Server 上。本机会话的生命周期、里程碑、问题与计划审批经 Inbox 发往本人的设备，设备的回答、
  // 消息与取消回到会话。每个调用都在会话之外进行，不延迟本机界面。
  const anetInboxHosted =
    options?.serviceAuthorityMode === "desktop-local" ||
    options?.serviceAuthorityMode === "standalone-server";
  const isCommandAccepted = (ack: { status: string }) =>
    ack.status === "accepted" || ack.status === "duplicate" || ack.status === "noop";
  // 本机 Agent 协调器（spec-base 5.3）：订阅与通知、信箱、任务映射、创建排队与工作上限。只属于这台
  // 电脑，与 Inbox 服务同在桌面本机 Host 与独立 Server 上；数据库打不开时不创建，会话控制照旧。
  let agentHostInbox: IANetInboxService | undefined;
  // ANet Inbox contract 1.3 (Inbox 0.4.0): created below with the Inbox service; the router takes
  // the work the link took from the Inbox as the session's task.
  let anetInboxOneLink: ANetInboxOneLink | undefined;
  const agentHostCoordinator: AgentHostCoordinator | undefined = anetInboxHosted
    ? createHostAgentCoordinator({
        agent: () => anetOneAgentService,
        inbox: () => agentHostInbox,
        tasks: () => projectService,
      })
    : undefined;
  const anetInboxTaskRouter: ANetInboxTaskRouter | undefined = anetInboxHosted
    ? createANetInboxTaskRouter({
        linkedTaskOf: (target) => anetInboxOneLink?.linkedTaskOf(target) ?? null,
        // 任务映射存在协调器的 task_links 中，Host 重启后仍能从任务找到会话。
        ...(agentHostCoordinator
          ? {
              taskLinks: {
                load: () =>
                  agentHostCoordinator.taskLinks.load().map((link) => ({
                    taskId: link.taskId,
                    session: {
                      workspacePath: link.session.workspacePath,
                      workspaceIdentity: link.session.workspaceIdentity ?? null,
                      sessionId: link.session.sessionId,
                    },
                  })),
                save: (taskId, session) =>
                  agentHostCoordinator.taskLinks.save(taskId, {
                    workspacePath: session.workspacePath,
                    ...(session.workspaceIdentity
                      ? { workspaceIdentity: session.workspaceIdentity }
                      : {}),
                    sessionId: session.sessionId,
                  }),
              },
            }
          : {}),
        readSettings: async () => {
          const settings = await settingService.get();
          return {
            enabled: settings.anetInboxTaskRoutingEnabled !== false,
            locale: settings.locale ?? null,
          };
        },
        answerInteraction: async (target, requestId, answer) =>
          isCommandAccepted(
            await anetOneAgentService.sendConversationCommandV4({
              workspacePath: target.workspacePath,
              ...(target.workspaceIdentity ? { workspaceIdentity: target.workspaceIdentity } : {}),
              envelope: createHostCommandEnvelope({
                type: "resolveInteraction",
                sessionId: target.sessionId,
                payload: {
                  interactionId: requestId,
                  answer:
                    answer.action === "accept"
                      ? { action: "accept", content: answer.content }
                      : { action: "decline" },
                },
              }),
            }),
          ),
        // 本人取消了任务：合并窗口中尚未投递的设备消息不再开一轮。
        ...(agentHostCoordinator
          ? {
              discardPendingMessages: (target: {
                workspacePath: string;
                workspaceIdentity?: string;
                sessionId: string;
              }) =>
                agentHostCoordinator.discardOwnerMessages({
                  workspacePath: target.workspacePath,
                  ...(target.workspaceIdentity
                    ? { workspaceIdentity: target.workspaceIdentity }
                    : {}),
                  sessionId: target.sessionId,
                }),
            }
          : {}),
        // 本人从设备发来的消息作为本人的输入进入会话。有协调器时经信箱：一阵消息合并为一次输入，
        // 运行中并入当前工作（决定 D3）。
        sendOwnerMessage: async (target, message) => {
          if (agentHostCoordinator) {
            const admission = await agentHostCoordinator.enqueueMessage({
              recipient: {
                workspacePath: target.workspacePath,
                ...(target.workspaceIdentity
                  ? { workspaceIdentity: target.workspaceIdentity }
                  : {}),
                sessionId: target.sessionId,
              },
              sender: { kind: "device", deviceId: message.from ?? "unknown" },
              text: message.text,
              // 同一条 Inbox 消息只接收一次；不同消息的相同正文照常投递。
              key: `inbox:${message.id}`,
              behaviour: "join",
              ceiling: "unknown",
            });
            return admission.status === "accepted" || admission.status === "duplicate";
          }
          return isCommandAccepted(
            await anetOneAgentService.sendConversationCommandV4({
              workspacePath: target.workspacePath,
              ...(target.workspaceIdentity ? { workspaceIdentity: target.workspaceIdentity } : {}),
              envelope: createHostCommandEnvelope({
                type: "sendText",
                sessionId: target.sessionId,
                clientId: `anet-inbox:${message.id}`,
                payload: { text: message.text, heldQueueDisposition: "keepQueueAndSend" },
              }),
            }),
          );
        },
        stopSession: async (target) => {
          await anetOneAgentService.sendConversationCommandV4({
            workspacePath: target.workspacePath,
            ...(target.workspaceIdentity ? { workspaceIdentity: target.workspaceIdentity } : {}),
            envelope: createHostCommandEnvelope({
              type: "stop",
              sessionId: target.sessionId,
              payload: {},
            }),
          });
        },
        // 里程碑：运行中的可见任务每 30 秒读一次会话的计划（只取 plan，不保存快照）。
        readPlan: async (target) => {
          const snapshot = await readBotGroupRuntimeSnapshot(anetOneAgentService, {
            workspacePath: target.workspacePath,
            ...(target.workspaceIdentity ? { workspaceIdentity: target.workspaceIdentity } : {}),
            sessionId: target.sessionId,
          });
          return snapshot.plan?.items ?? null;
        },
      })
    : undefined;
  // ANet Inbox 权限桥（specs/anet-inbox-link.md「Permission bridge」）：Agent 的权限请求照常弹窗，
  // 同时经 Inbox 发往本人的设备，先到的回答生效；请求带上任务路由的任务。
  const anetInboxPermissionBridge: ANetInboxPermissionBridge | undefined = anetInboxHosted
    ? createANetInboxPermissionBridge({
        isEnabled: async () =>
          (await settingService.get()).anetInboxPermissionBridgeEnabled !== false,
        ...(anetInboxTaskRouter
          ? { taskIdFor: (target) => anetInboxTaskRouter.taskIdFor(target) }
          : {}),
        answerLocally: async (target, optionId) => {
          const ack = await anetOneAgentService.sendConversationCommandV4({
            workspacePath: target.workspacePath,
            ...(target.workspaceIdentity ? { workspaceIdentity: target.workspaceIdentity } : {}),
            ...(target.remoteSessionId ? { remoteSessionId: target.remoteSessionId } : {}),
            envelope: createHostCommandEnvelope({
              type: "resolveInteraction",
              sessionId: target.sessionId,
              payload: { interactionId: target.requestId, answer: { optionId } },
            }),
          });
          return ack.status === "accepted" || ack.status === "duplicate" || ack.status === "noop";
        },
      })
    : undefined;
  const anetInboxInteractionObserver: ANetOneAgentInteractionObserver | undefined =
    anetInboxPermissionBridge
      ? {
          permissionRequested: ({ workspace, request }) =>
            anetInboxPermissionBridge.requested({
              ...workspace,
              sessionId: request.sessionId,
              requestId: request.requestId,
              toolName: request.toolName,
              input: request.input,
              riskLevel: request.riskLevel,
              options: request.options,
            }),
          userInputRequested: ({ workspace, request }) =>
            anetInboxTaskRouter?.userInputRequested(workspace, request),
          settled: ({ workspace, sessionId, requestId }) => {
            anetInboxPermissionBridge.settled({ ...workspace, sessionId, requestId });
            anetInboxTaskRouter?.settled({ ...workspace, sessionId, requestId });
          },
        }
      : undefined;
  // Agent 服务只有一个交互观察者：Inbox 的桥与路由、协调器（等待本人的通知）共用它。
  const interactionObserver = composeInteractionObservers([
    anetInboxInteractionObserver,
    agentHostCoordinator ? agentHostInteractionObserver(agentHostCoordinator) : undefined,
  ]);
  const anetOneAgentService = createANetOneAgentService({
    ...(interactionObserver ? { interactionObserver } : {}),
    credentialCipherProvider,
    runSessionOperation: (target, operation) =>
      worktreeRemovalGate.runSessionOperation(
        target.sessionId,
        async () => {
          // cwd 只经 tasks-index 同一行得到（§2.1）；本地与远程任务都可能运行在受管 worktree 中（§3.13）。
          // 没有任务行时返回 null（未知），由闸门在删除检查期间拒绝，不回退为 workspace 目录。
          return (await taskIndexRepo.getProjectRepository()).readTaskCwd({
            workspacePath: target.workspacePath,
            ...(target.workspaceIdentity?.trim()
              ? { workspaceIdentity: target.workspaceIdentity.trim() }
              : {}),
            taskId: target.sessionId,
          });
        },
        operation,
      ),
    resolveAppControlService: () => appControlService,
    appControlSourceServerId: options?.projectStorageHostId ?? "local",
    useSharedTaskRuntime: async (target) => {
      if (options?.projectStorageHostId && options.projectStorageHostId !== "local") return false;
      return !(await taskIndexRepo.getProjectRepository()).hasProjectWorkspace(target);
    },
    prepareProjectExecution,
    prepareForkCreation: async (target) => {
      (await taskIndexRepo.getProjectRepository()).reserveCreatedTask({
        task: { ...target, taskId: target.sessionId },
        parentTaskId: target.parentSessionId,
      });
    },
    prepareSessionCreation: async (target) => {
      const prepared = (await taskIndexRepo.getProjectRepository()).reserveCreatedTask({
        task: { ...target, taskId: target.sessionId },
        projectId: target.projectId,
        creationCommand: target.creationCommand,
        additionalDirectories: target.additionalDirectories,
      });
      return { sessionId: prepared.taskId, additionalDirectories: prepared.additionalDirectories };
    },
    resolveSessionDirectories: async (target) =>
      (await projectService.resolveSessionDirectories({ ...target, taskId: target.sessionId }))
        .additionalDirectories,
    ...(modelSelectionReadinessSource ? { modelSelectionReadinessSource } : {}),
    authorizeLocalMediaPreviewPath: options?.authorizeLocalMediaPreviewPath,
    // 动态工作流灰度：这里不按 serviceAuthorityMode 裁剪——SSH/WSL/Docker 的 desktop-attached-remote Host
    // 是它自己那些 workspace 的唯一裁决者，灰度开启时远程 workspace 同样提供工作流。
    resolveDynamicWorkflowClientConfig: () => clientConfigService.getDynamicWorkflowClientConfig(),
    ...(resolveDynamicWorkflowUserMode ? { resolveDynamicWorkflowUserMode } : {}),
    forwardDynamicWorkflowUserMode: options?.forwardDynamicWorkflowUserMode,
    commandResolver: options?.anetOneAgentCommandResolver,
    presentationSurface: resolveANetOneAgentPresentationSurface({
      runtimeSurface: options?.agentRuntimeSurface,
      serviceAuthorityMode: options?.serviceAuthorityMode,
      desktopContextPromptEnabled,
    }),
    onAutomationManualRunRequested: options?.onAutomationManualRunRequested,
    // createLocalServices 虽然暴露了 reporter 注入点，旧装配却没有继续传给
    // ANetOneAgentProcessManager，导致 host 永远不向 main 上报 Agent spawn/exit，进程监控器
    // 因而看不到实际运行的 Agent，也无法验证只读到可写升级是否复用同一进程。
    processLifecycleReporter: options?.processLifecycleReporter,
    spawnFallbackCwd: options?.anetOneAgentSpawnFallbackCwd,
    // browser-use：host→main 执行桥透传给 agent service 的 onRequest browserExecute 路由。
    browserControlExecutor: options?.browserControlExecutor,
    // 机器人凭据只归属于授权 Host；远端独立服务不能借用本机配置扩大读取范围。
    // 渠道工具等待插件入口接入，仅停用默认发送接线，保留完整实现。
    // channelReplyExecutor: async (value) => {
    //   const request = channelReplyHostRequestSchema.parse(value);
    //   if (
    //     options?.topicResourceRelayChannel &&
    //     (isDesktopAttachedRemote || request.remoteSessionId)
    //   )
    //     return channelReplyResultSchema.parse(
    //       await options.topicResourceRelayChannel(request).call("reply", request),
    //     );
    //   if (isDesktopAttachedRemote) throw new Error("Desktop channel reply peer unavailable");
    //   const bots = services.getOptional(IBotsService);
    //   if (!bots?.replyToChannel) throw new Error("Bot channel reply unavailable");
    //   return bots.replyToChannel(request);
    // },
    topicResourceExecutor: async (request, signal) => {
      if (
        options?.topicResourceRelayChannel &&
        (isDesktopAttachedRemote || request.remoteSessionId)
      )
        return readTopicResourceFromRelay(
          options.topicResourceRelayChannel(request),
          request,
          signal,
        );
      if (isDesktopAttachedRemote) throw new Error("Desktop topic resource peer unavailable");
      const bots = services.getOptional(IBotsService);
      if (!bots?.readTopicResource) throw new Error("Topic resource service is unavailable");
      return bots.readTopicResource({ ...request, signal });
    },
    topicResourceValidator: async (request, signal) => {
      if (
        options?.topicResourceRelayChannel &&
        (isDesktopAttachedRemote || request.remoteSessionId)
      )
        return validateTopicResourceFromRelay(
          options.topicResourceRelayChannel(request),
          request,
          signal,
        );
      if (isDesktopAttachedRemote) throw new Error("Desktop topic resource peer unavailable");
      const bots = services.getOptional(IBotsService);
      if (!bots?.validateTopicResource)
        throw new Error("Topic resource authorization is unavailable");
      return bots.validateTopicResource({ ...request, signal });
    },
    cuaOperationStateReporter: shouldEnableCuaOperationStateReporter({
      serviceAuthorityMode: options?.serviceAuthorityMode,
      hasReporter: Boolean(options?.cuaOperationStateReporter),
    })
      ? options?.cuaOperationStateReporter
      : undefined,
    // ANet One 只发布 turn/session 事实；面板 terminal policy 由 producer coordinator 决定。
    ...(options?.serviceAuthorityMode === "desktop-local"
      ? {
          onCuaPipSessionLifecycle: (_workspace, event) => {
            void cuaPipSessionService.publishLifecycle(event);
          },
        }
      : {}),
    // 设置页的 HTTP 代理、No Proxy + 自定义 CA 按 spawn 时读取注入 agent 子进程 env，
    // 覆盖模型 API / MCP / Bash 出口流量并信任用户显式配置的证书；改动后下次启动 agent 生效。
    resolveSpawnEnv: async (context) => {
      const [settings] = await Promise.all([settingService.get(), providerRuntime.start()]);
      const agentNetwork =
        isDesktopAttachedRemote && options?.remoteAgentNetwork
          ? options.remoteAgentNetwork
          : {
              httpProxy: settings.httpProxy,
              noProxy: settings.httpProxyNoProxy,
            };
      const cuaPluginEnabled = isCuaEnabledForContext(context);
      let cuaProductHelperEnv: Record<string, string> = {};
      if (cuaPluginEnabled && (process.platform === "darwin" || process.platform === "win32")) {
        const brokerSocket =
          process.platform === "win32" ? getStableCuaPipeName() : resolveBrokerSocketPath();
        cuaProductHelperEnv = {
          [BROKER_SOCKET_ENV]: brokerSocket,
          [ANET_ONE_CUA_PLUGIN_AUTHORITY_ENV_KEY]: randomBytes(16).toString("hex"),
        };
        if (process.platform === "win32") {
          const recipe = await resolveStableCuaWinRecipe();
          if (recipe) {
            cuaProductHelperEnv["ANET_ONE_CUA_WIN_HELPER_RECIPE"] = JSON.stringify({
              ...recipe,
              hostPid: process.pid,
            });
          } else {
            cuaProductHelperEnv = {
              [BROKER_UNAVAILABLE_ENV]:
                "broker_unavailable: windows helper recipe could not be resolved",
            };
          }
        }
      }
      // Host 是旧配置迁移的唯一写入者。Agent spawn 前等待初始化完成，避免 Worker
      // 先拿到尚不存在的 provider_config.json 并发布短暂空 Registry。
      await providerConfigRuntime.start();
      return {
        [ANET_ONE_PREINSTALLED_TOOLS_AVAILABLE_ENV]:
          !isDesktopAttachedRemote && options.preinstalledToolsBinDir ? "1" : undefined,
        ...(!isDesktopAttachedRemote && options.preinstalledToolsBinDir
          ? { PATH: prependPathEntries(process.env.PATH ?? "", [options.preinstalledToolsBinDir]) }
          : {}),
        ...buildAgentRuntimeEnv({
          httpProxy: agentNetwork.httpProxy,
          noProxy: agentNetwork.noProxy,
          caCertPath: settings.httpProxyCaCertPath,
        }),
        // broker 凭据（socket/token）注入 agent spawn env，让内置 anet-one-cua plugin 的
        // computer-use MCP server 经 __anet-one-plugin-host 恢复 token 后连上 broker。
        ...cuaProductHelperEnv,
        ...createNodeProviderRuntimePathEnv({
          // Built-in Active 路径按当前 Endpoint 隔离，不能通过同步的固定路径
          // getter 读取；Agent spawn 必须等待本轮 Endpoint Source 完成解析和物化。
          anetOneBuiltinFilePath: await providerConfigRuntime.resolveANetOneBuiltinActiveFilePath(),
          personalFilePath: join(resolveAppConfigDir(), PERSONAL_PROVIDER_CONFIG_FILE_NAME),
        }),
      };
    },
    ...(!isDesktopAttachedRemote
      ? {
          prepareRuntimeWorkspace: subagentsService.prepareRuntimeState,
          readSubagentRuntimeConfig: subagentsService.readRuntimeConfig,
        }
      : {}),
    // 只有 Desktop Host 注入回复语言；远端与 Web 不注入，CLI 读到 null 后按对话语言回复。
    resolveReplyLanguage: options?.resolveReplyLanguage,
    ...(isDesktopAttachedRemote
      ? { sessionRuntimePreferencesAuthority: "external" as const }
      : {
          sessionRuntimePreferencesAuthority: "local" as const,
          resolveSessionRuntimePreferences: async (scope) => {
            // 预算已统一，不能把可选远端配置作为本地/手机 shared-host 建会话的前置条件。
            const settings = await settingService.get();
            const modelContextBudgetStrategy = DEFAULT_ANET_ONE_MODEL_CONTEXT_BUDGET_STRATEGY;
            return {
              askUserQuestionAutoResolutionEnabled:
                settings.askUserQuestionAutoResolutionEnabled !== false,
              nativeSearchEnhancementsEnabled: settings.nativeSearchEnhancementsEnabled !== false,
              toolSearchMode: settings.toolSearchMode ?? DEFAULT_APP_TOOL_SEARCH_MODE,
              totalTokensReminderEnabled: settings.totalTokensReminderEnabled === true,
              agentAlwaysBackgroundEnabled: settings.agentAlwaysBackgroundEnabled !== false,
              memoryEnabled: settings.memoryEnabled === true,
              modelContextBudgetStrategy,
              // user-execution 只消费 Shell；共享默认策略是统一 result schema 的兼容占位，
              // 不会覆盖 runtime-materialization 阶段已经固定的 strategy。
              ...(scope === "user-execution" && settings.integratedTerminalShell
                ? { integratedTerminalShell: settings.integratedTerminalShell }
                : {}),
            };
          },
        }),
  });
  providerConnectivityAgentService = anetOneAgentService;
  // Helper health probe 短暂超时不应在 Computer Use turn 中途回收 Agent。resolver 会把 restart
  // 推迟到下一个 request/turn 边界；若 broker 确实已失效，当前 turn 会自然失败并由下一次请求恢复。
  hasActiveTurnRef = () => anetOneAgentService.hasActiveCuaOperationTurn();
  // desktop-continuous UI 直接订阅 anetOneSessionService，绕开 ANet One task adapter 的
  // mapServiceEvent 路径，导致 task_complete 永远不会写回 sqlite，侧边栏 spinner 不停。
  // 在 services 层装配一个共享的 taskIndexRepo + syncer，session 任意入口都会唤醒
  // shadow 订阅，把 runtime 终态收敛进 sqlite。
  const anetOneTaskIndexSyncer = createANetOneTaskIndexSyncer({
    agentService: anetOneAgentService,
    taskIndexRepo,
    // v4 命令只返回准入回执，退出保护必须消费权威会话状态而不是 RPC 在途数。
    reportActiveSessionCount: options?.taskRuntimeReporter?.onActiveSessionCountChanged
      ? (runningTaskCount) =>
          options.taskRuntimeReporter?.onActiveSessionCountChanged?.({ runningTaskCount })
      : undefined,
  });
  // 自动归档只由这里的定时扫描触发（启动首轮 + 每小时 + 设置变更补扫）；readTree 与任务点击
  // 都不再执行 archiveInactive。判据仍排除 syncer 观察到的非终态会话，不为扫描启动 CLI。
  const taskAutoArchiveScheduler = createTaskAutoArchiveScheduler({
    readPolicy: async () => {
      const settings = await settingService.get();
      if (!settings.taskAutoArchiveEnabled) return null;
      const days = Math.max(1, Math.floor(settings.taskAutoArchiveOlderThanDays ?? 30));
      return {
        cutoff: Date.now() - days * 86_400_000,
        activeTasks: anetOneTaskIndexSyncer.activeTaskRefs(),
      };
    },
    repository: () => taskIndexRepo.getProjectRepository(),
    afterChange: async (archived) => {
      // Bug 根因：自动归档直接改 sqlite，只广播项目变更，不发 task_archived；
      // Controller 依赖任务事实流关闭已归档任务的 tab，缺事件会让出声的 Browser guest 留在后台。
      for (const task of archived) {
        anetOneTaskIndexSyncer.emitWorkspaceTaskListChanged(task, undefined, "task_archived");
      }
      await publishProjectChange();
    },
  });
  // The plugin can be toggled at runtime. Do not let a previously created resolver continue
  // health-checking/restarting Helper after disable, and create it lazily after enable.
  // 动态 resolver：isPluginEnabled 与 helper 创建用同一个 isCuaEnabledForContext 门控（dev mode 一致），
  // 避免开发场景下 resolver pass-through 而 helper 已建的割裂。
  const defaultCuaProductMcpServerResolver = createDynamicCuaProductMcpServerResolver({
    isPluginEnabled: (context) => isCuaEnabledForContext(context),
    getResolver: async () => {
      // peek-only——resolver 属托管 host 体系，host 未建时返回 undefined（懒启动下
      // CUA 经 node_repl + 稳定 socket，不依赖此 resolver）；绝不在此 acquire。
      const helper = defaultCuaProductHelperLifecycle.peek()?.helper;
      return helper && isDefaultCuaProductHelperCurrent(helper) ? helper.resolver : undefined;
    },
    isResolverCurrent: (resolver) =>
      defaultCuaProductHelperLifecycle.peek()?.helper.resolver === resolver,
  });
  const cuaProductMcpServerResolver =
    options?.cuaProductMcpServerResolver ?? defaultCuaProductMcpServerResolver;
  const anetOneSessionService = createANetOneSessionService({
    agentService: anetOneAgentService,
    taskIndexSyncer: anetOneTaskIndexSyncer,
    cuaProductMcpServerResolver,
  });
  const gitCommitMessageGenerator = new GitCommitMessageGenerator({
    currentModelProvider: {
      async readCurrentModel() {
        // Git sidecar 属于目标 Environment；初始模型直接读取同一 Host View，
        // 不再通过临时 Agent workspace state 反推模型与 reasoning。
        return (await providerRuntime.modelSelection.getView()).preferredSelection ?? null;
      },
    },
    textGenerator: {
      async generateText(params) {
        return await anetOneAgentService.generateWorkspaceText({
          workspacePath: params.workspacePath,
          ...(params.workspaceIdentity ? { workspaceIdentity: params.workspaceIdentity } : {}),
          selection: params.selection,
          prompt: params.prompt,
          querySource: params.querySource,
        });
      },
    },
    logger: createServiceLogger("git-commit-message"),
  });
  const gitService = createGitService({
    commitMessageGenerator: gitCommitMessageGenerator,
  });
  // 终端实例需要同时注册给 renderer 与供 worktree 删除前的占用检查使用，必须是同一个实例。
  const terminalService = createTerminalService({
    settingService,
    isCwdBlocked: (cwd) => worktreeRemovalGate.isRemoving(cwd),
  });
  const managedWorktrees = createManagedWorktreeServices({
    repository: () => taskIndexRepo.getProjectRepository(),
    git: createGitWorktreeRepo({
      commandProvider: createGitCommandProvider(),
      dataBaseDir: getDataBaseDir,
    }),
    removalGate: worktreeRemovalGate,
    runtime: {
      hasTerminalsUnder: async (path) =>
        (await terminalService.listTerminalIdsUnderPath({ path })).length > 0,
      releaseSessionsUnder: async (directory) => {
        if (!anetOneAgentService.releaseSessionsUnderDirectory)
          throw new Error("worktree.release-unsupported");
        return await anetOneAgentService.releaseSessionsUnderDirectory({ directory });
      },
      // 占用空间与存储页同一口径：lstat 求和，不跟随符号链接；低并发，避免大目录占满 IO（§3.10）。
      measureDirectory: async (path) => {
        let bytes = 0;
        let lastModifiedAt: number | null = null;
        await walkStorageRoot({
          rootPath: path,
          concurrency: 2,
          onEntry: (entry) => {
            bytes += entry.bytes;
            if (lastModifiedAt === null || entry.mtimeMs > lastModifiedAt)
              lastModifiedAt = entry.mtimeMs;
          },
        });
        return { bytes, lastModifiedAt };
      },
    },
    agent: {
      supportsWorktreeCwd: async (target) =>
        (await anetOneAgentService.supportsWorktreeCwd?.(target)) ?? false,
      // HOST_WORKTREE_COMMAND 只有本服务能设置，渲染进程经 RPC 无法携带（§5.1）。
      sendCommand: (command) =>
        anetOneAgentService.sendConversationCommandV4({
          ...command,
          [HOST_WORKTREE_COMMAND]: true,
        }),
      queryCommandResult: async (target) => {
        if (!anetOneAgentService.queryCommandResult) throw new Error("worktree.query-unsupported");
        return await anetOneAgentService.queryCommandResult(target);
      },
    },
    reportActivity: (activities) =>
      options?.worktreeActivityReporter?.onDidChangeWorktreeActivities(activities),
    afterChange: publishProjectChange,
  });
  // task wrapper 由 ANet One task service adapter 提供；核心 session 状态由 ANet One agent server 维护。
  const anetOneTaskService = createANetOneTaskServiceAdapter({
    anetOneAgentService,
    taskIndexRepo,
    taskIndexSyncer: anetOneTaskIndexSyncer,
    settingService,
    cuaProductMcpServerResolver,
  });
  appControlService = createAppControlService({
    sourceServerId: options?.projectStorageHostId ?? "local",
    projects: projectService,
    discovery: createAppControlDiscoveryDirectory({
      sourceServerId: options?.projectStorageHostId ?? "local",
      projects: projectService,
      ...(!options?.projectStorageHostId || options.projectStorageHostId === "local"
        ? { remoteProjects: remoteProjectService }
        : {}),
      resolveSource: options?.resolveAppControlDiscoverySource,
    }),
    resolveWorkspaceIdentity:
      options?.projectStorageHostId && options.projectStorageHostId !== "local"
        ? async (workspacePath) =>
            (await sourceServerWorkspaceService.resolveWorkspace({ workspacePath }))
              .canonicalWorkspaceKey
        : undefined,
    tasks: anetOneTaskService,
    agent: anetOneAgentService,
    models: providerRuntime.modelSelection,
    navigation: options?.appControlNavigation,
    prepareCreation: ({ projectId }) => projectService.prepareSession({ projectId }),
    ...(agentHostCoordinator ? { agentHost: agentHostCoordinator } : {}),
    readFollowupMode: async () =>
      (await settingService.get()).anetOneInteractionBehavior === "queue" ? "queue" : "guide",
    findCreationReceipts: async (creationCommand) =>
      (await taskIndexRepo.getProjectRepository()).findCreationReceipts({ creationCommand }),
    reserveFork: async (target) => {
      // 分叉正文由 CLI 创建；产品归属仍经 Host 的既有原子预留 owner。
      (await taskIndexRepo.getProjectRepository()).reserveCreatedTask({
        task: target,
        projectId: target.projectId,
        forkedFromTaskId: target.forkedFromTaskId,
      });
    },
  });
  options?.onAppControlServiceCreated?.({
    service: appControlService,
    sourceServerId: options?.projectStorageHostId ?? "local",
  });
  const botsRepo = new BotsRepo();
  const botLog = createServiceLogger("bots");
  const botRemoteWorkspaceService = options.resolveBotProjectConnection
    ? createBotProjectRuntime({
        remoteProjectService,
        resolveOnline: options.resolveBotProjectConnection,
        onConnectionsChanged: (listener) =>
          broadcastService.onMessage((event) => {
            if (event.channel === "state:projects") listener();
          }),
        readBoundTargets: async () =>
          Object.values((await botsRepo.readState()).bots).flatMap((context) =>
            context.workspaceIdentity
              ? [
                  {
                    workspacePath: context.workspacePath,
                    workspaceIdentity: context.workspaceIdentity,
                    hostId: context.hostId,
                  },
                ]
              : [],
          ),
        readRuntimePreferences: async () => {
          const settings = await settingService.get();
          return {
            askUserQuestionAutoResolutionEnabled:
              settings.askUserQuestionAutoResolutionEnabled !== false,
            pluginAutoRecommendationEnabled: settings.pluginAutoRecommendationEnabled === true,
          };
        },
        warn: (message) => botLog.warn(message),
      })
    : undefined;
  const oauthService = createOAuthService();
  const fileService = createFileService({
    workspaceFileSearchFilter: options?.workspaceFileSearchFilter,
  });
  const mediaPreviewService = createMediaPreviewService({
    fileService,
    authorizeLocalMediaPreviewPath: options?.authorizeLocalMediaPreviewPath,
    createLocalMediaPreviewUrl: buildLocalMediaPreviewUrl,
  });
  // 分享服务地址来自产品配置（ANET_ONE_SHARE_SERVICE_ORIGIN / ANET_ONE_SHARE_WEB_URL），缺省为空。
  // 未配置时注册不支持的实现：入口隐藏、导入报告不可用，不发出任何请求。
  // 已配置时请求不携带任何凭据；分享服务的鉴权方案不在本分发范围内，由服务端自行决定是否放行。
  const productServices = resolveRuntimeANetOneProductServices(process.env);
  const conversationShareEndpoints = resolveConversationShareEndpoints(productServices);
  // Bot 入口在远程控制面板里，中继与手机网页地址未配置时不显示；此时已存的 Bot 也不在启动时轮询渠道。
  const botChannelsAvailable = resolveWebRemoteControlEndpoints(productServices) !== null;
  const conversationShareService: IConversationShareServiceType = isDesktopAttachedRemote
    ? createUnsupportedConversationShareService({
        message: "Conversation publishing is not available for remote workspaces",
      })
    : !conversationShareEndpoints
      ? createUnsupportedConversationShareService({
          message: "Conversation sharing is not configured in this distribution",
        })
      : new ConversationShareService({
          anetOneAgentService,
          anetOneSessionService,
          // 分享运行时始终走真实 API；测试/Mock 场景应在 service 单测或 Web fixture 中显式注入，
          // 不能让开发环境默认生成仅存在于进程内存的 mock-share 链接。
          client: new ConversationShareHttpClient({
            apiClient,
            baseUrl: conversationShareEndpoints.apiBaseUrl,
          }),
          artifactSource: createLocalConversationShareArtifactSource(),
          shareWebUrl: conversationShareEndpoints.shareWebUrl,
        });
  const services = new ServiceCollection()
    .register(IFileService, fileService)
    .register(IMediaPreviewService, mediaPreviewService)
    .register(IGitService, gitService)
    .register(IManagedWorktreeService, managedWorktrees.worktrees)
    .register(IManagedWorktreeInventoryService, managedWorktrees.inventory)
    .register(IGitCheckpointService, gitCheckpointService)
    .register(ISystemService, systemService)
    .register(ITerminalService, terminalService)
    .register(ISettingService, settingService)
    .register(IOnboardingRecordService, onboardingRecordService)
    // RPC 根据运行时方法名分发，不能把 Host 私有批量凭据端口直接注册给 Renderer。
    .register(ICredentialService, {
      // 整库检查/恢复不按键读写；是否对当前连接开放由 exposeOnChannelServer 的恢复策略决定。
      inspectStore: () => credentialService.inspectStore(),
      recoverStore: (fingerprint) => credentialService.recoverStore(fingerprint),
      load: (key) => {
        if (key === LINKED_ACCOUNT_CREDENTIAL_KEY) throw new Error("Host private credential");
        return credentialService.load(key);
      },
      save: (key, value) => {
        if (key === LINKED_ACCOUNT_CREDENTIAL_KEY) throw new Error("Host private credential");
        return credentialService.save(key, value);
      },
      delete: (key) => {
        if (key === LINKED_ACCOUNT_CREDENTIAL_KEY) throw new Error("Host private credential");
        return credentialService.delete(key);
      },
    })
    .register(IBroadcastService, broadcastService)
    .register(IANetOneTaskService, anetOneTaskService)
    .register(IANetOneAgentService, anetOneAgentService)
    .register(IANetOneSessionService, anetOneSessionService)
    .register(IProjectService, projectService)
    .register(ITaskGroupService, taskGroupService)
    .register(IRemoteProjectService, remoteProjectService)
    .register(ICuaPermissionService, cuaPermissionService)
    .register(ICuaPipSessionService, cuaPipSessionService)
    .register(IConversationShareService, conversationShareService)
    .register(
      IBotsService,
      createBotsService({
        repo: botsRepo,
        projectService,
        remoteProjectService,
        ownerHostId: options?.projectStorageHostId ?? "local",
        credentialService,
        anetOneTaskService,
        broadcastService,
        settingService,
        modelSelectionService: providerRuntime.modelSelection,
        remoteWorkspaceService: botRemoteWorkspaceService
          ? { ...botRemoteWorkspaceService, resolveWorkspace: options?.resolveBotRemoteWorkspace }
          : undefined,
        // 远端与本地 Bot 都读取所属 Environment 的 Model Selection View。
        // 远端启动期不再轮询旧 Preset，避免重新制造一套模型候选事实。
        runStartupBackgroundTasks: !isDesktopAttachedRemote && botChannelsAvailable,
      }),
    )
    .register(IFileWatcherService, createFileWatcherService())
    .register(IOAuthService, oauthService)
    .register(ISourceServerWorkspaceService, sourceServerWorkspaceService)
    .register(IUsageStatsService, createUsageStatsService({ anetOneAgentService }))
    .register(IClientConfigService, clientConfigService)
    .register(IClientScenesService, createClientScenesService({ apiClient }))
    .register(ISkillsService, skillsService)
    .register(ISkillSyncService, createSkillSyncService())
    .register(IMcpSyncService, mcpSyncService)
    .register(
      IGenUiService,
      createGenUiService({ registerSandbox: options?.registerPluginSandbox }),
    )
    .register(IPluginUiBridgeService, pluginUiBridgeService)
    .register(IPluginUiSamplingService, pluginUiSamplingService)
    .register(IPluginUiAppToolsService, pluginUiAppToolsService)
    // 合并 MCP/Plugin Management 服务装配时误删了 plugin-sync 注册，
    // RemoteServiceAccess 仍会请求该频道，导致本地候选枚举超时、远端同步无法开始。
    .register(IPluginSyncService, pluginSyncService)
    // 数据同步：子智能体 / 命令 / 钩子共用的用户配置同步通道，本机与远端 Host 都经此注册。
    .register(IUserConfigSyncService, createUserConfigSyncService())
    .register(IPluginsService, createPluginsService({ isDesktopRuntime: true }))
    // 设置页插件管理薄服务——plugins/* 旧协议词的 host 侧唯一消费点。
    .register(
      IPluginManagementService,
      createPluginManagementService({
        anetOneAgentService,
        onMutationSucceeded: options?.onPluginManagementMutated,
      }),
    )
    .register(ISubagentsService, subagentsService)
    .register(ICommandsService, createCommandsService({ isDesktopRuntime: true }))
    .register(
      IHooksService,
      createHooksService({
        grantWorkspaceHookTrust: (params) => anetOneAgentService.grantWorkspaceHookTrust(params),
      }),
    )
    .register(IMemoryService, createMemoryService())
    .register(IOutputStyleService, createOutputStyleService())
    .register(ISettingsSyncService, createSettingsSyncService({ settingService }))
    .register(IPromptAttachmentTransferService, createLocalPromptAttachmentTransferService());

  // 本机 ANet Inbox（specs/anet-inbox-link.md）：只在桌面本机 Host 与独立 Server（anet-one --web）注册。
  // desktop-attached remote 是另一台机器，它的 Inbox 不是本人桌面的 Inbox，不注册。
  // 服务不预连接：每次调用才检查套接字。会话记录本机存储（「Conversation log store」）在数据目录按设置
  // anetInboxLogStoreLimitMb 滚动保存会话与精简记录（缺省 100 MB，0 关闭），后台同步在本 Host 内进行；
  // 同一数据目录的多个 Host 经数据库中的租约只由一个同步。
  let anetInboxLogStore: ANetInboxLogStore | undefined;
  let anetInboxLogSync: ANetInboxLogSync | undefined;
  if (
    options?.serviceAuthorityMode === "desktop-local" ||
    options?.serviceAuthorityMode === "standalone-server"
  ) {
    const logStore = createANetInboxLogStore({
      path: getConversationLogStorePath(),
      // 设置读到之前不写入；读到后按设置开启。
      limitBytes: 0,
    });
    anetInboxLogStore = logStore;
    // ANet Inbox contract 1.3 (spec-base 5.5, 6.3, 6.5, 6.6): copies of this computer's sessions
    // while a device may read transcripts, projects and work from devices and other computers,
    // desktop presence and delegation. Off with an Inbox older than 0.4.0 or with routing off.
    anetInboxOneLink = createANetInboxOneLink({
      version: ANET_ONE_VERSION,
      readSettings: async () => {
        const settings = await settingService.get();
        return {
          enabled: settings.anetInboxTaskRoutingEnabled !== false,
          locale: settings.locale ?? null,
        };
      },
      ...createANetInboxOneHostPorts({
        readTree: (params) => projectService.readTree(params),
        openFolderProject: (folderPath, name) =>
          projectService.saveProject({
            reuseExistingRoot: true,
            roots: [folderPath],
            name,
          }),
        ...(anetOneAgentService.reconcileSessionsIndexV4
          ? {
              reconcileSessions: (workspace, sessionIds) =>
                anetOneAgentService.reconcileSessionsIndexV4!({
                  ...workspace,
                  sessionIds: [...sessionIds],
                }),
            }
          : {}),
        prepareSession: (projectId) => prepareProjectExecution(projectId),
        sendCommand: (params) => anetOneAgentService.sendConversationCommandV4(params),
        readSnapshot: (target) => readBotGroupRuntimeSnapshot(anetOneAgentService, target),
        readRowsRange: (params) => anetOneAgentService.conversationRowsRangeV4(params),
      }),
      ...(anetInboxTaskRouter
        ? { taskOf: (target) => anetInboxTaskRouter.currentTaskIdOf(target) }
        : {}),
      // A subtask's copy nests under its parent task, when the parent runs on this computer.
      ...(agentHostCoordinator
        ? {
            parentOf: (target) => {
              const parent = agentHostCoordinator.parentOf(target);
              return parent && !parent.computer ? parent : null;
            },
          }
        : {}),
      originsPath: join(resolveAppConfigDir(), "anet-inbox", "work-origins.json"),
      // The owner's presence from the input idle time and the lock state (desktop Host only).
      ...(options?.resolveOwnerActivity ? { ownerActivity: options.resolveOwnerActivity } : {}),
    });
    const inboxService = createANetInboxService({
      logStore,
      oneLink: anetInboxOneLink,
      ...(anetInboxPermissionBridge
        ? { permissionAnswers: anetInboxPermissionBridge.onDidAnswer }
        : {}),
      ...(anetInboxTaskRouter
        ? {
            interactionAnswers: anetInboxTaskRouter.onDidAnswer,
            sessionOfTask: (taskId: string) => anetInboxTaskRouter.sessionOfTask(taskId),
          }
        : {}),
      notificationsEnabled: async () =>
        (await settingService.get()).anetInboxNotificationsEnabled !== false,
    });
    services.register(IANetInboxService, inboxService);
    agentHostInbox = inboxService;
    const logSync = createANetInboxLogSync({
      store: logStore,
      inbox: inboxService,
      // ANet Inbox 未安装时不打开存储、不取租约。
      available: async () => {
        const location = resolveANetInboxSocket();
        if (!location.supported) return false;
        try {
          await stat(location.socketPath);
          return true;
        } catch {
          return false;
        }
      },
    });
    anetInboxLogSync = logSync;
    const applyLogStoreLimit = async (): Promise<void> => {
      try {
        const limitMb = logStoreLimitMbOf((await settingService.get()).anetInboxLogStoreLimitMb);
        const wasEnabled = logStore.isEnabled();
        logStore.setLimit(limitMb * 1024 * 1024);
        if (!wasEnabled && logStore.isEnabled()) logSync.kick();
      } catch (error) {
        console.warn(formatLogPrefix("anet-inbox-log-store", process.pid), "read failed:", error);
      }
    };
    void applyLogStoreLimit();
    settingService.onDidUpdate((event) => {
      if (event.keys.includes("anetInboxLogStoreLimitMb")) void applyLogStoreLimit();
    });
    logSync.start();
    anetInboxOneLink.start();
    settingService.onDidUpdate((event) => {
      if (event.keys.includes("anetInboxTaskRoutingEnabled")) anetInboxOneLink?.refresh();
    });
    // 本机核心 ANet Local（specs/anet-local-core-link.md）：同样只属于这台电脑，规则相同。
    services.register(IANetLocalService, createANetLocalService());
  }
  // 任务路由的输入：每个启动了 Agent 运行时的工作区各有一个被动 sessions-index 观察器（existing-only，
  // 不为观察而启动 Agent）；运行时退出后观察器休眠，再次可用时重新订阅。
  const anetInboxSessionObservers = new Map<string, SessionsIndexObserver>();
  if (agentHostCoordinator) services.register(IAgentHostService, agentHostCoordinator.service);
  const anetInboxLifecycle =
    (anetInboxTaskRouter || agentHostCoordinator) && anetOneAgentService.onAgentRuntimeLifecycle
      ? anetOneAgentService.onAgentRuntimeLifecycle((event) => {
          if (event.state !== "available" || anetInboxSessionObservers.has(event.workspaceKey))
            return;
          const target = {
            workspacePath: event.workspacePath,
            ...(event.workspaceIdentity ? { workspaceIdentity: event.workspaceIdentity } : {}),
          };
          const observer = createSessionsIndexObserver({
            agentService: anetOneAgentService,
            target,
            subscriberScope: "anet-inbox-task-router",
            // 任务路由、协调器与 Inbox 1.3 链接读同一个观察器；一个失败不影响其他。
            onSessionsChange: (sessions) =>
              forEachSessionsListener(
                [anetInboxTaskRouter, agentHostCoordinator, anetInboxOneLink],
                (listener) => listener?.sessionsChanged(target, sessions),
              ),
          });
          anetInboxSessionObservers.set(event.workspaceKey, observer);
          void observer.start();
        })
      : undefined;
  if (
    anetInboxPermissionBridge ||
    anetInboxTaskRouter ||
    anetInboxLogStore ||
    agentHostCoordinator
  ) {
    anetInboxLinks.set(services, {
      dispose: () => {
        agentHostCoordinator?.dispose();
        anetInboxLogSync?.dispose();
        anetInboxLogStore?.close();
        anetInboxLifecycle?.dispose();
        for (const observer of anetInboxSessionObservers.values()) observer.dispose();
        anetInboxSessionObservers.clear();
        anetInboxTaskRouter?.dispose();
        anetInboxOneLink?.dispose();
        anetInboxPermissionBridge?.dispose();
      },
    });
  }

  // 随包 ANet 组件（specs/anet-components.md）：只在桌面本机 Host 注册；远端 Host、Web Server 与手机不提供。
  // 首次启动（及带来更新版本的升级后）的自动安装在 Host 就绪 5 秒后于后台进行，不推迟窗口。
  if (options?.serviceAuthorityMode === "desktop-local") {
    services.register(
      IANetComponentsService,
      createANetComponentsService({ automaticRunDelayMs: 5_000 }),
    );
    // 标书评审（specs/bid-studio.md）：标书与密钥只留在这台电脑，同样只在桌面本机 Host 提供。
    services.register(
      IBidStudioService,
      createBidStudioService({
        directory: join(resolveAppConfigDir(), "bid-studio"),
        credentials: credentialService,
      }),
    );
  }

  // 即使初始配置关闭也必须登记 lifecycle disposer：terminal fence 需要早于任意延迟 setting/acquire
  // 恢复，不能把"当前还没有 Helper"误当成"不需要生命周期所有者"。dispose 时串行 stop host。
  registerManagedCuaHelperHostForDispose(services, {
    stop: async () => {
      await defaultCuaProductHelperLifecycle.dispose();
    },
  });
  registerHostApiNetworkTransportForDispose(services, hostApiNetworkTransport);
  // disposer 注册完成后才排预热。若 createLocalServices 中途抛错，不能留下一个无人持有、却会在当前
  // 调用栈结束后才创建的高权限 Helper；若返回后立即 dispose，terminal fence 会先于 acquire 生效。
  // Helper 懒启动：不预热——Helper 由 SDK 首次 CUA 调用拉起（spawn env 注入
  // 稳定 socket），或用户显式授权流（restartHelper）拉起。启动即零 Helper 常驻。

  const pluginUserOptionsReader = getInProcessPluginUserOptionsReader(anetOneAgentService);
  if (pluginUserOptionsReader) pluginUserOptionsReaders.set(services, pluginUserOptionsReader);

  providerRuntimes.set(services, providerRuntime);
  providerProvisioningSources.set(services, providerProvisioningSource);
  providerProvisioningTriggerDisposers.set(services, providerProvisioningDisposers);
  // desktop-attached-remote 的组织态在远端 Host 库里，由远端自己的扫描器归档；本机不扫。
  if (!isDesktopAttachedRemote) {
    const stopSettingsRescan = settingService.onDidUpdate((event) => {
      if (shouldRescanTaskAutoArchive(event.keys)) {
        void taskAutoArchiveScheduler.scan().catch(() => {});
      }
    });
    taskAutoArchiveScheduler.start();
    taskAutoArchiveDisposers.set(services, () => {
      stopSettingsRescan();
      taskAutoArchiveScheduler.dispose();
    });
  }
  services
    .register(IProviderSettingsService, providerRuntime.providerSettings)
    .register(IModelSelectionService, providerRuntime.modelSelection);
  if (isDesktopAttachedRemote || options.providerProvisioningTargetEnabled === true) {
    services.register(
      IProviderProvisioningTargetService,
      createProviderProvisioningTarget({
        providerRuntime,
        personalRepository: providerConfigRuntime.personalRepository,
        credentialService,
        personalConfigFilePath: join(resolveAppConfigDir(), PERSONAL_PROVIDER_CONFIG_FILE_NAME),
        stateFilePath: join(resolveAppConfigDir(), "runtime", "provider", "provisioning.json"),
        listProvisioningCredentialKeys: () =>
          listProviderProvisioningCredentialKeys(getCredentialsFilePath()),
      }),
    );
  }
  const log = createServiceLogger("provider-runtime");
  void providerRuntime.start().then(
    () => {
      const snapshot = providerRuntime.registryService.getSnapshot()!;
      log.info("Provider Registry 已就绪", {
        configRevision: snapshot.sourceRevisions.config,
        providerCount: snapshot.registry.providers.length,
      });
    },
    (error: unknown) => {
      log.error("Provider 配置事实初始化失败", error);
    },
  );

  // 见 sharedSqliteRepos 声明处注释：登记全部 tasks-index sqlite 句柄，dispose 链统一关闭
  sharedSqliteRepos.set(services, [taskIndexRepo]);
  return services;
}

export function disposeServiceResources(services: ServiceCollection): void {
  (
    services.getOptional(IGenUiService) as (IGenUiService & { dispose?(): void }) | undefined
  )?.dispose?.();
  // Bugfix: host process 退出前以前没有统一遍历本地服务做资源回收，
  // terminal/task wrapper 这类会拉起子进程的服务只能等宿主进程自己结束，时序上可能留下短暂残留。
  // 这里集中调用各服务的本地 disposeAll 钩子，把“退出 app = 回收所有托管资源”落成机械动作。
  const disposableServices = [
    services.getOptional(ITerminalService),
    services.getOptional(IANetOneTaskService),
    services.getOptional(IANetOneAgentService),
    services.getOptional(IANetOneSessionService),
    services.getOptional(IBotsService),
    services.getOptional(IFileWatcherService),
    services.getOptional(ISubagentsService),
  ].filter((service) => service !== undefined);

  for (const service of disposableServices) {
    if (hasDisposeAll(service)) {
      service.disposeAll();
    }
  }

  // 同步 best-effort：终止托管的 Computer Use Helper（不 await，避免阻断同步 dispose 路径）。
  const managedCuaHelperHost = managedCuaHelperHosts.get(services);
  if (managedCuaHelperHost) {
    void managedCuaHelperHost.stop().catch(() => {});
  }
  // 关闭共享 tasks-index sqlite 句柄（Windows 上悬着句柄会让后续目录清理撞 EBUSY）
  for (const repo of sharedSqliteRepos.get(services) ?? []) repo.close();
  sharedSqliteRepos.delete(services);
  providerRuntimes.get(services)?.dispose();
  for (const dispose of providerProvisioningTriggerDisposers.get(services) ?? []) dispose();
  providerProvisioningTriggerDisposers.delete(services);
  providerProvisioningSources.delete(services);
  taskAutoArchiveDisposers.get(services)?.();
  taskAutoArchiveDisposers.delete(services);
  anetInboxLinks.get(services)?.dispose();
  anetInboxLinks.delete(services);
  managedHostApiNetworkTransports.get(services)?.dispose();
}

export async function disposeServiceResourcesAndWait(services: ServiceCollection): Promise<void> {
  (
    services.getOptional(IGenUiService) as (IGenUiService & { dispose?(): void }) | undefined
  )?.dispose?.();
  // app 关闭时 host 需要等 agent 进程树完成 graceful + force 清理。
  // 旧的同步 dispose 会在 host 退出时丢掉强杀 timer，导致 anet-one-cli/app-server 变成孤儿进程。
  // CLI 的 EOF 宽限不能被终端清理消耗；先关闭 Agent admission 并完成进程回收。
  const disposableServices = [
    services.getOptional(IANetOneAgentService),
    services.getOptional(ITerminalService),
    services.getOptional(IANetOneTaskService),
    services.getOptional(IANetOneSessionService),
    services.getOptional(IBotsService),
    services.getOptional(IFileWatcherService),
    services.getOptional(ISubagentsService),
  ].filter((service) => service !== undefined);

  for (const service of disposableServices) {
    if (hasDisposeAllAndWait(service)) {
      await service.disposeAllAndWait();
    } else if (hasDisposeAll(service)) {
      service.disposeAll();
    }
  }

  // 等待托管的 Computer Use Helper 终止（best-effort）：Helper 是长生命周期高权限进程，服务释放语义必须显式
  // 收口它，不能只靠 launcher-pid watchdog / 进程退出兜底。
  const managedCuaHelperHost = managedCuaHelperHosts.get(services);
  if (managedCuaHelperHost) {
    await managedCuaHelperHost.stop().catch(() => {});
  }
  // 关闭共享 tasks-index sqlite 句柄（同 disposeServiceResources，异步收口路径也要释放）
  for (const repo of sharedSqliteRepos.get(services) ?? []) repo.close();
  sharedSqliteRepos.delete(services);
  providerRuntimes.get(services)?.dispose();
  for (const dispose of providerProvisioningTriggerDisposers.get(services) ?? []) dispose();
  providerProvisioningTriggerDisposers.delete(services);
  providerProvisioningSources.delete(services);
  taskAutoArchiveDisposers.get(services)?.();
  taskAutoArchiveDisposers.delete(services);
  anetInboxLinks.get(services)?.dispose();
  anetInboxLinks.delete(services);
  await managedHostApiNetworkTransports
    .get(services)
    ?.disposeAndWait()
    .catch(() => {});
}

/** 所有应用入口在开放 RPC / 调度器前等待；失败不启动业务写者。 */
export async function migrateApplicationStorage(
  settings?: Pick<AppSettings, "lastWorkspaceSession" | "recentProjects">,
  hostId?: string,
): Promise<{ backupSkipped: boolean }> {
  const automations = new AutomationRepo();
  const tasks = new TaskIndexRepo(settings, hostId);
  try {
    await automations.ensureReady();
    await tasks.ensureReady();
    return {
      backupSkipped: tasks.migrationBackupSkipped || automations.migrationBackupSkipped,
    };
  } finally {
    tasks.close();
    automations.close();
  }
}

export {
  bindRemoteProjectIdentities,
  createRemoteIdentityRegistrationCache,
} from "#src/project/index.js";

export { startupStorage } from "#src/startup-storage/index.js";

/** 独立 Server 共用迁移屏障与身份装配；入口不得以 local owner 开放远端项目 RPC。 */
export async function createServerHostServices(options: {
  topicResourceRelayChannel?: NonNullable<
    Parameters<typeof createLocalServices>[0]
  >["topicResourceRelayChannel"];
  sourceServerId: string;
  anetOneBuiltinProviderConfigFilePath: string;
  providerProvisioningTargetEnabled?: boolean;
  credentialCipherProvider?: CredentialCipher;
  /** 正在进行的受管 worktree 操作（docs/git/worktree.md §6.4）：Core 列入运行中任务清单。 */
  worktreeActivityReporter?: NonNullable<
    Parameters<typeof createLocalServices>[0]
  >["worktreeActivityReporter"];
}) {
  // 无桌面环境不能等到首次登录或 Provisioning 才发现系统库缺失。
  const credentialCipherProvider =
    options.credentialCipherProvider ??
    (await createServerCredentialCipher({ filePath: getCredentialsFilePath() }));
  const projectStorageHostId = remoteHostIdFromWorkspaceIdentity(
    buildServerRemoteWorkspaceIdentity({ serverId: options.sourceServerId, workspacePath: "/" }),
  );
  if (!projectStorageHostId) throw new Error("Invalid Source Server storage identity");
  await migrateApplicationStorage(await createSettingService().get(), projectStorageHostId);
  const workspaceAliasRepo = new SourceServerWorkspaceAliasRepo();
  const workspaceIdentityMapper = new SourceServerWorkspaceIdentityMapper();
  const sourceServerWorkspaceService = createSourceServerWorkspaceService(workspaceAliasRepo, {
    defaultWorkspaceIdentity: (workspacePath) =>
      buildServerRemoteWorkspaceIdentity({ serverId: options.sourceServerId, workspacePath }),
    onResolved: ({ workspacePath, canonicalWorkspaceKey }) => {
      workspaceIdentityMapper.register({
        stableIdentity: buildServerRemoteWorkspaceIdentity({
          serverId: options.sourceServerId,
          workspacePath,
        }),
        canonicalIdentity: canonicalWorkspaceKey,
      });
    },
  });
  const migrationFailedPathCount = await workspaceAliasRepo.getFailedPathCount();
  const services = createLocalServices({
    credentialCipherProvider,
    anetOneBuiltinProviderConfigFilePath: options.anetOneBuiltinProviderConfigFilePath,
    providerProvisioningTargetEnabled: options.providerProvisioningTargetEnabled,
    serviceAuthorityMode: "standalone-server",
    topicResourceRelayChannel: options.topicResourceRelayChannel,
    projectStorageHostId,
    sourceServerWorkspaceService,
    ...(options.worktreeActivityReporter
      ? { worktreeActivityReporter: options.worktreeActivityReporter }
      : {}),
  });
  return { services, workspaceIdentityMapper, migrationFailedPathCount };
}

export { scopeConversationShareServiceForAttachment } from "./conversation-share/conversationShareConnectionScope.js";
export { localRuntimeNetworkCapture } from "./anet-one-agent/localRuntimeNetworkCapture.js";
