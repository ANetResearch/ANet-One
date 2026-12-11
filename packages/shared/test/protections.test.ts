import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ALL_PROTECTIONS_ON,
  DEFAULT_PROTECTION_SETTINGS,
  PROTECTION_IDS,
  getProtectionState,
  isProtectionEnabled,
  normalizeProtectionState,
  protectionStateSchema,
  resolveProtectionState,
  setProtectionState,
  settingsPatchChangesProtections,
  subscribeProtectionState,
} from "../src/protections";
import { anetOneWorkspaceUpdateProtectionsParamsSchema } from "../src/anet-one-protocol/index";
import { HostMessageTypes } from "../src/channels";
import { hostIncomingMessageSchema } from "../src/validation";
import { appSettingsPatchSchema, appSettingsSchema } from "../src/validationAppSettings";

/* Settings > Security and control (docs/anet/control.rst): stored form, the master switch rule,
   the process accessor and the protocol payload. */

afterEach(() => setProtectionState(ALL_PROTECTIONS_ON));

describe("stored protection settings", () => {
  it("reads every protection on for a new installation or an upgrade without the key", () => {
    const settings = appSettingsSchema.parse({});
    expect(settings.protections).toEqual(DEFAULT_PROTECTION_SETTINGS);
    expect(resolveProtectionState(settings.protections)).toEqual(ALL_PROTECTIONS_ON);
  });

  it("reads a malformed value as every protection on without invalidating other settings", () => {
    const settings = appSettingsSchema.parse({ protections: "off", keepAwakeWhileRunning: true });
    expect(settings.keepAwakeWhileRunning).toBe(true);
    expect(settings.protections).toEqual(DEFAULT_PROTECTION_SETTINGS);
  });

  it("keeps switches that are off and drops unknown fields", () => {
    const settings = appSettingsSchema.parse({
      protections: { permissionPrompts: false, retiredSwitch: false },
    });
    expect(settings.protections?.permissionPrompts).toBe(false);
    expect(settings.protections?.riskConfirmation).toBe(true);
    expect(settings.protections).not.toHaveProperty("retiredSwitch");
  });

  it("accepts a patch only with the complete object", () => {
    const complete = { ...DEFAULT_PROTECTION_SETTINGS, fullControl: true };
    expect(appSettingsPatchSchema.parse({ protections: complete }).protections).toEqual(complete);
    expect(() => appSettingsPatchSchema.parse({ protections: { fullControl: true } })).toThrow();
  });
});

describe("full control", () => {
  it("turns every protection off and leaves the individual switches untouched", () => {
    const individual = { ...DEFAULT_PROTECTION_SETTINGS, secretRedaction: false };
    const on = resolveProtectionState({ ...individual, fullControl: true });
    expect(PROTECTION_IDS.every((id) => on[id] === false)).toBe(true);
    const off = resolveProtectionState({ ...individual, fullControl: false });
    expect(off.secretRedaction).toBe(false);
    expect(off.permissionPrompts).toBe(true);
  });
});

describe("process accessor", () => {
  it("keeps every protection on until the process is told otherwise", () => {
    for (const id of PROTECTION_IDS) expect(isProtectionEnabled(id)).toBe(true);
  });

  it("applies a state, notifies subscribers once per change and treats missing ids as on", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeProtectionState(listener);
    setProtectionState({ repetitionGuard: false });
    setProtectionState({ repetitionGuard: false });
    expect(listener).toHaveBeenCalledTimes(1);
    expect(isProtectionEnabled("repetitionGuard")).toBe(false);
    expect(isProtectionEnabled("permissionPrompts")).toBe(true);
    unsubscribe();
    setProtectionState(ALL_PROTECTIONS_ON);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(getProtectionState()).toEqual(ALL_PROTECTIONS_ON);
  });

  it("normalises anything that is not explicitly false to on", () => {
    expect(normalizeProtectionState(undefined)).toEqual(ALL_PROTECTIONS_ON);
    expect(normalizeProtectionState({ secretRedaction: false }).secretRedaction).toBe(false);
  });
});

describe("protocol payload", () => {
  it("fills protections a sender predates with on and ignores unknown ones", () => {
    const parsed = protectionStateSchema.parse({ permissionPrompts: false, futureSwitch: false });
    expect(parsed.permissionPrompts).toBe(false);
    expect(parsed.updateVerification).toBe(true);
    expect(parsed).not.toHaveProperty("futureSwitch");
  });

  it("reaches the Host of every window from the main process", () => {
    const message = hostIncomingMessageSchema.parse({
      type: HostMessageTypes.ProtectionsChanged,
      protections: { ...ALL_PROTECTIONS_ON, contentIsolation: false },
    });
    expect(message).toMatchObject({ protections: { contentIsolation: false } });
  });

  it("is carried by workspace/updateProtections", () => {
    const params = anetOneWorkspaceUpdateProtectionsParamsSchema.parse({
      workspace: { workspacePath: "/w", workspaceKey: "/w" },
      protections: { ...ALL_PROTECTIONS_ON, privateNetworkGuard: false },
    });
    expect(params.protections.privateNetworkGuard).toBe(false);
  });
});

describe("phone patches", () => {
  it("recognises a patch that changes the protections", () => {
    expect(settingsPatchChangesProtections({ protections: DEFAULT_PROTECTION_SETTINGS })).toBe(
      true,
    );
    expect(settingsPatchChangesProtections({ keepAwakeWhileRunning: true })).toBe(false);
    expect(settingsPatchChangesProtections(null)).toBe(false);
  });
});
