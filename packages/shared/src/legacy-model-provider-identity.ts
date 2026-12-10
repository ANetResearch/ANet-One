import { BUILTIN_PROVIDER_TEMPLATE_IDS } from "./model-provider-types.js";

/**
 * 早期版本官方内置 Provider 使用的模型规范 ID。只供下方单向迁移做大小写归一，
 * 使迁移结果与会话库迁移写入的取值一致；字面量须与已保存的数据一致，
 * 不能用于 Registry 比较、遥测白名单或通用请求改写。
 */
const LEGACY_OFFICIAL_MODEL_IDS: readonly string[] = [
  "GLM-5.4",
  "GLM-5.3",
  "GLM-5.3-Flash",
  "GLM-5V-Turbo",
  "GLM-5.2",
  "GLM-5.1",
  "GLM-5.1-Highspeed",
  "GLM-5",
  "GLM-5-Turbo",
  "GLM-4.7",
  "GLM-4.7-FlashX",
  "GLM-4.7-Flash",
  "GLM-4.6",
  "GLM-4.5-Air",
  "GLM-4.5",
  "GLM-4.6V",
  "GLM-4.6V-Flash",
  "GLM-4.6V-FlashX",
  "GLM-4.1V-Thinking-FlashX",
  "GLM-4.1V-Thinking-Flash",
  "GLM-4-FlashX-250414",
  "GLM-4-Flash-250414",
  "GLM-4V-Flash",
];
const legacyOfficialModelIdByLowercase = new Map(
  LEGACY_OFFICIAL_MODEL_IDS.map((id) => [id.toLowerCase(), id]),
);

/** 早期版本官方内置 Provider 的 ID（含旧报表身份与账号 Provider 身份）；字面量须与已保存的数据一致。 */
const LEGACY_OFFICIAL_PROVIDER_ID =
  /^(?:builtin:(?:zai|bigmodel)(?:-start-plan|-coding-plan)?|account:(?:zai|bigmodel)-(?:start-plan|individual-coding-plan|team-coding-plan))$/;

/**
 * 仅供已发布旧数据的单向升级使用：旧官方 Provider 下的模型 ID 归一为规范大小写。
 * 只按 Provider ID 判定来源，不凭用户自定义 Provider 的名字猜所属站点。
 */
export function migrateLegacyOfficialModelId(providerId: string, modelId: string): string {
  return LEGACY_OFFICIAL_PROVIDER_ID.test(providerId)
    ? (legacyOfficialModelIdByLowercase.get(modelId.toLowerCase()) ?? modelId)
    : modelId;
}

/**
 * 仅供已发布旧数据的单向升级使用，不是运行时 Provider 别名或选择兜底。
 * 旧套餐身份落到已下线的账号 Provider ID，与会话库迁移写入的取值保持一致；
 * 这些选择不再有可执行的 Provider，恢复后按模型不可用处理。
 * 迁移不查模型/档位是否可用；普通未知 ID 不构成旧格式证据。
 * 各 case 的字面量是早期版本写入的取值，须与已保存的数据一致。
 */
export function migrateLegacyModelProviderId(providerId: string): string | undefined {
  switch (providerId) {
    case "builtin:bigmodel":
      return BUILTIN_PROVIDER_TEMPLATE_IDS.cnSite;
    case "builtin:zai":
      return BUILTIN_PROVIDER_TEMPLATE_IDS.globalSite;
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
