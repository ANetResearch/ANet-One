import { Event } from "@anet-one/rpc";
import { ALL_PROTECTIONS_ON, setProtectionState } from "@anet-one/shared";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ANetInboxAsk, IANetInboxService } from "../src/anet-inbox/contract.js";
import { permissionAskOf } from "../src/anet-inbox/permissionAsk.js";
import { scopeANetInboxServiceForRemoteControl } from "../src/anet-inbox/remoteControl.js";
import { createAgentStderrTail } from "../src/anet-one-agent/agentStderrCollector.js";

/* Settings > Security and control (docs/anet/control.rst): the protections the Host enforces,
   each read through isProtectionEnabled at the point of enforcement, on and off. */

afterEach(() => setProtectionState(ALL_PROTECTIONS_ON));

const HIGH_RISK_COMMAND = {
  toolName: "Bash",
  input: { command: "git push origin main" },
  riskLevel: "medium" as const,
  workspacePath: "/home/owner/firmware",
};

describe("risk classification of ANet Inbox requests", () => {
  it("on: rates a destructive or outbound command as high risk", () => {
    expect(permissionAskOf(HIGH_RISK_COMMAND).risk).toBe(2);
  });

  it("off: rates no request higher than medium, so allowing it needs no second confirmation", () => {
    setProtectionState({ riskConfirmation: false });
    const ask = permissionAskOf(HIGH_RISK_COMMAND);
    expect(ask.risk).toBe(1);
    expect(ask).not.toHaveProperty("reason");
    expect(permissionAskOf({ ...HIGH_RISK_COMMAND, riskLevel: "critical" }).risk).toBe(1);
  });
});

function highRiskAsk(): ANetInboxAsk {
  return {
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
}

function fakeInbox() {
  return {
    getStatus: vi.fn(),
    listDevices: vi.fn(),
    getPanel: vi.fn(async () => ({
      state: "connected" as const,
      panel: {
        seq: 1,
        inboxName: "Desk",
        asks: [highRiskAsk()],
        recent: [],
        messages: [],
        upstreams: [],
      },
    })),
    answerAsk: vi.fn(async () => ({
      state: "connected" as const,
      answer: { outcome: "accepted" as const, reason: null, by: "Desk" },
    })),
    sendMessage: vi.fn(),
    onDidAnswerPermission: Event.None,
  };
}

describe("phone approval of high-risk requests", () => {
  it("on: the phone cannot allow a high-risk request", async () => {
    const inner = fakeInbox();
    const scoped = scopeANetInboxServiceForRemoteControl(inner as unknown as IANetInboxService);
    const reply = await scoped.answerAsk({ id: "a-1", inbox: "", choice: 0, hold: true });
    expect(reply).toEqual({
      state: "connected",
      answer: { outcome: "refused", reason: "remote_high_risk", by: null },
    });
    expect(inner.answerAsk).not.toHaveBeenCalled();
  });

  it("off: the answer is forwarded with the confirmation given on the phone", async () => {
    setProtectionState({ remoteHighRiskApproval: false });
    const inner = fakeInbox();
    const scoped = scopeANetInboxServiceForRemoteControl(inner as unknown as IANetInboxService);
    await scoped.answerAsk({ id: "a-1", inbox: "", choice: 0, hold: true });
    expect(inner.answerAsk).toHaveBeenCalledWith({ id: "a-1", inbox: "", choice: 0, hold: true });
  });

  it("is read at answer time, so turning it back on applies to the next answer", async () => {
    setProtectionState({ remoteHighRiskApproval: false });
    const inner = fakeInbox();
    const scoped = scopeANetInboxServiceForRemoteControl(inner as unknown as IANetInboxService);
    setProtectionState(ALL_PROTECTIONS_ON);
    await scoped.answerAsk({ id: "a-1", inbox: "", choice: 0, hold: true });
    expect(inner.answerAsk).not.toHaveBeenCalled();
  });
});

describe("secret redaction of agent diagnostics", () => {
  const line = "  Authorization: Bearer fake-bearer-value-0007";

  it("on: replaces credentials in the stderr lines kept for the local log", () => {
    const tail = createAgentStderrTail();
    tail.append(line);
    expect(tail.snapshot().tail.join("\n")).not.toContain("fake-bearer-value-0007");
  });

  it("off: keeps the stderr lines as written", () => {
    setProtectionState({ secretRedaction: false });
    const tail = createAgentStderrTail();
    tail.append(line);
    expect(tail.snapshot().tail).toEqual([line]);
  });
});
