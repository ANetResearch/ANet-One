import { Event, type IChannelServer, type IServerChannel } from "@anet-one/rpc";
import { ISettingService, ServiceCollection } from "@anet-one/services";
import {
  ALL_PROTECTIONS_ON,
  DEFAULT_PROTECTION_SETTINGS,
  setProtectionState,
} from "@anet-one/shared";
import type { UpdateInfo } from "electron-updater";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  exposeWindowHostAttachmentServices,
  MOBILE_PROTECTIONS_READ_ONLY,
} from "../src/host/windowHostAttachmentRpcPolicy.js";
import { redactExportedLogChunk } from "../src/main/exportLogs.js";
import { createExecutableFileOpenConfirmer } from "../src/main/file-open-apps/executableOpenGuard.js";
import { ManifestUpdateProvider } from "../src/main/manifestUpdateProvider.js";
import {
  buildPluginSandboxCsp,
  shouldCancelSandboxNetworkRequest,
} from "../src/main/pluginSandbox/csp.js";
import {
  admitManifestFileWithoutChecksum,
  confirmUnverifiedUpdateInstall,
  wasUpdateAdmittedWithoutChecksum,
} from "../src/main/updateVerificationPolicy.js";

/* Settings > Security and control (docs/anet/control.rst): the protections the desktop main
   process enforces, on and off, and the rule that a phone cannot change any of them. */

vi.mock("electron", () => ({
  app: {
    getPath: () => "/tmp",
    getVersion: () => "0.0.0",
    getName: () => "ANet One",
    isPackaged: false,
    on: () => undefined,
  },
  BrowserWindow: { getFocusedWindow: () => null },
  dialog: { showMessageBox: vi.fn(async () => ({ response: 0 })) },
  webContents: { fromId: () => undefined },
}));

afterEach(() => setProtectionState(ALL_PROTECTIONS_ON));

function fakeSettingService() {
  return {
    get: vi.fn(async () => ({ protections: DEFAULT_PROTECTION_SETTINGS })),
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
): IServerChannel<string> {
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
  const channel = channels.get(ISettingService.channelName);
  if (!channel) throw new Error("setting channel was not published");
  return channel;
}

const FULL_CONTROL_PATCH = { protections: { ...DEFAULT_PROTECTION_SETTINGS, fullControl: true } };

describe("protections from a phone", () => {
  it("refuses a patch that changes the protections without writing it", async () => {
    const service = fakeSettingService();
    const channel = exposeSettings("web-remote-replayable", service);
    await expect(channel.call("ctx", "update", [FULL_CONTROL_PATCH])).rejects.toMatchObject({
      code: MOBILE_PROTECTIONS_READ_ONLY,
    });
    await expect(
      channel.call("ctx", "update", [{ keepAwakeWhileRunning: true, ...FULL_CONTROL_PATCH }]),
    ).rejects.toMatchObject({ code: MOBILE_PROTECTIONS_READ_ONLY });
    expect(service.update).not.toHaveBeenCalled();
  });

  it("still reads the settings, protections included, and writes other settings", async () => {
    const service = fakeSettingService();
    const channel = exposeSettings("web-remote-replayable", service);
    await expect(channel.call("ctx", "get", [])).resolves.toEqual({
      protections: DEFAULT_PROTECTION_SETTINGS,
    });
    await channel.call("ctx", "update", [{ keepAwakeWhileRunning: true }]);
    expect(service.update).toHaveBeenCalledWith({ keepAwakeWhileRunning: true });
  });

  it("leaves the desktop attachment free to change them", async () => {
    const service = fakeSettingService();
    const channel = exposeSettings("desktop-continuous", service);
    await channel.call("ctx", "update", [FULL_CONTROL_PATCH]);
    expect(service.update).toHaveBeenCalledWith(FULL_CONTROL_PATCH);
  });
});

describe("generated-page and plugin isolation", () => {
  const csp = () =>
    buildPluginSandboxCsp({ sandboxId: "sandbox-1", appIdentity: "app", csp: undefined });

  it("on: no network or external resources beyond what a plugin declares", () => {
    const policy = csp();
    expect(policy).toContain("connect-src 'none'");
    expect(policy).toContain("frame-src 'none'");
    expect(policy).not.toContain("https:");
    expect(shouldCancelSandboxNetworkRequest("gen-ui")).toBe(true);
    expect(shouldCancelSandboxNetworkRequest("mcp-app")).toBe(false);
  });

  it("off: network and external resources, with the isolation boundary unchanged", () => {
    setProtectionState({ contentIsolation: false });
    const policy = csp();
    expect(policy).toContain("connect-src https: http: wss: ws:");
    expect(policy).toMatch(/script-src [^;]*https: http:/u);
    expect(policy).toContain("frame-src https: http:");
    expect(policy).toContain("object-src 'none'");
    expect(policy).toMatch(/frame-ancestors \S+/u);
    expect(shouldCancelSandboxNetworkRequest("gen-ui")).toBe(false);
  });
});

describe("confirmation before opening executable files", () => {
  it("on: asks, with Cancel as the default", async () => {
    const showMessageBox = vi.fn(async () => ({ response: 0 }));
    const confirm = createExecutableFileOpenConfirmer(() => "en-US", showMessageBox);
    expect(await confirm("/tmp/run.sh")).toBe(false);
    expect(showMessageBox).toHaveBeenCalledTimes(1);
  });

  it("off: opens without asking", async () => {
    setProtectionState({ executableOpenConfirmation: false });
    const showMessageBox = vi.fn(async () => ({ response: 0 }));
    const confirm = createExecutableFileOpenConfirmer(() => "en-US", showMessageBox);
    expect(await confirm("/tmp/run.sh")).toBe(true);
    expect(showMessageBox).not.toHaveBeenCalled();
  });
});

function manifestProvider() {
  return new ManifestUpdateProvider(
    {
      provider: "custom",
      manifestUrl: "https://updates.example.test/{channel}/{platform}/latest.yml",
      releasePlatform: "linux-x86_64",
      releaseChannel: "stable",
    },
    {} as never,
    {
      executor: { request: vi.fn() },
      isUseMultipleRangeRequest: false,
      platform: "linux",
    } as never,
  );
}

const UNCHECKED_UPDATE = {
  version: "9.9.8",
  files: [{ url: "ANet-One.AppImage" }],
  path: "ANet-One.AppImage",
  sha512: "",
  releaseDate: "2026-12-11T00:00:00.000Z",
} as unknown as UpdateInfo;

describe("update verification", () => {
  it("on: refuses a manifest file without a checksum and never shows the dialog", async () => {
    expect(() => manifestProvider().resolveFiles(UNCHECKED_UPDATE)).toThrow(/missing checksum/u);
    expect(admitManifestFileWithoutChecksum("9.9.7")).toBe(false);
    const showMessageBox = vi.fn(async () => ({ response: 1 }));
    expect(
      await confirmUnverifiedUpdateInstall({
        failure: "invalid",
        version: "9.9.8",
        locale: "en-US",
        showMessageBox,
      }),
    ).toBe(false);
    expect(showMessageBox).not.toHaveBeenCalled();
  });

  it("off: admits the file, records the version and installs only after the dialog", async () => {
    setProtectionState({ updateVerification: false });
    expect(manifestProvider().resolveFiles(UNCHECKED_UPDATE)).toHaveLength(1);
    expect(wasUpdateAdmittedWithoutChecksum("9.9.8")).toBe(true);

    const declined = vi.fn(async () => ({ response: 0 }));
    expect(
      await confirmUnverifiedUpdateInstall({
        failure: "checksum-missing",
        version: "9.9.8",
        locale: "en-US",
        showMessageBox: declined,
      }),
    ).toBe(false);
    const options = (declined.mock.calls[0] as unknown as [Record<string, unknown>])[0];
    expect(options).toMatchObject({ type: "warning", defaultId: 0, cancelId: 0 });
    expect(String(options.message)).toContain("could not be verified");
    expect(String(options.detail)).toContain("no checksum");

    const accepted = vi.fn(async () => ({ response: 1 }));
    expect(
      await confirmUnverifiedUpdateInstall({
        failure: "invalid",
        version: "9.9.8",
        locale: "zh-CN",
        showMessageBox: accepted,
      }),
    ).toBe(true);
  });
});

describe("secret redaction of exported logs", () => {
  const chunk = "Authorization: Bearer fake-bearer-value-0008\n";

  it("on: replaces credentials in the exported logs", () => {
    expect(redactExportedLogChunk(chunk)).not.toContain("fake-bearer-value-0008");
  });

  it("off: exports the logs as written", () => {
    setProtectionState({ secretRedaction: false });
    expect(redactExportedLogChunk(chunk)).toBe(chunk);
  });
});
