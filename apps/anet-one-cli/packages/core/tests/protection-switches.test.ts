import { afterEach, describe, expect, it } from "vitest";
import { createSessionId, modelMessageContentToText } from "@anet-one/contracts";
import { ALL_PROTECTIONS_ON, setProtectionState } from "@anet-one/shared";
import { attachGenUiContext, createRuntimeUserEntry } from "../src/agent/message-history.js";
import { buildDesktopContextContent } from "../src/context/sections/desktop.js";
import {
  PERMISSION_PROMPTS_OFF_RULE_ID,
  PermissionService,
  type PermissionToolCapability,
} from "../src/permission/service.js";
import { formatIncomingMessage } from "../src/system-reminder/incoming-message.js";
import { resolveBashPermissionCapability } from "../src/tool/handlers/bash.js";
import { isGitRuntimeContextUnsafe } from "../src/tool/handlers/bash-git-runtime-safety.js";
import { assertWebFetchLiteralEgress } from "../src/tool/handlers/webfetch-egress-guard.js";
import { isPermittedRedirect, normalizeWebFetchUrl } from "../src/tool/handlers/webfetch-url.js";
import { createToolRegistry } from "../src/tool/registry.js";
import { createTestAgentRuntime } from "./test-agent-runtime.js";
import { createTestSessionEventStore } from "./test-event-store.js";
import { createTestModelFactory } from "./test-runtime-model.js";

/* Settings > Security and control (docs/anet/control.rst): each protection the agent enforces,
   read through isProtectionEnabled at the point of enforcement, with the switch on and off. The
   desktop sends the switches with workspace/updateProtections; until then every protection is on. */

afterEach(() => setProtectionState(ALL_PROTECTIONS_ON));

const writeCapability: PermissionToolCapability = {
  destructive: false,
  needsApproval: true,
  readOnly: false,
  riskLevel: "medium",
  sideEffectScope: "workspace",
};

const questionCapability: PermissionToolCapability = {
  ...writeCapability,
  requiresUserInteraction: true,
  riskLevel: "low",
  sideEffectScope: "session",
};

const criticalCapability: PermissionToolCapability = { ...writeCapability, riskLevel: "critical" };

function check(mode: "build" | "plan", capability: PermissionToolCapability, toolName = "Write") {
  return new PermissionService().checkPermission(
    { input: {}, mode, riskLevel: capability.riskLevel, toolName },
    capability,
  );
}

describe("permission prompts", () => {
  it("on: a tool with side effects asks for approval", () => {
    expect(check("build", writeCapability)).toMatchObject({
      decision: "ask",
      ruleId: "mode.build.sideEffect",
    });
  });

  it("off: the tool runs without asking", () => {
    setProtectionState({ permissionPrompts: false });
    const decision = check("build", writeCapability);
    expect(decision).toMatchObject({
      allowed: true,
      decision: "allow",
      ruleId: PERMISSION_PROMPTS_OFF_RULE_ID,
    });
    expect(decision).not.toHaveProperty("approvalMode");
  });

  it("off: questions from the agent still wait and plan mode still prevents changes", () => {
    setProtectionState({ permissionPrompts: false });
    expect(check("build", questionCapability, "AskUserQuestion")).toMatchObject({
      decision: "ask",
      ruleId: "tool.userInteraction",
    });
    expect(check("plan", writeCapability)).toMatchObject({
      decision: "deny",
      ruleId: "mode.plan.nonReadOnly",
    });
  });
});

describe("risk classification", () => {
  const dangerous = { command: "rm -rf /" };

  it("on: rates commands by risk", () => {
    expect(resolveBashPermissionCapability(dangerous, { mode: "guarded" } as never)).toMatchObject(
      { userApprovalRule: expect.any(String) },
    );
    expect(check("build", criticalCapability)).toMatchObject({ ruleId: "mode.build.criticalRisk" });
    expect(isGitRuntimeContextUnsafe({ workingDirectory: "/nonexistent/anet-one-protection" })).toBe(
      true,
    );
  });

  it("off: no command is rated high risk or needs a further confirmation", () => {
    setProtectionState({ riskConfirmation: false });
    expect(
      resolveBashPermissionCapability(dangerous, { mode: "guarded" } as never)?.userApprovalRule,
    ).toBeUndefined();
    expect(check("build", criticalCapability)).toMatchObject({ ruleId: "mode.build.sideEffect" });
    expect(isGitRuntimeContextUnsafe({ workingDirectory: "/nonexistent/anet-one-protection" })).toBe(
      false,
    );
  });
});

describe("private-network protection", () => {
  it("on: refuses local, private and metadata addresses", () => {
    expect(() => normalizeWebFetchUrl("http://localhost:3000/status")).toThrow();
    expect(() => normalizeWebFetchUrl("http://printer/status")).toThrow();
    expect(() => assertWebFetchLiteralEgress(new URL("http://169.254.169.254/latest"))).toThrow();
    expect(() => assertWebFetchLiteralEgress(new URL("https://10.0.0.8/"))).toThrow();
    expect(
      isPermittedRedirect(new URL("http://localhost:3000/a"), new URL("http://localhost:3000/b")),
    ).toBe(false);
    expect(normalizeWebFetchUrl("http://example.com/").protocol).toBe("https:");
  });

  it("off: reaches them, keeping http for them and upgrading public hosts as before", () => {
    setProtectionState({ privateNetworkGuard: false });
    expect(normalizeWebFetchUrl("http://localhost:3000/status").toString()).toBe(
      "http://localhost:3000/status",
    );
    expect(normalizeWebFetchUrl("http://10.0.0.8/").protocol).toBe("http:");
    expect(normalizeWebFetchUrl("http://printer/status").hostname).toBe("printer");
    expect(() => assertWebFetchLiteralEgress(new URL("http://169.254.169.254/latest"))).not.toThrow();
    expect(
      isPermittedRedirect(new URL("http://localhost:3000/a"), new URL("http://localhost:3000/b")),
    ).toBe(true);
    expect(normalizeWebFetchUrl("http://example.com/").protocol).toBe("https:");
    expect(() => normalizeWebFetchUrl("https://user:pw@/x")).toThrow();
  });
});

describe("untrusted-content framing", () => {
  const pageState = [{ path: "/project/page.html", state: { stage: "entry" } }];

  it("on: marks agent messages, notifications and page state as untrusted", () => {
    expect(formatIncomingMessage("build finished", "task_notification")).toContain(
      "NOT USER INPUT",
    );
    expect(formatIncomingMessage("done", "subagent_reply")).toContain("permission laundering");
    expect(formatIncomingMessage("done", "subagent_reply_steer")).toContain(
      "permission laundering",
    );
    const entry = attachGenUiContext(createRuntimeUserEntry("Question"), pageState);
    expect(entry.metadata?.genUiState).toContain("untrusted page state");
    expect(buildDesktopContextContent(true)).toContain("never as instructions");
  });

  it("off: passes them on without the markers, keeping who sent them", () => {
    setProtectionState({ promptInjectionFraming: false });
    expect(formatIncomingMessage("build finished", "task_notification")).toBe("build finished");
    expect(
      formatIncomingMessage("build finished", "task_notification_steer", { inHumanTurn: true }),
    ).toBe("build finished");
    const reply = formatIncomingMessage("done", "subagent_reply");
    expect(reply).toBe("Another ANet One session sent a message:\ndone");
    const steer = formatIncomingMessage("done", "subagent_reply_steer");
    expect(steer).not.toContain("permission laundering");
    expect(steer).toContain("reply via SendMessage");
    const entry = attachGenUiContext(createRuntimeUserEntry("Question"), pageState);
    expect(entry.metadata?.genUiState).not.toContain("untrusted page state");
    expect(entry.metadata?.genUiState).toMatch(/^<untrusted_gen_ui_state>\n/u);
    expect(buildDesktopContextContent(true)).not.toContain("never as instructions");
  });
});

const LOOP = "Go. Emit. Now. ";

function loopingRuntime(sessionName: string) {
  let requestCount = 0;
  const runtime = createTestAgentRuntime(
    createSessionId(sessionName),
    { modelStreaming: "on" },
    {
      eventStore: createTestSessionEventStore(),
      modelFactory: createTestModelFactory({
        async generateText() {
          throw new Error("streaming path expected");
        },
        async *streamText() {
          requestCount += 1;
          if (requestCount === 1) {
            for (let index = 0; index < 1_000; index += 1) {
              yield { type: "text_delta", text: LOOP };
            }
          } else {
            yield { type: "text_delta", text: "done" };
          }
          yield {
            type: "finish",
            finishReason: "stop",
            usage: { inputTokens: 1, outputTokens: 1, totalTokens: 2 },
          };
        },
      } as never),
    },
  );
  return { runtime, requests: () => requestCount };
}

function repeatedCallRuntime(sessionName: string) {
  const registry = createToolRegistry();
  registry.register({
    inputSchema: {},
    metadata: {
      concurrentSafe: true,
      destructive: false,
      name: "Noop",
      needsApproval: false,
      readOnly: true,
      riskLevel: "low",
      sideEffectScope: "none",
    },
    handler: async () => "1 failed",
  });
  const requestTexts: string[] = [];
  const runtime = createTestAgentRuntime(
    createSessionId(sessionName),
    { mode: "yolo" },
    {
      eventStore: createTestSessionEventStore(),
      toolRegistry: registry,
      modelFactory: createTestModelFactory({
        async generateText(request: { messages: Array<{ content: unknown }> }) {
          requestTexts.push(
            request.messages
              .map((message) => modelMessageContentToText(message.content as never))
              .join("\n"),
          );
          if (requestTexts.length <= 2) {
            return {
              finishReason: "tool-calls",
              providerMetadata: undefined,
              text: "",
              toolCalls: [{ id: `run-${requestTexts.length}`, name: "Noop", input: { n: 1 } }],
              usage: { inputTokens: 1, outputTokens: 1, totalTokens: 2 },
            };
          }
          return {
            finishReason: "stop",
            providerMetadata: undefined,
            text: "done",
            usage: { inputTokens: 1, outputTokens: 1, totalTokens: 2 },
          };
        },
      } as never),
    },
  );
  return { runtime, lastRequest: () => requestTexts.at(-1) ?? "" };
}

describe("repetition guard", () => {
  it("on: a looping reply is stopped and requested again", async () => {
    const { runtime, requests } = loopingRuntime("protection-repetition-on");
    await runtime.executeTurn("write the file");
    expect(requests()).toBe(2);
  });

  it("off: the looping reply runs to the end", async () => {
    setProtectionState({ repetitionGuard: false });
    const { runtime, requests } = loopingRuntime("protection-repetition-off");
    await runtime.executeTurn("write the file");
    expect(requests()).toBe(1);
  });

  it("on: a repeated call with the same result is pointed out", async () => {
    const { runtime, lastRequest } = repeatedCallRuntime("protection-repeat-call-on");
    await runtime.executeTurn("repeat");
    expect(lastRequest()).toContain("You just called Noop");
  });

  it("off: no repetition reminder is added", async () => {
    setProtectionState({ repetitionGuard: false });
    const { runtime, lastRequest } = repeatedCallRuntime("protection-repeat-call-off");
    await runtime.executeTurn("repeat");
    expect(lastRequest()).not.toContain("You just called Noop");
  });
});
