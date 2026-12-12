import { Lock, ShieldCheck, ShieldOff } from "lucide-react";
import { useState } from "react";
import type {
  ClearLocalRecordsResponse,
  ProtectionSettings,
  RecordId,
  RecordSettings,
} from "@anet-one/shared";
import { Alert, AlertDescription } from "@/components/ui/alert.js";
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
  PROTECTION_CATALOG,
  protectionsTurnedOffByFullControl,
  readProtectionSettings,
  withFullControl,
  withProtectionSwitch,
} from "@/settings/security-control/protectionCatalog.js";
import { RecordsSection } from "@/settings/security-control/RecordsSection.js";

export interface SecurityControlSectionProps {
  /** The stored `protections` value from the settings of this computer. */
  protections: unknown;
  /** Saves the complete object; refused by the Host for a phone attachment. */
  onChange: (next: ProtectionSettings) => Promise<void>;
  /** Mobile remote control and the web view: shown, never changed. */
  readOnly: boolean;
  /** True until the stored settings have been read; the switches cannot be changed meanwhile. */
  loading?: boolean;
  /** The stored `records` value (Records on this computer). */
  records: unknown;
  /** Saves the complete `records` object; refused by the Host for a phone attachment. */
  onRecordsChange: (next: RecordSettings) => Promise<void>;
  /** Deletes what one record switch recorded; only the desktop provides it. */
  clearRecords?: (id: RecordId) => Promise<ClearLocalRecordsResponse>;
}

/**
 * Settings > Security and control (docs/anet/control.rst). The master switch "Full control" sits
 * above one switch per protection. Turning it on asks for confirmation and lists the protections it
 * turns off; turning it off restores the individual switches, which it never changes.
 * Below the protections, "Records on this computer" holds the switches for what ANet One keeps on
 * this computer (RecordsSection); full control does not change them.
 */
export function SecurityControlSection({
  protections,
  onChange,
  readOnly,
  loading = false,
  records,
  onRecordsChange,
  clearRecords,
}: SecurityControlSectionProps) {
  const { intl } = useANetOneIntl();
  const settings = readProtectionSettings(protections);
  const [saving, setSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const turnedOff = protectionsTurnedOffByFullControl(settings);
  const disabled = readOnly || loading || saving;

  const commit = async (next: ProtectionSettings) => {
    setSaving(true);
    try {
      await onChange(next);
    } catch (error) {
      logger.warn("[settings] failed to save protections", error);
      toast(intl.formatMessage({ id: "settings.securityControl.saveFailed" }));
    } finally {
      setSaving(false);
    }
  };

  const handleFullControlChange = (checked: boolean) => {
    if (!checked) {
      void commit(withFullControl(settings, false));
      return;
    }
    if (turnedOff.length === 0) {
      void commit(withFullControl(settings, true));
      return;
    }
    setConfirmOpen(true);
  };

  return (
    <div className="space-y-6" data-testid="settings-security-control">
      {readOnly ? (
        <Alert role="status" data-testid="settings-security-control-read-only">
          <Lock aria-hidden="true" />
          <AlertDescription>
            {intl.formatMessage({ id: "settings.securityControl.readOnly" })}
          </AlertDescription>
        </Alert>
      ) : null}
      <SettingsGroupCard>
        <SettingsRow
          searchId="settings.securityControl.fullControl.title"
          label={intl.formatMessage({ id: "settings.securityControl.fullControl.title" })}
          description={intl.formatMessage({
            id: "settings.securityControl.fullControl.description",
          })}
          control={
            <Switch
              aria-label={intl.formatMessage({ id: "settings.securityControl.fullControl.title" })}
              data-testid="settings-security-control-full-control"
              checked={settings.fullControl}
              disabled={disabled}
              onCheckedChange={handleFullControlChange}
            />
          }
        />
      </SettingsGroupCard>
      {settings.fullControl ? (
        <Alert
          role="status"
          data-testid="settings-security-control-full-control-active"
          className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-top-2 motion-safe:duration-quick motion-safe:ease-smooth-out"
        >
          <ShieldOff aria-hidden="true" />
          <AlertDescription>
            {intl.formatMessage({ id: "settings.securityControl.fullControl.active" })}
          </AlertDescription>
        </Alert>
      ) : null}
      <section className="space-y-3" aria-labelledby="settings-security-control-protections">
        <h3 className="text-ui-base font-medium text-foreground">
          <TitleWithHint
            hint={
              <>
                <span className="block">
                  {intl.formatMessage({ id: "settings.securityControl.intro" })}
                </span>
                <span className="mt-1 block">
                  {intl.formatMessage({ id: "settings.securityControl.remoteNote" })}
                </span>
              </>
            }
          >
            <span id="settings-security-control-protections">
              {intl.formatMessage({ id: "settings.securityControl.protections" })}
            </span>
          </TitleWithHint>
        </h3>
        <SettingsGroupCard>
          {PROTECTION_CATALOG.map((entry) => {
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
                    data-testid={`settings-security-control-${entry.id}`}
                    checked={!settings.fullControl && settings[entry.id]}
                    disabled={disabled || settings.fullControl}
                    onCheckedChange={(checked) => {
                      void commit(withProtectionSwitch(settings, entry.id, checked));
                    }}
                  />
                }
              />
            );
          })}
        </SettingsGroupCard>
      </section>
      <RecordsSection
        records={records}
        onChange={onRecordsChange}
        clearRecords={clearRecords}
        readOnly={readOnly}
        loading={loading}
      />
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent data-testid="settings-security-control-confirm">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <ShieldOff className="size-4 shrink-0" aria-hidden="true" />
              {intl.formatMessage({ id: "settings.securityControl.fullControl.confirm.title" })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {intl.formatMessage({
                id: "settings.securityControl.fullControl.confirm.description",
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <ul className="max-h-64 space-y-1.5 overflow-auto rounded-lg border border-border bg-surface px-3 py-2 text-ui-base text-foreground">
            {turnedOff.map((entry) => (
              <li key={entry.id} className="flex items-start gap-2">
                <ShieldCheck
                  className="mt-1 size-3.5 shrink-0 text-foreground-subtle"
                  aria-hidden="true"
                />
                <span>{intl.formatMessage({ id: entry.titleId })}</span>
              </li>
            ))}
          </ul>
          <AlertDialogFooter>
            <AlertDialogCancel>
              {intl.formatMessage({ id: "settings.securityControl.fullControl.confirm.cancel" })}
            </AlertDialogCancel>
            <AlertDialogAction
              data-testid="settings-security-control-confirm-action"
              onClick={() => {
                setConfirmOpen(false);
                void commit(withFullControl(settings, true));
              }}
            >
              {intl.formatMessage({ id: "settings.securityControl.fullControl.confirm.action" })}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
