import { CircleHelp, CreditCard, Smartphone, Trash2, type LucideIcon } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import type { ANetInboxRouting, IANetInboxService } from "@/anet-link/contract.js";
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
import { toast } from "@/components/ui/toast.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { anetDetailRefusalMessageId, deviceAccessOf } from "@/anet-link/domain/anetPage.js";
import type { ANetPageDeviceKind, ANetPageDeviceRow } from "@/anet-link/domain/devices.js";
import { ANetDetailPanel } from "@/anet-link/ui/ANetDetailPanel.js";
import {
  ANetCommandLine,
  ANetMutedLine,
  ANetPageSection,
  ANetRow,
  ANetRowList,
  useANetDate,
} from "@/anet-link/ui/ANetPageParts.js";

const KIND_ICON: Record<ANetPageDeviceKind, LucideIcon> = {
  phone: Smartphone,
  card: CreditCard,
  other: CircleHelp,
};

/** The line under a device's name (ia-spec 2.8.1). */
function kindLineId(kind: ANetPageDeviceKind): string {
  return kind === "phone"
    ? "anetPage.device.hi"
    : kind === "card"
      ? "anetPage.device.card"
      : "anetLink.devices.kind.other";
}

/**
 * Devices (ia-spec 2.8.1): the ANet Hi phones and ANet Cards of ANet Inbox and of the ANet local
 * core in one list keyed by device id; a device known to both shows once. A row opens the device
 * panel.
 */
export function ANetDevicesSection({
  rows,
  loading,
  unavailable,
  selected,
  onOpen,
}: {
  rows: readonly ANetPageDeviceRow[];
  loading: boolean;
  /** Nothing was read and ANet does not answer: a neutral line, never the empty-list sentence. */
  unavailable: boolean;
  selected: string | null;
  onOpen: (key: string) => void;
}) {
  const { intl } = useANetOneIntl();
  return (
    <ANetPageSection section="devices" title={intl.formatMessage({ id: "anetPage.devices" })}>
      {rows.length === 0 ? (
        <ANetMutedLine
          loading={loading}
          testId={unavailable ? "anet-devices-unavailable" : "anet-devices-empty"}
        >
          {intl.formatMessage({
            id: unavailable
              ? "anetPage.unavailable"
              : loading
                ? "anetPage.loading"
                : "anetPage.devicesEmpty",
          })}
        </ANetMutedLine>
      ) : (
        <ANetRowList testId="anet-devices">
          {rows.map((row) => (
            <ANetRow
              key={row.key}
              icon={KIND_ICON[row.kind]}
              title={row.name}
              line={intl.formatMessage({ id: kindLineId(row.kind) })}
              selected={selected === row.key}
              onOpen={() => onOpen(row.key)}
              testId="anet-device"
              data={{
                "data-kind": row.kind,
                "data-source": row.inbox && row.local ? "both" : row.inbox ? "inbox" : "local",
              }}
            />
          ))}
        </ANetRowList>
      )}
    </ANetPageSection>
  );
}

/** The routing of this computer's Inbox, read once while a device panel is open. */
function useRouting(service: IANetInboxService, kind: ANetPageDeviceKind): ANetInboxRouting | null {
  const [routing, setRouting] = useState<ANetInboxRouting | null>(null);
  useEffect(() => {
    if (kind === "other") return undefined;
    let cancelled = false;
    void service
      .getRouting()
      .then((reply) => {
        if (!cancelled && reply.state === "connected") setRouting(reply.routing);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [kind, service]);
  return routing;
}

/**
 * The device panel (ia-spec 2.8.2): the kind and pairing date, what it receives and may read (from
 * the routing access of its class), the controls of the ANet local core for a device it knows, the
 * Command line and Remove with one confirmation. On the phone the panel only reads.
 */
export function ANetDeviceDetail({
  row,
  service,
  remoteControl,
  localControls,
  onRemoved,
  onClose,
}: {
  row: ANetPageDeviceRow;
  service: IANetInboxService;
  remoteControl: boolean;
  /** The local core's controls (rename, card settings, revoke) for a device it knows. */
  localControls: ReactNode;
  onRemoved: () => void;
  onClose: () => void;
}) {
  const { intl, locale } = useANetOneIntl();
  const date = useANetDate();
  const routing = useRouting(service, row.kind);
  const access = deviceAccessOf(row.kind, routing);
  const [removing, setRemoving] = useState(false);
  const [busy, setBusy] = useState(false);
  const kindName =
    row.kind === "phone"
      ? intl.formatMessage({ id: "anetPair.hi" })
      : row.kind === "card"
        ? intl.formatMessage({ id: "anetPair.card" })
        : intl.formatMessage({ id: "anetLink.devices.kind.other" });
  const paired =
    row.pairedAt !== null
      ? intl.formatMessage({ id: "anetDetail.paired" }, { date: date(row.pairedAt) })
      : null;
  const list = (items: readonly string[]) =>
    new Intl.ListFormat(locale, { type: "conjunction", style: "long" }).format(
      items.map((item) => intl.formatMessage({ id: `anetDetail.item.${item}` })),
    );

  const remove = async () => {
    setBusy(true);
    try {
      const reply = await service.removeDevice(row.key);
      if (reply.state !== "connected") {
        toast(intl.formatMessage({ id: "anetDetail.failed" }));
        return;
      }
      if (reply.result.outcome === "refused") {
        toast(intl.formatMessage({ id: anetDetailRefusalMessageId(reply.result.reason) }));
        return;
      }
      toast(intl.formatMessage({ id: "anetDetail.removed" }, { name: row.name }));
      onRemoved();
    } catch {
      toast(intl.formatMessage({ id: "anetDetail.failed" }));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ANetDetailPanel
      title={row.name}
      subtitle={[kindName, paired].filter(Boolean).join(" · ")}
      onClose={onClose}
      testId="anet-device-detail"
    >
      {row.inbox ? (
        <div className="flex flex-col gap-1 text-ui-sm text-foreground">
          {access.receives.length > 0 ? (
            <p data-testid="anet-device-receives">
              {intl.formatMessage({ id: "anetDetail.receives" }, { list: list(access.receives) })}
            </p>
          ) : null}
          {access.canRead.length > 0 ? (
            <p data-testid="anet-device-can-read">
              {intl.formatMessage({ id: "anetDetail.canRead" }, { list: list(access.canRead) })}
            </p>
          ) : null}
        </div>
      ) : null}
      {localControls}
      {row.inbox && !remoteControl ? (
        <>
          <ANetCommandLine
            commands={[`anet-inbox devices remove ${row.key}`]}
            testId="anet-device-commands"
          />
          <div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => setRemoving(true)}
              data-testid="anet-device-remove"
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              {intl.formatMessage({ id: "anetDetail.remove" })}
            </Button>
          </div>
        </>
      ) : null}
      <AlertDialog open={removing} onOpenChange={setRemoving}>
        <AlertDialogContent data-testid="anet-device-remove-confirm">
          <AlertDialogHeader>
            <AlertDialogTitle>{intl.formatMessage({ id: "anetDetail.remove" })}</AlertDialogTitle>
            <AlertDialogDescription>
              {intl.formatMessage({ id: "anetDetail.removeDeviceConfirm" }, { name: row.name })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{intl.formatMessage({ id: "anetDetail.keep" })}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setRemoving(false);
                void remove();
              }}
              data-testid="anet-device-remove-confirm-action"
            >
              {intl.formatMessage({ id: "anetDetail.remove" })}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </ANetDetailPanel>
  );
}
