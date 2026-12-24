import { useState } from "react";
import {
  isNotificationKindOn,
  type AppSettings,
  type NotificationKindSetting,
} from "@anet-one/shared";
import { Switch } from "@/components/ui/switch.js";
import { toast } from "@/components/ui/toast.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";
import { SettingsGroupCard, SettingsRow } from "@/settings/SettingsPageParts.js";

type SharedSwitch = NotificationKindSetting | "anetInboxNotificationsEnabled";

/**
 * Settings > Notifications (ia-spec 2.9.2). "Show notifications" and its sound are the existing
 * per-window switches of the store; the kinds are shared settings of this computer: Needs you
 * (requests of local tasks), requests and failures of other computers (the existing
 * `anetInboxNotificationsEnabled`, listed only when an Inbox exists), Failed tasks, and Done for
 * tasks started here. Subtasks never notify and have no switch.
 */
export function NotificationsSection({
  notificationEnabled,
  onNotificationEnabledChange,
  notificationSoundEnabled,
  onNotificationSoundEnabledChange,
  settings,
  showOtherComputers,
  onSettingsChange,
}: {
  readonly notificationEnabled: boolean;
  readonly onNotificationEnabledChange: (enabled: boolean) => void;
  readonly notificationSoundEnabled: boolean;
  readonly onNotificationSoundEnabledChange: (enabled: boolean) => void;
  /** This computer's shared settings; null while they are read. */
  readonly settings: Partial<AppSettings> | null;
  readonly showOtherComputers: boolean;
  readonly onSettingsChange: (patch: Partial<AppSettings>) => Promise<void>;
}) {
  const { intl } = useANetOneIntl();
  const [saving, setSaving] = useState<SharedSwitch | null>(null);
  const save = async (key: SharedSwitch, enabled: boolean) => {
    setSaving(key);
    try {
      await onSettingsChange({ [key]: enabled });
    } catch (error) {
      logger.warn("[notifications] saving a notification switch failed", {
        key,
        error: error instanceof Error ? error.message : String(error),
      });
      toast(intl.formatMessage({ id: "advanced.saveError" }));
    } finally {
      setSaving(null);
    }
  };
  const sharedRow = (
    key: SharedSwitch,
    searchId: "notify.needsYou" | "notify.otherComputers" | "notify.failed" | "notify.done",
    description?: string,
  ) => {
    const label = intl.formatMessage({ id: searchId });
    const checked =
      key === "anetInboxNotificationsEnabled"
        ? settings?.anetInboxNotificationsEnabled !== false
        : isNotificationKindOn(settings, key);
    return (
      <SettingsRow
        key={key}
        searchId={searchId}
        label={label}
        description={description}
        control={
          <Switch
            aria-label={label}
            data-testid={`settings-notify-${key}`}
            checked={checked}
            disabled={settings === null || saving !== null || !notificationEnabled}
            onCheckedChange={(enabled) => void save(key, enabled)}
          />
        }
      />
    );
  };
  const showLabel = intl.formatMessage({ id: "notify.show" });
  return (
    <div className="space-y-4" data-testid="settings-notifications-section">
      <SettingsGroupCard>
        <SettingsRow
          searchId="notify.show"
          label={showLabel}
          description={intl.formatMessage({ id: "settings.notificationDescription" })}
          control={
            <Switch
              aria-label={showLabel}
              data-testid="settings-notify-show"
              checked={notificationEnabled}
              onCheckedChange={onNotificationEnabledChange}
            />
          }
        />
        <SettingsRow
          searchId="settings.notificationSound"
          label={intl.formatMessage({ id: "settings.notificationSound" })}
          description={intl.formatMessage({ id: "settings.notificationSoundDescription" })}
          control={
            <Switch
              aria-label={intl.formatMessage({ id: "settings.notificationSound" })}
              checked={notificationSoundEnabled}
              disabled={!notificationEnabled}
              onCheckedChange={onNotificationSoundEnabledChange}
            />
          }
        />
      </SettingsGroupCard>
      <SettingsGroupCard>
        {sharedRow(
          "notifyNeedsYou",
          "notify.needsYou",
          intl.formatMessage({ id: "notify.needsYou.description" }),
        )}
        {showOtherComputers
          ? sharedRow("anetInboxNotificationsEnabled", "notify.otherComputers")
          : null}
        {sharedRow("notifyFailed", "notify.failed")}
        {sharedRow("notifyDone", "notify.done")}
      </SettingsGroupCard>
      <p className="text-ui-sm text-foreground-subtle" data-testid="settings-notify-subtasks">
        {intl.formatMessage({ id: "notify.subtasks" })}
      </p>
    </div>
  );
}
