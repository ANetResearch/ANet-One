import type { SettingsSectionId } from "@/lib/settingsNavigation.js";

export interface SettingsSearchAvailability {
  desktop: boolean;
  macDesktop: boolean;
  windowsHost: boolean;
  tray: boolean;
  notWindows: boolean;
  workflow: boolean;
  computerUse: boolean;
  /** An ANet Inbox exists on this computer (Notifications > Requests and failures of other computers). */
  anetInbox: boolean;
  /** Settings > Advanced features > Automation details is on (Dynamic workflows). */
  automationDetails: boolean;
}

// 翻译 key 同时作为稳定定位 id；索引只描述入口，不持有任何配置值。
export const SETTINGS_SEARCH_ITEMS = [
  {
    id: "settings.securityControl.fullControl.title",
    section: "securityControl",
    description: "settings.securityControl.fullControl.description",
    visibility: "all",
  },
  {
    id: "settings.securityControl.permissionPrompts.title",
    section: "securityControl",
    description: "settings.securityControl.permissionPrompts.description",
    visibility: "all",
  },
  {
    id: "settings.securityControl.riskConfirmation.title",
    section: "securityControl",
    description: "settings.securityControl.riskConfirmation.description",
    visibility: "all",
  },
  {
    id: "settings.securityControl.configurationProtection.title",
    section: "securityControl",
    description: "settings.securityControl.configurationProtection.description",
    visibility: "all",
  },
  {
    id: "settings.securityControl.remoteHighRiskApproval.title",
    section: "securityControl",
    description: "settings.securityControl.remoteHighRiskApproval.description",
    visibility: "all",
  },
  {
    id: "settings.securityControl.privateNetworkGuard.title",
    section: "securityControl",
    description: "settings.securityControl.privateNetworkGuard.description",
    visibility: "all",
  },
  {
    id: "settings.securityControl.promptInjectionFraming.title",
    section: "securityControl",
    description: "settings.securityControl.promptInjectionFraming.description",
    visibility: "all",
  },
  {
    id: "settings.securityControl.contentIsolation.title",
    section: "securityControl",
    description: "settings.securityControl.contentIsolation.description",
    visibility: "all",
  },
  {
    id: "settings.securityControl.secretRedaction.title",
    section: "securityControl",
    description: "settings.securityControl.secretRedaction.description",
    visibility: "all",
  },
  {
    id: "settings.securityControl.shareConfirmation.title",
    section: "securityControl",
    description: "settings.securityControl.shareConfirmation.description",
    visibility: "all",
  },
  {
    id: "settings.securityControl.updateVerification.title",
    section: "securityControl",
    description: "settings.securityControl.updateVerification.description",
    visibility: "all",
  },
  {
    id: "settings.securityControl.repetitionGuard.title",
    section: "securityControl",
    description: "settings.securityControl.repetitionGuard.description",
    visibility: "all",
  },
  {
    id: "settings.securityControl.executableOpenConfirmation.title",
    section: "securityControl",
    description: "settings.securityControl.executableOpenConfirmation.description",
    visibility: "all",
  },
  {
    id: "settings.securityControl.records.logFiles.title",
    section: "securityControl",
    description: "settings.securityControl.records.logFiles.description",
    visibility: "all",
  },
  {
    id: "settings.securityControl.records.usageRecords.title",
    section: "securityControl",
    description: "settings.securityControl.records.usageRecords.description",
    visibility: "all",
  },
  {
    id: "settings.securityControl.records.modelIo.title",
    section: "securityControl",
    description: "settings.securityControl.records.modelIo.description",
    visibility: "all",
  },
  {
    id: "settings.securityControl.records.debugSnapshots.title",
    section: "securityControl",
    description: "settings.securityControl.records.debugSnapshots.description",
    visibility: "all",
  },
  // Developer mode (docs/anet/developer-mode.rst): Settings > Developer > Developer tools, desktop only.
  {
    id: "settings.developer.mode.title",
    section: "developerTools",
    description: "settings.developer.mode.description",
    visibility: "desktop",
  },
  {
    id: "settingsNav.autoArchive",
    section: "archives",
    description: "settings.taskAutoArchiveDescription",
    visibility: "all",
  },
  {
    id: "settings.taskAutoArchiveDays",
    section: "archives",
    description: "settings.taskAutoArchiveDaysDescription",
    visibility: "all",
  },
  {
    id: "settings.locale",
    section: "general",
    description: "settings.localeDescription",
    visibility: "all",
  },
  // Advanced features (ia-spec 2.10): the four switches replace the interface mode.
  {
    id: "advanced.codingTools",
    section: "advancedFeatures",
    description: "advanced.codingTools.description",
    visibility: "all",
  },
  {
    id: "advanced.agentDetails",
    section: "advancedFeatures",
    description: "advanced.agentDetails.description",
    visibility: "all",
  },
  {
    id: "advanced.automationDetails",
    section: "advancedFeatures",
    description: "advanced.automationDetails.description",
    visibility: "all",
  },
  {
    id: "advanced.connections",
    section: "advancedFeatures",
    description: "advanced.connections.description",
    visibility: "all",
  },
  {
    id: "settings.terminalProfile",
    section: "general",
    description: "settings.terminalProfileDescription",
    visibility: "all",
  },
  {
    id: "settings.terminalFontFamily",
    section: "general",
    description: "settings.terminalFontFamilyDescription",
    visibility: "all",
  },
  {
    id: "settings.integratedTerminalShell",
    section: "general",
    description: "settings.integratedTerminalShellDescription",
    visibility: "windowsHost",
  },
  {
    id: "settings.httpProxy",
    section: "general",
    description: "settings.httpProxyDescription",
    visibility: "all",
  },
  {
    id: "settings.httpProxyNoProxy",
    section: "general",
    description: "settings.httpProxyNoProxyDescription",
    visibility: "all",
  },
  {
    id: "settings.httpProxyCaCertPath",
    section: "general",
    description: "settings.httpProxyCaCertPathDescription",
    visibility: "all",
  },
  {
    id: "settings.desktopChromiumHardwareAcceleration",
    section: "general",
    description: "settings.desktopChromiumHardwareAccelerationDescription",
    visibility: "desktop",
  },
  {
    id: "settings.receivePreviewUpdates",
    section: "general",
    description: "settings.receivePreviewUpdatesDescription",
    visibility: "desktop",
  },
  {
    id: "settings.autoDownloadAndInstallUpdates",
    section: "general",
    description: "settings.autoDownloadAndInstallUpdatesDescription",
    visibility: "desktop",
  },
  // Settings > Notifications (ia-spec 2.9.2).
  {
    id: "notify.show",
    section: "notifications",
    description: "settings.notificationDescription",
    visibility: "all",
  },
  {
    id: "settings.notificationSound",
    section: "notifications",
    description: "settings.notificationSoundDescription",
    visibility: "all",
  },
  {
    id: "notify.needsYou",
    section: "notifications",
    description: "notify.needsYou.description",
    visibility: "all",
  },
  {
    id: "notify.otherComputers",
    section: "notifications",
    description: undefined,
    visibility: "anetInbox",
  },
  {
    id: "notify.failed",
    section: "notifications",
    description: undefined,
    visibility: "all",
  },
  {
    id: "notify.done",
    section: "notifications",
    description: undefined,
    visibility: "all",
  },
  {
    id: "settings.closeToTrayOnWindows",
    section: "general",
    description: "settings.closeToTrayUnavailable",
    visibility: "tray",
  },
  {
    id: "settings.keepAwakeWhileRunning",
    section: "general",
    description: "settings.keepAwakeWhileRunningDescription",
    visibility: "desktop",
  },
  {
    id: "settings.dataBaseDir",
    section: "general",
    description: "settings.dataBaseDirDescription",
    visibility: "all",
  },
  {
    id: "settings.onboarding",
    section: "general",
    description: "settings.onboardingDescription",
    visibility: "all",
  },
  {
    id: "settings.toolSearch",
    section: "agentBehavior",
    description: "settings.toolSearchDescription",
    visibility: "all",
  },
  {
    id: "settings.nativeSearchEnhancements",
    section: "agentBehavior",
    description: "settings.nativeSearchEnhancementsDescription",
    visibility: "all",
  },
  {
    id: "settings.totalTokensReminder",
    section: "agentBehavior",
    description: "settings.totalTokensReminderDescription",
    visibility: "all",
  },
  {
    id: "settings.agentAlwaysBackground",
    section: "agentBehavior",
    description: "settings.agentAlwaysBackgroundDescription",
    visibility: "all",
  },
  {
    // Web 远控也能搜到：该行在 Web 上显示本机提示。
    id: "settings.replyLanguage",
    section: "agentBehavior",
    description: "settings.replyLanguageDescription",
    visibility: "all",
  },
  {
    id: "settings.anetOneInteractionBehavior",
    section: "agentBehavior",
    description: "settings.anetOneInteractionBehaviorDescription",
    visibility: "all",
  },
  {
    id: "settings.askUserQuestionAutoResolution",
    section: "agentBehavior",
    description: "settings.askUserQuestionAutoResolutionDescription",
    visibility: "all",
  },
  {
    id: "settings.messageStreamShowReasoning",
    section: "agentBehavior",
    description: "settings.messageStreamShowReasoningDescription",
    visibility: "all",
  },
  {
    id: "settings.messageStreamShowTodos",
    section: "agentBehavior",
    description: "settings.messageStreamShowTodosDescription",
    visibility: "all",
  },
  {
    id: "settings.themeMode",
    section: "appearance",
    description: "settings.themeModeDescription",
    visibility: "all",
  },
  {
    id: "settings.fontSmoothing",
    section: "appearance",
    description: "settings.fontSmoothingDescription",
    visibility: "macDesktop",
  },
  {
    id: "settings.uiFontSize",
    section: "appearance",
    description: "settings.uiFontSizeDescription",
    visibility: "all",
  },
  {
    id: "settings.lightTheme",
    section: "appearance",
    description: "settings.lightThemeDescription",
    visibility: "all",
  },
  {
    id: "settings.darkTheme",
    section: "appearance",
    description: "settings.darkThemeDescription",
    visibility: "all",
  },
  {
    id: "settings.showLineNumbers",
    section: "appearance",
    description: "settings.showLineNumbersDescription",
    visibility: "all",
  },
  {
    id: "settings.wrapLongLines",
    section: "appearance",
    description: "settings.wrapLongLinesDescription",
    visibility: "all",
  },
  {
    id: "settings.fontSize",
    section: "appearance",
    description: "settings.fontSizeDescription",
    visibility: "all",
  },
  {
    id: "settings.browser.control.title",
    section: "browser",
    description: "settings.browser.control.description",
    visibility: "all",
  },
  {
    id: "settings.browser.otherBrowser.defaultBrowser",
    section: "browser",
    description: "settings.browser.otherBrowser.defaultBrowserDescription",
    visibility: "desktop",
  },
  {
    id: "settings.embeddedBrowserAllowInsecureCertificates",
    section: "browser",
    description: "settings.embeddedBrowserAllowInsecureCertificatesDescription",
    visibility: "desktop",
  },
  {
    id: "settings.browser.import.title",
    section: "browser",
    description: "settings.browser.import.description",
    visibility: "notWindows",
  },
  {
    id: "settings.browser.clearCache.title",
    section: "browser",
    description: "settings.browser.clearCache.description",
    visibility: "all",
  },
  {
    id: "settings.browser.clearAll.title",
    section: "browser",
    description: "settings.browser.clearAll.description",
    visibility: "all",
  },
  {
    id: "settings.computerUse.toggleLabel",
    section: "computerUse",
    description: "settings.computerUse.toggleDescription",
    visibility: "computerUse",
  },
  {
    id: "settings.computerUse.composerEntry.label",
    section: "computerUse",
    description: "settings.computerUse.composerEntry.description",
    visibility: "computerUse",
  },
  {
    id: "settings.memory.workspaceMemory",
    section: "memory",
    description: "settings.memoryDescription",
    visibility: "all",
  },
  {
    id: "settings.pluginAutoRecommendation",
    section: "agentBehavior",
    description: "settings.pluginAutoRecommendationDescription",
    visibility: "all",
  },
  {
    // Shown with Automation details only (ia-spec 2.10.2); SettingsSearch also requires "workflow".
    id: "settings.dynamicWorkflow",
    section: "agentBehavior",
    description: "settings.dynamicWorkflowDescription",
    visibility: "workflow",
  },
  {
    id: "chat.officeSuggestions.setting",
    section: "general",
    description: "chat.officeSuggestions.settingDescription",
    visibility: "all",
  },
  {
    id: "settings.browser.htmlClickOpensBrowser",
    section: "browser",
    description: "settings.browser.htmlClickOpensBrowserDescription",
    visibility: "desktop",
  },
] as const satisfies readonly {
  id: string;
  section: SettingsSectionId;
  description: string | undefined;
  visibility: "all" | keyof SettingsSearchAvailability;
}[];

export type SettingsSearchId = (typeof SETTINGS_SEARCH_ITEMS)[number]["id"];
