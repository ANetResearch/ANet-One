import { useCallback } from "react";
import type { ANetLocalOutcome } from "@/anet-services/contract.js";
import { toast } from "@/components/ui/toast.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import type { ANetLocalActionResult } from "@/anet-services/app/useANetLocal.js";
import { outcomeMessageOf, type ANetLocalMessage } from "@/anet-services/domain/services.js";

/**
 * 修改结果的提示：核心拒绝、核心较早或请求失败时显示一条提示；成功不提示，界面已显示读回的值。
 * 离线时分区自己换成说明，不另行提示。返回是否已应用。
 */
export function useOutcomeFeedback(): (result: ANetLocalActionResult<ANetLocalOutcome>) => boolean {
  const { intl } = useANetOneIntl();
  return useCallback(
    (result) => {
      if (result.kind === "offline") return false;
      if (result.kind === "failed") {
        toast(intl.formatMessage({ id: "anetServices.change.failed" }));
        return false;
      }
      const message = outcomeMessageOf(result.result);
      if (message) toast(intl.formatMessage({ id: message.id }, message.values));
      return result.result.outcome === "applied";
    },
    [intl],
  );
}

/** 显示一条领域层给出的消息。 */
export function useMessageText(): (message: ANetLocalMessage) => string {
  const { intl } = useANetOneIntl();
  return useCallback((message) => intl.formatMessage({ id: message.id }, message.values), [intl]);
}
