import { describe, it } from "vitest";
import { createSessionId, type ModelRequest } from "@anet-one/contracts";
import { createTestAgentRuntime } from "./test-agent-runtime.js";
import { createTestSessionEventStore } from "./test-event-store.js";
import { createTestModelFactory } from "./test-runtime-model.js";
import { createRecordingMessageStore } from "./runtime-output-token-continuation-test-helpers.js";
import { expectPromptGolden } from "./prompt-registry-agent-golden.js";

const FIXTURE = "agent-title";

async function titleRequest(language: string | null): Promise<ModelRequest | undefined> {
  const requests: ModelRequest[] = [];
  const modelFactory = createTestModelFactory({
    generateText: async (request) => {
      requests.push(request);
      return {
        finishReason: "stop" as const,
        text: '{"title":"Fix login button"}',
        usage: { inputTokens: 1, outputTokens: 1, totalTokens: 2 },
      };
    },
  });
  const runtime = createTestAgentRuntime(
    createSessionId(),
    { mode: "yolo", compact: { enabled: false }, titleGeneration: { enabled: true } },
    {
      eventStore: createTestSessionEventStore(),
      sessionStore: createRecordingMessageStore() as never,
      modelFactory,
      now: () => new Date(2026, 11, 11, 12),
      readReplyLanguage: async () => language,
    },
  );
  try {
    await runtime.executeTurn("please   fix the mobile\nlogin button");
    for (let attempt = 0; attempt < 50; attempt++) {
      const found = requests.find((request) =>
        String(request.messages[0]?.content).startsWith("Generate a concise title"),
      );
      if (found) return found;
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    return undefined;
  } finally {
    await runtime.shutdown?.();
  }
}

describe("prompt registry golden: title generation", () => {
  it("keeps the title prompts byte-identical", async () => {
    const out: Record<string, string> = {};
    for (const [name, language] of [
      ["default", null],
      ["language", "日本語"],
      ["language.escaped", "Español $& $'"],
    ] as const) {
      const request = await titleRequest(language);
      request?.messages.forEach((message, index) => {
        out[`title.${name}[${index}].${message.role}`] = String(message.content);
      });
    }
    expectPromptGolden(FIXTURE, out);
  });
});
