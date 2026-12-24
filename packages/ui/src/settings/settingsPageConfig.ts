import {
  Archive,
  FileCode2,
  Share2,
  Folders,
  FolderGit2,
  Monitor,
  Moon,
  Settings,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Package,
  Bot,
  Palette,
  Sun,
  BarChart3,
  Terminal,
  Anchor,
  Bell,
  Boxes,
  MessagesSquare,
  Route,
  Server,
  Stethoscope,
  ToggleRight,
  Wrench,
  Brain,
  Blocks,
  Globe2,
  Cable,
  WandSparkles,
  HardDrive,
  Keyboard,
  FileSearch,
  RefreshCw,
  User,
} from "lucide-react";
import type { AdvancedFeatureName, AdvancedFeatures } from "@anet-one/shared";
import { isSettingsSectionEnabled, type SettingsSectionId } from "@/lib/settingsNavigation.js";
import type { Theme } from "@/useTheme.js";

export const THEME_MODES: Array<{
  mode: Theme;
  icon: typeof Sun;
}> = [
  { mode: "system", icon: Monitor },
  { mode: "anet-dark", icon: Moon },
  { mode: "anet-light", icon: Sun },
];

/** Groups of the Settings navigation (ia-spec 2.9.2). */
export type SettingsSectionGroupId =
  | "general"
  | "agents"
  | "anet"
  | "data"
  | "advanced"
  | "developer";

interface SettingsSectionDefinition {
  id: SettingsSectionId;
  icon: typeof Settings;
  titleId: string;
  contentTitleId?: string;
  titleBadgeId?: string;
  groupId: SettingsSectionGroupId;
}

const BASE_SETTINGS_SECTION_GROUPS: Array<{
  id: SettingsSectionGroupId;
  titleId: string;
}> = [
  { id: "general", titleId: "settingsNav.group.general" },
  { id: "agents", titleId: "settingsNav.group.agents" },
  { id: "anet", titleId: "settingsNav.group.anet" },
  { id: "data", titleId: "settingsNav.group.data" },
  { id: "advanced", titleId: "settingsNav.group.advanced" },
  // Developer tools on the desktop; Prompts only while developer mode is on (docs/anet/developer-mode.rst).
  { id: "developer", titleId: "settingsNav.group.developer" },
];

/** Every page of Settings in navigation order (ia-spec 2.9.1 and 2.9.2). */
const BASE_SETTINGS_SECTIONS: SettingsSectionDefinition[] = [
  { id: "general", icon: Settings2, titleId: "settings.systemTitle", groupId: "general" },
  { id: "appearance", icon: Palette, titleId: "settings.appearanceTitle", groupId: "general" },
  { id: "notifications", icon: Bell, titleId: "settingsNav.notifications", groupId: "general" },
  // Security and control (docs/anet/control.rst): one switch per protection and the Full control switch.
  {
    id: "securityControl",
    icon: ShieldCheck,
    titleId: "settings.securityControl.title",
    groupId: "general",
  },
  { id: "shortcuts", icon: Keyboard, titleId: "settings.shortcuts.title", groupId: "general" },
  { id: "modelProvider", icon: Package, titleId: "settings.modelProviderTitle", groupId: "agents" },
  // Personalization edits ~/.anet-one/AGENTS.md and applies to every task.
  {
    id: "personalization",
    icon: User,
    titleId: "settings.personalization.title",
    groupId: "agents",
  },
  {
    id: "agentBehavior",
    icon: SlidersHorizontal,
    titleId: "settings.agentBehavior.title",
    groupId: "agents",
  },
  { id: "memory", icon: Brain, titleId: "settings.memory", groupId: "agents" },
  { id: "skill", icon: WandSparkles, titleId: "settings.skills.title", groupId: "agents" },
  { id: "plugin", icon: Blocks, titleId: "settings.plugins.title", groupId: "agents" },
  { id: "anetSharing", icon: Share2, titleId: "settingsNav.anetSharing", groupId: "anet" },
  { id: "anetDelivery", icon: Route, titleId: "settingsNav.anetDelivery", groupId: "anet" },
  { id: "anetServices", icon: Server, titleId: "settingsNav.anetServices", groupId: "anet" },
  { id: "anetComponents", icon: Boxes, titleId: "settingsNav.anetComponents", groupId: "anet" },
  {
    id: "anetDiagnostics",
    icon: Stethoscope,
    titleId: "settingsNav.anetDiagnostics",
    groupId: "anet",
  },
  { id: "usage", icon: BarChart3, titleId: "settings.usageTitle", groupId: "data" },
  { id: "projects", icon: Folders, titleId: "projectManagement.nav", groupId: "data" },
  { id: "archives", icon: Archive, titleId: "archives.nav", groupId: "data" },
  // Shares: desktop only, and only when the distribution configures a share service.
  { id: "shares", icon: Share2, titleId: "conversationShare.manage.nav", groupId: "data" },
  {
    id: "advancedFeatures",
    icon: ToggleRight,
    titleId: "settingsNav.advancedFeatures",
    groupId: "advanced",
  },
  // Pages revealed by the switches of Advanced features (ADVANCED_PAGE_SWITCHES).
  {
    id: "worktrees",
    icon: FolderGit2,
    titleId: "git.managedWorktree.manage.nav",
    groupId: "advanced",
  },
  {
    id: "workspaceFileSearch",
    icon: FileSearch,
    titleId: "settings.workspaceFileSearch.title",
    groupId: "advanced",
  },
  { id: "subagents", icon: Bot, titleId: "settings.subagents.title", groupId: "advanced" },
  { id: "mcp", icon: Cable, titleId: "settings.mcpTitle", groupId: "advanced" },
  { id: "hooks", icon: Anchor, titleId: "settings.hooks.title", groupId: "advanced" },
  { id: "commands", icon: Terminal, titleId: "settings.commands.title", groupId: "advanced" },
  {
    id: "remoteDevices",
    icon: HardDrive,
    titleId: "settings.remoteDevicesTitle",
    contentTitleId: "settings.remoteDevicesTitle",
    groupId: "advanced",
  },
  {
    id: "dataSync",
    icon: RefreshCw,
    titleId: "remoteSync.title",
    contentTitleId: "remoteSync.title",
    groupId: "advanced",
  },
  { id: "browser", icon: Globe2, titleId: "settings.browser.title", groupId: "advanced" },
  { id: "computerUse", icon: Monitor, titleId: "settings.computerUse.title", groupId: "advanced" },
  {
    id: "anetMessages",
    icon: MessagesSquare,
    titleId: "settingsNav.anetMessages",
    groupId: "advanced",
  },
  // Developer tools: the developer-mode switch, formerly inside Security and control.
  {
    id: "developerTools",
    icon: Wrench,
    titleId: "settingsNav.developerTools",
    groupId: "developer",
  },
  // Settings > Developer > Prompts: desktop only, while developer mode is on; below Developer tools.
  {
    id: "developerPrompts",
    icon: FileCode2,
    titleId: "settings.developer.prompts.title",
    groupId: "developer",
  },
  // The Migration page stays hidden; only its implementation is kept.
  // {
  //   id: "migration",
  //   icon: ArrowLeftRight,
  //   titleId: "settings.migration.title",
  // },
];

/**
 * The switch of Settings > Advanced features that reveals each page (ia-spec 2.9.2). A page hidden
 * by its switch keeps its configuration in effect; its intents and search hits open Advanced
 * features with that switch outlined.
 */
export const ADVANCED_PAGE_SWITCHES: Readonly<
  Partial<Record<SettingsSectionId, AdvancedFeatureName>>
> = Object.freeze({
  worktrees: "codingTools",
  workspaceFileSearch: "codingTools",
  subagents: "agentDetails",
  mcp: "connections",
  hooks: "connections",
  commands: "connections",
  remoteDevices: "connections",
  dataSync: "connections",
  browser: "connections",
  computerUse: "connections",
  anetMessages: "connections",
});

/** Message ids of the switch names, for "Turn on {switch} to show {page}." */
export const ADVANCED_FEATURE_TITLE_IDS: Readonly<Record<AdvancedFeatureName, string>> =
  Object.freeze({
    codingTools: "advanced.codingTools",
    agentDetails: "advanced.agentDetails",
    automationDetails: "advanced.automationDetails",
    connections: "advanced.connections",
  });

/** The switch that reveals a page, or null when no switch hides it. */
export function advancedSwitchOfSection(section: SettingsSectionId): AdvancedFeatureName | null {
  return ADVANCED_PAGE_SWITCHES[section] ?? null;
}

// The default configuration is the web view without desktop capabilities; the desktop adds its
// pages through createSettingsPageConfig.
export const SETTINGS_SECTIONS = BASE_SETTINGS_SECTIONS.filter(
  (section) =>
    section.id !== "computerUse" &&
    section.id !== "developerPrompts" &&
    section.id !== "anetSharing" &&
    section.id !== "anetDelivery" &&
    section.id !== "anetServices" &&
    section.id !== "anetComponents" &&
    section.id !== "anetDiagnostics" &&
    section.id !== "anetMessages" &&
    isSettingsSectionEnabled(section.id),
);

/** What this computer offers for the ANet group (ia-spec 2.9.2, column "Shown when"). */
export interface SettingsANetAvailability {
  /** An ANet Inbox service exists on this computer's Host. */
  readonly inbox?: boolean;
  /** ANet services (the local core service) exist. */
  readonly services?: boolean;
  /**
   * The local core is not reported as unsupported on this system (models, data and diagnostics);
   * true while support is still being read.
   */
  readonly servicesSupported?: boolean;
  /** The components service exists (macOS and Linux desktop). */
  readonly components?: boolean;
}

export interface SettingsPageConfigOptions {
  isDesktop?: boolean;
  isMacDesktop?: boolean;
  isWindowsDesktop?: boolean;
  /** Whether this distribution configures a share service; without one, Shares is not listed. */
  conversationShareAvailable?: boolean;
  /** Developer mode (docs/anet/developer-mode.rst): Developer > Prompts on the desktop only. */
  developerMode?: boolean;
  /**
   * Whether the desktop offers the prompt override operations that Developer tools needs; omitted
   * (older callers and tests), the page is listed on every desktop as before.
   */
  developerToolsAvailable?: boolean;
  /**
   * The switches of Settings > Advanced features in effect. Omitted (older callers and tests):
   * every switch reads as on, which lists every page as before the change.
   */
  advancedFeatures?: AdvancedFeatures;
  anet?: SettingsANetAvailability;
}

/** A page that its platform and services allow but whose switch of Advanced features is off. */
export interface SettingsHiddenSection {
  readonly id: SettingsSectionId;
  readonly titleId: string;
  readonly switchName: AdvancedFeatureName;
  readonly switchTitleId: string;
}

const ALL_ADVANCED_FEATURES_ON: AdvancedFeatures = Object.freeze({
  codingTools: true,
  agentDetails: true,
  automationDetails: true,
  connections: true,
});

export function createSettingsPageConfig({
  isDesktop = false,
  isMacDesktop = false,
  isWindowsDesktop = false,
  conversationShareAvailable = false,
  developerMode = false,
  developerToolsAvailable = true,
  advancedFeatures = ALL_ADVANCED_FEATURES_ON,
  anet = {},
}: SettingsPageConfigOptions = {}) {
  const desktop = isDesktop || isMacDesktop || isWindowsDesktop;
  const platformAllows = (id: SettingsSectionId): boolean => {
    switch (id) {
      case "computerUse":
        return desktop;
      case "developerPrompts":
        return isDesktop && developerMode;
      case "developerTools":
        // Developer mode exists in the desktop application only (docs/anet/developer-mode.rst):
        // its switch needs the desktop's prompt override operations.
        return isDesktop && developerToolsAvailable;
      case "shares":
        return conversationShareAvailable;
      case "anetSharing":
      case "anetDelivery":
        return anet.inbox === true;
      case "anetServices":
        return anet.services === true;
      case "anetDiagnostics":
        return anet.services === true && anet.servicesSupported === true;
      case "anetComponents":
        return anet.components === true && !isWindowsDesktop;
      case "anetMessages":
        return anet.inbox === true;
      default:
        return true;
    }
  };
  const allowed = BASE_SETTINGS_SECTIONS.filter(
    (section) => platformAllows(section.id) && isSettingsSectionEnabled(section.id),
  );
  const settingsSections = allowed.filter((section) => {
    const switchName = advancedSwitchOfSection(section.id);
    return switchName === null || advancedFeatures[switchName];
  });
  const hiddenSections: SettingsHiddenSection[] = allowed.flatMap((section) => {
    const switchName = advancedSwitchOfSection(section.id);
    return switchName !== null && !advancedFeatures[switchName]
      ? [
          {
            id: section.id,
            titleId: section.contentTitleId ?? section.titleId,
            switchName,
            switchTitleId: ADVANCED_FEATURE_TITLE_IDS[switchName],
          },
        ]
      : [];
  });
  const settingsSectionGroups = BASE_SETTINGS_SECTION_GROUPS.map((group) => ({
    ...group,
    sections: settingsSections.filter((section) => section.groupId === group.id),
  })).filter((group) => group.sections.length > 0);

  return { settingsSectionGroups, settingsSections, hiddenSections };
}

/** Where a Settings intent leads (ia-spec 2.9.2 and 5.1). */
export type SettingsDestination =
  | { readonly kind: "page"; readonly section: SettingsSectionId }
  /** The page is hidden by its switch: open Advanced features with the switch outlined. */
  | {
      readonly kind: "reveal";
      readonly section: "advancedFeatures";
      readonly hidden: SettingsHiddenSection;
    }
  /** Automations left the Settings list: the intent opens the Automations view. */
  | { readonly kind: "view"; readonly view: "automations" };

export function resolveSettingsDestination(
  requested: SettingsSectionId,
  config: Pick<ReturnType<typeof createSettingsPageConfig>, "settingsSections" | "hiddenSections">,
  fallbackSection: SettingsSectionId = "general",
): SettingsDestination {
  if (requested === "automations") return { kind: "view", view: "automations" };
  const section = requested === "plugins" ? "plugin" : requested;
  if (config.settingsSections.some((candidate) => candidate.id === section)) {
    return { kind: "page", section };
  }
  const hidden = config.hiddenSections.find((candidate) => candidate.id === section);
  if (hidden) return { kind: "reveal", section: "advancedFeatures", hidden };
  return {
    kind: "page",
    section: resolveSettingsSectionForPlatform(fallbackSection, config.settingsSections),
  };
}

export function resolveSettingsSectionForPlatform(
  section: SettingsSectionId,
  visibleSections: ReadonlyArray<Pick<SettingsSectionDefinition, "id">>,
  fallbackSection: SettingsSectionId = "general",
): SettingsSectionId {
  if (visibleSections.some((candidate) => candidate.id === section)) return section;
  if (visibleSections.some((candidate) => candidate.id === fallbackSection)) {
    return fallbackSection;
  }
  return visibleSections[0]?.id ?? "general";
}

export const SETTINGS_SECTION_GROUPS = BASE_SETTINGS_SECTION_GROUPS.map((group) => ({
  ...group,
  sections: SETTINGS_SECTIONS.filter((section) => section.groupId === group.id),
})).filter((group) => group.sections.length > 0);

export type { SettingsSectionId };

/** 依赖本机 Source Server 管理与设备连接的设置页，Web 与手机远控不显示。 */
const DESKTOP_ONLY_SETTINGS_SECTIONS = new Set<SettingsSectionId>([
  "remoteDevices",
  "dataSync",
  "shares",
  "worktrees",
  // 手机远程控制与 Web 不提供 Developer mode 与提示词编辑（docs/anet/developer-mode.rst）。
  "developerPrompts",
  "developerTools",
  // Keyboard shortcuts are a desktop page (ia-spec 2.9.2).
  "shortcuts",
  // The components of this computer are installed only from its own window.
  "anetComponents",
]);

export function isSettingsSectionAvailable(
  section: SettingsSectionId,
  isDesktop: boolean,
): boolean {
  return isDesktop || !DESKTOP_ONLY_SETTINGS_SECTIONS.has(section);
}
