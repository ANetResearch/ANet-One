import { deepStrictEqual, equal, throws } from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createRuntimeModelConfig,
  resolveModelSelection,
  resolveUpstreamBaseURL,
} from "../src/fixture.js";

describe("prompt trajectory model config", () => {
  it("builds an execution-scoped model config from an explicit fixture model", () => {
    const modelConfig = createRuntimeModelConfig({
      env: {},
      fixture: {
        name: "config-model",
        model: {
          apiKey: "secret",
          apiKeyRequired: true,
          headers: { "X-Test": "1" },
          id: "provider-a/model-a",
          kind: "openai-compatible",
          upstreamBaseURL: "https://api.example.test/v1",
        },
        steps: [{ type: "submitPrompt", text: "hello" }],
      },
      proxyBaseURL: "http://127.0.0.1:1234/v1",
    });

    const fixture = {
      name: "x",
      model: {
        id: "provider-a/model-a",
        upstreamBaseURL: "https://api.example.test/v1",
      },
      steps: [],
    };
    equal(resolveUpstreamBaseURL({ fixture }), "https://api.example.test/v1");
    deepStrictEqual(resolveModelSelection(fixture), {
      modelId: "model-a",
      providerId: "provider-a",
    });
    deepStrictEqual(modelConfig.main, {
      apiKey: "secret",
      apiKeyRequired: true,
      baseURL: "http://127.0.0.1:1234/v1",
      headers: { "X-Test": "1" },
      kind: "openai-compatible",
      model: "model-a",
      provider: "provider-a",
    });
  });

  it("requires an explicit fixture model", () => {
    throws(
      () =>
        createRuntimeModelConfig({
          env: {},
          fixture: { name: "config-model", steps: [] },
          proxyBaseURL: "http://127.0.0.1:1234/v1",
        }),
      /Model config is missing/u,
    );
  });
});
