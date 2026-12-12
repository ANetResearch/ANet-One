import { BrowserWindow, dialog, type IpcMainInvokeEvent } from "electron";
import type { PromptExchangeDialogs } from "./promptOverridesIpc.js";

/**
 * Electron side of Export and Import on Settings > Developer > Prompts
 * (docs/anet/developer-mode.rst, "Exporting and importing"): the system save and open dialogs,
 * attached to the requesting window, and the check that a request comes from a desktop window.
 */
const EXCHANGE_FILE_FILTERS = [{ name: "JSON", extensions: ["json"] }];

export function createElectronPromptExchangeDialogs(): PromptExchangeDialogs {
  return {
    async chooseExportPath(sender, suggestedName) {
      const owner = BrowserWindow.fromWebContents(sender);
      const options = { defaultPath: suggestedName, filters: EXCHANGE_FILE_FILTERS };
      const result = owner
        ? await dialog.showSaveDialog(owner, options)
        : await dialog.showSaveDialog(options);
      return result.canceled || !result.filePath ? undefined : result.filePath;
    },
    async chooseImportPath(sender) {
      const owner = BrowserWindow.fromWebContents(sender);
      const options = {
        properties: ["openFile" as const],
        filters: EXCHANGE_FILE_FILTERS,
      };
      const result = owner
        ? await dialog.showOpenDialog(owner, options)
        : await dialog.showOpenDialog(options);
      return result.canceled ? undefined : result.filePaths[0];
    },
  };
}

/** The request comes from the main frame of a desktop application window. */
export function isDesktopWindowMainFrame(event: IpcMainInvokeEvent): boolean {
  const owner = BrowserWindow.fromWebContents(event.sender);
  return Boolean(
    owner && owner.webContents === event.sender && event.senderFrame === event.sender.mainFrame,
  );
}
