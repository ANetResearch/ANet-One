import { ANET_ONE_PROVIDER_PRESET_TEMPLATE_IDS } from "@anet-one/shared";

/**
 * 模板选择页的推荐组：ANet 模型服务（仅在产品配置了服务地址时存在）与 gravitex，
 * 按预设顺序排在最前；目录中不存在的预设不展示。其余模板保持目录顺序，交给后续分组。
 */
export function splitRecommendedProviderTemplates<T extends { readonly templateId: string }>(
  templates: readonly T[],
): { readonly recommended: readonly T[]; readonly rest: readonly T[] } {
  return {
    recommended: ANET_ONE_PROVIDER_PRESET_TEMPLATE_IDS.flatMap((id) =>
      templates.filter((template) => template.templateId === id),
    ),
    rest: templates.filter(
      (template) => !ANET_ONE_PROVIDER_PRESET_TEMPLATE_IDS.includes(template.templateId),
    ),
  };
}
