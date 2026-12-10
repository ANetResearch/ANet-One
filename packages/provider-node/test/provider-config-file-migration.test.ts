import { describe, expect, it } from "vitest";
import { ZodError } from "zod";
import {
  decodeProviderConfigFile,
  encodeProviderConfigFile,
} from "../src/provider-config-file-codec.js";

/* schemaVersion 1 → 2：内置账号 Provider 与厂商模板下线。每个夹具只携带一个已下线的取值，
   断言迁移后的规范文件；迁移只改写这些取值，其余个人配置原样保留。 */

function v1File(config: Record<string, unknown>) {
  return {
    schemaVersion: 1,
    config: {
      providerConfigRules: { providerRules: [] },
      modelConfigRules: { providerModelRules: [], manualProviderModelRules: [] },
      ...config,
    },
  };
}

function migrate(input: unknown) {
  return encodeProviderConfigFile(decodeProviderConfigFile(input));
}

const customProvider = {
  providerId: "custom-provider",
  providerName: "Custom Provider",
  config: {
    group: "standard-personal",
    access: { type: "api-key", apiKey: "sk-custom" },
    api: { type: "openai-chat-completions", baseUrl: "https://llm.example.test/v1" },
    personalModelIds: ["model-custom"],
    modelOrder: [],
  },
};

describe("Provider Config schemaVersion 1 → 2", () => {
  it("账号 Provider：删除个人规则、模型规则、排序项与指向它的默认选择", () => {
    const migrated = migrate(
      v1File({
        providerOrder: ["account:individual-coding-plan", "custom-provider"],
        providerConfigRules: {
          providerRules: [
            {
              providerId: "account:individual-coding-plan",
              config: { modelOrder: ["model-a", "model-b"] },
            },
            customProvider,
          ],
        },
        modelConfigRules: {
          providerModelRules: [
            {
              providerId: "account:team-coding-plan",
              modelId: "model-a",
              config: { enabled: false },
            },
          ],
          manualProviderModelRules: [],
        },
        defaultModelSelection: { providerId: "account:start-plan", modelId: "model-a" },
      }),
    );
    expect(migrated.schemaVersion).toBe(2);
    expect(migrated.config.providerOrder).toEqual(["custom-provider"]);
    expect(migrated.config.providerConfigRules.providerRules).toEqual([customProvider]);
    expect(migrated.config.modelConfigRules.providerModelRules).toEqual([]);
    expect(migrated.config).not.toHaveProperty("defaultModelSelection");
  });

  it("其他 Provider 的默认选择保留", () => {
    const selection = { providerId: "custom-provider", modelId: "model-custom" };
    const migrated = migrate(
      v1File({
        providerConfigRules: { providerRules: [customProvider] },
        defaultModelSelection: selection,
      }),
    );
    expect(migrated.config.defaultModelSelection).toEqual(selection);
  });

  it("厂商专用 Key 类型改为普通 API Key，保留 Key 与接口地址", () => {
    const migrated = migrate(
      v1File({
        providerConfigRules: {
          providerRules: [
            {
              ...customProvider,
              config: {
                ...customProvider.config,
                access: { type: "zhipu-coding-plan-api-key", apiKey: "sk-plan" },
              },
            },
          ],
        },
      }),
    );
    const [rule] = migrated.config.providerConfigRules.providerRules;
    expect(rule?.config.access).toEqual({ type: "api-key", apiKey: "sk-plan" });
    expect(rule?.config.api).toEqual(customProvider.config.api);
  });

  // 分组取值为旧版本写下的已下线账号分组。
  it.each(["zai-family", "bigmodel-family"])("已下线的账号分组 %$ 归入个人分组", (group) => {
    const migrated = migrate(
      v1File({
        providerConfigRules: {
          providerRules: [{ ...customProvider, config: { ...customProvider.config, group } }],
        },
      }),
    );
    expect(migrated.config.providerConfigRules.providerRules[0]?.config.group).toBe(
      "standard-personal",
    );
  });

  it("个人规则上的账号鉴权被移除", () => {
    const migrated = migrate(
      v1File({
        providerConfigRules: {
          providerRules: [
            {
              ...customProvider,
              config: {
                ...customProvider.config,
                access: { type: "zhipu-account", mode: "start-plan" },
              },
            },
          ],
        },
      }),
    );
    expect(migrated.config.providerConfigRules.providerRules[0]?.config).not.toHaveProperty(
      "access",
    );
  });

  // 模板 ID、接口、图标与默认启用模型为旧版本内置模板的取值，迁移必须按原值还原。
  it.each([
    {
      templateId: "zai-api",
      api: { type: "anthropic-messages", baseUrl: "https://api.z.ai/api/anthropic" },
      logo: "zai",
      enabled: ["GLM-5.4", "GLM-5.3", "GLM-5.3-Flash"],
    },
    {
      templateId: "bigmodel-api",
      api: { type: "anthropic-messages", baseUrl: "https://open.bigmodel.cn/api/anthropic" },
      logo: "bigmodel",
      enabled: ["GLM-5.4", "GLM-5.3", "GLM-5.3-Flash"],
    },
    {
      templateId: "zai-standard-api",
      api: { type: "openai-chat-completions", baseUrl: "https://api.z.ai/api/paas/v4" },
      logo: "zai",
      enabled: ["GLM-5.4", "GLM-5.3", "GLM-5.3-Flash", "glm-5.3-flashx"],
    },
    {
      templateId: "bigmodel-standard-api",
      api: { type: "openai-chat-completions", baseUrl: "https://open.bigmodel.cn/api/paas/v4" },
      logo: "bigmodel",
      enabled: ["GLM-5.4", "GLM-5.3", "GLM-5.3-Flash"],
    },
  ])("已下线模板 %$ 派生的 Provider 改为自定义 Provider", ({ templateId, api, logo, enabled }) => {
    const providerId = `${templateId}-2`;
    // 用户停用了一个模板默认启用的模型。
    const templateDefault = enabled[0];
    const migrated = migrate(
      v1File({
        providerConfigRules: {
          providerRules: [
            {
              providerId,
              templateId,
              providerName: "Template Provider",
              config: {
                group: "standard-personal",
                access: { type: "zhipu-coding-plan-api-key", apiKey: "sk-template" },
                personalModelIds: ["model-extra"],
                modelOrder: [],
              },
            },
          ],
        },
        modelConfigRules: {
          providerModelRules: [
            { providerId, modelId: "model-user-enabled", config: { enabled: true } },
            { providerId, modelId: templateDefault, config: { enabled: false } },
          ],
          manualProviderModelRules: [],
        },
      }),
    );
    const [rule] = migrated.config.providerConfigRules.providerRules;
    expect(rule).not.toHaveProperty("templateId");
    // 模板默认启用的模型、用户启用过的模型与原有个人模型都保留为成员；停用选择保持不变。
    expect(rule?.config).toMatchObject({
      group: "standard-personal",
      access: { type: "api-key", apiKey: "sk-template" },
      api,
      logo: { type: "builtin", key: logo },
      personalModelIds: [...enabled, "model-user-enabled", "model-extra"],
    });
    expect(migrated.config.modelConfigRules.providerModelRules).toEqual([
      { providerId, modelId: "model-user-enabled", config: { enabled: true } },
      { providerId, modelId: templateDefault, config: { enabled: false } },
    ]);
  });

  it("迁移后的规范文件再次读取保持不变", () => {
    const migrated = migrate(v1File({ providerConfigRules: { providerRules: [customProvider] } }));
    expect(migrate(migrated)).toEqual(migrated);
  });

  it("形状不符的配置交给严格解析报告，迁移本身不抛出其他错误", () => {
    expect(() => decodeProviderConfigFile(v1File({ providerConfigRules: "broken" }))).toThrow(
      ZodError,
    );
    expect(() => decodeProviderConfigFile({ schemaVersion: 1, config: null })).toThrow(ZodError);
  });
});
