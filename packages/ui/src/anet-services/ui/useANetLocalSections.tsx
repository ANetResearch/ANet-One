import { useMemo } from "react";
import type { ANetPageSection } from "@/anet-link/contract.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { useANetLocalService } from "@/anet-services/app/useANetLocalService.js";
import { ANetModelsSection } from "@/anet-services/ui/ANetModelsSection.js";
import { ANetServicesSection } from "@/anet-services/ui/ANetServicesSection.js";

/**
 * ANet 页的「服务」与「模型」分区（交给 ANetPage 的 sections）。本机 Host 没有 ANet Local 服务时
 * （连接未声明该能力）为空列表，页面只有概览。readOnly（手机远控）时两个分区只读。
 */
export function useANetLocalSections(
  options: { readonly readOnly?: boolean } = {},
): readonly ANetPageSection[] {
  const service = useANetLocalService();
  const { intl } = useANetOneIntl();
  const readOnly = options.readOnly === true;
  return useMemo(() => {
    if (!service) return [];
    return [
      {
        id: "services",
        label: intl.formatMessage({ id: "anetServices.section.services" }),
        render: (active: boolean) => (
          <ANetServicesSection service={service} active={active} readOnly={readOnly} />
        ),
      },
      {
        id: "models",
        label: intl.formatMessage({ id: "anetServices.section.models" }),
        render: (active: boolean) => (
          <ANetModelsSection service={service} active={active} readOnly={readOnly} />
        ),
      },
    ];
  }, [intl, readOnly, service]);
}
