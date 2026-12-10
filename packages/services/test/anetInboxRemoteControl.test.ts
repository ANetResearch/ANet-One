import { Event } from "@anet-one/rpc";
import { describe, expect, it, vi } from "vitest";
import type { CommandAck } from "@anet-one/shared/anet-one-protocol-v4";
import type {
  ANetInboxAsk,
  ANetInboxPanel,
  IANetInboxService,
} from "../src/anet-inbox/contract.js";
import { scopeANetInboxServiceForRemoteControl } from "../src/anet-inbox/remoteControl.js";
import type { ANetOneAgentConversationCommandParams } from "../src/anet-one-agent/anetOneAgent.js";
import {
  notifyPermissionRequested,
  notifyResolveInteractionAck,
  type ANetOneAgentPermissionRequestObserver,
} from "../src/anet-one-agent/permissionRequestObserver.js";

/* 手机远控的 ANet Inbox 实例（specs/anet-inbox-link.md「Mobile remote control」）与
   Agent 服务对权限桥的通知。 */

function ask(overrides: Partial<ANetInboxAsk>): ANetInboxAsk {
  return {
    id: "a-1",
    inbox: "",
    inboxName: "Desk",
    state: "waiting",
    received: 1,
    text: "Bash: rm -rf build",
    title: null,
    agent: "ANet One",
    thread: null,
    type: "approval",
    risk: 1,
    highRisk: false,
    category: null,
    expires: 9_999_999_999,
    options: ["Allow once", "Deny"],
    deny: 1,
    reason: null,
    detail: null,
    preview: null,
    verdict: null,
    ...overrides,
  };
}

function fakeService(asks: ANetInboxAsk[]) {
  const panel: ANetInboxPanel = {
    seq: 1,
    inboxName: "Desk",
    asks,
    recent: [],
    messages: [],
    upstreams: [],
  };
  const service = {
    getStatus: vi.fn(),
    listDevices: vi.fn(),
    getPanel: vi.fn(async () => ({ state: "connected" as const, panel })),
    answerAsk: vi.fn(async () => ({
      state: "connected" as const,
      answer: { outcome: "accepted" as const, reason: null, by: "Desk" },
    })),
    sendMessage: vi.fn(async () => ({
      state: "connected" as const,
      sent: { outcome: "sent" as const, id: "m-1", devices: null, reason: null },
    })),
    onDidAnswerPermission: Event.None,
  };
  return service;
}

describe("remote-control ANet Inbox service", () => {
  it("refuses to allow a high-risk request without reaching the Inbox", async () => {
    const inner = fakeService([ask({ id: "a-1", risk: 2, highRisk: true })]);
    const scoped = scopeANetInboxServiceForRemoteControl(inner as unknown as IANetInboxService);
    expect(await scoped.answerAsk({ id: "a-1", inbox: "", choice: 0, hold: true })).toEqual({
      state: "connected",
      answer: { outcome: "refused", reason: "remote_high_risk", by: null },
    });
    expect(inner.answerAsk).not.toHaveBeenCalled();
  });

  it("treats every non-deny option of a high-risk choice as allowing", async () => {
    const inner = fakeService([
      ask({
        id: "c-1",
        inbox: "up.agentnetwork.org.cn",
        type: "choice",
        options: ["Send", "Draft", "Cancel"],
        deny: 2,
        risk: 0,
        highRisk: true,
      }),
    ]);
    const scoped = scopeANetInboxServiceForRemoteControl(inner as unknown as IANetInboxService);
    const refused = await scoped.answerAsk({
      id: "c-1",
      inbox: "up.agentnetwork.org.cn",
      choice: 1,
      hold: false,
    });
    expect(refused).toMatchObject({ answer: { outcome: "refused", reason: "remote_high_risk" } });
    await scoped.answerAsk({ id: "c-1", inbox: "up.agentnetwork.org.cn", choice: 2, hold: true });
    expect(inner.answerAsk).toHaveBeenCalledWith({
      id: "c-1",
      inbox: "up.agentnetwork.org.cn",
      choice: 2,
      hold: false,
    });
  });

  it("forwards denials and lower-risk answers without the confirmation flag", async () => {
    const inner = fakeService([
      ask({ id: "a-1", risk: 2, highRisk: true }),
      ask({ id: "a-2", risk: 1 }),
    ]);
    const scoped = scopeANetInboxServiceForRemoteControl(inner as unknown as IANetInboxService);
    await scoped.answerAsk({ id: "a-1", inbox: "", choice: 1, hold: false });
    await scoped.answerAsk({ id: "a-2", inbox: "", choice: 0, hold: true });
    expect(inner.answerAsk.mock.calls).toEqual([
      [{ id: "a-1", inbox: "", choice: 1, hold: false }],
      [{ id: "a-2", inbox: "", choice: 0, hold: false }],
    ]);
  });

  it("forwards an answer to a request missing from the panel without the confirmation flag", async () => {
    // 面板里没有的请求交给 Inbox 判断：不带 hold，高风险允许会被 Inbox 以 needs_hold 拒绝。
    const inner = fakeService([]);
    const scoped = scopeANetInboxServiceForRemoteControl(inner as unknown as IANetInboxService);
    await scoped.answerAsk({ id: "gone", inbox: "", choice: 0, hold: true });
    expect(inner.answerAsk).toHaveBeenCalledWith({ id: "gone", inbox: "", choice: 0, hold: false });
  });

  it("reports the Inbox as offline instead of answering", async () => {
    const inner = fakeService([]);
    inner.getPanel.mockResolvedValueOnce({ state: "not-installed" } as never);
    const scoped = scopeANetInboxServiceForRemoteControl(inner as unknown as IANetInboxService);
    expect(await scoped.answerAsk({ id: "a-1", inbox: "", choice: 1, hold: false })).toEqual({
      state: "not-installed",
    });
    expect(inner.answerAsk).not.toHaveBeenCalled();
  });

  it("passes reads, messages and the permission answer event through", async () => {
    const inner = fakeService([]);
    const scoped = scopeANetInboxServiceForRemoteControl(inner as unknown as IANetInboxService);
    await scoped.sendMessage({ to: { kind: "devices" }, text: "Back at six" });
    await scoped.getPanel();
    expect(inner.sendMessage).toHaveBeenCalledWith({
      to: { kind: "devices" },
      text: "Back at six",
    });
    expect(inner.getPanel).toHaveBeenCalledTimes(1);
    expect(scoped.onDidAnswerPermission).toBe(inner.onDidAnswerPermission);
  });
});

describe("agent service notifications to the permission bridge", () => {
  const params = (type: string, payload: unknown): ANetOneAgentConversationCommandParams =>
    ({
      workspacePath: "/w",
      workspaceIdentity: "ws-1",
      envelope: { commandId: "c", clientId: "x", sessionId: "s-1", type, payload },
    }) as unknown as ANetOneAgentConversationCommandParams;
  const ack = (status: CommandAck["status"]) => ({ status }) as CommandAck;

  it("reports a settled request for accepted, duplicate and no-op resolveInteraction acks", () => {
    const observer = { requested: vi.fn(), settled: vi.fn() };
    const resolve = params("resolveInteraction", { interactionId: "perm-1", answer: {} });
    notifyResolveInteractionAck(observer, resolve, ack("accepted"));
    notifyResolveInteractionAck(observer, resolve, ack("noop"));
    notifyResolveInteractionAck(observer, resolve, ack("duplicate"));
    notifyResolveInteractionAck(observer, resolve, ack("failed"));
    notifyResolveInteractionAck(observer, resolve, ack("rejected"));
    notifyResolveInteractionAck(observer, params("sendText", {}), ack("accepted"));
    expect(observer.settled).toHaveBeenCalledTimes(3);
    expect(observer.settled).toHaveBeenCalledWith({
      workspace: { workspacePath: "/w", workspaceIdentity: "ws-1" },
      sessionId: "s-1",
      requestId: "perm-1",
    });
  });

  it("never lets an observer failure reach the permission request", () => {
    const observer: ANetOneAgentPermissionRequestObserver = {
      requested: () => {
        throw new Error("observer failed");
      },
      settled: () => {
        throw new Error("observer failed");
      },
    };
    expect(() =>
      notifyPermissionRequested(observer, { workspacePath: "/w" }, {} as never),
    ).not.toThrow();
    expect(() =>
      notifyResolveInteractionAck(
        observer,
        params("resolveInteraction", { interactionId: "perm-1" }),
        ack("accepted"),
      ),
    ).not.toThrow();
  });
});
