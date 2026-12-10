import { BUILTIN_PROVIDER_TEMPLATE_IDS } from "./model-provider-types.js";
import { normalizeOfficialGlmModelId } from "./official-glm-model-id.js";

// 不凭用户自定义 Provider 的名字猜所属站点。
export function migrateLegacyOfficialGlmModelId(providerId: string, modelId: string): string {
  return /^(?:builtin:(?:zai|bigmodel)(?:-start-plan|-coding-plan)?|account:(?:zai|bigmodel)-(?:start-plan|individual-coding-plan|team-coding-plan))$/.test(
    providerId,
  )
    ? normalizeOfficialGlmModelId(modelId)
    : modelId;
}

/**
 * 仅供已发布旧数据的单向升级使用，不是运行时 Provider 别名或选择兜底。
 * 旧套餐身份落到已下线的账号 Provider ID，与会话库迁移写入的取值保持一致；
 * 这些选择不再有可执行的 Provider，恢复后按模型不可用处理。
 * 迁移不查模型/档位是否可用；普通未知 ID 不构成旧格式证据。
 */
export function migrateLegacyModelProviderId(providerId: string): string | undefined {
  switch (providerId) {
    case "builtin:bigmodel":
      return BUILTIN_PROVIDER_TEMPLATE_IDS.bigmodel;
    case "builtin:zai":
      return BUILTIN_PROVIDER_TEMPLATE_IDS.zai;
    case "builtin:bigmodel-start-plan":
      return "account:bigmodel-start-plan";
    case "builtin:zai-start-plan":
      return "account:zai-start-plan";
    case "builtin:bigmodel-coding-plan":
      return "account:bigmodel-individual-coding-plan";
    case "builtin:zai-coding-plan":
      return "account:zai-individual-coding-plan";
    default:
      return providerId.startsWith("builtin:") ? undefined : providerId;
  }
}
