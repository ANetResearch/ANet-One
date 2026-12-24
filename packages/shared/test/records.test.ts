import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ALL_RECORDS_OFF,
  DEFAULT_RECORD_SETTINGS,
  RECORDS_OFF_MIGRATION_VERSION,
  getRecordState,
  isRecordEnabled,
  migrateRecordsOffOnUpgrade,
  readRecordStateFromRawSettings,
  setRecordState,
  settingsPatchChangesRecords,
  subscribeRecordState,
} from "../src/records";
import { anetOneWorkspaceUpdateRecordsParamsSchema } from "../src/anet-one-protocol/index";
import { HostMessageTypes } from "../src/channels";
import { hostIncomingMessageSchema } from "../src/validation";
import { appSettingsPatchSchema, appSettingsSchema } from "../src/validationAppSettings";

/* Settings > Security and control > Records on this computer (docs/anet/control.rst): stored form,
   the one-time upgrade step, the process accessor and the protocol payload. */

afterEach(() => setRecordState(ALL_RECORDS_OFF));

const ALL_ON = { logFiles: true, usageRecords: true, modelIo: true, debugSnapshots: true };

describe("stored record settings", () => {
  it("reads every record off for a new installation and records that the step ran", () => {
    const settings = appSettingsSchema.parse({});
    expect(settings.records).toEqual(DEFAULT_RECORD_SETTINGS);
    expect(settings.recordsOffMigrationVersion).toBe(RECORDS_OFF_MIGRATION_VERSION);
  });

  it("turns every record off once on upgrade and drops the earlier model input and output switch", () => {
    const settings = appSettingsSchema.parse({
      records: ALL_ON,
      modelIoRecordingEnabled: true,
      keepAwakeWhileRunning: true,
    });
    expect(settings.records).toEqual(DEFAULT_RECORD_SETTINGS);
    expect(settings.recordsOffMigrationVersion).toBe(1);
    expect(settings.keepAwakeWhileRunning).toBe(true);
    expect(settings).not.toHaveProperty("modelIoRecordingEnabled");
  });

  it("never resets a choice made after the step ran", () => {
    const settings = appSettingsSchema.parse({
      records: { logFiles: true, usageRecords: true },
      recordsOffMigrationVersion: 1,
    });
    expect(settings.records).toEqual({
      ...DEFAULT_RECORD_SETTINGS,
      logFiles: true,
      usageRecords: true,
    });
    expect(migrateRecordsOffOnUpgrade({ records: ALL_ON, recordsOffMigrationVersion: 1 })).toEqual({
      records: ALL_ON,
      recordsOffMigrationVersion: 1,
    });
  });

  it("reads a malformed value as every record off without invalidating other settings", () => {
    const settings = appSettingsSchema.parse({
      records: "on",
      recordsOffMigrationVersion: 1,
      keepAwakeWhileRunning: true,
    });
    expect(settings.records).toEqual(DEFAULT_RECORD_SETTINGS);
    expect(settings.keepAwakeWhileRunning).toBe(true);
  });

  it("accepts only a complete records object in a settings patch", () => {
    expect(appSettingsPatchSchema.safeParse({ records: ALL_ON }).success).toBe(true);
    expect(appSettingsPatchSchema.safeParse({ records: { logFiles: true } }).success).toBe(false);
    // The earlier switch is no longer a setting: a patch that still names it writes nothing.
    expect(appSettingsPatchSchema.parse({ modelIoRecordingEnabled: true })).toEqual({});
    expect(settingsPatchChangesRecords({ records: ALL_ON })).toBe(true);
    expect(settingsPatchChangesRecords({ keepAwakeWhileRunning: true })).toBe(false);
  });

  it("reads the raw file the way the settings service will after the step", () => {
    expect(readRecordStateFromRawSettings({ records: ALL_ON })).toEqual(ALL_RECORDS_OFF);
    expect(
      readRecordStateFromRawSettings({ records: { modelIo: true }, recordsOffMigrationVersion: 1 }),
    ).toEqual({ ...ALL_RECORDS_OFF, modelIo: true });
    expect(readRecordStateFromRawSettings(null)).toEqual(ALL_RECORDS_OFF);
  });
});

describe("the process accessor", () => {
  it("records nothing until told otherwise and notifies on change only", () => {
    expect(getRecordState()).toEqual(ALL_RECORDS_OFF);
    const listener = vi.fn();
    const unsubscribe = subscribeRecordState(listener);
    setRecordState({ logFiles: true });
    expect(isRecordEnabled("logFiles")).toBe(true);
    expect(isRecordEnabled("usageRecords")).toBe(false);
    expect(listener).toHaveBeenCalledWith({ ...ALL_RECORDS_OFF, logFiles: true }, ALL_RECORDS_OFF);
    setRecordState({ logFiles: true });
    expect(listener).toHaveBeenCalledOnce();
    unsubscribe();
  });
});

describe("the state between processes", () => {
  it("carries the state to the agent and to window Hosts", () => {
    const workspace = { workspacePath: "/w", workspaceKey: "/w" };
    expect(
      anetOneWorkspaceUpdateRecordsParamsSchema.parse({ workspace, records: { logFiles: true } })
        .records,
    ).toEqual({ ...ALL_RECORDS_OFF, logFiles: true });
    expect(
      hostIncomingMessageSchema.safeParse({
        type: HostMessageTypes.RecordsChanged,
        records: ALL_ON,
      }).success,
    ).toBe(true);
  });
});

describe("join as the default behaviour of a message to a working session (decision D3)", () => {
  it("defaults to guide for a new installation and records that the step ran", async () => {
    const { INTERACTION_BEHAVIOR_JOIN_MIGRATION_VERSION } =
      await import("../src/validationAppSettings");
    const settings = appSettingsSchema.parse({});
    expect(settings.anetOneInteractionBehavior).toBe("guide");
    expect(settings.interactionBehaviorJoinMigrationVersion).toBe(
      INTERACTION_BEHAVIOR_JOIN_MIGRATION_VERSION,
    );
  });

  it("moves an existing installation from queue to guide once, then keeps the owner's choice", async () => {
    const { migrateInteractionBehaviorJoinDefault } = await import("../src/validationAppSettings");
    // 升级前的设置整份写入了缺省 queue：视为从未选过。
    const upgraded = appSettingsSchema.parse({ anetOneInteractionBehavior: "queue" });
    expect(upgraded.anetOneInteractionBehavior).toBe("guide");
    // 标记写入之后本人再选 queue，不再改动。
    const chosen = appSettingsSchema.parse({ ...upgraded, anetOneInteractionBehavior: "queue" });
    expect(chosen.anetOneInteractionBehavior).toBe("queue");
    expect(
      migrateInteractionBehaviorJoinDefault({
        anetOneInteractionBehavior: "queue",
        interactionBehaviorJoinMigrationVersion: 1,
      }),
    ).toEqual({ anetOneInteractionBehavior: "queue", interactionBehaviorJoinMigrationVersion: 1 });
  });
});
