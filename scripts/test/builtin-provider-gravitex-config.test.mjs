import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import test from "node:test";
import { tsImport } from "tsx/esm/api";

const root = resolve(import.meta.dirname, "../..");
const { decodeANetOneBuiltinRelease } = await tsImport(
  pathToFileURL(resolve(root, "packages/provider-node/src/anet-one-builtin-release.ts")).href,
  import.meta.url,
);
// revision 55：gravitex 预设（OpenAI 兼容的 Chat Completions，基址含 /v1）。
// 用户只填写 API Key；模板本身不含密钥，模型能力按通用规则解析。

const BASE_URL = "https://api.gravitex.ai/v1";
const MODEL_IDS = [
  "claude-sonnet-5-5",
  "claude-opus-5-5",
  "gpt-5.6-terra",
  "gpt-5.6-sol",
  "deepseek-v4.1-flash",
  "qwen3.8-max",
  "kimi-k3",
];

for (const filename of ["anet-one-builtin.json", "anet-one-builtin.test.json"]) {
  const data = JSON.parse(await readFile(resolve(root, "config/provider", filename), "utf8"));
  const release = decodeANetOneBuiltinRelease(data);

  test(`${filename}: the gravitex template parses with the OpenAI-compatible API and no key`, () => {
    const template = release.config.providerTemplates.get("gravitex");
    assert.ok(template, "gravitex template missing");
    const json = template.toJSON();
    assert.deepEqual(json.templateNameMap, { "zh-CN": "gravitex", "en-US": "gravitex" });
    assert.equal(json.config.access.type, "api-key");
    assert.equal(json.config.access.apiKey, undefined);
    assert.equal(json.config.api.type, "openai-chat-completions");
    assert.equal(json.config.api.baseUrl, BASE_URL);
    assert.deepEqual(json.config.builtinModelIds, MODEL_IDS);
    assert.deepEqual(json.config.logo, { type: "builtin", key: "gravitex" });
  });

  test(`${filename}: every gravitex model resolves enabled with tool calls`, () => {
    for (const modelId of MODEL_IDS) {
      const resolved = release.config.modelConfigRules
        .resolve({
          providerId: "custom",
          templateId: "gravitex",
          apiType: "openai-chat-completions",
          baseUrl: BASE_URL,
          modelId,
        })
        .toJSON();
      assert.equal(resolved.enabled, true, modelId);
      assert.equal(resolved.properties.supportsToolCall, true, modelId);
    }
  });
}

test("both built-in files carry the same revision", async () => {
  const revisions = await Promise.all(
    ["anet-one-builtin.json", "anet-one-builtin.test.json"].map(
      async (filename) =>
        JSON.parse(await readFile(resolve(root, "config/provider", filename), "utf8")).revision,
    ),
  );
  assert.equal(revisions[0], revisions[1]);
});
