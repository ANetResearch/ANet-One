import { useId, useState } from "react";
import type { RecordSettings } from "@anet-one/shared";
import { Switch } from "@/components/ui/switch.js";
import { toast } from "@/components/ui/toast.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";
import { readRecordSettings, withRecordSwitch } from "@/settings/security-control/recordCatalog.js";
import { AppUsagePanel } from "@/settings/usage-stats/AppUsagePanel.js";

export interface UsageStatsSectionProps {
  /** The stored `records` value; undefined until the settings have been read. */
  records: unknown;
  /** Saves the complete `records` object; refused by the Host for a phone attachment. */
  onRecordsChange: (next: RecordSettings) => Promise<void>;
  /** Mobile remote control and the web view: the switch is shown, never changed. */
  readOnly: boolean;
  loading: boolean;
}

/**
 * Settings > Usage. The page is based on the usage records (docs/anet/control.rst, "Records on this
 * computer"): while "Usage records" is off, it shows an empty state with that switch instead.
 */
export function UsageStatsSection({
  records,
  onRecordsChange,
  readOnly,
  loading,
}: UsageStatsSectionProps) {
  const settings = readRecordSettings(records);
  if (loading || settings.usageRecords) return <AppUsagePanel />;
  return (
    <UsageRecordsOffState
      settings={settings}
      onRecordsChange={onRecordsChange}
      readOnly={readOnly}
    />
  );
}

function UsageRecordsOffState({
  settings,
  onRecordsChange,
  readOnly,
}: {
  settings: RecordSettings;
  onRecordsChange: (next: RecordSettings) => Promise<void>;
  readOnly: boolean;
}) {
  const { intl } = useANetOneIntl();
  const switchId = useId();
  const [saving, setSaving] = useState(false);
  const label = intl.formatMessage({ id: "settings.securityControl.records.usageRecords.title" });

  const turnOn = async () => {
    setSaving(true);
    try {
      await onRecordsChange(withRecordSwitch(settings, "usageRecords", true));
    } catch (error) {
      logger.warn("[settings] failed to turn usage records on", error);
      toast(intl.formatMessage({ id: "settings.securityControl.saveFailed" }));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="rounded-xl border border-dashed border-border px-4 py-10 text-center motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-quick motion-safe:ease-smooth-out"
      data-testid="usage-records-off"
    >
      <div className="text-ui-base font-medium text-foreground">
        {intl.formatMessage({ id: "settings.securityControl.records.usageOff.title" })}
      </div>
      <div className="mx-auto mt-2 max-w-prose text-ui-base text-foreground-subtle">
        {intl.formatMessage({ id: "settings.securityControl.records.usageOff.description" })}
      </div>
      <div className="mt-5 inline-flex items-center gap-3">
        <Switch
          id={switchId}
          data-testid="usage-records-off-switch"
          checked={false}
          disabled={readOnly || saving}
          onCheckedChange={(checked) => {
            if (checked) void turnOn();
          }}
        />
        <label htmlFor={switchId} className="text-ui-base text-foreground">
          {label}
        </label>
      </div>
      {readOnly ? (
        <div className="mt-3 text-ui-caption text-foreground-subtle">
          {intl.formatMessage({ id: "settings.securityControl.readOnly" })}
        </div>
      ) : null}
    </div>
  );
}
