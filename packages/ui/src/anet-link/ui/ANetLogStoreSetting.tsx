import { useCallback, useEffect, useState } from "react";
import type { ANetInboxLogStoreStatus, IANetInboxService } from "@/anet-link/contract.js";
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
import { Button } from "@/components/ui/button.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { toast } from "@/components/ui/toast.js";
import { useSettings } from "@/hooks/useSettingService.js";
import { useBaseWorkspaceServices } from "@/hooks/useWorkspaceServices.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";
import { SettingsRow } from "@/settings/SettingsPageParts.js";
import {
  logStoreLimitChoicesOf,
  logStoreLimitOf,
  logStoreSizeText,
  megabytesToBytes,
} from "@/anet-link/domain/logStore.js";

/**
 * The setting "Conversation log storage" (specs/anet-inbox-link.md, "Conversation log store"): the
 * size limit of the local rolling store of conversation logs (0 turns the store and its background
 * synchronisation off; 100 MB by default), its current usage, and "Clear stored logs". The (i)
 * hint states what is stored, where, that it never leaves this computer, and that the transcript
 * switch of ANet Inbox still applies. Writes the local Host's settings (base attachment). On a
 * phone the row only shows the state: the limit and Clear are refused there (the Host refuses the
 * setting as well), since both delete stored logs.
 */
export function ANetLogStoreSetting({ service }: { service: IANetInboxService }) {
  const { intl, locale } = useANetOneIntl();
  const services = useBaseWorkspaceServices();
  const { settings, loading, update } = useSettings({ services });
  const [status, setStatus] = useState<ANetInboxLogStoreStatus | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [clearing, setClearing] = useState(false);
  const limitMb = logStoreLimitOf(settings?.anetInboxLogStoreLimitMb);
  const readOnly = status?.readOnly === true;

  const readStatus = useCallback(async () => {
    try {
      setStatus(await service.getLogStoreStatus());
    } catch (error) {
      logger.debug("[ANet] conversation log store status not read", { error: String(error) });
      setStatus(null);
    }
  }, [service]);

  // Usage is read when the row appears and again after the limit changes (the Host applies it).
  useEffect(() => {
    void readStatus();
  }, [limitMb, readStatus]);

  const save = async (value: string) => {
    const next = Number(value);
    if (!Number.isInteger(next) || next === limitMb) return;
    setSaving(true);
    try {
      await update({ anetInboxLogStoreLimitMb: next });
    } catch (error) {
      logger.warn("[ANet] 保存会话记录存储上限失败", { error: String(error) });
      toast(intl.formatMessage({ id: "anetLink.permissionBridge.saveError" }));
    } finally {
      setSaving(false);
    }
  };

  const clear = async () => {
    setClearing(true);
    try {
      const result = await service.clearLogStore();
      setStatus(result.status);
      toast(
        intl.formatMessage({
          id:
            result.outcome === "cleared"
              ? "anetLink.logStore.cleared"
              : "anetLink.logStore.clearRefused",
        }),
      );
    } catch (error) {
      logger.warn("[ANet] 清除会话记录存储失败", { error: String(error) });
      toast(intl.formatMessage({ id: "anetLink.logStore.clearFailed" }));
    } finally {
      setClearing(false);
      setConfirming(false);
    }
  };

  const label = intl.formatMessage({ id: "anetLink.logStore.title" });
  const hint = [
    intl.formatMessage({ id: "anetLink.logStore.hint" }),
    readOnly ? intl.formatMessage({ id: "anetLink.logStore.readOnly" }) : null,
    status?.path
      ? intl.formatMessage({ id: "anetLink.logStore.file" }, { path: status.path })
      : null,
  ]
    .filter(Boolean)
    .join(" ");
  const usage = (() => {
    if (limitMb === 0) return intl.formatMessage({ id: "anetLink.logStore.off" });
    if (!status) return null;
    if (status.failure === "unavailable") {
      return intl.formatMessage({ id: "anetLink.logStore.unavailable" });
    }
    if (status.failure === "failed") return intl.formatMessage({ id: "anetLink.logStore.failed" });
    return intl.formatMessage(
      { id: "anetLink.logStore.usage" },
      {
        used: logStoreSizeText(status.usedBytes, locale),
        limit: logStoreSizeText(megabytesToBytes(limitMb), locale),
        sessions: status.sessions,
      },
    );
  })();
  const choiceText = (mb: number) =>
    mb === 0
      ? intl.formatMessage({ id: "anetLink.logStore.limitOff" })
      : logStoreSizeText(megabytesToBytes(mb), locale);

  return (
    <>
      <SettingsRow
        label={label}
        description={hint}
        control={
          <Select value={String(limitMb)} onValueChange={(value) => void save(value)}>
            <SelectTrigger
              className="w-full"
              aria-label={intl.formatMessage({ id: "anetLink.logStore.limit" })}
              disabled={loading || saving || readOnly}
              data-testid="settings-anet-log-store-limit"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {logStoreLimitChoicesOf(limitMb).map((mb) => (
                <SelectItem key={mb} value={String(mb)}>
                  {choiceText(mb)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
        detail={
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-ui-sm text-foreground-subtle">
            {usage ? (
              <span className="min-w-0" data-testid="settings-anet-log-store-usage">
                {usage}
              </span>
            ) : null}
            {status && status.usedBytes > 0 && !readOnly ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={clearing}
                onClick={() => setConfirming(true)}
                data-testid="settings-anet-log-store-clear"
              >
                {intl.formatMessage({ id: "anetLink.logStore.clear" })}
              </Button>
            ) : null}
          </div>
        }
      />
      <AlertDialog open={confirming} onOpenChange={(open) => !open && setConfirming(false)}>
        <AlertDialogContent data-testid="settings-anet-log-store-confirm">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {intl.formatMessage({ id: "anetLink.logStore.clearTitle" })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {intl.formatMessage({ id: "anetLink.logStore.clearDescription" })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={clearing}>
              {intl.formatMessage({ id: "anetLink.logStore.cancel" })}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={clearing}
              onClick={(event) => {
                event.preventDefault();
                void clear();
              }}
            >
              {intl.formatMessage({ id: "anetLink.logStore.clearConfirm" })}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
