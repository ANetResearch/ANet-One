import { useState } from "react";
import { Switch } from "@/components/ui/switch.js";
import { toast } from "@/components/ui/toast.js";
import { useSettings } from "@/hooks/useSettingService.js";
import { useBaseWorkspaceServices } from "@/hooks/useWorkspaceServices.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";
import { SettingsRow } from "@/settings/SettingsPageParts.js";
import { useANetInboxService } from "@/anet-link/app/useANetInboxService.js";

/**
 * 设置「经 ANet Inbox 把权限请求发给我的设备」（权限桥，specs/anet-inbox-link.md）。
 * 写本机 Host 的设置（base attachment），缺省开启；连接没有 ANet Inbox 服务时不显示。
 */
export function ANetPermissionBridgeSetting() {
  // 先判断服务：没有服务上下文（静态渲染、测试）时不调用设置 hook。
  return useANetInboxService() ? <PermissionBridgeRow /> : null;
}

function PermissionBridgeRow() {
  const { intl } = useANetOneIntl();
  const services = useBaseWorkspaceServices();
  const { settings, loading, update } = useSettings({ services });
  const [saving, setSaving] = useState(false);
  const label = intl.formatMessage({ id: "anetLink.permissionBridge.setting" });
  const save = async (enabled: boolean) => {
    setSaving(true);
    try {
      await update({ anetInboxPermissionBridgeEnabled: enabled });
    } catch (error) {
      logger.warn("[ANet] 保存权限桥设置失败", { error: String(error) });
      toast(intl.formatMessage({ id: "anetLink.permissionBridge.saveError" }));
    } finally {
      setSaving(false);
    }
  };
  return (
    <SettingsRow
      label={label}
      description={intl.formatMessage({ id: "anetLink.permissionBridge.settingDescription" })}
      control={
        <Switch
          data-testid="settings-anet-permission-bridge"
          aria-label={label}
          checked={settings?.anetInboxPermissionBridgeEnabled !== false}
          disabled={loading || saving}
          onCheckedChange={(enabled) => void save(enabled)}
        />
      }
    />
  );
}
