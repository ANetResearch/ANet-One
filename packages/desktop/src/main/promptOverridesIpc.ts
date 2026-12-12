import { join } from "node:path";
import type { IpcMain } from "electron";
import { PlatformChannels } from "@anet-one/shared";
import type {
  PromptCatalogView,
  RestorePromptOverridesResult,
  SavePromptOverrideResult,
} from "@anet-one/shared/prompt-registry";
import { createPromptOverrideStore, type PromptOverrideStore } from "@anet-one/shared/prompts/node";

/**
 * Settings > Developer > Prompts (docs/anet/developer-mode.rst): the Electron main process reads
 * and writes the prompt overrides of this computer in `<data directory>/.anet-one/v2/prompts`.
 *
 * Only desktop windows reach these channels through the preload bridge. Mobile remote control and
 * the web view talk to the Host over RPC, which has no prompt channel, so an override can never be
 * written from a phone. The agents read the files themselves when they build a prompt; nothing is
 * pushed to them.
 */
export function promptOverridesDirectory(appConfigDir: string): string {
  return join(appConfigDir, "prompts");
}

function readId(request: unknown): string | undefined {
  if (typeof request !== "object" || request === null) return undefined;
  const id = (request as { id?: unknown }).id;
  return typeof id === "string" ? id : undefined;
}

export function registerPromptOverridesIpcHandlers(options: {
  ipcMain: Pick<IpcMain, "handle">;
  /** Resolved on every call: the data directory can change while the application runs. */
  getAppConfigDir: () => string;
  createStore?: (directory: string) => PromptOverrideStore;
}): void {
  const store = () =>
    (options.createStore ?? ((directory) => createPromptOverrideStore({ directory })))(
      promptOverridesDirectory(options.getAppConfigDir()),
    );
  options.ipcMain.handle(
    PlatformChannels.PromptOverridesList,
    async (): Promise<PromptCatalogView> => store().list(),
  );
  options.ipcMain.handle(
    PlatformChannels.PromptOverridesSave,
    async (_event, request: unknown): Promise<SavePromptOverrideResult> => {
      const id = readId(request);
      const text = (request as { text?: unknown } | null)?.text;
      if (id === undefined || typeof text !== "string")
        return { ok: false, code: "unknown-prompt" };
      return store().save(id, text);
    },
  );
  options.ipcMain.handle(
    PlatformChannels.PromptOverridesRestore,
    async (_event, request: unknown): Promise<RestorePromptOverridesResult> => {
      const id = readId(request);
      if (id === undefined) return { ok: false, code: "unknown-prompt" };
      return store().restore(id);
    },
  );
  options.ipcMain.handle(
    PlatformChannels.PromptOverridesRestoreAll,
    async (): Promise<RestorePromptOverridesResult> => store().restoreAll(),
  );
}
