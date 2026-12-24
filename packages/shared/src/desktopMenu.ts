import type { Locale } from "./protocol.js";
import {
  SHORTCUT_COMMANDS,
  resolveCommandMenuAccelerator,
  type ShortcutCommandId,
} from "./shortcutCommands.js";

export const desktopMenuMessageIds = {
  file: "titleBar.menu.file",
  edit: "titleBar.menu.edit",
  view: "titleBar.menu.view",
  window: "titleBar.menu.window",
  help: "titleBar.menu.help",
  fileNewTask: "titleBar.menu.file.newTask",
  fileOpenWorkspace: "titleBar.menu.file.openWorkspace",
  fileCloseWindow: "titleBar.menu.file.closeWindow",
  editUndo: "titleBar.menu.edit.undo",
  editRedo: "titleBar.menu.edit.redo",
  editCut: "titleBar.menu.edit.cut",
  editCopy: "titleBar.menu.edit.copy",
  editPaste: "titleBar.menu.edit.paste",
  editDelete: "titleBar.menu.edit.delete",
  editSelectAll: "titleBar.menu.edit.selectAll",
  viewToggleFullScreen: "titleBar.menu.view.toggleFullScreen",
  viewActualSize: "titleBar.menu.view.actualSize",
  viewZoomIn: "titleBar.menu.view.zoomIn",
  viewZoomOut: "titleBar.menu.view.zoomOut",
  windowMinimize: "titleBar.menu.window.minimize",
  windowZoom: "titleBar.menu.window.zoom",
  windowBringAllToFront: "titleBar.menu.window.bringAllToFront",
  appServices: "titleBar.menu.app.services",
  appHide: "titleBar.menu.app.hide",
  appHideOthers: "titleBar.menu.app.hideOthers",
  appShowAll: "titleBar.menu.app.showAll",
  appQuit: "titleBar.menu.app.quit",
  helpAbout: "titleBar.menu.help.about",
  helpWhatsNew: "titleBar.menu.help.whatsNew",
  helpCheckForUpdates: "titleBar.menu.help.checkForUpdates",
  helpToggleDevTools: "titleBar.menu.help.toggleDevTools",
  helpResourceManager: "titleBar.menu.help.resourceManager",
  helpToggleANetOneStdioTap: "titleBar.menu.help.toggleANetOneStdioTap",
  helpReportIssue: "titleBar.menu.help.reportIssue",
  helpExportLogs: "titleBar.menu.help.exportLogs",
  helpExportLogsUnavailable: "titleBar.menu.help.exportLogsUnavailable",
  helpClearAllData: "titleBar.menu.help.clearAllData",
  helpCheckingForUpdates: "desktopMenu.help.checkingForUpdates",
  helpUpdateAvailableVersion: "desktopMenu.help.updateAvailableVersion",
  helpDownloadingUpdateVersion: "desktopMenu.help.downloadingUpdateVersion",
  helpDownloadingUpdateProgress: "desktopMenu.help.downloadingUpdateProgress",
  helpRestartToUpdate: "desktopMenu.help.restartToUpdate",
  dockShowCurrentWindow: "dock.menu.showCurrentWindow",
  trayTooltip: "tray.tooltip",
  trayOpenANetOne: "tray.menu.openANetOne",
  trayQuit: "tray.menu.quit",
  // ia-spec 2.14 / 6.9：应用菜单「设置…」、「前往」菜单、视图与帮助的新项、托盘与 Dock 的「需要你」。
  appSettings: "titleBar.menu.app.settings",
  go: "titleBar.menu.go",
  goNewTask: "titleBar.menu.go.newTask",
  goSearch: "titleBar.menu.go.search",
  goNeedsYou: "titleBar.menu.go.needsYou",
  goAutomations: "titleBar.menu.go.automations",
  goANet: "titleBar.menu.go.anet",
  goPreviousTask: "titleBar.menu.go.previousTask",
  goNextTask: "titleBar.menu.go.nextTask",
  goBack: "titleBar.menu.go.back",
  goForward: "titleBar.menu.go.forward",
  viewToggleSidebar: "titleBar.menu.view.toggleSidebar",
  viewToggleSidePane: "titleBar.menu.view.toggleSidePane",
  viewToggleFullView: "titleBar.menu.view.toggleFullView",
  viewToggleCodingTools: "titleBar.menu.view.toggleCodingTools",
  helpIntroduction: "titleBar.menu.help.introduction",
  helpGuide: "titleBar.menu.help.guide",
  helpShortcuts: "titleBar.menu.help.shortcuts",
  trayNeedsYou: "tray.needsYou",
  trayNewTask: "tray.newTask",
  dockNeedsYou: "dock.needsYou",
  dockNewWindow: "dock.newWindow",
  badgeNeedsYouDescription: "badge.needsYou.description",
} as const;

export type DesktopMenuMessageId =
  (typeof desktopMenuMessageIds)[keyof typeof desktopMenuMessageIds];

type DesktopMenuLocaleMessages = Record<DesktopMenuMessageId, string>;

/**
 * 原生菜单只内置中英两套；ja-JP/ru-RU/ko-KR 等其它语言可按需补到这里，缺失时回退英文。
 * 以前缺失回退 DEFAULT_LOCALE（中文），日/俄/韩用户会看到中文菜单。
 */
export const desktopMenuMessages: Record<"zh-CN" | "en-US", DesktopMenuLocaleMessages> &
  Partial<Record<Locale, DesktopMenuLocaleMessages>> = {
  "zh-CN": {
    "titleBar.menu.file": "文件",
    "titleBar.menu.edit": "编辑",
    "titleBar.menu.view": "视图",
    "titleBar.menu.window": "窗口",
    "titleBar.menu.help": "帮助",
    "titleBar.menu.file.newTask": "新建任务",
    "titleBar.menu.file.openWorkspace": "打开项目…",
    "titleBar.menu.file.closeWindow": "关闭窗口",
    "titleBar.menu.edit.undo": "撤销",
    "titleBar.menu.edit.redo": "重做",
    "titleBar.menu.edit.cut": "剪切",
    "titleBar.menu.edit.copy": "复制",
    "titleBar.menu.edit.paste": "粘贴",
    "titleBar.menu.edit.delete": "删除",
    "titleBar.menu.edit.selectAll": "全选",
    "titleBar.menu.view.toggleFullScreen": "切换全屏",
    "titleBar.menu.view.actualSize": "实际大小",
    "titleBar.menu.view.zoomIn": "放大",
    "titleBar.menu.view.zoomOut": "缩小",
    "titleBar.menu.window.minimize": "最小化",
    "titleBar.menu.window.zoom": "缩放",
    "titleBar.menu.window.bringAllToFront": "全部置于前台",
    "titleBar.menu.app.services": "服务",
    "titleBar.menu.app.hide": "隐藏 {appName}",
    "titleBar.menu.app.hideOthers": "隐藏其他",
    "titleBar.menu.app.showAll": "全部显示",
    "titleBar.menu.app.quit": "退出 {appName}",
    "titleBar.menu.help.about": "关于 ANet One",
    "titleBar.menu.help.whatsNew": "新功能",
    "titleBar.menu.help.checkForUpdates": "检查更新",
    "titleBar.menu.help.toggleDevTools": "切换开发者工具",
    "titleBar.menu.help.resourceManager": "资源管理器",
    "titleBar.menu.help.toggleANetOneStdioTap": "抓取 Agent stdio 通信",
    "titleBar.menu.help.reportIssue": "问题上报",
    "titleBar.menu.help.exportLogs": "导出日志",
    "titleBar.menu.help.exportLogsUnavailable":
      "“安全与控制”中的日志文件已关闭，因此没有可导出的日志。",
    "titleBar.menu.help.clearAllData": "清除所有数据",
    "desktopMenu.help.checkingForUpdates": "正在检查更新...",
    "desktopMenu.help.updateAvailableVersion": "发现新版本 {version}",
    "desktopMenu.help.downloadingUpdateVersion": "正在下载更新 {version}...",
    "desktopMenu.help.downloadingUpdateProgress": "正在下载更新... {progress}",
    "desktopMenu.help.restartToUpdate": "重启以更新（{version}）",
    "dock.menu.showCurrentWindow": "显示当前窗口",
    "tray.tooltip": "ANet One",
    "tray.menu.openANetOne": "显示 ANet One",
    "tray.menu.quit": "退出",
    "titleBar.menu.app.settings": "设置…",
    "titleBar.menu.go": "前往",
    "titleBar.menu.go.newTask": "新建任务",
    "titleBar.menu.go.search": "搜索",
    "titleBar.menu.go.needsYou": "需要你",
    "titleBar.menu.go.automations": "自动化",
    "titleBar.menu.go.anet": "ANet",
    "titleBar.menu.go.previousTask": "上一个任务",
    "titleBar.menu.go.nextTask": "下一个任务",
    "titleBar.menu.go.back": "后退",
    "titleBar.menu.go.forward": "前进",
    "titleBar.menu.view.toggleSidebar": "切换左侧栏",
    "titleBar.menu.view.toggleSidePane": "切换右侧面板",
    "titleBar.menu.view.toggleFullView": "进入或退出全视图",
    "titleBar.menu.view.toggleCodingTools": "切换编程工具",
    "titleBar.menu.help.introduction": "显示介绍",
    "titleBar.menu.help.guide": "指南",
    "titleBar.menu.help.shortcuts": "键盘快捷键",
    "tray.needsYou": "需要你（{n}）",
    "tray.newTask": "新建任务",
    "dock.needsYou": "需要你（{n}）",
    "dock.newWindow": "新建窗口",
    "badge.needsYou.description": "需要你：{n}",
  },
  "en-US": {
    "titleBar.menu.file": "File",
    "titleBar.menu.edit": "Edit",
    "titleBar.menu.view": "View",
    "titleBar.menu.window": "Window",
    "titleBar.menu.help": "Help",
    "titleBar.menu.file.newTask": "New task",
    "titleBar.menu.file.openWorkspace": "Open project…",
    "titleBar.menu.file.closeWindow": "Close window",
    "titleBar.menu.edit.undo": "Undo",
    "titleBar.menu.edit.redo": "Redo",
    "titleBar.menu.edit.cut": "Cut",
    "titleBar.menu.edit.copy": "Copy",
    "titleBar.menu.edit.paste": "Paste",
    "titleBar.menu.edit.delete": "Delete",
    "titleBar.menu.edit.selectAll": "Select all",
    "titleBar.menu.view.toggleFullScreen": "Toggle full screen",
    "titleBar.menu.view.actualSize": "Actual size",
    "titleBar.menu.view.zoomIn": "Zoom in",
    "titleBar.menu.view.zoomOut": "Zoom out",
    "titleBar.menu.window.minimize": "Minimize",
    "titleBar.menu.window.zoom": "Zoom",
    "titleBar.menu.window.bringAllToFront": "Bring all to front",
    "titleBar.menu.app.services": "Services",
    "titleBar.menu.app.hide": "Hide {appName}",
    "titleBar.menu.app.hideOthers": "Hide others",
    "titleBar.menu.app.showAll": "Show all",
    "titleBar.menu.app.quit": "Quit {appName}",
    "titleBar.menu.help.about": "About ANet One",
    "titleBar.menu.help.whatsNew": "What's new",
    "titleBar.menu.help.checkForUpdates": "Check for updates",
    "titleBar.menu.help.toggleDevTools": "Toggle developer tools",
    "titleBar.menu.help.resourceManager": "Resource manager",
    "titleBar.menu.help.toggleANetOneStdioTap": "Capture agent stdio traffic",
    "titleBar.menu.help.reportIssue": "Report an issue",
    "titleBar.menu.help.exportLogs": "Export logs",
    "titleBar.menu.help.exportLogsUnavailable":
      "Log files are off in Security and control, so there are no logs to export.",
    "titleBar.menu.help.clearAllData": "Clear all data",
    "desktopMenu.help.checkingForUpdates": "Checking for updates...",
    "desktopMenu.help.updateAvailableVersion": "Update available {version}",
    "desktopMenu.help.downloadingUpdateVersion": "Downloading update {version}...",
    "desktopMenu.help.downloadingUpdateProgress": "Downloading update... {progress}",
    "desktopMenu.help.restartToUpdate": "Restart to update ({version})",
    "dock.menu.showCurrentWindow": "Show current window",
    "tray.tooltip": "ANet One",
    "tray.menu.openANetOne": "Show ANet One",
    "tray.menu.quit": "Quit",
    "titleBar.menu.app.settings": "Settings…",
    "titleBar.menu.go": "Go",
    "titleBar.menu.go.newTask": "New task",
    "titleBar.menu.go.search": "Search",
    "titleBar.menu.go.needsYou": "Needs you",
    "titleBar.menu.go.automations": "Automations",
    "titleBar.menu.go.anet": "ANet",
    "titleBar.menu.go.previousTask": "Previous task",
    "titleBar.menu.go.nextTask": "Next task",
    "titleBar.menu.go.back": "Back",
    "titleBar.menu.go.forward": "Forward",
    "titleBar.menu.view.toggleSidebar": "Toggle sidebar",
    "titleBar.menu.view.toggleSidePane": "Toggle side pane",
    "titleBar.menu.view.toggleFullView": "Enter or exit full view",
    "titleBar.menu.view.toggleCodingTools": "Toggle coding tools",
    "titleBar.menu.help.introduction": "Show introduction",
    "titleBar.menu.help.guide": "Guide",
    "titleBar.menu.help.shortcuts": "Keyboard shortcuts",
    "tray.needsYou": "Needs you ({n})",
    "tray.newTask": "New task",
    "dock.needsYou": "Needs you ({n})",
    "dock.newWindow": "New window",
    "badge.needsYou.description": "Needs you: {n}",
  },
};

/**
 * 菜单、托盘与 Dock 里由 renderer 执行的命令（ia-spec 2.14）：main 把命令 id 发给窗口
 * （PlatformChannels.MenuCommand），renderer 运行与快捷键相同的处理器。只导航、只切换界面，
 * 从不发送、回答或改设置之外的内容。
 */
export const DESKTOP_MENU_COMMANDS = [
  "openCommandCenter",
  "openNeedsYou",
  "openAutomations",
  "openANet",
  "previousConversation",
  "nextConversation",
  "navigateBack",
  "navigateForward",
  "openSettings",
  "toggleSidebar",
  "toggleSidePane",
  "toggleSidePaneFullView",
  "toggleInterfaceMode",
  "openOnboarding",
  "openGuide",
  "openKeyboardShortcuts",
] as const;

export type DesktopMenuCommand = (typeof DESKTOP_MENU_COMMANDS)[number];

export function isDesktopMenuCommand(value: unknown): value is DesktopMenuCommand {
  return typeof value === "string" && (DESKTOP_MENU_COMMANDS as readonly string[]).includes(value);
}

/** One command item of a native menu: its label, what it runs and the shortcut it shows. */
export interface DesktopMenuCommandItemSpec {
  readonly labelId: DesktopMenuMessageId;
  /** A renderer command, or "newTask", which main runs as DesktopCommandIds.NewTask. */
  readonly command: DesktopMenuCommand | "newTask";
  /** The shortcut command whose effective binding is shown (and on macOS registered) as accelerator. */
  readonly shortcut?: ShortcutCommandId;
  /** The same accelerator is registered by another item (File > New task): never register it twice. */
  readonly sharesAccelerator?: boolean;
}

export type DesktopMenuItemSpec = DesktopMenuCommandItemSpec | { readonly separator: true };

const SEPARATOR = { separator: true } as const;

/** Go menu (ia-spec 2.14). */
export const DESKTOP_GO_MENU: readonly DesktopMenuItemSpec[] = [
  {
    labelId: "titleBar.menu.go.newTask",
    command: "newTask",
    shortcut: "newTask",
    sharesAccelerator: true,
  },
  {
    labelId: "titleBar.menu.go.search",
    command: "openCommandCenter",
    shortcut: "openCommandCenter",
  },
  { labelId: "titleBar.menu.go.needsYou", command: "openNeedsYou", shortcut: "openNeedsYou" },
  { labelId: "titleBar.menu.go.automations", command: "openAutomations" },
  { labelId: "titleBar.menu.go.anet", command: "openANet", shortcut: "openANet" },
  SEPARATOR,
  {
    labelId: "titleBar.menu.go.previousTask",
    command: "previousConversation",
    shortcut: "previousConversation",
  },
  {
    labelId: "titleBar.menu.go.nextTask",
    command: "nextConversation",
    shortcut: "nextConversation",
  },
  SEPARATOR,
  {
    labelId: "titleBar.menu.go.back",
    command: "navigateBack",
    shortcut: "navigateBack",
  },
  {
    labelId: "titleBar.menu.go.forward",
    command: "navigateForward",
    shortcut: "navigateForward",
  },
];

/** Window commands at the top of the View menu (ia-spec 2.14); zoom items follow. */
export const DESKTOP_VIEW_MENU_COMMANDS: readonly DesktopMenuItemSpec[] = [
  {
    labelId: "titleBar.menu.view.toggleSidebar",
    command: "toggleSidebar",
    shortcut: "toggleSidebar",
  },
  {
    labelId: "titleBar.menu.view.toggleSidePane",
    command: "toggleSidePane",
    shortcut: "toggleSidePane",
  },
  {
    labelId: "titleBar.menu.view.toggleFullView",
    command: "toggleSidePaneFullView",
    shortcut: "toggleSidePaneFullView",
  },
  {
    labelId: "titleBar.menu.view.toggleCodingTools",
    command: "toggleInterfaceMode",
    shortcut: "toggleInterfaceMode",
  },
];

/** The first items of the Help menu (ia-spec 2.14); What's new and the support items follow. */
export const DESKTOP_HELP_MENU_COMMANDS: readonly DesktopMenuItemSpec[] = [
  {
    labelId: "titleBar.menu.help.introduction",
    command: "openOnboarding",
    shortcut: "openOnboarding",
  },
  { labelId: "titleBar.menu.help.guide", command: "openGuide" },
  { labelId: "titleBar.menu.help.shortcuts", command: "openKeyboardShortcuts" },
];

/** The macOS application menu item Settings… (ia-spec 2.14). */
export const DESKTOP_APP_SETTINGS_ITEM: DesktopMenuCommandItemSpec = {
  labelId: "titleBar.menu.app.settings",
  command: "openSettings",
  shortcut: "openSettings",
};

/**
 * The accelerator of a command item. Window-channel commands are dispatched by the window's
 * keyboard handler: on Windows and Linux the menu only shows their key (registerAccelerator false).
 * On macOS a menu item always registers its key; the window receives a Command key first and calls
 * preventDefault when it runs the command, so the menu item runs only for keys the window left
 * alone, and then runs the same command through PlatformChannels.MenuCommand. Menu-channel
 * commands keep the menu's registration.
 */
export function resolveDesktopMenuItemAccelerator(
  item: DesktopMenuCommandItemSpec,
  options: {
    readonly platform: string;
    readonly shortcutBindings?: Readonly<Record<string, readonly string[]>>;
    readonly disableShortcutAccelerators?: boolean;
  },
): { readonly accelerator?: string; readonly registerAccelerator?: boolean } {
  if (!item.shortcut || options.disableShortcutAccelerators) return {};
  const accelerator = resolveCommandMenuAccelerator(item.shortcut, options.shortcutBindings);
  if (accelerator === undefined) return {};
  const isMac = options.platform === "darwin";
  const channel = SHORTCUT_COMMANDS.find((entry) => entry.id === item.shortcut)?.channel;
  if (channel === "menu") {
    return item.sharesAccelerator && !isMac
      ? { accelerator, registerAccelerator: false }
      : { accelerator };
  }
  if (isMac) return { accelerator };
  return { accelerator, registerAccelerator: false };
}

export function getDesktopMenuMessage(locale: Locale, id: DesktopMenuMessageId): string {
  return desktopMenuMessages[locale]?.[id] ?? desktopMenuMessages["en-US"][id];
}

export function formatDesktopMenuMessage(
  locale: Locale,
  id: DesktopMenuMessageId,
  values?: Record<string, string | number>,
): string {
  let message = getDesktopMenuMessage(locale, id);
  if (!values) {
    return message;
  }

  for (const [key, value] of Object.entries(values)) {
    message = message.replaceAll(`{${key}}`, String(value));
  }

  return message;
}
