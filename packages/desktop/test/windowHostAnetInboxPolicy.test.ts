import { Event, type IChannelServer, type IServerChannel } from "@anet-one/rpc";
import {
  IANetInboxService,
  IBroadcastService,
  IProjectService,
  IRemoteProjectService,
  ServiceCollection,
} from "@anet-one/services";
import { describe, expect, it, vi } from "vitest";
import { exposeWindowHostAttachmentServices } from "../src/host/windowHostAttachmentRpcPolicy.js";

/* ANet Inbox 频道的 attachment 暴露（specs/anet-inbox-link.md「Mobile remote control」）：
   手机远控 attachment 的身份来自 Host 为该 MessagePort 建立的 ChannelServer 与 main 进程
   给出的 clientMode，手机只拿到受限实例；桌面 attachment 拿到完整服务。 */

const HIGH_RISK_ASK = {
  id: "a-1",
  inbox: "",
  inboxName: "Desk",
  state: "waiting",
  received: 1,
  text: "Bash: git push origin main",
  title: null,
  agent: "ANet One",
  thread: null,
  type: "approval",
  risk: 2,
  highRisk: true,
  category: "send",
  expires: 9_999_999_999,
  options: ["Allow once", "Deny"],
  deny: 1,
  reason: null,
  detail: null,
  preview: null,
  verdict: null,
};

function fakeInbox() {
  return {
    getStatus: vi.fn(),
    listDevices: vi.fn(),
    getPanel: vi.fn(async () => ({
      state: "connected",
      panel: {
        seq: 1,
        inboxName: "Desk",
        asks: [HIGH_RISK_ASK],
        recent: [],
        messages: [],
        upstreams: [],
      },
    })),
    answerAsk: vi.fn(async () => ({
      state: "connected",
      answer: { outcome: "accepted", reason: null, by: "Desk" },
    })),
    sendMessage: vi.fn(),
    onDidAnswerPermission: Event.None,
  };
}

function fakeServer() {
  const channels = new Map<string, IServerChannel<unknown>>();
  const server: IChannelServer = {
    registerChannel: (name: string, channel: IServerChannel<unknown>) => {
      channels.set(name, channel);
    },
  } as IChannelServer;
  return { server, channels };
}

const allowHighRisk = { id: "a-1", inbox: "", choice: 0, hold: true };

describe("ANet Inbox channel per attachment", () => {
  it("gives a desktop attachment the full service", async () => {
    const inbox = fakeInbox();
    const services = new ServiceCollection().register(
      IANetInboxService,
      inbox as unknown as IANetInboxService,
    );
    const { server, channels } = fakeServer();
    exposeWindowHostAttachmentServices({
      server,
      services,
      clientMode: "desktop-continuous",
      attachmentScope: { kind: "local" },
    });
    await channels
      .get(IANetInboxService.channelName)!
      .call(undefined, "answerAsk", [allowHighRisk]);
    expect(inbox.answerAsk).toHaveBeenCalledWith(allowHighRisk);
  });

  it("gives a mobile attachment the restricted service on a local workspace", async () => {
    const inbox = fakeInbox();
    const services = new ServiceCollection().register(
      IANetInboxService,
      inbox as unknown as IANetInboxService,
    );
    const { server, channels } = fakeServer();
    exposeWindowHostAttachmentServices({
      server,
      services,
      clientMode: "web-remote-replayable",
      attachmentScope: { kind: "local" },
    });
    const channel = channels.get(IANetInboxService.channelName);
    expect(channel).toBeDefined();
    expect(await channel!.call(undefined, "answerAsk", [allowHighRisk])).toEqual({
      state: "connected",
      answer: { outcome: "refused", reason: "remote_high_risk", by: null },
    });
    expect(inbox.answerAsk).not.toHaveBeenCalled();
    await channel!.call(undefined, "answerAsk", [{ ...allowHighRisk, choice: 1 }]);
    expect(inbox.answerAsk).toHaveBeenCalledWith({
      id: "a-1",
      inbox: "",
      choice: 1,
      hold: false,
      via: "remote-control",
    });
  });

  it("serves this computer's Inbox, restricted, to a mobile attachment on a remote workspace", async () => {
    const localInbox = fakeInbox();
    const broadcast = { onMessage: () => ({ dispose() {} }) };
    const windowServices = new ServiceCollection()
      .register(IANetInboxService, localInbox as unknown as IANetInboxService)
      .register(IProjectService, {} as never)
      .register(IRemoteProjectService, {} as never)
      .register(IBroadcastService, broadcast as never);
    // 远端 Host 不注册 ANet Inbox。
    const remoteServices = new ServiceCollection();
    const { server, channels } = fakeServer();
    exposeWindowHostAttachmentServices({
      server,
      services: remoteServices,
      clientMode: "web-remote-replayable",
      attachmentScope: { kind: "remote" },
      windowServices,
    });
    const channel = channels.get(IANetInboxService.channelName);
    expect(channel).toBeDefined();
    expect(await channel!.call(undefined, "answerAsk", [allowHighRisk])).toMatchObject({
      answer: { outcome: "refused", reason: "remote_high_risk" },
    });
    expect(localInbox.answerAsk).not.toHaveBeenCalled();
  });

  it("publishes no ANet Inbox channel when the Host has none", () => {
    const { server, channels } = fakeServer();
    exposeWindowHostAttachmentServices({
      server,
      services: new ServiceCollection(),
      clientMode: "web-remote-replayable",
      attachmentScope: { kind: "local" },
    });
    expect(channels.has(IANetInboxService.channelName)).toBe(false);
  });
});
