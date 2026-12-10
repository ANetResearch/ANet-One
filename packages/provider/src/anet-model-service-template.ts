import {
  ANET_MODEL_SERVICE_TEMPLATE_ID,
  type ANetModelService,
} from "@anet-one/shared/anetOneProduct";
import { ProviderTemplateMap } from "./config/provider-config.js";
import { parseProviderTemplateMap } from "./config/schema.js";

/**
 * ANet 模型服务预设。服务地址来自产品配置（ANET_ONE_MODEL_SERVICE_URL），不写入随包目录：
 * 未配置时不存在这个预设，也不会访问任何地址；配置后它排在预设列表首位，
 * 与其他预设一样走 API Key 接入，接口为 OpenAI 兼容的 Chat Completions。
 */
export function createANetModelServiceTemplateData(service: ANetModelService): object {
  return {
    templateId: ANET_MODEL_SERVICE_TEMPLATE_ID,
    templateNameMap: { "zh-CN": "ANet", "en-US": "ANet" },
    config: {
      access: { type: "api-key" },
      api: { type: "openai-chat-completions", baseUrl: service.baseUrl },
      builtinModelIds: [...service.modelIds],
      logo: { type: "builtin", key: "anet" },
    },
  };
}

/**
 * 在模板目录前插入 ANet 模型服务预设；服务未配置时原样返回。
 * 目录中已有同 ID 的模板时以产品配置为准，避免同一预设出现两次。
 */
export function withANetModelServiceTemplate(
  templates: ProviderTemplateMap,
  service: ANetModelService | null,
): ProviderTemplateMap {
  if (!service) return templates;
  const anet = parseProviderTemplateMap([createANetModelServiceTemplateData(service)]);
  return new ProviderTemplateMap([
    ...anet.entries(),
    ...templates.entries().filter(([templateId]) => templateId !== ANET_MODEL_SERVICE_TEMPLATE_ID),
  ]);
}
