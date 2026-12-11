import { describe, expect, it } from "vitest";
import { appSettingsSchema, type AppSettings } from "@anet-one/shared";
import {
  createRelayDeviceMid,
  createWebRemoteControlDeviceStorage,
  reusableRelayDeviceIdentity,
} from "../src/main/web-remote-relay/webRemoteControlDeviceStorage";

const ORIGIN = "https://relay.example.com";

function storageOver(settings: { current: Partial<AppSettings> }) {
  return createWebRemoteControlDeviceStorage({
    loadSettings: async () => settings.current as AppSettings,
    patchSettings: async (patch) => {
      settings.current = { ...settings.current, ...patch };
    },
    deleteLegacyCredential: async () => {},
  });
}

describe("web remote control relay device identity", () => {
  it("creates a random relay-scoped identifier for every registration", () => {
    const first = createRelayDeviceMid();
    const second = createRelayDeviceMid();
    expect(first).toMatch(/^[0-9a-f-]{36}$/u);
    expect(second).not.toBe(first);
  });

  it("reuses a saved registration only for the same account and relay with its own identifier", async () => {
    const settings = { current: {} as Partial<AppSettings> };
    const storage = storageOver(settings);
    await storage.save({
      deviceSid: "sid-1",
      deviceMid: "relay-mid-1",
      userId: "user-1",
      endpointOrigin: ORIGIN,
    });
    const stored = await storage.load();
    expect(reusableRelayDeviceIdentity(stored, "user-1", ORIGIN)).toEqual({
      deviceSid: "sid-1",
      deviceMid: "relay-mid-1",
    });
    expect(reusableRelayDeviceIdentity(stored, "user-2", ORIGIN)).toBeNull();
    expect(reusableRelayDeviceIdentity(stored, "user-1", "https://other.example.com")).toBeNull();
    expect(reusableRelayDeviceIdentity(undefined, "user-1", ORIGIN)).toBeNull();
  });

  it("reads a registration saved by an earlier version and registers again", () => {
    const settings = appSettingsSchema.parse({
      webRemoteControlRelayV2Device: {
        deviceSid: "legacy-sid",
        userId: "user-1",
        endpointOrigin: ORIGIN,
      },
    });
    expect(settings.webRemoteControlRelayV2Device).toEqual({
      deviceSid: "legacy-sid",
      userId: "user-1",
      endpointOrigin: ORIGIN,
    });
    expect(
      reusableRelayDeviceIdentity(settings.webRemoteControlRelayV2Device, "user-1", ORIGIN),
    ).toBeNull();
  });
});
