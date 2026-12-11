import { describe, expect, it } from "vitest";
import type { IChannelServer, IServerChannel } from "@anet-one/rpc";
import {
  ANET_LOCAL_READ_ONLY,
  IANetComponentsService,
  IANetLocalService,
  IBroadcastService,
  IProjectService,
  IRemoteProjectService,
  ServiceCollection,
} from "@anet-one/services";
import { exposeWindowHostAttachmentServices } from "../src/host/windowHostAttachmentRpcPolicy.js";

/* 手机远程控制对本机核心只读（specs/anet-local-core-link.md「Mobile remote control」）：
   Host 发布给手机的频道只放行读取方法，修改方法（含密钥与配对）在 Host 内被拒绝，不会到达本机核心；
   设备列表不含配对窗口与配对码；组件频道不发布给手机。 */

const OFFLINE = { state: "not-installed" } as const;
const APPLIED = { outcome: "applied" } as const;
/** 桌面读到的设备列表含配对窗口与配对码；手机读到的不含。 */
const DEVICES = {
  state: "connected",
  devices: {
    devices: [{ id: "CARD01", kind: "card", name: "Desk" }],
    pairing: { open: true, until: 1_800_000_000, sessions: [{ id: "s1", code: "482913" }] },
    offers: [],
  },
} as const;

function fakeService(): IANetLocalService & { calls: string[] } {
  const calls: string[] = [];
  const record =
    <T>(name: string, value: T) =>
    async (): Promise<T> => {
      calls.push(name);
      return value;
    };
  return {
    calls,
    getCore: record("getCore", OFFLINE),
    getServices: record("getServices", OFFLINE),
    getServiceUsage: record("getServiceUsage", OFFLINE),
    getInference: record("getInference", OFFLINE),
    getNode: record("getNode", OFFLINE),
    getProviders: record("getProviders", OFFLINE),
    changeService: record("changeService", OFFLINE),
    changeInference: record("changeInference", OFFLINE),
    setupNode: record("setupNode", OFFLINE),
    tryService: record("tryService", OFFLINE),
    getEngines: record("getEngines", OFFLINE),
    getDevices: record("getDevices", DEVICES),
    getCardSettings: record("getCardSettings", OFFLINE),
    getStorage: record("getStorage", OFFLINE),
    getDiagnostics: record("getDiagnostics", OFFLINE),
    getUsage: record("getUsage", OFFLINE),
    changeDevices: record("changeDevices", OFFLINE),
    changeCardSettings: record("changeCardSettings", OFFLINE),
    changeProvider: record("changeProvider", { state: "connected" as const, result: APPLIED }),
    testProvider: record("testProvider", OFFLINE),
    changeEngine: record("changeEngine", OFFLINE),
    changeStorage: record("changeStorage", OFFLINE),
    searchMemory: record("searchMemory", OFFLINE),
    changeNode: record("changeNode", OFFLINE),
  } as unknown as IANetLocalService & { calls: string[] };
}

function expose(
  clientMode: "web-remote-replayable" | "desktop-continuous",
  service: IANetLocalService,
): IServerChannel<string> | undefined {
  const channels = new Map<string, IServerChannel<string>>();
  const server: IChannelServer<string> = {
    registerChannel: (name, channel) => void channels.set(name, channel),
  };
  const services = new ServiceCollection().register(IANetLocalService, service);
  exposeWindowHostAttachmentServices({
    server,
    services,
    clientMode,
    attachmentScope: { kind: "local" },
  });
  return channels.get(IANetLocalService.channelName);
}

const WRITES: ReadonlyArray<[string, unknown[]]> = [
  ["changeService", [{ kind: "settings", key: "chat", scope: "public" }]],
  ["changeService", [{ kind: "revoke", key: "chat", aid: "bafy" }]],
  ["changeInference", [{ kind: "start" }]],
  ["setupNode", []],
  ["tryService", [{ capability: "llm.chat/1", text: "hello" }]],
  ["changeDevices", [{ kind: "offer-create", name: "Phone" }]],
  ["changeDevices", [{ kind: "pairing-answer", session: "s1", accept: true }]],
  ["changeDevices", [{ kind: "revoke", id: "CARD01" }]],
  ["changeCardSettings", [{ id: "CARD01", settings: { volume: 2 } }]],
  ["changeProvider", [{ provider: "minimax", key: "sk-from-phone" }]],
  ["testProvider", [{ provider: "minimax" }]],
  ["changeEngine", [{ engine: "intent", action: "start" }]],
  ["changeStorage", [{ kind: "memory-delete", id: 3 }]],
  ["searchMemory", [{ query: "tea" }]],
  ["changeNode", [{ action: "stop" }]],
  ["openCorePage", ["models"]],
  // 合同以后新增的方法在手机上默认拒绝。
  ["deleteEverything", []],
];

describe("ANet Local over mobile remote control", () => {
  it("publishes the channel to the phone and passes reads through", async () => {
    const service = fakeService();
    const channel = expose("web-remote-replayable", service);
    expect(channel).toBeDefined();
    await expect(channel!.call("ctx", "getCore", [])).resolves.toEqual(OFFLINE);
    await expect(channel!.call("ctx", "getServices", [])).resolves.toEqual(OFFLINE);
    await expect(channel!.call("ctx", "getServiceUsage", ["chat"])).resolves.toEqual(OFFLINE);
    expect(service.calls).toEqual(["getCore", "getServices", "getServiceUsage"]);
  });

  it("passes every core section's read, without the pairing window or its codes", async () => {
    const service = fakeService();
    const channel = expose("web-remote-replayable", service);
    for (const method of [
      "getEngines",
      "getCardSettings",
      "getStorage",
      "getDiagnostics",
      "getUsage",
    ]) {
      await expect(channel!.call("ctx", method, [{}])).resolves.toEqual(OFFLINE);
    }
    const devices = (await channel!.call("ctx", "getDevices", [])) as {
      devices: { pairing: unknown; devices: unknown[] };
    };
    expect(devices.devices.pairing).toBeNull();
    expect(devices.devices.devices).toHaveLength(1);
    expect(JSON.stringify(devices)).not.toContain("482913");
    const desktop = expose("desktop-continuous", fakeService());
    expect(JSON.stringify(await desktop!.call("ctx", "getDevices", []))).toContain("482913");
  });

  it("does not publish the components channel to the phone", () => {
    const channels = new Map<string, IServerChannel<string>>();
    const server: IChannelServer<string> = {
      registerChannel: (name, channel) => void channels.set(name, channel),
    };
    exposeWindowHostAttachmentServices({
      server,
      services: new ServiceCollection().register(IANetComponentsService, {} as never),
      clientMode: "web-remote-replayable",
      attachmentScope: { kind: "local" },
    });
    expect(channels.has(IANetComponentsService.channelName)).toBe(false);
  });

  it.each(WRITES)("refuses %s in the Host without reaching the core", async (method, args) => {
    const service = fakeService();
    const channel = expose("web-remote-replayable", service);
    await expect(channel!.call("ctx", method, args)).rejects.toMatchObject({
      code: ANET_LOCAL_READ_ONLY,
    });
    expect(service.calls).toEqual([]);
  });

  it("serves this computer's ANet Local, read-only, to a phone on a remote workspace", async () => {
    const service = fakeService();
    const broadcast = { onMessage: () => ({ dispose() {} }) };
    const windowServices = new ServiceCollection()
      .register(IANetLocalService, service)
      .register(IProjectService, {} as never)
      .register(IRemoteProjectService, {} as never)
      .register(IBroadcastService, broadcast as never);
    const channels = new Map<string, IServerChannel<string>>();
    const server: IChannelServer<string> = {
      registerChannel: (name, channel) => void channels.set(name, channel),
    };
    // 远端 Host 不注册 ANet Local。
    exposeWindowHostAttachmentServices({
      server,
      services: new ServiceCollection(),
      clientMode: "web-remote-replayable",
      attachmentScope: { kind: "remote" },
      windowServices,
    });
    const channel = channels.get(IANetLocalService.channelName);
    expect(channel).toBeDefined();
    await expect(channel!.call("ctx", "getNode", [])).resolves.toEqual(OFFLINE);
    await expect(channel!.call("ctx", "setupNode", [])).rejects.toMatchObject({
      code: ANET_LOCAL_READ_ONLY,
    });
    expect(service.calls).toEqual(["getNode"]);
  });

  it("publishes no ANet Local channel to the phone when the Host has none", () => {
    const channels = new Map<string, IServerChannel<string>>();
    const server: IChannelServer<string> = {
      registerChannel: (name, channel) => void channels.set(name, channel),
    };
    exposeWindowHostAttachmentServices({
      server,
      services: new ServiceCollection(),
      clientMode: "web-remote-replayable",
      attachmentScope: { kind: "local" },
    });
    expect(channels.has(IANetLocalService.channelName)).toBe(false);
  });

  it("leaves the desktop window with the full service", async () => {
    const service = fakeService();
    const channel = expose("desktop-continuous", service);
    await expect(channel!.call("ctx", "setupNode", [])).resolves.toEqual(OFFLINE);
    expect(service.calls).toEqual(["setupNode"]);
  });
});
