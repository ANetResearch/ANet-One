import { useMemo } from "react";
import type { ANetPageSection } from "@/anet-link/contract.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { useANetLocalCoreSupport } from "@/anet-services/app/useANetLocalCoreSupport.js";
import { useANetLocalService } from "@/anet-services/app/useANetLocalService.js";
import { ANetLocalDataSection } from "@/anet-services/ui/ANetLocalDataSection.js";
import { ANetLocalDevicesSection } from "@/anet-services/ui/ANetLocalDevicesSection.js";
import { ANetLocalDiagnosticsSection } from "@/anet-services/ui/ANetLocalDiagnosticsSection.js";
import { ANetModelsSection } from "@/anet-services/ui/ANetModelsSection.js";
import { ANetServicesSection } from "@/anet-services/ui/ANetServicesSection.js";

/**
 * ANet 页中本机核心的分区（交给 ANetPage 的 sections），顺序为设备、服务、模型、数据、诊断。
 * 本机 Host 没有本机核心服务时为空列表。没有本机核心的系统（macOS 之外）只有「服务」一个分区，
 * 由它说明一次本机服务只在 macOS 上提供；设备、模型、数据与诊断不出现。readOnly（手机远控）时
 * 各分区只读。
 */
export function useANetLocalSections(
  options: { readonly readOnly?: boolean } = {},
): readonly ANetPageSection[] {
  const service = useANetLocalService();
  const support = useANetLocalCoreSupport(service);
  const { intl } = useANetOneIntl();
  const readOnly = options.readOnly === true;
  return useMemo(() => {
    if (!service) return [];
    const section = (id: string, render: ANetPageSection["render"]): ANetPageSection => ({
      id,
      label: intl.formatMessage({ id: `anetServices.section.${id}` }),
      render,
    });
    const services = section("services", (active) => (
      <ANetServicesSection service={service} active={active} readOnly={readOnly} />
    ));
    if (support !== "supported") return [services];
    return [
      section("devices", (active) => (
        <ANetLocalDevicesSection service={service} active={active} readOnly={readOnly} />
      )),
      services,
      section("models", (active) => (
        <ANetModelsSection service={service} active={active} readOnly={readOnly} />
      )),
      section("data", (active) => (
        <ANetLocalDataSection service={service} active={active} readOnly={readOnly} />
      )),
      section("diagnostics", (active) => (
        <ANetLocalDiagnosticsSection service={service} active={active} readOnly={readOnly} />
      )),
    ];
  }, [intl, readOnly, service, support]);
}
