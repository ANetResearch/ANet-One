import { useState } from "react";
import { Check, QrCode, Radio, Unplug, X } from "lucide-react";
import type { ANetLocalDevices, ANetLocalPairOffer } from "@/anet-services/contract.js";
import { TitleWithHint } from "@/components/InfoHint.js";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.js";
import { Input } from "@/components/ui/input.js";
import { Label } from "@/components/ui/label.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import type { ANetLocalController } from "@/anet-services/app/useANetLocal.js";
import {
  ANET_LOCAL_DEVICE_NAME_MAX,
  ANET_LOCAL_OFFER_SECONDS,
  ANET_LOCAL_PAIRING_WINDOW_SECONDS,
  countdownText,
  nameError,
  offerStateOf,
  qrImageSourceOf,
  secondsLeft,
} from "@/anet-services/domain/devices.js";
import { ANetLocalStatus } from "@/anet-services/ui/ANetLocalStatus.js";
import { useOutcomeFeedback } from "@/anet-services/ui/feedback.js";

/** 卡片配对：配对窗口（倒计时）与逐个请求的配对码核对。 */
export function ANetLocalCardPairingCard({
  devices,
  controller,
  nowSeconds,
}: {
  devices: ANetLocalDevices;
  controller: ANetLocalController;
  nowSeconds: number;
}) {
  const { intl } = useANetOneIntl();
  const feedback = useOutcomeFeedback();
  const pairing = devices.pairing;
  if (!pairing) return null;
  const left = pairing.open ? secondsLeft(pairing.until, nowSeconds) : null;
  const open = pairing.open && (left === null || left > 0);
  const busy = controller.pending.has("devices");
  const run = async (change: Parameters<ANetLocalController["changeDevices"]>[0]) => {
    const reply = await controller.changeDevices(change);
    if (reply.kind === "done") feedback({ kind: "done", result: reply.result.result });
    else feedback(reply);
  };
  const sessions = pairing.sessions.filter((session) => !session.done && !session.rejected);
  return (
    <Card data-testid="anet-local-card-pairing" data-open={open}>
      <CardHeader>
        <CardTitle>
          <TitleWithHint hint={intl.formatMessage({ id: "anetServices.pairing.description" })}>
            {intl.formatMessage({ id: "anetServices.pairing.title" })}
          </TitleWithHint>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <ANetLocalStatus shape={open ? "solid" : "hollow"}>
            {open
              ? left !== null
                ? intl.formatMessage(
                    { id: "anetServices.pairing.openFor" },
                    { time: countdownText(left) },
                  )
                : intl.formatMessage({ id: "anetServices.pairing.open" })
              : intl.formatMessage({ id: "anetServices.pairing.closed" })}
          </ANetLocalStatus>
          {open ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busy}
              data-testid="anet-local-pairing-close"
              onClick={() => void run({ kind: "pairing-close" })}
            >
              <X className="size-3.5" aria-hidden="true" />
              {intl.formatMessage({ id: "anetServices.pairing.close" })}
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              disabled={busy}
              data-testid="anet-local-pairing-open"
              onClick={() =>
                void run({ kind: "pairing-open", seconds: ANET_LOCAL_PAIRING_WINDOW_SECONDS })
              }
            >
              <Radio className="size-3.5" aria-hidden="true" />
              {intl.formatMessage(
                { id: "anetServices.pairing.openAction" },
                { minutes: ANET_LOCAL_PAIRING_WINDOW_SECONDS / 60 },
              )}
            </Button>
          )}
        </div>
        {devices.localNetwork === "denied" ? (
          <p className="text-ui-sm text-foreground-subtle" data-testid="anet-local-lan-denied">
            {intl.formatMessage({ id: "anetServices.permission.local-network.action" })}
          </p>
        ) : null}
        {sessions.length > 0 ? (
          <ul className="flex flex-col divide-y divide-border">
            {sessions.map((session) => (
              <li
                key={session.id}
                className="flex flex-wrap items-center justify-between gap-3 py-2.5"
                data-testid={`anet-local-pairing-${session.id}`}
              >
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-ui-sm text-foreground-subtle">
                    {intl.formatMessage(
                      { id: "anetServices.pairing.request" },
                      { card: session.card },
                    )}
                  </span>
                  <span className="font-mono text-ui-lg tracking-widest text-foreground">
                    {session.code}
                  </span>
                </div>
                {session.confirmed ? (
                  <span className="text-ui-sm text-foreground-subtle">
                    {intl.formatMessage({ id: "anetServices.pairing.waitingForCard" })}
                  </span>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        void run({ kind: "pairing-answer", session: session.id, accept: true })
                      }
                    >
                      <Check className="size-3.5" aria-hidden="true" />
                      {intl.formatMessage({ id: "anetServices.pairing.confirm" })}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={busy}
                      onClick={() =>
                        void run({ kind: "pairing-answer", session: session.id, accept: false })
                      }
                    >
                      {intl.formatMessage({ id: "anetServices.pairing.reject" })}
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        ) : open ? (
          <p className="text-ui-sm text-foreground-subtle">
            {intl.formatMessage({ id: "anetServices.pairing.waiting" })}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}

/**
 * 手机配对：创建一次性配对码，二维码只作为图片显示（qrImageSourceOf 检查后的 data: 图片），附倒计时、
 * 撤回与已使用、已过期、已撤回的状态。
 */
export function ANetLocalPhonePairingCard({
  devices,
  controller,
  nowSeconds,
}: {
  devices: ANetLocalDevices;
  controller: ANetLocalController;
  nowSeconds: number;
}) {
  const { intl } = useANetOneIntl();
  const feedback = useOutcomeFeedback();
  const [name, setName] = useState("");
  // 刚创建的配对码：二维码只在创建的应答中出现，关闭或撤回后丢弃。
  const [offer, setOffer] = useState<ANetLocalPairOffer | null>(null);
  const busy = controller.pending.has("devices") || controller.pending.has(`device:${offer?.id}`);
  const listed = offer ? devices.offers.find((item) => item.id === offer.id) : undefined;
  const state = offer
    ? offerStateOf({ state: listed?.state ?? "open", expiresAt: offer.expiresAt }, nowSeconds)
    : null;
  const left = offer ? secondsLeft(offer.expiresAt, nowSeconds) : null;
  const image = offer && state === "open" ? qrImageSourceOf(offer.qrSvg) : null;
  const nameProblem = name.trim() === "" ? null : nameError(name, ANET_LOCAL_DEVICE_NAME_MAX);

  const create = async () => {
    if (nameProblem) return;
    const reply = await controller.changeDevices({
      kind: "offer-create",
      name: name.trim(),
      seconds: ANET_LOCAL_OFFER_SECONDS,
    });
    if (reply.kind !== "done") {
      feedback(reply);
      return;
    }
    if (feedback({ kind: "done", result: reply.result.result }) && reply.result.offer) {
      setOffer(reply.result.offer);
      setName("");
    }
  };
  const withdraw = async () => {
    if (!offer) return;
    const reply = await controller.changeDevices({ kind: "offer-withdraw", id: offer.id });
    if (reply.kind === "done") feedback({ kind: "done", result: reply.result.result });
    else feedback(reply);
    setOffer(null);
  };

  return (
    <Card data-testid="anet-local-phone-pairing" data-offer={state ?? "none"}>
      <CardHeader>
        <CardTitle>
          <TitleWithHint
            hint={intl.formatMessage(
              { id: "anetServices.offer.description" },
              { minutes: ANET_LOCAL_OFFER_SECONDS / 60 },
            )}
          >
            {intl.formatMessage({ id: "anetServices.offer.title" })}
          </TitleWithHint>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {offer ? (
          <div className="flex flex-wrap items-start gap-4">
            {image ? (
              <img
                src={image}
                alt={intl.formatMessage({ id: "anetServices.offer.qrAlt" })}
                className="size-48 rounded-md border border-border bg-white p-2"
                data-testid="anet-local-offer-qr"
                draggable={false}
              />
            ) : null}
            <div className="flex min-w-0 flex-col gap-2">
              <ANetLocalStatus
                shape={state === "open" ? "solid" : state === "used" ? "secondary" : "hollow"}
              >
                {state === "open" && left !== null
                  ? intl.formatMessage(
                      { id: "anetServices.offer.state.openFor" },
                      { time: countdownText(left) },
                    )
                  : intl.formatMessage({ id: `anetServices.offer.state.${state ?? "open"}` })}
              </ANetLocalStatus>
              {state === "open" ? (
                <p className="text-ui-sm text-foreground-subtle">
                  {intl.formatMessage({ id: "anetServices.offer.scanHint" })}
                </p>
              ) : null}
              {offer.name ? (
                <p className="text-ui-sm text-foreground-subtle">
                  {intl.formatMessage({ id: "anetServices.offer.for" }, { name: offer.name })}
                </p>
              ) : null}
              <div className="flex items-center gap-1.5">
                {state === "open" ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    data-testid="anet-local-offer-withdraw"
                    onClick={() => void withdraw()}
                  >
                    <Unplug className="size-3.5" aria-hidden="true" />
                    {intl.formatMessage({ id: "anetServices.offer.withdraw" })}
                  </Button>
                ) : null}
                <Button type="button" size="sm" variant="ghost" onClick={() => setOffer(null)}>
                  {intl.formatMessage({ id: "anetServices.offer.done" })}
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-end gap-2">
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <Label htmlFor="anet-local-offer-name" className="text-ui-sm text-foreground-subtle">
                {intl.formatMessage({ id: "anetServices.offer.name" })}
              </Label>
              <Input
                id="anet-local-offer-name"
                value={name}
                placeholder={intl.formatMessage({ id: "anetServices.offer.namePlaceholder" })}
                aria-invalid={nameProblem !== null}
                onChange={(event) => setName(event.target.value)}
              />
            </div>
            <Button
              type="button"
              disabled={busy || nameProblem !== null}
              data-testid="anet-local-offer-create"
              onClick={() => void create()}
            >
              <QrCode className="size-3.5" aria-hidden="true" />
              {intl.formatMessage({ id: "anetServices.offer.create" })}
            </Button>
          </div>
        )}
        {devices.offers.length > 0 ? (
          <ul className="flex flex-col gap-1 text-ui-sm text-foreground-subtle">
            {devices.offers.slice(0, 5).map((item) => (
              <li
                key={item.id}
                className="flex justify-between gap-3"
                data-offer-state={item.state}
              >
                <span className="truncate">
                  {item.name || intl.formatMessage({ id: "anetServices.offer.unnamed" })}
                </span>
                <span>
                  {intl.formatMessage({
                    id: `anetServices.offer.state.${offerStateOf(item, nowSeconds)}`,
                  })}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
      </CardContent>
    </Card>
  );
}
