import { Event, type IChannelServer, type IServerChannel } from "@anet-one/rpc";
import { ISettingService, ServiceCollection } from "@anet-one/services";
import { describe, expect, it, vi } from "vitest";
import {
  exposeWindowHostAttachmentServices,
  MOBILE_ADVANCED_FEATURES_READ_ONLY,
  scopeSettingServiceForMobile,
} from "../src/host/windowHostAttachmentRpcPolicy.js";

/* Advanced features (ia-spec 2.10.3): the four switches are a setting of this computer that only
   its desktop window changes. A phone attachment reads them but cannot write `advancedFeatures`;
   the Host refuses the patch before setting.json is touched, whatever the phone sends. */

const ALL_ON = {
  codingTools: true,
  agentDetails: true,
  automationDetails: true,
  connections: true,
};
const ALL_OFF = {
  codingTools: false,
  agentDetails: false,
  automationDetails: false,
  connections: false,
};

function fakeSettingService() {
  return {
    get: vi.fn(async () => ({ advancedFeatures: ALL_OFF })),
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
  const setting = channels.get(ISettingService.channelName);
  if (!setting) throw new Error("setting channel was not published");
  return setting;
}

describe("advanced features from a phone", () => {
  it("refuses any patch that carries advancedFeatures without writing it", async () => {
    const service = fakeSettingService();
    const setting = exposeSettings("web-remote-replayable", service);
    for (const advancedFeatures of [ALL_ON, ALL_OFF, null, undefined, {}]) {
      await expect(setting.call("ctx", "update", [{ advancedFeatures }])).rejects.toMatchObject({
        kind: "feature_disabled",
        code: MOBILE_ADVANCED_FEATURES_READ_ONLY,
      });
    }
    // Mixed with an allowed setting, the whole patch is refused.
    await expect(
      setting.call("ctx", "update", [{ keepAwakeWhileRunning: true, advancedFeatures: ALL_ON }]),
    ).rejects.toMatchObject({ code: MOBILE_ADVANCED_FEATURES_READ_ONLY });
    expect(service.update).not.toHaveBeenCalled();
  });

  it("still reads the switches and passes other settings", async () => {
    const service = fakeSettingService();
    const setting = exposeSettings("web-remote-replayable", service);
    await expect(setting.call("ctx", "get", [])).resolves.toMatchObject({
      advancedFeatures: ALL_OFF,
    });
    await setting.call("ctx", "update", [{ notifyFailed: false }]);
    expect(service.update).toHaveBeenCalledWith({ notifyFailed: false });
  });

  it("leaves the desktop window free to change them", async () => {
    const service = fakeSettingService();
    const setting = exposeSettings("desktop-continuous", service);
    await setting.call("ctx", "update", [{ advancedFeatures: ALL_ON }]);
    expect(service.update).toHaveBeenCalledWith({ advancedFeatures: ALL_ON });
  });

  it("refuses the patch in the scoped service itself", async () => {
    const service = fakeSettingService();
    const scoped = scopeSettingServiceForMobile(service as never);
    await expect(scoped.update({ advancedFeatures: ALL_ON } as never)).rejects.toMatchObject({
      code: MOBILE_ADVANCED_FEATURES_READ_ONLY,
    });
    expect(service.update).not.toHaveBeenCalled();
  });
});
