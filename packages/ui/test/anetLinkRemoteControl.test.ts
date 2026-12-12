import { describe, expect, it } from "vitest";
import type { ANetInboxAsk, ANetInboxPermissionAnswer } from "@anet-one/services";
import { answerFeedbackOf, describeAsk } from "@/anet-link/domain/asks.js";
import { permissionAnswerMessageOf } from "@/anet-link/domain/permissionAnswers.js";

/* ANet 页在手机远控上的请求操作（specs/anet-inbox-link.md「Mobile remote control」）与
   权限桥回答的说明（「Permission bridge」）。 */

const NOW = 1_765_000_000;

function ask(overrides: Partial<ANetInboxAsk> = {}): ANetInboxAsk {
  return {
    id: "ask-1",
    inbox: "",
    inboxName: "Desk",
    state: "waiting",
    received: NOW - 10,
    text: "Bash: git push origin main",
    title: null,
    agent: "ANet One",
    thread: null,
    type: "approval",
    risk: 2,
    highRisk: true,
    category: "send",
    expires: NOW + 300,
    options: ["Allow once", "Deny"],
    deny: 1,
    reason: "destructive, outbound or privileged command",
    detail: "cwd=/w\n{}",
    preview: null,
    verdict: null,
    ...overrides,
  };
}

const REMOTE = { canAllowHighRisk: false } as const;

describe("requests on a remote-control surface", () => {
  it("offers only Deny on a high-risk approval and says where it can be allowed", () => {
    expect(describeAsk(ask(), NOW, REMOTE)).toEqual({
      phase: "open",
      riskLevel: "high",
      actions: [{ kind: "deny", choice: 1 }],
      outcome: null,
      allowElsewhere: true,
      lowRiskOnly: false,
      peer: false,
    });
  });

  it("keeps every option of a lower-risk request", () => {
    const view = describeAsk(ask({ risk: 1, highRisk: false }), NOW, REMOTE);
    expect(view.allowElsewhere).toBe(false);
    expect(view.actions).toEqual([
      { kind: "allow", choice: 0, confirm: false },
      { kind: "deny", choice: 1 },
    ]);
  });

  it("removes the allowing options of a high-risk choice", () => {
    const view = describeAsk(
      ask({ type: "choice", options: ["Send", "Draft", "Cancel"], deny: 2 }),
      NOW,
      REMOTE,
    );
    expect(view.actions).toEqual([{ kind: "deny", choice: 2 }]);
    expect(view.allowElsewhere).toBe(true);
  });

  it("does not add the note to context requests, decided or expired requests", () => {
    expect(describeAsk(ask({ type: "context" }), NOW, REMOTE).allowElsewhere).toBe(false);
    expect(describeAsk(ask({ state: "allowed" }), NOW, REMOTE).allowElsewhere).toBe(false);
    expect(describeAsk(ask({ expires: NOW - 1 }), NOW, REMOTE).allowElsewhere).toBe(false);
  });

  it("allows high-risk requests with confirmation on the computer itself", () => {
    const view = describeAsk(ask(), NOW);
    expect(view.allowElsewhere).toBe(false);
    expect(view.actions[0]).toEqual({ kind: "allow", choice: 0, confirm: true });
  });

  it("explains the Host's refusal of a remote high-risk answer", () => {
    expect(
      answerFeedbackOf({ outcome: "refused", reason: "remote_high_risk", by: null }, ask()),
    ).toEqual({ id: "anetLink.answer.remoteHighRisk" });
  });
});

describe("permission bridge answers", () => {
  const answer = (overrides: Partial<ANetInboxPermissionAnswer>): ANetInboxPermissionAnswer => ({
    workspacePath: "/w",
    workspaceIdentity: null,
    sessionId: "s-1",
    requestId: "perm-1",
    toolName: "Bash",
    decision: "allowed",
    device: "Pixel 9",
    ...overrides,
  });

  it("names the device and the decision", () => {
    expect(permissionAnswerMessageOf(answer({}))).toEqual({
      id: "anetLink.permissionBridge.allowed",
      values: { tool: "Bash", device: "Pixel 9" },
    });
    expect(permissionAnswerMessageOf(answer({ decision: "denied", device: " Card " }))).toEqual({
      id: "anetLink.permissionBridge.denied",
      values: { tool: "Bash", device: "Card" },
    });
  });

  it("falls back to a paired device when the Inbox gives no name", () => {
    expect(permissionAnswerMessageOf(answer({ device: null }))).toEqual({
      id: "anetLink.permissionBridge.allowedOnDevice",
      values: { tool: "Bash" },
    });
    expect(permissionAnswerMessageOf(answer({ decision: "denied", device: "" }))).toEqual({
      id: "anetLink.permissionBridge.deniedOnDevice",
      values: { tool: "Bash" },
    });
  });
});
