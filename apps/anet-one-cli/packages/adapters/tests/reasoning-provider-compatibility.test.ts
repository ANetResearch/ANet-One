import { describe, expect, it } from "vitest";
import { createModelId, createModelProviderId, type ModelInputMessage } from "@anet-one/contracts";
import { normalizeReasoningHistory } from "../src/model/reasoning-history-normalization.js";

const MODEL_ID = createModelId("model-a");

describe("reasoning replay provider identity", () => {
  it.each([
    ["custom-a", "custom-b"],
    ["custom-model", "custom-model-team"],
  ])("keeps distinct providers isolated: %s -> %s", (source, target) => {
    expectStripped(history(source), identity(target));
    expectStripped(history(target), identity(source));
  });

  it.each([["custom-a", "custom-a"]] as const)(
    "still strips across model IDs: %s -> %s",
    (source, target) => {
      expectStripped(history(source), { ...identity(target), modelId: createModelId("model-b") });
    },
  );

  it("keeps identical custom provider identities compatible", () => {
    const messages = history("custom-a");
    expect(normalizeReasoningHistory(messages, identity("custom-a"))).toBe(messages);
  });
});

function identity(providerId: string) {
  return { providerId: createModelProviderId(providerId), modelId: MODEL_ID };
}

function history(providerId: string): ModelInputMessage[] {
  return [
    { role: "user", content: "Read the file" },
    {
      role: "assistant",
      ...identity(providerId),
      cacheControl: { type: "ephemeral" },
      content: [
        {
          type: "reasoning",
          text: "signed",
          providerOptions: { anthropic: { signature: " sig\n" } },
        },
        { type: "reasoning", text: "", providerOptions: { anthropic: { redactedData: "opaque" } } },
        { type: "reasoning", text: "unsigned" },
        { type: "text", text: "Reading" },
      ],
      toolCalls: [{ id: "read", name: "Read", input: { file_path: "file.txt" } }],
    },
    { role: "tool", toolCallId: "read", toolName: "Read", content: "File contents" },
    { role: "user", content: "Continue" },
  ];
}

function expectStripped(messages: ModelInputMessage[], target: ReturnType<typeof identity>) {
  const before = structuredClone(messages);
  const projected = normalizeReasoningHistory(messages, target);
  expect(projected).toEqual([
    messages[0],
    {
      ...messages[1],
      content: [
        { type: "reasoning", text: "unsigned" },
        { type: "text", text: "Reading" },
      ],
    },
    ...messages.slice(2),
  ]);
  expect(messages).toEqual(before);
}
