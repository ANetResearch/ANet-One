import { useEffect } from "react";
import type { IANetInboxService } from "@/anet-link/contract.js";
import { toast } from "@/components/ui/toast.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";
import { permissionAnswerMessageOf } from "@/anet-link/domain/permissionAnswers.js";

/**
 * 设备经 ANet Inbox 回答了本机的权限请求时，弹窗随之关闭；这里用一行提示说明由哪台设备、
 * 作出了什么决定（specs/anet-inbox-link.md「Permission bridge」）。没有 Inbox 服务时不订阅。
 */
export function useANetPermissionAnswerNotices(service: IANetInboxService | null): void {
  const { intl } = useANetOneIntl();
  useEffect(() => {
    if (!service) return;
    let subscription: ReturnType<IANetInboxService["onDidAnswerPermission"]> | undefined;
    try {
      subscription = service.onDidAnswerPermission((answer) => {
        const message = permissionAnswerMessageOf(answer);
        toast(intl.formatMessage({ id: message.id }, message.values), {
          variant: "info",
          dedupeKey: `anet-permission-answer:${answer.sessionId}:${answer.requestId}`,
        });
      });
    } catch (error) {
      logger.warn("[ANet] 订阅权限桥回答失败", {
        error: error instanceof Error ? error.message : String(error),
      });
    }
    return () => subscription?.dispose();
  }, [intl, service]);
}
