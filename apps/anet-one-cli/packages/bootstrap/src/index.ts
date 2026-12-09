// Bootstrap public API surface.

export * from "./app/create-app.js";
export type {
  ListANetOneSessionsOptions,
  PromptInput,
  ResolveLatestSessionOptions,
  ResumeOptions,
  RunANetOneProtocolAgentOptions,
  SendInputOptions,
  SendInputResult,
  SetLocaleResult,
  SteerTurnOptions,
  SubmitPromptOptions,
  UserPromptInput,
  ANetOneApp,
  ANetOneAppOptions,
  ANetOneModelOption,
} from "./app/types.js";
export * from "./auth-login.js";
export {
  inspectANetOneCustomCommand,
  listANetOneCustomCommands,
  loadANetOneCustomCommand,
} from "./custom-commands.js";
export type {
  InspectANetOneCustomCommandOptions,
  ListANetOneCustomCommandsOptions,
  ANetOneCustomCommandInspection,
} from "./custom-commands.js";
export { createModelAdapter } from "./model-factory.js";
export type { CreateModelAdapterOptions } from "./model-factory.js";
export {
  createDefaultProviderEndpointRoutingPort,
  resolveProcessProviderEndpointRoutingPort,
} from "./provider-endpoint-routing.js";
export type {
  CreateDefaultProviderEndpointRoutingPortOptions,
  ResolveProcessProviderEndpointRoutingPortOptions,
} from "./provider-endpoint-routing.js";
export { startProcessProviderRegistryRuntime } from "./app/process-provider-registry-runtime.js";
export type { ProcessProviderRegistryRuntimeOptions } from "./app/process-provider-registry-runtime.js";
export {
  addANetOnePluginMarketplace,
  getANetOnePluginsOverview,
  installANetOneMarketplacePlugin,
  listANetOnePlugins,
  removeANetOnePluginMarketplace,
  resolveANetOnePlugins,
  setANetOnePluginEnabled,
  uninstallANetOneMarketplacePlugin,
  updateANetOneMarketplacePlugin,
  updateANetOnePluginMarketplace,
  validateANetOnePluginPath,
} from "./plugins.js";
export type {
  AddANetOneMarketplaceOptions,
  InstallANetOneMarketplacePluginOptions,
  ListANetOnePluginsOptions,
  RemoveANetOneMarketplaceOptions,
  ResolveANetOnePluginsOptions,
  SetANetOnePluginEnabledOptions,
  SetANetOnePluginEnabledResult,
  UninstallANetOneMarketplacePluginOptions,
  UpdateANetOneMarketplaceOptions,
  UpdateANetOneMarketplacePluginOptions,
  ValidateANetOnePluginPathOptions,
  ANetOneAvailablePluginData,
  ANetOneInstalledPluginData,
  ANetOneMarketplaceSummaryData,
  ANetOneMarketplaceUpdateData,
  ANetOnePluginInstallData,
  ANetOnePluginUpdateData,
  ANetOnePluginsOverviewData,
} from "./plugins.js";
export { runANetOneProtocolAgent } from "./anet-one-protocol-entrypoint.js";
// Exposed for the CLI's --output-format stream-json: it needs the same event
// shape the protocol server emits, rather than inventing a second one.
export { mapSessionEvent } from "./anet-one-protocol/session-mapper.js";
export { prepareANetOneTelemetryEnv, shutdownANetOneTelemetry } from "./telemetry-bootstrap.js";
export type { SessionTranscriptMessage, SessionTranscriptPart } from "./session-transcript.js";
export { listANetOneSessions, resolveLatestSession } from "./sessions.js";
export { inspectANetOneSkill, listANetOneSkills } from "./skills.js";
export type {
  InspectANetOneSkillOptions,
  ListANetOneSkillsOptions,
  ANetOneSkillInspection,
} from "./skills.js";
// Exposed for the CLI's headless slash routing: it must decide "is this a real
// custom command?" with the *same* reserved-name gate the app facade's
// customCommandPromptResolver applies, or the two disagree and a reserved name
// reaches the model as literal prompt text. See prompt-command.ts.
export { isReservedANetOneSlashCommandName } from "./slash-command-surface.js";
export {
  grantWorkspaceHookTrust,
  inspectWorkspaceHookTrust,
  revokeWorkspaceHookTrustCli,
} from "./workspace-hook-trust-cli.js";
export type {
  WorkspaceHookTrustCliItem,
  WorkspaceHookTrustCliStatus,
  WorkspaceHookTrustCliTarget,
} from "./workspace-hook-trust-cli.js";

export {
  createOfficialPluginPreparation,
  type OfficialPluginPreparation,
} from "./app/bundled-plugins.js";
// 嵌入式调用复用产品请求装配，避免来源头与网络配置漂移。
export { createRuntimeAiSdkModelExecutionConfig } from "./model-config.js";
