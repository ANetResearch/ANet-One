import { Event } from "@anet-one/rpc";
import { ALL_PROTECTIONS_ON, setProtectionState } from "@anet-one/shared";
import { afterEach, describe, expect, it, vi } from "vitest";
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
  notifyUserInputRequested,
  type ANetOneAgentInteractionObserver,
} from "../src/anet-one-agent/interactionObserver.js";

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
  afterEach(() => setProtectionState(ALL_PROTECTIONS_ON));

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
      via: "remote-control",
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
      [{ id: "a-1", inbox: "", choice: 1, hold: false, via: "remote-control" }],
      [{ id: "a-2", inbox: "", choice: 0, hold: false, via: "remote-control" }],
    ]);
  });

  it("forwards an answer to a request missing from the panel without the confirmation flag", async () => {
    // 面板里没有的请求交给 Inbox 判断：不带 hold，高风险允许会被 Inbox 以 needs_hold 拒绝。
    const inner = fakeService([]);
    const scoped = scopeANetInboxServiceForRemoteControl(inner as unknown as IANetInboxService);
    await scoped.answerAsk({ id: "gone", inbox: "", choice: 0, hold: true });
    expect(inner.answerAsk).toHaveBeenCalledWith({
      id: "gone",
      inbox: "",
      choice: 0,
      hold: false,
      via: "remote-control",
    });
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

  it("treats choices, values and free text on a high-risk request as allowing", async () => {
    const inner = fakeService([ask({ id: "h-1", risk: 2, highRisk: true, deny: 2 })]);
    const scoped = scopeANetInboxServiceForRemoteControl(inner as unknown as IANetInboxService);
    for (const answer of [
      { choices: [0, 1] },
      { values: [["Stable"]] },
      { text: "Go ahead" },
      { choice: 2, text: "but also this" },
    ]) {
      expect(await scoped.answerAsk({ id: "h-1", inbox: "", hold: true, ...answer })).toEqual({
        state: "connected",
        answer: { outcome: "refused", reason: "remote_high_risk", by: null },
      });
    }
    expect(inner.answerAsk).not.toHaveBeenCalled();
    // Declining stays possible.
    await scoped.answerAsk({ id: "h-1", inbox: "", choice: 2, hold: true });
    expect(inner.answerAsk).toHaveBeenCalledWith({
      id: "h-1",
      inbox: "",
      choice: 2,
      hold: false,
      via: "remote-control",
    });
  });

  it("forwards every answer form to a high-risk request when the phone may approve it", async () => {
    // Security and control, "Phone approval of high-risk requests" turned off by the owner.
    setProtectionState({ remoteHighRiskApproval: false });
    const inner = fakeService([ask({ id: "h-2", risk: 2, highRisk: true, deny: 2 })]);
    const scoped = scopeANetInboxServiceForRemoteControl(inner as unknown as IANetInboxService);
    await scoped.answerAsk({ id: "h-2", inbox: "", choices: [0, 1], scope: "task", hold: true });
    await scoped.answerAsk({ id: "h-2", inbox: "", values: [["Stable"]], hold: true });
    expect(inner.answerAsk).toHaveBeenNthCalledWith(1, {
      id: "h-2",
      inbox: "",
      choices: [0, 1],
      hold: true,
    });
    expect(inner.answerAsk).toHaveBeenNthCalledWith(2, {
      id: "h-2",
      inbox: "",
      values: [["Stable"]],
      hold: true,
    });
  });

  it("forwards contract 1.1 answers to lower-risk requests from the phone", async () => {
    const inner = fakeService([ask({ id: "q-1", type: "choice", risk: 0, deny: 2 })]);
    const scoped = scopeANetInboxServiceForRemoteControl(inner as unknown as IANetInboxService);
    await scoped.answerAsk({
      id: "q-1",
      inbox: "",
      choice: 1,
      text: "Not latest",
      scope: "task",
      hold: true,
    });
    // The task scope is never forwarded from the phone: a remote surface answers once.
    expect(inner.answerAsk).toHaveBeenCalledWith({
      id: "q-1",
      inbox: "",
      choice: 1,
      text: "Not latest",
      hold: false,
      via: "remote-control",
    });
  });

  it("keeps the routing policy read-only and passes tasks through", async () => {
    const inner = {
      ...fakeService([]),
      listTasks: vi.fn(async () => ({ state: "connected" as const, supported: true, tasks: [] })),
      getTask: vi.fn(),
      sendTaskMessage: vi.fn(),
      cancelTask: vi.fn(),
      startHeldMessages: vi.fn(),
      getRouting: vi.fn(),
      updateRouting: vi.fn(),
      resetRouting: vi.fn(),
      onDidAnswerInteraction: Event.None,
      onDidRequestAttention: vi.fn(),
    };
    const scoped = scopeANetInboxServiceForRemoteControl(inner as unknown as IANetInboxService);
    for (const reply of [
      await scoped.updateRouting({ change: { phoneWake: false } }),
      await scoped.resetRouting(),
    ]) {
      expect(reply).toEqual({
        state: "connected",
        update: { outcome: "refused", reason: "remote_read_only", routing: null },
      });
    }
    expect(inner.updateRouting).not.toHaveBeenCalled();
    expect(inner.resetRouting).not.toHaveBeenCalled();
    await scoped.listTasks({ state: "open" });
    await scoped.getTask({ id: "t-1" });
    await scoped.sendTaskMessage({ id: "t-1", text: "Stop after the tests" });
    await scoped.cancelTask({ id: "t-1" });
    await scoped.startHeldMessages({ id: "t-1" });
    await scoped.getRouting();
    expect(inner.listTasks).toHaveBeenCalledWith({ state: "open" });
    expect(inner.getTask).toHaveBeenCalledWith({ id: "t-1" });
    expect(inner.sendTaskMessage).toHaveBeenCalledWith({ id: "t-1", text: "Stop after the tests" });
    expect(inner.cancelTask).toHaveBeenCalledWith({ id: "t-1" });
    expect(inner.startHeldMessages).toHaveBeenCalledWith({ id: "t-1" });
    expect(inner.getRouting).toHaveBeenCalledTimes(1);
    // Desktop notifications belong to this computer's own windows.
    expect(scoped.onDidRequestAttention).toBe(Event.None);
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
    const observer = { permissionRequested: vi.fn(), settled: vi.fn() };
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
    const observer: ANetOneAgentInteractionObserver = {
      permissionRequested: () => {
        throw new Error("observer failed");
      },
      userInputRequested: () => {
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
      notifyUserInputRequested(observer, { workspacePath: "/w" }, {} as never),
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
