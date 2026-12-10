import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProviderConfigMap, ProviderConfigResolver, parseProviderConfig } from "@anet-one/provider";
import {
  ANET_MODEL_SERVICE_TEMPLATE_ID,
  GRAVITEX_PROVIDER_TEMPLATE_ID,
  type ANetModelService,
} from "@anet-one/shared";
import { NodeANetOneBuiltinProviderConfigSource } from "../src/anet-one-builtin-provider-config-source.js";
import { NodeProviderConfigRuntime } from "../src/provider-config-runtime.js";

/* 模型供应商预设：随包目录中的 gravitex 模板，以及只在产品配置了
   ANET_ONE_MODEL_SERVICE_URL 时才出现、并排在首位的 ANet 模型服务模板。
   用仓库里真实的随包目录，避免手写 fixture 与真实 schema 脱节。 */
const BUNDLED_FILES = ["anet-one-builtin.json", "anet-one-builtin.test.json"].map((name) =>
  fileURLToPath(new URL(`../../../config/provider/${name}`, import.meta.url)),
);
const ANET_SERVICE: ANetModelService = {
  baseUrl: "https://models.example.com/v1",
  modelIds: ["model-a", "model-b"],
};

let roots: string[] = [];
afterEach(async () => {
  vi.unstubAllEnvs();
  await Promise.all(roots.map((dir) => rm(dir, { force: true, recursive: true })));
  roots = [];
});

async function readTemplates(bundledFilePath: string, anetModelService?: ANetModelService | null) {
  const source = new NodeANetOneBuiltinProviderConfigSource({
    bundledFilePath,
    watch: false,
    ...(anetModelService === undefined ? {} : { anetModelService }),
  });
  try {
    return await source.read();
  } finally {
    source.dispose();
  }
}

describe.each(BUNDLED_FILES)("provider presets in %s", (bundledFilePath) => {
  it("ships a gravitex template that needs only an API key", async () => {
    const snapshot = await readTemplates(bundledFilePath, null);
    const template = snapshot.providerTemplates?.get(GRAVITEX_PROVIDER_TEMPLATE_ID);
    expect(template?.toJSON()).toEqual({
      templateId: "gravitex",
      templateNameMap: { "zh-CN": "gravitex", "en-US": "gravitex" },
      config: {
        access: { type: "api-key", apiKeyManagementUrl: "https://maas.gravitex.ai" },
        api: { type: "openai-chat-completions", baseUrl: "https://api.gravitex.ai/v1" },
        builtinModelIds: [
          "claude-sonnet-5-5",
          "claude-opus-5-5",
          "gpt-5.6-terra",
          "gpt-5.6-sol",
          "deepseek-v4.1-flash",
          "qwen3.8-max",
          "kimi-k3",
        ],
        logo: { type: "builtin", key: "gravitex" },
      },
    });
    // 模板不携带任何密钥。
    expect(JSON.stringify(template?.toJSON())).not.toMatch(/"apiKey"/);
  });

  it("resolves every gravitex model as enabled and able to call tools", async () => {
    const snapshot = await readTemplates(bundledFilePath, null);
    const template = snapshot.providerTemplates!.get(GRAVITEX_PROVIDER_TEMPLATE_ID)!;
    for (const modelId of template.config.builtinModelIds ?? []) {
      const resolved = snapshot.models
        .resolve({
          providerId: "custom",
          templateId: GRAVITEX_PROVIDER_TEMPLATE_ID,
          apiType: "openai-chat-completions",
          baseUrl: "https://api.gravitex.ai/v1",
          modelId,
        })
        .toJSON();
      expect(resolved.enabled, modelId).toBe(true);
      expect(resolved.properties.supportsToolCall, modelId).toBe(true);
      expect(resolved.properties.contextWindow, modelId).toBeGreaterThanOrEqual(200_000);
    }
  });

  it("has no ANet preset when the model service is not configured", async () => {
    const snapshot = await readTemplates(bundledFilePath, null);
    expect(snapshot.providerTemplates?.has(ANET_MODEL_SERVICE_TEMPLATE_ID)).toBe(false);
  });

  it("lists the ANet preset first when the model service is configured", async () => {
    const without = await readTemplates(bundledFilePath, null);
    const snapshot = await readTemplates(bundledFilePath, ANET_SERVICE);
    const keys = snapshot.providerTemplates!.keys();
    expect(keys[0]).toBe(ANET_MODEL_SERVICE_TEMPLATE_ID);
    expect(keys.slice(1)).toEqual(without.providerTemplates!.keys());
    expect(snapshot.providerTemplates!.get(ANET_MODEL_SERVICE_TEMPLATE_ID)!.toJSON()).toEqual({
      templateId: "anet",
      templateNameMap: { "zh-CN": "ANet", "en-US": "ANet" },
      config: {
        access: { type: "api-key" },
        api: { type: "openai-chat-completions", baseUrl: "https://models.example.com/v1" },
        builtinModelIds: ["model-a", "model-b"],
        logo: { type: "builtin", key: "anet" },
      },
    });
    // 同一目录 revision 在不同产品配置下不能共用快照标识。
    expect(snapshot.revision).not.toBe(without.revision);
  });
});

describe("ANet preset from the process environment", () => {
  async function createRuntime() {
    const dir = await mkdtemp(join(tmpdir(), "anet-one-provider-presets-"));
    roots.push(dir);
    return new NodeProviderConfigRuntime({
      anetOneBuiltinFilePath: BUNDLED_FILES[0]!,
      personalFilePath: join(dir, "providers.json"),
      personalPollingIntervalMs: false,
      watch: false,
    });
  }

  it("stays absent when ANET_ONE_MODEL_SERVICE_URL is empty", async () => {
    vi.stubEnv("ANET_ONE_MODEL_SERVICE_URL", "");
    const runtime = await createRuntime();
    try {
      const snapshot = await runtime.configService.read();
      expect(snapshot.anetOneBuiltinProviderTemplates.has(ANET_MODEL_SERVICE_TEMPLATE_ID)).toBe(
        false,
      );
    } finally {
      runtime.dispose();
    }
  });

  it("creates a working provider from the ANet preset with only an API key", async () => {
    vi.stubEnv("ANET_ONE_MODEL_SERVICE_URL", "https://models.example.com/v1/");
    vi.stubEnv("ANET_ONE_MODEL_SERVICE_MODELS", "model-a,model-b");
    const runtime = await createRuntime();
    try {
      const created = await runtime.configService.createPersonalProvider({
        templateId: ANET_MODEL_SERVICE_TEMPLATE_ID,
        locale: "en-US",
        initialConfig: parseProviderConfig({ access: { type: "api-key", apiKey: "test-key" } }),
      });
      const snapshot = await runtime.configService.read();
      expect(snapshot.anetOneBuiltinProviderTemplates.keys()[0]).toBe(
        ANET_MODEL_SERVICE_TEMPLATE_ID,
      );
      const resolution = new ProviderConfigResolver().resolve({
        ...snapshot,
        accountProviders: new ProviderConfigMap(),
      });
      const provider = resolution.resolvedProviders.find(
        (candidate) => candidate.providerId === created.providerId,
      );
      expect(provider?.providerName).toBe("ANet");
      expect(provider?.providerIssues).toEqual([]);
      expect(provider?.config.api?.toJSON()).toEqual({
        type: "openai-chat-completions",
        baseUrl: "https://models.example.com/v1",
      });
      expect(provider?.models.map((model) => [model.modelId, model.executable])).toEqual([
        ["model-a", true],
        ["model-b", true],
      ]);
    } finally {
      runtime.dispose();
    }
  });
});
