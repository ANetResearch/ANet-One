import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Event, type IChannelServer, type IServerChannel } from "@anet-one/rpc";
import { ISettingService, ServiceCollection } from "@anet-one/services";
import {
  ALL_RECORDS_OFF,
  DEFAULT_RECORD_SETTINGS,
  EXPORT_LOGS_LOG_FILES_OFF_ERROR,
  getDesktopMenuMessage,
  setRecordState,
} from "@anet-one/shared";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  exposeWindowHostAttachmentServices,
  MOBILE_LOG_STORE_READ_ONLY,
  MOBILE_RECORDS_READ_ONLY,
} from "../src/host/windowHostAttachmentRpcPolicy.js";
import { buildExportLogsMenuItem } from "../src/main/desktopExportLogsMenuItem.js";
import { readBootstrapRecordState } from "../src/main/desktopRecordsBootstrap.js";
import { exportLogs } from "../src/main/exportLogs.js";

/* Settings > Security and control > Records on this computer (docs/anet/control.rst): what the
   desktop does with each switch on and off, and the rule that a phone cannot change them. The
   conversation log storage limit (docs/anet/tasks.rst) follows the same rule. */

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
  shell: { showItemInFolder: vi.fn() },
  webContents: { fromId: () => undefined },
}));

afterEach(() => setRecordState(ALL_RECORDS_OFF));

const RECORDS_ON = {
  records: { logFiles: true, usageRecords: true, modelIo: true, debugSnapshots: true },
};

function fakeSettingService() {
  return {
    get: vi.fn(async () => ({ records: DEFAULT_RECORD_SETTINGS })),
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

describe("records from a phone", () => {
  it("refuses a patch that changes the records without writing it", async () => {
    const service = fakeSettingService();
    const channel = exposeSettings("web-remote-replayable", service);
    await expect(channel.call("ctx", "update", [RECORDS_ON])).rejects.toMatchObject({
      code: MOBILE_RECORDS_READ_ONLY,
    });
    await expect(
      channel.call("ctx", "update", [{ keepAwakeWhileRunning: true, ...RECORDS_ON }]),
    ).rejects.toMatchObject({ code: MOBILE_RECORDS_READ_ONLY });
    expect(service.update).not.toHaveBeenCalled();
  });

  it("leaves the desktop attachment free to change them", async () => {
    const service = fakeSettingService();
    const channel = exposeSettings("desktop-continuous", service);
    await channel.call("ctx", "update", [RECORDS_ON]);
    expect(service.update).toHaveBeenCalledWith(RECORDS_ON);
  });

  it("refuses a change of the conversation log storage limit, which would delete stored logs", async () => {
    const service = fakeSettingService();
    const channel = exposeSettings("web-remote-replayable", service);
    for (const patch of [
      { anetInboxLogStoreLimitMb: 0 },
      { anetInboxLogStoreLimitMb: 50 },
      { keepAwakeWhileRunning: true, anetInboxLogStoreLimitMb: 1024 },
    ]) {
      await expect(channel.call("ctx", "update", [patch])).rejects.toMatchObject({
        code: MOBILE_LOG_STORE_READ_ONLY,
      });
    }
    expect(service.update).not.toHaveBeenCalled();
    await channel.call("ctx", "update", [{ keepAwakeWhileRunning: true }]);
    expect(service.update).toHaveBeenCalledTimes(1);

    const desktop = fakeSettingService();
    await exposeSettings("desktop-continuous", desktop).call("ctx", "update", [
      { anetInboxLogStoreLimitMb: 0 },
    ]);
    expect(desktop.update).toHaveBeenCalledWith({ anetInboxLogStoreLimitMb: 0 });
  });
});

describe("the switches the main process reads before its first log line", () => {
  it("reads off without settings, before the upgrade step, and for a malformed file", async () => {
    const dir = await mkdtemp(join(tmpdir(), "anet-one-records-"));
    const file = join(dir, "setting.json");
    try {
      expect(readBootstrapRecordState(file)).toEqual(ALL_RECORDS_OFF);
      // An earlier version's settings: the upgrade step has not run, so every record is off.
      await writeFile(file, JSON.stringify({ ...RECORDS_ON, modelIoRecordingEnabled: true }));
      expect(readBootstrapRecordState(file)).toEqual(ALL_RECORDS_OFF);
      await writeFile(file, "{ not json");
      expect(readBootstrapRecordState(file)).toEqual(ALL_RECORDS_OFF);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("reads the user's choice once the upgrade step has run", async () => {
    const dir = await mkdtemp(join(tmpdir(), "anet-one-records-"));
    const file = join(dir, "setting.json");
    try {
      await writeFile(
        file,
        JSON.stringify({ records: { logFiles: true }, recordsOffMigrationVersion: 1 }),
      );
      expect(readBootstrapRecordState(file)).toEqual({
        logFiles: true,
        usageRecords: false,
        modelIo: false,
        debugSnapshots: false,
      });
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});

describe("Help > Export logs", () => {
  const label = (id: Parameters<typeof getDesktopMenuMessage>[1]) =>
    getDesktopMenuMessage("en-US", id);

  it("on: is available", () => {
    setRecordState({ logFiles: true });
    const onClick = vi.fn();
    const item = buildExportLogsMenuItem(label, onClick, "darwin");
    expect(item).toMatchObject({ label: "Export logs" });
    expect(item.enabled).not.toBe(false);
    item.click?.(undefined as never, undefined, undefined as never);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("off: is unavailable and states why in one sentence", () => {
    const reason = "Log files are off in Security and control, so there are no logs to export.";
    expect(buildExportLogsMenuItem(label, vi.fn(), "darwin")).toEqual({
      label: "Export logs",
      enabled: false,
      sublabel: reason,
      toolTip: reason,
    });
    expect(buildExportLogsMenuItem(label, vi.fn(), "win32")).toEqual({
      label: reason,
      enabled: false,
    });
  });

  it("off: exports nothing, whichever entry point asks", async () => {
    const outputRoot = await mkdtemp(join(tmpdir(), "anet-one-export-"));
    try {
      await expect(exportLogs({ getExportLogDir: () => outputRoot })).resolves.toEqual({
        success: false,
        error: EXPORT_LOGS_LOG_FILES_OFF_ERROR,
      });
      expect(await readdir(outputRoot)).toEqual([]);
    } finally {
      await rm(outputRoot, { recursive: true, force: true });
    }
  });
});
