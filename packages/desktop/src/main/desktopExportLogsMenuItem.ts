import { desktopMenuMessageIds, isRecordEnabled } from "@anet-one/shared";

type MenuLabel = (id: (typeof desktopMenuMessageIds)[keyof typeof desktopMenuMessageIds]) => string;

/**
 * Help > Export logs in the native menus (application menu and tray). Settings > Security and
 * control > Records on this computer (docs/anet/control.rst): the item is available only while
 * "Log files" is on. When it is off, the item is disabled and states why in one sentence: as its
 * secondary label on macOS, and as its label elsewhere, where native menus have no secondary label.
 */
export function buildExportLogsMenuItem(
  getLabel: MenuLabel,
  onClick: () => void,
  platform: NodeJS.Platform = process.platform,
): Electron.MenuItemConstructorOptions {
  const label = getLabel(desktopMenuMessageIds.helpExportLogs);
  if (isRecordEnabled("logFiles")) return { label, click: onClick };
  const reason = getLabel(desktopMenuMessageIds.helpExportLogsUnavailable);
  return platform === "darwin"
    ? { label, enabled: false, sublabel: reason, toolTip: reason }
    : { label: reason, enabled: false };
}
