import { app } from "electron";

interface ProcessGoneLogger {
  info: (...args: unknown[]) => void;
  warn: (...args: unknown[]) => void;
}

export function resolveProcessGoneLogLevel(reason: string): "info" | "warn" {
  // Electron 也为 clean-exit / killed 这类受控终止发送 gone 事件，这类事件不按错误记录。
  return reason === "clean-exit" || reason === "killed" ? "info" : "warn";
}

let registered = false;

/** 渲染进程、子进程退出与窗口无响应各写一行本地日志，不记录页面地址。 */
export function registerProcessGoneLog(logger: ProcessGoneLogger): void {
  if (registered) {
    return;
  }
  registered = true;

  app.on("render-process-gone", (_event, webContents, details) => {
    logger[resolveProcessGoneLogLevel(details.reason)](
      `[process-gone] renderer type=${webContents.getType()} webContentsId=${webContents.id} reason=${details.reason} exitCode=${details.exitCode}`,
    );
  });

  app.on("child-process-gone", (_event, details) => {
    logger[resolveProcessGoneLogLevel(details.reason)](
      `[process-gone] child type=${details.type} reason=${details.reason} exitCode=${details.exitCode}`,
    );
  });

  app.on("browser-window-created", (_, win) => {
    win.webContents.on("unresponsive", () => {
      logger.warn(
        `[process-gone] window unresponsive windowId=${win.id} webContentsId=${win.webContents.id}`,
      );
    });
  });
}
