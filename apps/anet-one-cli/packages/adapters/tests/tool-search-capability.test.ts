import { describe, expect, it } from "vitest";
import { resolveToolSearchCapability } from "../src/model/tool-search.js";

describe("ToolSearch provider capability", () => {
  it.each([
    ["anthropic-messages", true],
    ["openai-chat-completions", false],
    ["openai-responses", false],
  ])(
    "derives protocol support from %s and keeps native ToolSearch off by default",
    (apiType, supported) => {
      expect(resolveToolSearchCapability(apiType)).toEqual({
        protocolSupported: supported,
        defaultEnabled: false,
      });
    },
  );
});
