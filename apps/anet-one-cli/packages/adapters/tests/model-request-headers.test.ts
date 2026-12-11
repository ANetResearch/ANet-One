import { generateText } from "ai";
import { describe, expect, it } from "vitest";
import { mergeModelRequestHeaders } from "../src/model/model-request-headers.js";
import { AiSdkModelExecution } from "../src/model/model-execution.js";
import { createRegistryProviderConfig, parseProviderConfig } from "@anet-one/provider";

describe("模型 Header 合并与绑定边界", () => {
  it("默认值与用户值依次覆盖，大小写不敏感，保留其他字段且不改变输入", () => {
    const defaults = { "User-Agent": "ANetOne/3.12.0", "X-Default": "default" };
    const personal = { "user-agent": "Custom/1", authorization: "old" };
    expect(mergeModelRequestHeaders(defaults, personal)).toEqual({
      "X-Default": "default",
      "user-agent": "Custom/1",
      authorization: "old",
    });
    expect(defaults["User-Agent"]).toBe("ANetOne/3.12.0");
    expect(personal.authorization).toBe("old");
  });

  it("绑定后默认值/Provider 修改不影响旧 Model，User-Agent 精确为绑定值", async () => {
    const defaults = { "User-Agent": "ANetOne/3.12.0" };
    const requests: Request[] = [];
    const execution = new AiSdkModelExecution(
      { defaultHeaders: defaults, env: {} },
      {
        transport: async (input, init) => {
          requests.push(new Request(input, init));
          return Response.json({
            id: "msg_headers",
            type: "message",
            role: "assistant",
            model: "model-a",
            content: [{ type: "text", text: "ok" }],
            stop_reason: "end_turn",
            stop_sequence: null,
            usage: { input_tokens: 1, output_tokens: 1 },
          });
        },
      },
    );
    const providerFor = (title: string) => {
      const provider = createRegistryProviderConfig(
        parseProviderConfig({
          group: "standard-personal",
          access: { type: "api-key", apiKey: "key" },
          api: {
            type: "anthropic-messages",
            baseUrl: "https://openrouter.ai/api",
            headers: { "x-title": title },
          },
        }),
      );
      if (!provider.ok) throw new Error("invalid header fixture");
      return { providerId: "fixture", modelId: "model-a", providerConfig: provider.config };
    };
    const bind = (title: string) =>
      execution.bindModel({
        ...providerFor(title),
        supportsJsonSchemaOutput: false,
        optionSpecs: { reasoningLevel: { map: "{}" }, maxOutputTokens: { map: "{}" } },
      });
    const old = bind("Personal");
    defaults["User-Agent"] = "ANetOne/changed";
    const next = bind("New Personal");
    const options = { reasoningLevel: "disabled", maxOutputTokens: 1024 };
    const resolved = [old.resolveRequest({ options }), next.resolveRequest({ options })];
    for (const model of resolved)
      await generateText({ model: model.model, prompt: "hello", maxRetries: 0 });
    expect(requests.map((r) => r.headers.get("x-title"))).toEqual(["Personal", "New Personal"]);
    expect(requests.map((r) => r.headers.get("user-agent"))).toEqual([
      "ANetOne/3.12.0",
      "ANetOne/3.12.0",
    ]);
    expect(requests.map((r) => r.headers.get("authorization"))).toEqual([
      "Bearer key",
      "Bearer key",
    ]);
    expect(requests.some((r) => r.headers.has("x-openrouter-title"))).toBe(false);
  });
});
