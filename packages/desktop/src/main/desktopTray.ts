import { app, Menu, Tray } from "electron";
import { join } from "node:path";
import {
  DesktopCommandIds,
  desktopMenuMessageIds,
  formatDesktopMenuMessage,
  getDesktopMenuMessage,
  type DesktopCommandId,
  type Locale,
} from "@anet-one/shared";
import { sendDesktopMenuCommand } from "./desktopApplicationMenu.js";
import { buildDesktopTrayMenuItems } from "./desktopTraySupport.js";
import { getNeedsYouCount, onNeedsYouCountChanged } from "./unreadBadge.js";

let desktopTray: Tray | null = null;
let rebuildDesktopTrayContextMenu: (() => void) | null = null;

export function resolveDesktopTrayIconPath(platform: NodeJS.Platform = process.platform) {
  // Linux 托盘只接受 PNG（.ico 不会渲染）；打包态 icon.png 已由 extraResources 无条件放入
  // resources 目录（electron-builder.config.js），Windows 继续用独立托盘 .ico 避免高 DPI 模糊。
  if (platform === "linux") {
    return app.isPackaged
      ? join(process.resourcesPath, "icon.png")
      : join(import.meta.dirname, "../../build/icon.png");
  }
  return app.isPackaged
    ? join(process.resourcesPath, "tray_icon.ico")
    : join(import.meta.dirname, "../../build/icon.ico");
}

export function createDesktopTray(options: {
  platform?: NodeJS.Platform;
  getLocale: () => Locale;
  showCurrentWindow: () => Promise<void> | void;
  executeDesktopCommand: (command: DesktopCommandId) => Promise<unknown>;
  quitApp: () => void;
  logger: { warn: (...args: unknown[]) => void };
}) {
  const platform = options.platform ?? process.platform;
  // Linux 驻留能力由 createCloseToTrayCapabilityMonitor 探测决定（spec：
  // docs/desktop/linux-close-to-tray.md）；这里只挡平台，能力不过关时调用方不应传入 linux。
  if (platform !== "win32" && platform !== "linux") {
    return null;
  }

  if (desktopTray) {
    return desktopTray;
  }

  try {
    desktopTray = new Tray(resolveDesktopTrayIconPath(platform));
  } catch (error) {
    options.logger.warn("[desktop-tray] failed to create tray icon", error);
    return null;
  }

  const getLabel = (id: (typeof desktopMenuMessageIds)[keyof typeof desktopMenuMessageIds]) =>
    getDesktopMenuMessage(options.getLocale(), id);
  const showTrayWindow = () => {
    void Promise.resolve(options.showCurrentWindow()).catch((error) => {
      options.logger.warn("[desktop-tray] failed to show current window", error);
    });
  };
  const executeTrayCommand = (command: DesktopCommandId) => {
    void Promise.resolve(options.showCurrentWindow())
      .then(() => options.executeDesktopCommand(command))
      .catch((error) => {
        options.logger.warn(`[desktop-tray] failed to execute tray command ${command}`, error);
      });
  };
  const openNeedsYou = () => {
    void Promise.resolve(options.showCurrentWindow())
      .then(() => {
        sendDesktopMenuCommand("openNeedsYou");
      })
      .catch((error) => {
        options.logger.warn("[desktop-tray] failed to open Needs you", error);
      });
  };
  // ia-spec 2.14：第一项「需要你（n）」，然后新建任务、显示 ANet One、分隔线、退出。
  const rebuildContextMenu = () => {
    const locale = options.getLocale();
    desktopTray?.setToolTip(getLabel(desktopMenuMessageIds.trayTooltip));
    const items = buildDesktopTrayMenuItems({
      needsYou: formatDesktopMenuMessage(locale, desktopMenuMessageIds.trayNeedsYou, {
        n: getNeedsYouCount(),
      }),
      newTask: getLabel(desktopMenuMessageIds.trayNewTask),
      show: getLabel(desktopMenuMessageIds.trayOpenANetOne),
      quit: getLabel(desktopMenuMessageIds.trayQuit),
    });
    desktopTray?.setContextMenu(
      Menu.buildFromTemplate(
        items.map((item) => {
          if ("separator" in item) return { type: "separator" as const };
          const click =
            item.action === "needsYou"
              ? openNeedsYou
              : item.action === "newTask"
                ? () => executeTrayCommand(DesktopCommandIds.NewTask)
                : item.action === "show"
                  ? showTrayWindow
                  : () => options.quitApp();
          return { label: item.label, click };
        }),
      ),
    );
  };

  rebuildDesktopTrayContextMenu = rebuildContextMenu;
  onNeedsYouCountChanged(() => rebuildContextMenu());
  desktopTray.on("click", showTrayWindow);
  desktopTray.on("double-click", showTrayWindow);
  rebuildContextMenu();

  return desktopTray;
}

export function updateWindowsDesktopTrayMenu() {
  rebuildDesktopTrayContextMenu?.();
}
