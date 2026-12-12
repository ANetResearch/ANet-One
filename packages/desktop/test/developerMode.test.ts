import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Event, type IChannelServer, type IServerChannel } from "@anet-one/rpc";
import { ISettingService, ServiceCollection } from "@anet-one/services";
import { PlatformChannels } from "@anet-one/shared";
import { definePrompt } from "@anet-one/shared/prompt-registry";
import { createPromptOverrideStore } from "@anet-one/shared/prompts/node";
import { describe, expect, it, vi } from "vitest";
import {
  exposeWindowHostAttachmentServices,
  MOBILE_DEVELOPER_MODE_READ_ONLY,
  resolveWindowHostServiceExposurePolicy,
} from "../src/host/windowHostAttachmentRpcPolicy.js";
import {
  promptOverridesDirectory,
  registerPromptOverridesIpcHandlers,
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
];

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

  it("gives the phone no channel that writes prompt overrides", () => {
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
});
