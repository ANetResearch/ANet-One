import { HardDrive, Trash2 } from "lucide-react";
import { useState } from "react";
import type { ClearLocalRecordsResponse, RecordId, RecordSettings } from "@anet-one/shared";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog.js";
import { Switch } from "@/components/ui/switch.js";
import { TitleWithHint } from "@/components/InfoHint.js";
import { toast } from "@/components/ui/toast.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";
import { SettingsGroupCard, SettingsRow } from "@/settings/SettingsPageParts.js";
import type { SettingsSearchId } from "@/settings-search/contract.js";
import {
  RECORD_CATALOG,
  asksBeforeTurningOff,
  readRecordSettings,
  withRecordSwitch,
  type RecordCatalogEntry,
} from "@/settings/security-control/recordCatalog.js";

export interface RecordsSectionProps {
  /** The stored `records` value from the settings of this computer. */
  records: unknown;
  /** Saves the complete object; refused by the Host for a phone attachment. */
  onChange: (next: RecordSettings) => Promise<void>;
  /**
   * Deletes what one switch recorded (desktop only). Absent elsewhere: turning a switch off then
   * offers no deletion.
   */
  clearRecords?: (id: RecordId) => Promise<ClearLocalRecordsResponse>;
  readOnly: boolean;
  loading?: boolean;
}

/**
 * Settings > Security and control > Records on this computer (docs/anet/control.rst). Every switch
 * is off unless the user turns it on. Turning off a record kept on disk asks once, and offers to
 * delete what that switch recorded so far; deletion covers only that switch's data.
 */
export function RecordsSection({
  records,
  onChange,
  clearRecords,
  readOnly,
  loading = false,
}: RecordsSectionProps) {
  const { intl } = useANetOneIntl();
  const settings = readRecordSettings(records);
  const [saving, setSaving] = useState(false);
  const [pending, setPending] = useState<RecordCatalogEntry | null>(null);
  // The record the dialog shows; kept while the dialog closes so that its content does not change.
  const [shown, setShown] = useState<RecordCatalogEntry | null>(null);
  const disabled = readOnly || loading || saving;

  const commit = async (next: RecordSettings): Promise<boolean> => {
    setSaving(true);
    try {
      await onChange(next);
      return true;
    } catch (error) {
      logger.warn("[settings] failed to save records", error);
      toast(intl.formatMessage({ id: "settings.securityControl.saveFailed" }));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const turnOff = async (entry: RecordCatalogEntry, deleteRecorded: boolean) => {
    setPending(null);
    // Off first, so that nothing is written after the deletion.
    if (!(await commit(withRecordSwitch(settings, entry.id, false)))) return;
    if (!deleteRecorded || !clearRecords) return;
    try {
      const result = await clearRecords(entry.id);
      toast(
        intl.formatMessage({
          id: result.success
            ? "settings.securityControl.records.deleted"
            : "settings.securityControl.records.deleteFailed",
        }),
      );
    } catch (error) {
      logger.warn("[settings] failed to delete records", error);
      toast(intl.formatMessage({ id: "settings.securityControl.records.deleteFailed" }));
    }
  };

  const handleChange = (entry: RecordCatalogEntry, checked: boolean) => {
    if (checked) {
      void commit(withRecordSwitch(settings, entry.id, true));
      return;
    }
    if (asksBeforeTurningOff(entry)) {
      setShown(entry);
      setPending(entry);
      return;
    }
    void turnOff(entry, false);
  };

  const shownTitle = shown ? intl.formatMessage({ id: shown.titleId }) : "";

  return (
    <section className="space-y-3" aria-labelledby="settings-security-control-records">
      <h3 className="text-ui-base font-medium text-foreground">
        <TitleWithHint
          hint={
            <>
              <span className="block">
                {intl.formatMessage({ id: "settings.securityControl.records.intro" })}
              </span>
              <span className="mt-1 block">
                {intl.formatMessage({ id: "settings.securityControl.records.notAffected" })}
              </span>
            </>
          }
        >
          <span id="settings-security-control-records">
            {intl.formatMessage({ id: "settings.securityControl.records.title" })}
          </span>
        </TitleWithHint>
      </h3>
      <SettingsGroupCard>
        {RECORD_CATALOG.map((entry) => {
          const title = intl.formatMessage({ id: entry.titleId });
          return (
            <SettingsRow
              key={entry.id}
              searchId={entry.titleId as SettingsSearchId}
              label={title}
              description={
                <>
                  <span className="block">{intl.formatMessage({ id: entry.descriptionId })}</span>
                  <span className="mt-1 block">{intl.formatMessage({ id: entry.offId })}</span>
                </>
              }
              control={
                <Switch
                  aria-label={title}
                  data-testid={`settings-records-${entry.id}`}
                  checked={settings[entry.id]}
                  disabled={disabled}
                  onCheckedChange={(checked) => handleChange(entry, checked)}
                />
              }
            />
          );
        })}
      </SettingsGroupCard>
      <AlertDialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open) setPending(null);
        }}
      >
        <AlertDialogContent data-testid="settings-records-confirm">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {intl.formatMessage({ id: "settings.securityControl.records.confirm.title" })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {intl.formatMessage({
                id: clearRecords
                  ? "settings.securityControl.records.confirm.description"
                  : "settings.securityControl.records.confirm.descriptionKeepOnly",
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-1.5 rounded-lg border border-border bg-surface px-3 py-2 text-ui-base text-foreground">
            <p className="flex items-start gap-2 font-medium">
              <HardDrive
                className="mt-1 size-3.5 shrink-0 text-foreground-subtle"
                aria-hidden="true"
              />
              <span>{shownTitle}</span>
            </p>
            {shown?.deleteId && clearRecords ? (
              <p className="flex items-start gap-2 text-foreground-subtle">
                <Trash2 className="mt-1 size-3.5 shrink-0" aria-hidden="true" />
                <span>{intl.formatMessage({ id: shown.deleteId })}</span>
              </p>
            ) : null}
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>
              {intl.formatMessage({ id: "settings.securityControl.records.confirm.cancel" })}
            </AlertDialogCancel>
            <AlertDialogAction
              variant={clearRecords ? "outline" : "default"}
              data-testid="settings-records-confirm-keep"
              onClick={() => {
                if (pending) void turnOff(pending, false);
              }}
            >
              {intl.formatMessage({
                id: clearRecords
                  ? "settings.securityControl.records.confirm.keep"
                  : "settings.securityControl.records.confirm.turnOff",
              })}
            </AlertDialogAction>
            {clearRecords ? (
              <AlertDialogAction
                variant="destructive"
                data-testid="settings-records-confirm-delete"
                onClick={() => {
                  if (pending) void turnOff(pending, true);
                }}
              >
                {intl.formatMessage({ id: "settings.securityControl.records.confirm.delete" })}
              </AlertDialogAction>
            ) : null}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
