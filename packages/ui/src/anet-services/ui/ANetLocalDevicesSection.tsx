import { useEffect, useState } from "react";
import { Pencil, Settings2, Trash2 } from "lucide-react";
import type {
  ANetLocalCardSettings,
  ANetLocalCardSettingsValues,
  ANetLocalSectionProps,
} from "@/anet-services/contract.js";
import { InfoHint } from "@/components/InfoHint.js";
import { Button } from "@/components/ui/button.js";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.js";
import { Input } from "@/components/ui/input.js";
import { Label } from "@/components/ui/label.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { Switch } from "@/components/ui/switch.js";
import { toast } from "@/components/ui/toast.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { useANetLocal, type ANetLocalController } from "@/anet-services/app/useANetLocal.js";
import { useNowSeconds } from "@/anet-services/app/useNowSeconds.js";
import {
  ANET_LOCAL_CARD_NAME_MAX,
  ANET_LOCAL_DEVICE_NAME_MAX,
  CARD_AUTO_LOCK_CHOICES,
  CARD_NETWORK_CHOICES,
  CARD_READOUT_CHOICES,
  CARD_SCREEN_OFF_CHOICES,
  CARD_VOLUME_MAX,
  CARD_VOLUME_MIN,
  cardSettingsChangeOf,
  deviceRowOf,
  durationChoiceOf,
  nameError,
  type ANetLocalDeviceRow,
} from "@/anet-services/domain/devices.js";
import type { ANetLocalConfirmation } from "@/anet-services/domain/services.js";
import { ANetLocalConfirmDialog } from "@/anet-services/ui/ANetLocalConfirmDialog.js";
import {
  ANetLocalLoading,
  ANetLocalSectionFrame,
} from "@/anet-services/ui/ANetLocalSectionFrame.js";
import { ANetLocalCardPairingCard } from "@/anet-services/ui/ANetLocalPairingCards.js";
import { ANetLocalStatus } from "@/anet-services/ui/ANetLocalStatus.js";
import { useOutcomeFeedback } from "@/anet-services/ui/feedback.js";

/** 配对窗口的倒计时每秒更新（只在配对页可见时）。 */
const NOW_TICK_MS = 1_000;

function RenameDialog({
  row,
  onClose,
  controller,
}: {
  row: ANetLocalDeviceRow | null;
  onClose: () => void;
  controller: ANetLocalController;
}) {
  const { intl } = useANetOneIntl();
  const feedback = useOutcomeFeedback();
  const [name, setName] = useState("");
  useEffect(() => setName(row?.name ?? ""), [row]);
  const error = nameError(name, ANET_LOCAL_DEVICE_NAME_MAX);
  const busy = row ? controller.pending.has(`device:${row.id}`) : false;
  const save = async () => {
    if (!row || error) return;
    const reply = await controller.changeDevices({ kind: "rename", id: row.id, name: name.trim() });
    if (
      reply.kind === "done"
        ? feedback({ kind: "done", result: reply.result.result })
        : feedback(reply)
    ) {
      onClose();
    }
  };
  return (
    <Dialog open={row !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent data-testid="anet-local-rename">
        <DialogHeader>
          <DialogTitle>
            {intl.formatMessage({ id: "anetServices.devices.renameTitle" })}
          </DialogTitle>
          <DialogDescription>
            {intl.formatMessage({ id: "anetServices.devices.renameDescription" })}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="anet-local-rename-input">
            {intl.formatMessage({ id: "anetServices.devices.name" })}
          </Label>
          <Input
            id="anet-local-rename-input"
            value={name}
            maxLength={ANET_LOCAL_DEVICE_NAME_MAX * 2}
            aria-invalid={error !== null && name !== ""}
            onChange={(event) => setName(event.target.value)}
          />
          {error === "tooLong" || error === "control" ? (
            <p className="text-ui-sm text-foreground-subtle">
              {intl.formatMessage(
                { id: "anetServices.devices.nameInvalid" },
                { max: ANET_LOCAL_DEVICE_NAME_MAX },
              )}
            </p>
          ) : null}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            {intl.formatMessage({ id: "anetServices.confirm.cancel" })}
          </Button>
          <Button type="button" disabled={busy || error !== null} onClick={() => void save()}>
            {intl.formatMessage({ id: "anetServices.devices.save" })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ChoiceSelect<T extends string | number>({
  id,
  label,
  value,
  choices,
  text,
  onChange,
}: {
  id: string;
  label: string;
  value: T;
  choices: readonly T[];
  text: (choice: T) => string;
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={id} className="text-ui-sm text-foreground-subtle">
        {label}
      </Label>
      <Select
        value={String(value)}
        onValueChange={(next) => {
          const found = choices.find((choice) => String(choice) === next);
          if (found !== undefined) onChange(found);
        }}
      >
        <SelectTrigger id={id} className="w-full" data-testid={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {/* 核心给出的值不在可选值中时仍显示它，不改写。 */}
          {(choices.includes(value) ? choices : [value, ...choices]).map((choice) => (
            <SelectItem key={String(choice)} value={String(choice)}>
              {text(choice)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function CardSettingsDialog({
  row,
  onClose,
  controller,
}: {
  row: ANetLocalDeviceRow | null;
  onClose: () => void;
  controller: ANetLocalController;
}) {
  const { intl } = useANetOneIntl();
  const feedback = useOutcomeFeedback();
  const [card, setCard] = useState<ANetLocalCardSettings | null>(null);
  const [missing, setMissing] = useState(false);
  const [name, setName] = useState("");
  const [draft, setDraft] = useState<ANetLocalCardSettingsValues | null>(null);
  const readCardSettings = controller.readCardSettings;

  useEffect(() => {
    setCard(null);
    setDraft(null);
    setMissing(false);
    if (!row) return undefined;
    let cancelled = false;
    void readCardSettings(row.id).then((reply) => {
      if (cancelled || reply.kind !== "done") return;
      if (reply.result === null) {
        setMissing(true);
        return;
      }
      setCard(reply.result);
      setName(reply.result.name);
      setDraft(reply.result.settings);
    });
    return () => {
      cancelled = true;
    };
  }, [readCardSettings, row]);

  const duration = (seconds: number) => {
    const choice = durationChoiceOf(seconds);
    return intl.formatMessage({ id: choice.id }, choice.values);
  };
  const nameProblem = name.trim() === "" ? null : nameError(name, ANET_LOCAL_CARD_NAME_MAX);
  const busy = row ? controller.pending.has(`card:${row.id}`) : false;
  const save = async () => {
    if (!row || !card || !draft || nameProblem) return;
    const settings = cardSettingsChangeOf(card.settings, draft);
    const nextName = name.trim() !== card.name ? name.trim() : undefined;
    if (Object.keys(settings).length === 0 && nextName === undefined) {
      onClose();
      return;
    }
    const reply = await controller.changeCardSettings({
      id: row.id,
      ...(nextName !== undefined ? { name: nextName } : {}),
      ...(Object.keys(settings).length > 0 ? { settings } : {}),
    });
    const applied =
      reply.kind === "done"
        ? feedback({ kind: "done", result: reply.result.result })
        : feedback(reply);
    if (applied) {
      toast(intl.formatMessage({ id: "anetServices.cardSettings.saved" }));
      onClose();
    }
  };
  const set = <K extends keyof ANetLocalCardSettingsValues>(
    key: K,
    value: ANetLocalCardSettingsValues[K],
  ) => setDraft((current) => (current ? { ...current, [key]: value } : current));

  return (
    <Dialog open={row !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent data-testid="anet-local-card-settings">
        <DialogHeader>
          <DialogTitle>
            {intl.formatMessage(
              { id: "anetServices.cardSettings.title" },
              { name: row?.name ?? "" },
            )}
          </DialogTitle>
          <DialogDescription>
            {intl.formatMessage({ id: "anetServices.cardSettings.description" })}
          </DialogDescription>
        </DialogHeader>
        {missing ? (
          <p className="text-ui-sm text-foreground-subtle">
            {intl.formatMessage({ id: "anetServices.cardSettings.missing" })}
          </p>
        ) : !card || !draft ? (
          <ANetLocalLoading />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1 sm:col-span-2">
              <Label htmlFor="anet-local-card-name" className="text-ui-sm text-foreground-subtle">
                {intl.formatMessage({ id: "anetServices.cardSettings.name" })}
              </Label>
              <Input
                id="anet-local-card-name"
                value={name}
                aria-invalid={nameProblem !== null}
                onChange={(event) => setName(event.target.value)}
              />
              {nameProblem ? (
                <p className="text-ui-sm text-foreground-subtle">
                  {intl.formatMessage(
                    { id: "anetServices.devices.nameInvalid" },
                    { max: ANET_LOCAL_CARD_NAME_MAX },
                  )}
                </p>
              ) : null}
            </div>
            <ChoiceSelect
              id="anet-local-card-readout"
              label={intl.formatMessage({ id: "anetServices.cardSettings.readout" })}
              value={draft.readout}
              choices={CARD_READOUT_CHOICES}
              text={(choice) =>
                intl.formatMessage({ id: `anetServices.cardSettings.readout.${choice}` })
              }
              onChange={(value) => set("readout", value)}
            />
            <ChoiceSelect
              id="anet-local-card-network"
              label={intl.formatMessage({ id: "anetServices.cardSettings.network" })}
              value={draft.network}
              choices={CARD_NETWORK_CHOICES}
              text={(choice) =>
                intl.formatMessage({ id: `anetServices.cardSettings.network.${choice}` })
              }
              onChange={(value) => set("network", value)}
            />
            <ChoiceSelect
              id="anet-local-card-screen-battery"
              label={intl.formatMessage({ id: "anetServices.cardSettings.screenOffBattery" })}
              value={draft.screenOffBattery}
              choices={CARD_SCREEN_OFF_CHOICES}
              text={duration}
              onChange={(value) => set("screenOffBattery", value)}
            />
            <ChoiceSelect
              id="anet-local-card-screen-power"
              label={intl.formatMessage({ id: "anetServices.cardSettings.screenOffPower" })}
              value={draft.screenOffPower}
              choices={CARD_SCREEN_OFF_CHOICES}
              text={duration}
              onChange={(value) => set("screenOffPower", value)}
            />
            <ChoiceSelect
              id="anet-local-card-auto-lock"
              label={intl.formatMessage({ id: "anetServices.cardSettings.autoLock" })}
              value={draft.autoLock}
              choices={CARD_AUTO_LOCK_CHOICES}
              text={duration}
              onChange={(value) => set("autoLock", value)}
            />
            <ChoiceSelect
              id="anet-local-card-volume"
              label={intl.formatMessage({ id: "anetServices.cardSettings.volume" })}
              value={draft.volume}
              choices={Array.from(
                { length: CARD_VOLUME_MAX - CARD_VOLUME_MIN + 1 },
                (_, index) => CARD_VOLUME_MIN + index,
              )}
              text={(choice) => String(choice)}
              onChange={(value) => set("volume", value)}
            />
            {card.pending ? (
              <p className="text-ui-sm text-foreground-subtle sm:col-span-2">
                {intl.formatMessage({ id: "anetServices.cardSettings.pending" })}
              </p>
            ) : null}
          </div>
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            {intl.formatMessage({ id: "anetServices.confirm.cancel" })}
          </Button>
          <Button
            type="button"
            disabled={busy || !card || nameProblem !== null}
            data-testid="anet-local-card-settings-save"
            onClick={() => void save()}
          >
            {intl.formatMessage({ id: "anetServices.devices.save" })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------------------------------------------------------------- ANet page extension (ia-spec 2.8)

/**
 * The controls of one local-core device in the ANet page's device panel: rename, card settings,
 * wake over the local network (cards) and revoke. The device's list row is the ANet page's own.
 */
export function ANetLocalDeviceControls({
  service,
  id,
  readOnly = false,
}: {
  service: ANetLocalSectionProps["service"];
  id: string;
  readOnly?: boolean;
}) {
  const { intl } = useANetOneIntl();
  const feedback = useOutcomeFeedback();
  const controller = useANetLocal(service, { section: "devices", active: true, readOnly });
  const devices = controller.state.devices;
  const device = devices?.devices.find((entry) => entry.id === id) ?? null;
  const [renaming, setRenaming] = useState<ANetLocalDeviceRow | null>(null);
  const [configuring, setConfiguring] = useState<ANetLocalDeviceRow | null>(null);
  const [confirmation, setConfirmation] = useState<ANetLocalConfirmation | null>(null);
  if (!device) return null;
  const row = deviceRowOf(device);
  const busy = controller.pending.has(`device:${row.id}`);
  return (
    <div className="flex flex-col gap-3" data-testid={`anet-local-device-${row.id}`}>
      <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-ui-sm text-foreground-subtle">
        <ANetLocalStatus shape={row.shape}>
          {intl.formatMessage({ id: row.stateId })}
        </ANetLocalStatus>
        {row.address ? <span className="font-mono text-ui-xs">{row.address}</span> : null}
        <span>
          {intl.formatMessage({ id: "anetServices.usage.calls24h" }, { count: row.calls24h })}
        </span>
        {row.pendingSync ? (
          <span>{intl.formatMessage({ id: "anetServices.devices.pendingSync" })}</span>
        ) : null}
      </span>
      {row.kind === "card" && devices && devices.wakeCards !== null ? (
        <div className="flex items-start justify-between gap-4">
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <Label htmlFor="anet-local-wake-cards" className="text-ui-base text-foreground">
              {intl.formatMessage({ id: "anetServices.devices.wakeCards" })}
            </Label>
            <InfoHint>
              {intl.formatMessage({ id: "anetServices.devices.wakeCards.description" })}
            </InfoHint>
          </span>
          <Switch
            id="anet-local-wake-cards"
            checked={devices.wakeCards}
            disabled={controller.readOnly || controller.pending.has("devices")}
            onCheckedChange={(enabled) =>
              void controller
                .changeDevices({ kind: "wake-cards", enabled })
                .then((reply) =>
                  reply.kind === "done"
                    ? feedback({ kind: "done", result: reply.result.result })
                    : feedback(reply),
                )
            }
          />
        </div>
      ) : null}
      {controller.readOnly ? null : (
        <div className="flex flex-wrap items-center gap-1">
          {row.hasSettings ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busy}
              data-testid={`anet-local-device-${row.id}-settings`}
              onClick={() => setConfiguring(row)}
            >
              <Settings2 className="size-3.5" aria-hidden="true" />
              {intl.formatMessage({ id: "anetServices.devices.settings" })}
            </Button>
          ) : null}
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy}
            data-testid={`anet-local-device-${row.id}-rename`}
            onClick={() => setRenaming(row)}
          >
            <Pencil className="size-3.5" aria-hidden="true" />
            {intl.formatMessage({ id: "anetServices.devices.rename" })}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={busy}
            data-testid={`anet-local-device-${row.id}-revoke`}
            onClick={() => setConfirmation({ kind: "revoke-device", id: row.id, name: row.name })}
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
            {intl.formatMessage({ id: "anetServices.devices.revoke" })}
          </Button>
        </div>
      )}
      <RenameDialog row={renaming} onClose={() => setRenaming(null)} controller={controller} />
      <CardSettingsDialog
        row={configuring}
        onClose={() => setConfiguring(null)}
        controller={controller}
      />
      <ANetLocalConfirmDialog
        confirmation={confirmation}
        onCancel={() => setConfirmation(null)}
        onConfirm={(confirmed) => {
          setConfirmation(null);
          if (confirmed.kind !== "revoke-device") return;
          void controller
            .changeDevices({ kind: "revoke", id: confirmed.id })
            .then((reply) =>
              reply.kind === "done"
                ? feedback({ kind: "done", result: reply.result.result })
                : feedback(reply),
            );
        }}
      />
    </div>
  );
}

/** The ANet Card tab of the ANet page's Pair a device: today's card pairing of the local core. */
export function ANetLocalCardPairing({
  service,
  active,
}: {
  service: ANetLocalSectionProps["service"];
  active: boolean;
}) {
  const controller = useANetLocal(service, { section: "devices", active });
  const nowSeconds = useNowSeconds(
    NOW_TICK_MS,
    active && controller.state.connection === "connected",
  );
  const devices = controller.state.devices;
  return (
    <ANetLocalSectionFrame testId="anet-local-card-pairing-tab" controller={controller}>
      {devices ? (
        <ANetLocalCardPairingCard
          devices={devices}
          controller={controller}
          nowSeconds={nowSeconds}
        />
      ) : null}
    </ANetLocalSectionFrame>
  );
}
