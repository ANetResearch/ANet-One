import type { TuiReadClipboardImage, TuiWriteClipboardText } from "@anet-one/tui";
import type { UiLocale } from "@anet-one/i18n";
import type { Logger } from "@anet-one/contracts";
import type {
  createManagedCdpBrowserRuntime,
  ManagedCdpBrowserRuntimeOptions,
} from "@anet-one/adapters/browser";
import type {
  createDefaultProviderEndpointRoutingPort,
  createModelAdapter,
  createANetOneApp,
  CreateDefaultProviderEndpointRoutingPortOptions,
  CreateModelAdapterOptions,
  configureCodingPlanApiKey,
  ConfigureCodingPlanApiKeyOptions,
  inspectANetOneSkill,
  inspectWorkspaceHookTrust,
  grantWorkspaceHookTrust,
  revokeWorkspaceHookTrustCli,
  inspectANetOneCustomCommand,
  InspectANetOneCustomCommandOptions,
  InspectANetOneSkillOptions,
  loginANetOneCli,
  loginBigmodelCodingPlan,
  LoginBigmodelCodingPlanOptions,
  LoginANetOneCliOptions,
  listANetOneCustomCommands,
  ListANetOneCustomCommandsOptions,
  loadANetOneCustomCommand,
  listANetOneSessions,
  listANetOneSkills,
  ListANetOneSessionsOptions,
  ListANetOneSkillsOptions,
  logoutANetOneCli,
  LogoutANetOneCliOptions,
  resolveLatestSession,
  ResolveLatestSessionOptions,
  RunANetOneProtocolAgentOptions,
  prepareANetOneTelemetryEnv,
  startProcessProviderRegistryRuntime,
  shutdownANetOneTelemetry,
  ANetOneAppOptions,
} from "@anet-one/bootstrap";
import type { CliEnv, DotenvLoadResult, LoadCliDotenvOptions } from "./env.js";
import type { PluginsCommandOverrides } from "./plugins-command.js";
import type { CliShutdownProcess } from "./shutdown.js";
import type { resolveWorkspaceGitBranch } from "./tui-workspace-git.js";

export type BootstrapModule = typeof import("@anet-one/bootstrap");

export interface RunDependencies extends PluginsCommandOverrides {
  migrateStorage?: () => Promise<import("@anet-one/shared/sqlite-migrations").MigrationResult>;
  protocolLifecycle?: RunANetOneProtocolAgentOptions["lifecycle"];
  protocolInput?: NodeJS.ReadableStream;
  createManagedCdpBrowserRuntime?: (
    options?: ManagedCdpBrowserRuntimeOptions,
  ) => ReturnType<typeof createManagedCdpBrowserRuntime>;
  createModelAdapter?: (
    options?: CreateModelAdapterOptions,
  ) => ReturnType<typeof createModelAdapter>;
  createProviderEndpointRoutingPort?: (
    options: CreateDefaultProviderEndpointRoutingPortOptions,
  ) => ReturnType<typeof createDefaultProviderEndpointRoutingPort>;
  createANetOneApp?: (
    options?: ANetOneAppOptions,
  ) => Awaited<ReturnType<typeof createANetOneApp>> | ReturnType<typeof createANetOneApp>;
  /**
   * Session-event shaper for --output-format stream-json. Defaults to the
   * bootstrap module's, which is also what the protocol server uses; injectable
   * so a caller that supplies its own `createANetOneApp` (tests, embedders) can
   * still stream, since the bootstrap module is not loaded on that path.
   */
  mapSessionEvent?: BootstrapModule["mapSessionEvent"];
  cwd?: () => string;
  env?: CliEnv;
  inspectSkill?: (options: InspectANetOneSkillOptions) => ReturnType<typeof inspectANetOneSkill>;
  inspectWorkspaceHookTrust?: typeof inspectWorkspaceHookTrust;
  grantWorkspaceHookTrust?: typeof grantWorkspaceHookTrust;
  revokeWorkspaceHookTrustCli?: typeof revokeWorkspaceHookTrustCli;
  inspectCustomCommand?: (
    options: InspectANetOneCustomCommandOptions,
  ) => ReturnType<typeof inspectANetOneCustomCommand>;
  loginANetOneCli?: (options?: LoginANetOneCliOptions) => ReturnType<typeof loginANetOneCli>;
  loginBigmodelCodingPlan?: (
    options?: LoginBigmodelCodingPlanOptions,
  ) => ReturnType<typeof loginBigmodelCodingPlan>;
  configureCodingPlanApiKey?: (
    options: ConfigureCodingPlanApiKeyOptions,
  ) => ReturnType<typeof configureCodingPlanApiKey>;
  loadDotenv?: (options?: LoadCliDotenvOptions) => DotenvLoadResult;
  prepareANetOneTelemetryEnv?: typeof prepareANetOneTelemetryEnv;
  projectConfigPath?: string;
  listSessions?: (options: ListANetOneSessionsOptions) => ReturnType<typeof listANetOneSessions>;
  listCustomCommands?: (
    options: ListANetOneCustomCommandsOptions,
  ) => ReturnType<typeof listANetOneCustomCommands>;
  loadCustomCommand?: (
    options: InspectANetOneCustomCommandOptions,
  ) => ReturnType<typeof loadANetOneCustomCommand>;
  // headless slash 路由要和 app facade 的保留名 gate 用同一个判据；默认取 bootstrap 的，
  // 注入点只为让单测不必拉起整个 bootstrap 模块。见 prompt-command.ts。
  isReservedSlashCommandName?: BootstrapModule["isReservedANetOneSlashCommandName"];
  listSkills?: (options: ListANetOneSkillsOptions) => ReturnType<typeof listANetOneSkills>;
  logger?: Logger;
  readClipboardImage?: TuiReadClipboardImage;
  writeClipboardText?: TuiWriteClipboardText;
  resolveLatestSession?: (
    options: ResolveLatestSessionOptions,
  ) => ReturnType<typeof resolveLatestSession>;
  resolveWorkspaceGitBranch?: typeof resolveWorkspaceGitBranch;
  logoutANetOneCli?: (options?: LogoutANetOneCliOptions) => ReturnType<typeof logoutANetOneCli>;
  runANetOneProtocolAgent?: (options?: RunANetOneProtocolAgentOptions) => Promise<void>;
  runTui?: typeof import("@anet-one/tui").runTui;
  skipUserConfig?: boolean;
  userConfigPath?: string;
  exitProcess?: (code: number) => void;
  shutdownCleanupTimeoutMs?: number;
  shutdownProcess?: CliShutdownProcess;
  startProcessProviderRegistryRuntime?: typeof startProcessProviderRegistryRuntime;
  shutdownANetOneTelemetry?: typeof shutdownANetOneTelemetry;
}

export type CliPermissionMode = "build" | "plan" | "edit" | "yolo" | "guarded";
export type CliRuntimeMode = CliPermissionMode | "auto";

export interface CliModeState {
  current?: CliRuntimeMode;
  override?: CliPermissionMode;
}

export interface CliTargetRequest {
  objective: string;
  replaceExisting: boolean;
}

export type ModeCapableApp = Awaited<ReturnType<typeof createANetOneApp>> & {
  getMode?: () => CliRuntimeMode;
  setLocale?: (locale: UiLocale) => Promise<{ locale: "en-US" | "zh-CN" }>;
  setMode?: (mode: CliRuntimeMode) => Promise<{ mode: CliRuntimeMode }>;
};

export interface CliResumeRequest {
  continueSession: boolean;
  resumeSessionId?: string;
}
