import type { ProviderSettingsView } from "@anet-one/services";
import type { ProviderFamilyConnectionSelectionSettings } from "@anet-one/shared";
import type { CodingPlanEntitlementState } from "@/settings/model-provider-section/constants.js";

/** 调用方沿用的刷新参数；权益没有数据源，刷新不发起任何请求。 */
interface CodingPlanEntitlementRefreshOptions {
  silent?: boolean;
  force?: boolean;
  reason?: "initial" | "access" | "auth" | "manual" | "purchase";
}

const NO_CODING_PLAN_ENTITLEMENTS: {
  entitlements: Partial<Record<string, CodingPlanEntitlementState>>;
  enabledStartPlanProviderIds: string[];
  refresh: (options?: CodingPlanEntitlementRefreshOptions) => Promise<void>;
} = {
  entitlements: {},
  enabledStartPlanProviderIds: [],
  refresh: async () => undefined,
};

/**
 * 套餐权益原由厂商计费监控（用量统计服务的权益查询）读取。该监控已移除，这里不再有
 * 数据源：调用方一律得到“权益未知”，套餐卡片与升级入口按未知状态展示。
 */
export function useCodingPlanEntitlements(_options: {
  providerSettingsView: ProviderSettingsView | null;
  connectionSelections?: ProviderFamilyConnectionSelectionSettings;
  suppressProviderFingerprintAutoRefresh?: boolean;
}): typeof NO_CODING_PLAN_ENTITLEMENTS {
  return NO_CODING_PLAN_ENTITLEMENTS;
}
