/**
 * advanced-features 模块合同：设置「高级功能」的四个开关（`@anet-one/shared` 的 advancedFeatures.ts）、
 * 读取它们的 hook 与一次性迁移的输入。开关只决定界面上显示什么；被隐藏的页面的设置继续生效。
 */
export type { AdvancedFeatureName, AdvancedFeatures } from "@anet-one/shared";

/** First-run choice of a new installation: Everyday (preselected) or Coding. */
export type FirstRunChoice = "everyday" | "coding";

/** What is configured on this computer (rule C: Connections is on when any of these is). */
export interface ConnectionsConfiguration {
  readonly mcpServer: boolean;
  readonly hook: boolean;
  readonly command: boolean;
  readonly remoteHost: boolean;
  readonly dataSync: boolean;
  readonly browserControl: boolean;
  readonly computerControl: boolean;
}

/** Facts of rule A: Automation details is on when either holds. */
export interface AutomationConfiguration {
  /** Dynamic workflows is not Off (the effective mode, after the build's default). */
  readonly dynamicWorkflowsOn: boolean;
  /** An automation exists whose schedule an agent created or that uses a custom cron expression. */
  readonly agentOrCronSchedule: boolean;
}

/** Input of the one-time migration (pure; the caller reads every fact). */
export interface AdvancedFeaturesMigrationInput {
  /** `advancedFeatures` of setting.json as stored; undefined when absent. */
  readonly stored: unknown;
  /** The value of the old browser-storage key `anet-one-interface-mode`; null when absent. */
  readonly interfaceMode: string | null;
  /** Onboarding has been completed on this computer. */
  readonly onboardingCompleted: boolean;
  /** The first-run choice of a new installation, when it has been made; null otherwise. */
  readonly firstRunChoice: FirstRunChoice | null;
  readonly connections: ConnectionsConfiguration;
  readonly automation: AutomationConfiguration;
}

/**
 * The sidebar's grouping after the information-architecture change: by state (default), by project,
 * or by task group (offered only while a task group exists).
 */
export type SidebarViewPreference = "state" | "projects" | "grouped";
