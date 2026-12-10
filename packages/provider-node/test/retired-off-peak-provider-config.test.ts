import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { ProviderConfigMap, ProviderConfigResolver } from "@anet-one/provider";
import { NodeANetOneBuiltinProviderConfigSource } from "../src/anet-one-builtin-provider-config-source.js";
import { decodeANetOneBuiltinRelease } from "../src/anet-one-builtin-release.js";
import { decodeProviderConfigFile } from "../src/provider-config-file-codec.js";

/* 闲时套餐退出产品后，旧版本写下的个人配置和 Built-in 缓存仍留在用户目录里。
   个人配置必须照常加载，指向已删除 Provider 的规则只是失去目标；缓存里的旧 Release
   带有已删除的 access mode，必须整份拒绝并回落到随包 Release，不能阻断 Registry 启动。 */
const RETIRED_PROVIDER_ID = "account:zai-offpeak-idle-plan";
const BUNDLED_FILE_PATH = fileURLToPath(
  new URL("../../../config/provider/anet-one-builtin.json", import.meta.url),
);

let roots: string[] = [];
afterEach(async () => {
  await Promise.all(roots.map((dir) => rm(dir, { force: true, recursive: true })));
  roots = [];
});

async function readBundledDocument(): Promise<{
  revision: number;
  config: { providerConfigRules: { providerRules: unknown[] } };
}> {
  return JSON.parse(await readFile(BUNDLED_FILE_PATH, "utf8"));
}

describe("已删除的闲时 Provider 的存量配置", () => {
  it("个人配置里指向该 Provider 的规则、排序和默认选择照常加载，Registry 不发布该 Provider", async () => {
    const personal = decodeProviderConfigFile({
      schemaVersion: 1,
      config: {
        providerOrder: [RETIRED_PROVIDER_ID, "account:zai-start-plan"],
        providerConfigRules: {
          providerRules: [
            {
              providerId: RETIRED_PROVIDER_ID,
              config: { modelOrder: ["GLM-5.3-Flash", "GLM-5.3"] },
            },
          ],
        },
        modelConfigRules: {
          providerModelRules: [
            {
              providerId: RETIRED_PROVIDER_ID,
              modelId: "GLM-5.3",
              config: { enabled: false },
            },
          ],
          manualProviderModelRules: [],
        },
        defaultModelSelection: {
          providerId: RETIRED_PROVIDER_ID,
          modelId: "GLM-5.3",
        },
      },
    });
    expect(personal.providers.has(RETIRED_PROVIDER_ID)).toBe(true);
    expect(personal.defaultModelSelection).toEqual({
      providerId: RETIRED_PROVIDER_ID,
      modelId: "GLM-5.3",
    });

    const bundled = decodeANetOneBuiltinRelease(await readBundledDocument());
    expect(bundled.config.providers.has(RETIRED_PROVIDER_ID)).toBe(false);
    const resolution = new ProviderConfigResolver().resolve({
      anetOneBuiltinProviders: bundled.config.providers,
      anetOneBuiltinProviderTemplates: bundled.config.providerTemplates,
      personalProviders: personal.providers,
      anetOneBuiltinModelRules: bundled.config.modelConfigRules,
      personalModels: personal.models,
      accountProviders: ProviderConfigMap.empty(),
      personalProviderOrder: personal.providerOrder,
    });
    expect(resolution.registryProviders.map((provider) => provider.providerId)).not.toContain(
      RETIRED_PROVIDER_ID,
    );
  });

  it("Active 缓存里含该 Provider 的旧 Release 被拒绝，读取回落到随包 Release 并改写缓存", async () => {
    const dir = await mkdtemp(join(tmpdir(), "anet-one-retired-provider-"));
    roots.push(dir);
    const activeFilePath = join(dir, "active.json");
    const bundledDocument = await readBundledDocument();
    const legacyRelease = structuredClone(bundledDocument);
    // 旧缓存可能来自更高 revision 的远端下发；按 revision 取新时也不能被它覆盖。
    legacyRelease.revision = bundledDocument.revision + 100;
    legacyRelease.config.providerConfigRules.providerRules.push({
      providerId: RETIRED_PROVIDER_ID,
      providerName: "Idle plan",
      config: {
        group: "zai-family",
        builtinModelIds: ["GLM-5.3"],
        visibility: "hidden",
        access: { type: "zhipu-account", mode: "off-peak", accountType: "zai" },
        api: {
          type: "anthropic-messages",
          baseUrl: "https://legacy.example.test/anthropic",
        },
        logo: { type: "builtin", key: "zai" },
      },
    });
    await writeFile(activeFilePath, JSON.stringify(legacyRelease));
    expect(() => decodeANetOneBuiltinRelease(legacyRelease)).toThrow();

    const source = new NodeANetOneBuiltinProviderConfigSource({
      bundledFilePath: BUNDLED_FILE_PATH,
      activeFilePath,
      watch: false,
    });
    try {
      const snapshot = await source.read();
      expect(snapshot.revision.startsWith(`anet-one-builtin:${bundledDocument.revision}:`)).toBe(
        true,
      );
      expect(snapshot.providers.has(RETIRED_PROVIDER_ID)).toBe(false);
      const rewritten = JSON.parse(await readFile(activeFilePath, "utf8")) as {
        revision: number;
      };
      expect(rewritten.revision).toBe(bundledDocument.revision);
    } finally {
      source.dispose();
    }
  });
});
