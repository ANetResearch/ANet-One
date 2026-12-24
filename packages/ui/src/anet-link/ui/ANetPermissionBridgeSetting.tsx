import { useState } from "react";
import { Switch } from "@/components/ui/switch.js";
import { toast } from "@/components/ui/toast.js";
import { useSettings } from "@/hooks/useSettingService.js";
import { useBaseWorkspaceServices } from "@/hooks/useWorkspaceServices.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";
import { SettingsRow } from "@/settings/SettingsPageParts.js";
import { useANetInboxService } from "@/anet-link/app/useANetInboxService.js";
import { ANetLogStoreSetting } from "@/anet-link/ui/ANetLogStoreSetting.js";

type InboxSettingKey =
  | "anetInboxPermissionBridgeEnabled"
  | "anetInboxTaskRoutingEnabled"
  | "anetInboxNotificationsEnabled";

const ROWS: readonly {
  readonly key: InboxSettingKey;
  readonly label: string;
  readonly description: string;
  readonly testId: string;
}[] = [
  {
    key: "anetInboxPermissionBridgeEnabled",
    label: "anetLink.permissionBridge.setting",
    description: "anetLink.permissionBridge.settingDescription",
    testId: "settings-anet-permission-bridge",
  },
  {
    key: "anetInboxTaskRoutingEnabled",
    label: "anetLink.taskRouting.setting",
    description: "anetLink.taskRouting.settingDescription",
    testId: "settings-anet-task-routing",
  },
  {
    key: "anetInboxNotificationsEnabled",
    label: "anetLink.notifications.setting",
    description: "anetLink.notifications.settingDescription",
    testId: "settings-anet-notifications",
  },
];

/**
 * 设置中 ANet Inbox 的三个开关（specs/anet-inbox-link.md）：经 Inbox 把权限请求发给本人的设备
 * （权限桥）；经 Inbox 路由本机会话（任务路由：生命周期、里程碑、问题与计划审批、本人消息）；
 * 其他 Agent 的请求显示系统通知。写本机 Host 的设置（base attachment），缺省均开启；连接没有
 * ANet Inbox 服务时不显示。其后是会话记录存储的上限（「Conversation log store」，缺省 100 MB）。
 */
export function ANetPermissionBridgeSetting({
  notifications = true,
}: {
  /**
   * Whether to list the switch of notifications of other agents. Settings > ANet > Sharing leaves
   * it out: it is shown in Settings > Notifications as "Requests and failures of other computers".
   */
  notifications?: boolean;
} = {}) {
  // 先判断服务：没有服务上下文（静态渲染、测试）时不调用设置 hook。
  const service = useANetInboxService();
  return service ? (
    <>
      <InboxSettingRows notifications={notifications} />
      <ANetLogStoreSetting service={service} />
    </>
  ) : null;
}

function InboxSettingRows({ notifications }: { notifications: boolean }) {
  const { intl } = useANetOneIntl();
  const services = useBaseWorkspaceServices();
  const { settings, loading, update } = useSettings({ services });
  const [saving, setSaving] = useState<InboxSettingKey | null>(null);
  const save = async (key: InboxSettingKey, enabled: boolean) => {
    setSaving(key);
    try {
      await update({ [key]: enabled });
    } catch (error) {
      logger.warn("[ANet] 保存 ANet Inbox 设置失败", { key, error: String(error) });
      toast(intl.formatMessage({ id: "anetLink.permissionBridge.saveError" }));
    } finally {
      setSaving(null);
    }
  };
  return (
    <>
      {ROWS.filter((row) => notifications || row.key !== "anetInboxNotificationsEnabled").map(
        (row) => {
          const label = intl.formatMessage({ id: row.label });
          return (
            <SettingsRow
              key={row.key}
              label={label}
              description={intl.formatMessage({ id: row.description })}
              control={
                <Switch
                  data-testid={row.testId}
                  aria-label={label}
                  checked={settings?.[row.key] !== false}
                  disabled={loading || saving !== null}
                  onCheckedChange={(enabled) => void save(row.key, enabled)}
                />
              }
            />
          );
        },
      )}
    </>
  );
}
