import { isNotificationKindOn } from "@anet-one/shared";
import { useMemo } from "react";
import { useOptionalSettingsSnapshot } from "@/hooks/useSettingService.js";
import { useOptionalBaseWorkspaceServices } from "@/hooks/useWorkspaceServices.js";
import type { NotificationSwitches } from "@/native-surfaces/contract.js";

/**
 * 设置 > 通知 的开关（ia-spec 2.9.2）：「显示通知」是 store 的 notificationEnabled，
 * 其余三个读这台电脑 Host 的设置（缺省为开）。其他电脑的请求与失败由 Host 的
 * anetInboxNotificationsEnabled 在发出前过滤。
 */
export function useNotificationSwitches(enabled: boolean): NotificationSwitches {
  const settings = useOptionalSettingsSnapshot(useOptionalBaseWorkspaceServices());
  return useMemo(
    () => ({
      enabled,
      notifyNeedsYou: isNotificationKindOn(settings, "notifyNeedsYou"),
      notifyFailed: isNotificationKindOn(settings, "notifyFailed"),
      notifyDone: isNotificationKindOn(settings, "notifyDone"),
    }),
    [enabled, settings],
  );
}
