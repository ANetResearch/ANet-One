import { ArrowRight, FileCode2, TriangleAlert } from "lucide-react";
import { useEffect, useId, useState } from "react";
import type { DesktopPromptOverrides } from "@anet-one/shared";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog.js";
import { Button } from "@/components/ui/button.js";
import { Checkbox } from "@/components/ui/checkbox.js";
import { Label } from "@/components/ui/label.js";
import { Switch } from "@/components/ui/switch.js";
import { toast } from "@/components/ui/toast.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";
import { SettingsGroupCard, SettingsRow } from "@/settings/SettingsPageParts.js";
import { applyDeveloperModeOff } from "@/settings/developer/promptsPageModel.js";

/** The risk statements of the confirmation dialog, in the order they are shown. */
export const DEVELOPER_MODE_RISK_MESSAGE_IDS = [
  "settings.developer.enable.risk.safeguards",
  "settings.developer.enable.risk.files",
  "settings.developer.enable.risk.providers",
  "settings.developer.enable.risk.audience",
] as const;

export interface DeveloperModeSectionProps {
  /** The stored `developerMode` value. */
  enabled: boolean;
  /** True until the stored settings have been read. */
  loading?: boolean;
  /** Saves the switch; refused by the Host for a phone attachment. */
  onChange: (next: boolean) => Promise<void>;
  /** The desktop's prompt override operations, used to count and restore overrides. */
  promptOverrides: DesktopPromptOverrides;
  onOpenPrompts: () => void;
}

/**
 * Developer mode (docs/anet/developer-mode.rst), shown on Settings > Security and control in the
 * desktop application only. Turning it on needs an explicit confirmation of the stated risks;
 * turning it off hides Settings > Developer > Prompts and offers to restore every default.
 */
export function DeveloperModeSection({
  enabled,
  loading = false,
  onChange,
  promptOverrides,
  onOpenPrompts,
}: DeveloperModeSectionProps) {
  const { intl } = useANetOneIntl();
  const [saving, setSaving] = useState(false);
  const [enableOpen, setEnableOpen] = useState(false);
  const [understood, setUnderstood] = useState(false);
  const [disableOpen, setDisableOpen] = useState(false);
  const [restoreAll, setRestoreAll] = useState(false);
  const [overrideCount, setOverrideCount] = useState<number | null>(null);
  const understoodId = useId();
  const restoreAllId = useId();
  const title = intl.formatMessage({ id: "settings.developer.mode.title" });

  useEffect(() => {
    if (!disableOpen) return;
    let cancelled = false;
    setOverrideCount(null);
    void promptOverrides
      .list()
      .then((catalog) => {
        if (!cancelled) {
          setOverrideCount(catalog.entries.filter((entry) => entry.override).length);
        }
      })
      .catch((error: unknown) => {
        logger.warn("[settings] failed to count prompt overrides", error);
      });
    return () => {
      cancelled = true;
    };
  }, [disableOpen, promptOverrides]);

  const commit = async (next: boolean): Promise<boolean> => {
    setSaving(true);
    try {
      await onChange(next);
      return true;
    } catch (error) {
      logger.warn("[settings] failed to save developer mode", error);
      toast(intl.formatMessage({ id: "settings.developer.mode.saveFailed" }));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const turnOff = async () => {
    setDisableOpen(false);
    setSaving(true);
    const result = await applyDeveloperModeOff({
      saveSwitch: onChange,
      restoreAll: () => promptOverrides.restoreAll(),
      restoreDefaults: restoreAll,
    });
    setSaving(false);
    if (!result.switched) {
      toast(intl.formatMessage({ id: "settings.developer.mode.saveFailed" }));
    } else if (!result.restored) {
      logger.warn("[settings] failed to restore prompt defaults");
      toast(intl.formatMessage({ id: "settings.developer.disable.restoreFailed" }));
    }
  };

  return (
    <section className="space-y-3" aria-labelledby="settings-developer-mode-heading">
      <h3 id="settings-developer-mode-heading" className="text-ui-base font-medium text-foreground">
        {intl.formatMessage({ id: "settings.developer.mode.heading" })}
      </h3>
      <SettingsGroupCard>
        <SettingsRow
          searchId="settings.developer.mode.title"
          label={title}
          description={
            <>
              <span className="block">
                {intl.formatMessage({ id: "settings.developer.mode.description" })}
              </span>
              <span className="mt-1 block">
                {intl.formatMessage({ id: "settings.developer.mode.off" })}
              </span>
            </>
          }
          control={
            <Switch
              aria-label={title}
              data-testid="settings-developer-mode"
              checked={enabled}
              disabled={loading || saving}
              onCheckedChange={(checked) => {
                if (checked) {
                  setUnderstood(false);
                  setEnableOpen(true);
                } else {
                  setRestoreAll(false);
                  setDisableOpen(true);
                }
              }}
            />
          }
        />
        {enabled ? (
          <div className="flex justify-end px-4 pb-3 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-quick motion-safe:ease-smooth-out">
            <Button
              variant="outline"
              size="sm"
              data-testid="settings-developer-open-prompts"
              onClick={onOpenPrompts}
            >
              <FileCode2 aria-hidden="true" />
              {intl.formatMessage({ id: "settings.developer.mode.openPrompts" })}
              <ArrowRight aria-hidden="true" />
            </Button>
          </div>
        ) : null}
      </SettingsGroupCard>

      <AlertDialog open={enableOpen} onOpenChange={setEnableOpen}>
        <AlertDialogContent data-testid="settings-developer-enable-confirm">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
              {intl.formatMessage({ id: "settings.developer.enable.title" })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {intl.formatMessage({ id: "settings.developer.enable.intro" })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <ul className="space-y-2 rounded-lg border border-border bg-surface px-3 py-2.5 text-ui-base leading-6 text-foreground">
            {DEVELOPER_MODE_RISK_MESSAGE_IDS.map((id) => (
              <li key={id} className="flex items-start gap-2">
                <span
                  className="mt-2.5 size-1 shrink-0 rounded-full bg-foreground-subtle"
                  aria-hidden="true"
                />
                <span>{intl.formatMessage({ id })}</span>
              </li>
            ))}
          </ul>
          <div className="flex items-start gap-2">
            <Checkbox
              id={understoodId}
              data-testid="settings-developer-enable-understood"
              checked={understood}
              onCheckedChange={(checked) => setUnderstood(checked === true)}
            />
            <Label htmlFor={understoodId} className="text-ui-base leading-5 text-foreground">
              {intl.formatMessage({ id: "settings.developer.enable.confirm" })}
            </Label>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>
              {intl.formatMessage({ id: "settings.developer.enable.cancel" })}
            </AlertDialogCancel>
            <Button
              data-testid="settings-developer-enable-action"
              disabled={!understood || saving}
              onClick={() => {
                setEnableOpen(false);
                void commit(true);
              }}
            >
              {intl.formatMessage({ id: "settings.developer.enable.action" })}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={disableOpen} onOpenChange={setDisableOpen}>
        <AlertDialogContent data-testid="settings-developer-disable-confirm">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {intl.formatMessage({ id: "settings.developer.disable.title" })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {intl.formatMessage({ id: "settings.developer.disable.description" })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {overrideCount !== null ? (
            <p className="text-ui-base text-foreground" role="status">
              {intl.formatMessage(
                { id: "settings.developer.disable.count" },
                { count: overrideCount },
              )}
            </p>
          ) : null}
          <div className="flex items-start gap-2">
            <Checkbox
              id={restoreAllId}
              data-testid="settings-developer-disable-restore-all"
              checked={restoreAll}
              onCheckedChange={(checked) => setRestoreAll(checked === true)}
            />
            <div className="grid gap-1">
              <Label htmlFor={restoreAllId} className="text-ui-base leading-5 text-foreground">
                {intl.formatMessage({ id: "settings.developer.disable.restoreAll" })}
              </Label>
              <p className="text-ui-sm text-foreground-subtle">
                {intl.formatMessage({ id: "settings.developer.disable.restoreAllHint" })}
              </p>
            </div>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>
              {intl.formatMessage({ id: "settings.developer.disable.cancel" })}
            </AlertDialogCancel>
            <Button
              data-testid="settings-developer-disable-action"
              disabled={saving}
              onClick={() => {
                void turnOff();
              }}
            >
              {intl.formatMessage({ id: "settings.developer.disable.action" })}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
