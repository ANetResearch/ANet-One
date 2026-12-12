import { basename, join } from "node:path";
import type { IpcMain, IpcMainInvokeEvent, WebContents } from "electron";
import { PlatformChannels } from "@anet-one/shared";
import {
  MAX_PROMPT_EXCHANGE_ID_LENGTH,
  formatPromptExchangeDocument,
  parsePromptExchangeDocument,
  promptExchangeFileName,
  type PromptCatalogView,
  type PromptExchangeRefusal,
  type PromptExportResult,
  type PromptImportApplyEntry,
  type PromptImportApplyResult,
  type PromptImportOpenResult,
  type RestorePromptOverridesResult,
  type SavePromptOverrideResult,
} from "@anet-one/shared/prompt-registry";
import {
  createPromptOverrideStore,
  readPromptExchangeFile,
  writePromptExchangeFile,
  type PromptOverrideStore,
} from "@anet-one/shared/prompts/node";

/**
 * Settings > Developer > Prompts (docs/anet/developer-mode.rst): the Electron main process reads
 * and writes the prompt overrides of this computer in `<data directory>/.anet-one/v2/prompts`.
 *
 * Only desktop windows reach these channels through the preload bridge. Mobile remote control and
 * the web view talk to the Host over RPC, which has no prompt channel, so an override can never be
 * written from a phone. The agents read the files themselves when they build a prompt; nothing is
 * pushed to them.
 *
 * Export and import ("Exporting and importing") are refused unless the request comes from the main
 * frame of a desktop window and developer mode is on. The main process shows the system save and
 * open dialogs itself, so the renderer never names a path, and it treats the chosen file as
 * untrusted input: size limit, strict parsing, registry ids only. Applying an import saves each
 * selected entry through the store, which validates it and writes it atomically.
 */
export function promptOverridesDirectory(appConfigDir: string): string {
  return join(appConfigDir, "prompts");
}

/** System dialogs for exchange files; Electron's in the application, fakes in tests. */
export interface PromptExchangeDialogs {
  /** The path chosen in the save dialog, or undefined when it was cancelled. */
  chooseExportPath(sender: WebContents, suggestedName: string): Promise<string | undefined>;
  /** The file chosen in the open dialog, or undefined when it was cancelled. */
  chooseImportPath(sender: WebContents): Promise<string | undefined>;
}

export interface PromptExchangeOptions {
  /** Read from the settings on every request. */
  developerModeOn: () => Promise<boolean>;
  /** Whether the request comes from the main frame of a desktop application window. */
  isDesktopWindowSender: (event: IpcMainInvokeEvent) => boolean;
  dialogs: PromptExchangeDialogs;
  /** The version of ANet One written into exported files. */
  applicationVersion: () => string;
  now?: () => Date;
}

function readId(request: unknown): string | undefined {
  if (typeof request !== "object" || request === null) return undefined;
  const id = (request as { id?: unknown }).id;
  return typeof id === "string" ? id : undefined;
}

function readExportIds(request: unknown, limit: number): string[] | undefined {
  if (typeof request !== "object" || request === null) return undefined;
  const ids = (request as { ids?: unknown }).ids;
  if (!Array.isArray(ids) || ids.length > limit) return undefined;
  const valid = ids.every(
    (id): id is string => typeof id === "string" && id.length <= MAX_PROMPT_EXCHANGE_ID_LENGTH,
  );
  return valid ? (ids as string[]) : undefined;
}

function readApplyEntries(request: unknown, limit: number): PromptImportApplyEntry[] | undefined {
  if (typeof request !== "object" || request === null) return undefined;
  const entries = (request as { entries?: unknown }).entries;
  if (!Array.isArray(entries) || entries.length === 0 || entries.length > limit) return undefined;
  const result: PromptImportApplyEntry[] = [];
  for (const entry of entries) {
    if (typeof entry !== "object" || entry === null) return undefined;
    const { id, text } = entry as { id?: unknown; text?: unknown };
    if (typeof id !== "string" || id.length > MAX_PROMPT_EXCHANGE_ID_LENGTH) return undefined;
    if (typeof text !== "string") return undefined;
    result.push({ id, text });
  }
  return result;
}

export function registerPromptOverridesIpcHandlers(options: {
  ipcMain: Pick<IpcMain, "handle">;
  /** Resolved on every call: the data directory can change while the application runs. */
  getAppConfigDir: () => string;
  createStore?: (directory: string) => PromptOverrideStore;
  exchange: PromptExchangeOptions;
}): void {
  const store = () =>
    (options.createStore ?? ((directory) => createPromptOverrideStore({ directory })))(
      promptOverridesDirectory(options.getAppConfigDir()),
    );
  const exchange = options.exchange;
  const now = exchange.now ?? (() => new Date());
  const refusal = async (event: IpcMainInvokeEvent): Promise<PromptExchangeRefusal | undefined> => {
    if (!exchange.isDesktopWindowSender(event)) return { ok: false, code: "not-desktop" };
    let on = false;
    try {
      on = await exchange.developerModeOn();
    } catch {
      on = false;
    }
    return on ? undefined : { ok: false, code: "developer-mode-off" };
  };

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

  options.ipcMain.handle(
    PlatformChannels.PromptOverridesExport,
    async (event: IpcMainInvokeEvent, request: unknown): Promise<PromptExportResult> => {
      const refused = await refusal(event);
      if (refused) return refused;
      const current = store();
      const ids = readExportIds(request, current.promptCount);
      if (!ids) return { ok: false, code: "invalid-request" };
      const prompts = await current.exportEntries(ids);
      if (prompts.length === 0) return { ok: false, code: "nothing-to-export" };
      const exported = now();
      const path = await exchange.dialogs.chooseExportPath(
        event.sender,
        promptExchangeFileName(exported),
      );
      if (!path) return { ok: false, code: "canceled" };
      try {
        await writePromptExchangeFile(
          path,
          formatPromptExchangeDocument({
            application: exchange.applicationVersion(),
            exported,
            prompts,
          }),
        );
      } catch (error) {
        return {
          ok: false,
          code: "write-failed",
          message: error instanceof Error ? error.message : String(error),
        };
      }
      return { ok: true, path, count: prompts.length };
    },
  );
  options.ipcMain.handle(
    PlatformChannels.PromptOverridesImportOpen,
    async (event: IpcMainInvokeEvent): Promise<PromptImportOpenResult> => {
      const refused = await refusal(event);
      if (refused) return refused;
      const path = await exchange.dialogs.chooseImportPath(event.sender);
      if (!path) return { ok: false, code: "canceled" };
      const read = await readPromptExchangeFile(path);
      if (!read.ok) return { ok: false, code: "invalid-file", error: read.error };
      const current = store();
      const parsed = parsePromptExchangeDocument(read.content, {
        maxEntries: current.promptCount,
      });
      if (!parsed.ok) return { ok: false, code: "invalid-file", error: parsed.error };
      const { application, exported, prompts } = parsed.document;
      return {
        ok: true,
        review: {
          fileName: basename(path),
          ...(application === undefined ? {} : { application }),
          ...(exported === undefined ? {} : { exported }),
          entries: await current.reviewImport(prompts),
        },
      };
    },
  );
  options.ipcMain.handle(
    PlatformChannels.PromptOverridesImportApply,
    async (event: IpcMainInvokeEvent, request: unknown): Promise<PromptImportApplyResult> => {
      const refused = await refusal(event);
      if (refused) return refused;
      const current = store();
      const entries = readApplyEntries(request, current.promptCount);
      if (!entries) return { ok: false, code: "invalid-request" };
      return { ok: true, outcomes: await current.importEntries(entries) };
    },
  );
}
