import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Event, type IChannelServer, type IServerChannel } from "@anet-one/rpc";
import { ISettingService, ServiceCollection } from "@anet-one/services";
import { PlatformChannels } from "@anet-one/shared";
import { definePrompt } from "@anet-one/shared/prompt-registry";
import { createPromptOverrideStore, promptTextHash } from "@anet-one/shared/prompts/node";
import { describe, expect, it, vi } from "vitest";
import {
  exposeWindowHostAttachmentServices,
  MOBILE_DEVELOPER_MODE_READ_ONLY,
  resolveWindowHostServiceExposurePolicy,
} from "../src/host/windowHostAttachmentRpcPolicy.js";
import {
  promptOverridesDirectory,
  registerPromptOverridesIpcHandlers,
  type PromptExchangeOptions,
} from "../src/main/promptOverridesIpc.js";

/* Developer mode (docs/anet/developer-mode.rst): a phone in mobile remote control can neither
   change the switch nor write a prompt override; the desktop window writes overrides through the
   Electron main process, which validates the placeholders. */

function fakeSettingService() {
  return {
    get: vi.fn(async () => ({ developerMode: false })),
    update: vi.fn(async (_patch: unknown) => undefined),
    updateDataBaseDir: vi.fn(async () => undefined),
    getUserInstructions: vi.fn(async () => ({ content: "", filePath: "" })),
    saveUserInstructions: vi.fn(async () => ({ filePath: "" })),
    onDidUpdate: Event.None,
  };
}

function exposeSettings(
  clientMode: "web-remote-replayable" | "desktop-continuous",
  service: ReturnType<typeof fakeSettingService>,
): { setting: IServerChannel<string>; channels: Map<string, IServerChannel<string>> } {
  const channels = new Map<string, IServerChannel<string>>();
  const server: IChannelServer<string> = {
    registerChannel: (name, channel) => void channels.set(name, channel),
  };
  exposeWindowHostAttachmentServices({
    server,
    services: new ServiceCollection().register(ISettingService, service as never),
    clientMode,
    attachmentScope: { kind: "local" },
  });
  const setting = channels.get(ISettingService.channelName);
  if (!setting) throw new Error("setting channel was not published");
  return { setting, channels };
}

const PROMPT_CHANNELS = [
  PlatformChannels.PromptOverridesList,
  PlatformChannels.PromptOverridesSave,
  PlatformChannels.PromptOverridesRestore,
  PlatformChannels.PromptOverridesRestoreAll,
  PlatformChannels.PromptOverridesExport,
  PlatformChannels.PromptOverridesImportOpen,
  PlatformChannels.PromptOverridesImportApply,
];

const EXCHANGE_CHANNELS = [
  PlatformChannels.PromptOverridesExport,
  PlatformChannels.PromptOverridesImportOpen,
  PlatformChannels.PromptOverridesImportApply,
];

type Handler = (event: unknown, request?: unknown) => Promise<unknown>;

/** Exchange options with a desktop sender, developer mode on and no dialog answered. */
function exchangeOptions(overrides: Partial<PromptExchangeOptions> = {}): PromptExchangeOptions {
  return {
    developerModeOn: async () => true,
    isDesktopWindowSender: () => true,
    dialogs: {
      chooseExportPath: vi.fn(async () => undefined),
      chooseImportPath: vi.fn(async () => undefined),
    },
    applicationVersion: () => "4.8.0-test",
    now: () => new Date(2026, 11, 12, 10, 0),
    ...overrides,
  };
}

describe("developer mode from a phone", () => {
  it("refuses a patch that changes developer mode without writing it", async () => {
    const service = fakeSettingService();
    const { setting } = exposeSettings("web-remote-replayable", service);
    for (const developerMode of [true, false]) {
      await expect(setting.call("ctx", "update", [{ developerMode }])).rejects.toMatchObject({
        code: MOBILE_DEVELOPER_MODE_READ_ONLY,
      });
    }
    await expect(
      setting.call("ctx", "update", [{ keepAwakeWhileRunning: true, developerMode: true }]),
    ).rejects.toMatchObject({ code: MOBILE_DEVELOPER_MODE_READ_ONLY });
    expect(service.update).not.toHaveBeenCalled();
    // Other settings still pass.
    await setting.call("ctx", "update", [{ keepAwakeWhileRunning: true }]);
    expect(service.update).toHaveBeenCalledWith({ keepAwakeWhileRunning: true });
  });

  it("gives the phone no channel that reads, writes, exports or imports prompt overrides", () => {
    const service = fakeSettingService();
    const { channels } = exposeSettings("web-remote-replayable", service);
    const allowed =
      resolveWindowHostServiceExposurePolicy("web-remote-replayable")?.allowedChannels;
    expect(allowed).toBeDefined();
    for (const name of [...channels.keys(), ...(allowed ?? [])]) {
      expect(name.toLowerCase()).not.toContain("prompt-override");
      expect(PROMPT_CHANNELS).not.toContain(name);
    }
  });

  it("leaves the desktop attachment free to change it", async () => {
    const service = fakeSettingService();
    const { setting } = exposeSettings("desktop-continuous", service);
    await setting.call("ctx", "update", [{ developerMode: true }]);
    expect(service.update).toHaveBeenCalledWith({ developerMode: true });
  });
});

describe("prompt overrides in the main process", () => {
  const GREETING = definePrompt({
    id: "test.desktop-greeting",
    title: "Greeting",
    component: "desktop",
    usedIn: ["packages/desktop/test/developerMode.test.ts"],
    description: "A test entry.",
    placeholders: ["name"],
    defaultText: "Hello {{name}}.",
  });

  it("stores overrides beside setting.json and rejects placeholder mismatches", async () => {
    const appConfigDir = await mkdtemp(join(tmpdir(), "anet-one-v2-"));
    const handlers = new Map<string, (event: unknown, request?: unknown) => Promise<unknown>>();
    try {
      registerPromptOverridesIpcHandlers({
        ipcMain: {
          handle: (channel: string, handler: never) => void handlers.set(channel, handler),
        } as never,
        getAppConfigDir: () => appConfigDir,
        createStore: (directory) => createPromptOverrideStore({ directory, catalog: [GREETING] }),
        exchange: exchangeOptions(),
      });
      expect([...handlers.keys()].sort()).toEqual([...PROMPT_CHANNELS].sort());
      const call = (channel: string, request?: unknown) => handlers.get(channel)!({}, request);

      expect(
        await call(PlatformChannels.PromptOverridesSave, { id: GREETING.id, text: "Hi {{who}}" }),
      ).toEqual({ ok: false, code: "placeholders", missing: ["name"], unknown: ["who"] });
      expect(await call(PlatformChannels.PromptOverridesSave, { id: GREETING.id })).toEqual({
        ok: false,
        code: "unknown-prompt",
      });

      const saved = (await call(PlatformChannels.PromptOverridesSave, {
        id: GREETING.id,
        text: "Hi {{name}}",
      })) as { ok: boolean };
      expect(saved.ok).toBe(true);
      const directory = promptOverridesDirectory(appConfigDir);
      expect(directory).toBe(join(appConfigDir, "prompts"));
      expect(await readdir(directory)).toContain("test.desktop-greeting.md");

      const listed = (await call(PlatformChannels.PromptOverridesList)) as {
        entries: Array<{ id: string; override?: { text: string } }>;
      };
      expect(listed.entries[0]?.override?.text).toBe("Hi {{name}}");

      expect(await call(PlatformChannels.PromptOverridesRestoreAll)).toEqual({
        ok: true,
        removed: 1,
      });
      expect(await readdir(directory)).not.toContain("test.desktop-greeting.md");
    } finally {
      await rm(appConfigDir, { recursive: true, force: true });
    }
  });

  async function registerExchange(options: Partial<PromptExchangeOptions> = {}) {
    const appConfigDir = await mkdtemp(join(tmpdir(), "anet-one-v2-"));
    const handlers = new Map<string, Handler>();
    const exchange = exchangeOptions(options);
    registerPromptOverridesIpcHandlers({
      ipcMain: {
        handle: (channel: string, handler: never) => void handlers.set(channel, handler),
      } as never,
      getAppConfigDir: () => appConfigDir,
      createStore: (directory) =>
        createPromptOverrideStore({ directory, catalog: [GREETING, STATIC, NOTE] }),
      exchange,
    });
    const sender = { id: 7 };
    const call = (channel: string, request?: unknown) =>
      handlers.get(channel)!({ sender }, request);
    return { appConfigDir, call, exchange, sender };
  }

  const STATIC = definePrompt({
    id: "test.desktop-static",
    title: "Static",
    component: "desktop",
    usedIn: ["packages/desktop/test/developerMode.test.ts"],
    description: "A second test entry.",
    defaultText: "Unchanged.",
  });
  const NOTE = definePrompt({
    id: "test.desktop-note",
    title: "Note",
    component: "desktop",
    usedIn: ["packages/desktop/test/developerMode.test.ts"],
    description: "A third test entry.",
    defaultText: "A note.",
  });

  it("refuses export and import while developer mode is off or outside a desktop window", async () => {
    for (const [options, code] of [
      [{ developerModeOn: async () => false }, "developer-mode-off"],
      [
        {
          developerModeOn: async () => {
            throw new Error("settings unreadable");
          },
        },
        "developer-mode-off",
      ],
      [{ isDesktopWindowSender: () => false }, "not-desktop"],
    ] as const) {
      const { appConfigDir, call, exchange } = await registerExchange(options);
      try {
        expect(await call(PlatformChannels.PromptOverridesExport, { ids: [GREETING.id] })).toEqual({
          ok: false,
          code,
        });
        expect(await call(PlatformChannels.PromptOverridesImportOpen)).toEqual({ ok: false, code });
        expect(
          await call(PlatformChannels.PromptOverridesImportApply, {
            entries: [{ id: GREETING.id, text: "Hi {{name}}" }],
          }),
        ).toEqual({ ok: false, code });
        expect(exchange.dialogs.chooseExportPath).not.toHaveBeenCalled();
        expect(exchange.dialogs.chooseImportPath).not.toHaveBeenCalled();
        await expect(readdir(appConfigDir)).resolves.toEqual([]);
      } finally {
        await rm(appConfigDir, { recursive: true, force: true });
      }
    }
  });

  it("exports only modified prompts to the path chosen in the save dialog", async () => {
    const outputDir = await mkdtemp(join(tmpdir(), "anet-one-export-"));
    const target = join(outputDir, "chosen.json");
    const chooseExportPath = vi.fn(async () => target as string | undefined);
    const { appConfigDir, call, sender } = await registerExchange({
      dialogs: { chooseExportPath, chooseImportPath: vi.fn(async () => undefined) },
    });
    try {
      expect(await call(PlatformChannels.PromptOverridesExport, { ids: [GREETING.id] })).toEqual({
        ok: false,
        code: "nothing-to-export",
      });
      expect(chooseExportPath).not.toHaveBeenCalled();

      await call(PlatformChannels.PromptOverridesSave, { id: GREETING.id, text: "Hi {{name}}" });
      expect(await call(PlatformChannels.PromptOverridesExport, { ids: "all" })).toEqual({
        ok: false,
        code: "invalid-request",
      });
      expect(
        await call(PlatformChannels.PromptOverridesExport, {
          ids: [GREETING.id, STATIC.id, "../x"],
        }),
      ).toEqual({ ok: true, path: target, count: 1 });
      expect(chooseExportPath).toHaveBeenCalledWith(
        sender,
        "anet-one-prompt-overrides-2026-12-12.json",
      );
      expect(JSON.parse(await readFile(target, "utf8"))).toEqual({
        format: "anet-one-prompt-overrides",
        version: 1,
        application: "4.8.0-test",
        exported: new Date(2026, 11, 12, 10, 0).toISOString(),
        prompts: [
          {
            id: GREETING.id,
            title: "Greeting",
            baseDefaultSha256: promptTextHash(GREETING.defaultText),
            text: "Hi {{name}}",
          },
        ],
      });
      expect(await readdir(outputDir)).toEqual(["chosen.json"]);

      chooseExportPath.mockResolvedValueOnce(undefined);
      expect(await call(PlatformChannels.PromptOverridesExport, { ids: [GREETING.id] })).toEqual({
        ok: false,
        code: "canceled",
      });
    } finally {
      await rm(appConfigDir, { recursive: true, force: true });
      await rm(outputDir, { recursive: true, force: true });
    }
  });

  it("reviews the file chosen in the open dialog and applies only the entries sent", async () => {
    const inputDir = await mkdtemp(join(tmpdir(), "anet-one-import-"));
    const source = join(inputDir, "overrides.json");
    const chooseImportPath = vi.fn(async () => source as string | undefined);
    const { appConfigDir, call } = await registerExchange({
      dialogs: { chooseExportPath: vi.fn(async () => undefined), chooseImportPath },
    });
    try {
      await writeFile(source, "not json");
      expect(await call(PlatformChannels.PromptOverridesImportOpen)).toEqual({
        ok: false,
        code: "invalid-file",
        error: { code: "not-json" },
      });

      await writeFile(
        source,
        JSON.stringify({
          format: "anet-one-prompt-overrides",
          version: 1,
          application: "4.7.0",
          prompts: [
            { id: GREETING.id, text: "Hi {{name}}" },
            { id: STATIC.id, text: "Changed." },
            { id: "../../outside", text: "x" },
          ],
        }),
      );
      const opened = (await call(PlatformChannels.PromptOverridesImportOpen)) as {
        ok: true;
        review: { fileName: string; application: string; entries: Array<{ state: string }> };
      };
      expect(opened.ok).toBe(true);
      expect(opened.review.fileName).toBe("overrides.json");
      expect(opened.review.application).toBe("4.7.0");
      expect(opened.review.entries.map((entry) => entry.state)).toEqual([
        "change",
        "change",
        "unknownId",
      ]);
      // Opening writes nothing.
      await expect(readdir(appConfigDir)).resolves.toEqual([]);

      for (const entries of [
        [],
        "x",
        [{ id: STATIC.id }],
        Array.from({ length: 4 }, () => ({ id: STATIC.id, text: "x" })),
      ]) {
        expect(await call(PlatformChannels.PromptOverridesImportApply, { entries })).toEqual({
          ok: false,
          code: "invalid-request",
        });
      }
      expect(
        await call(PlatformChannels.PromptOverridesImportApply, {
          entries: [
            { id: STATIC.id, text: "Changed." },
            { id: "../../outside", text: "x" },
          ],
        }),
      ).toEqual({
        ok: true,
        outcomes: [
          { id: STATIC.id, ok: true, result: "written" },
          { id: "../../outside", ok: false, code: "unknown-prompt" },
        ],
      });
      const directory = promptOverridesDirectory(appConfigDir);
      expect((await readdir(directory)).sort()).toEqual([".defaults", "test.desktop-static.md"]);
      expect(await readdir(appConfigDir)).toEqual(["prompts"]);
    } finally {
      await rm(appConfigDir, { recursive: true, force: true });
      await rm(inputDir, { recursive: true, force: true });
    }
  });
});
