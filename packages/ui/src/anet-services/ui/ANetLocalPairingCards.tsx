import { Check, Radio, X } from "lucide-react";
import type { ANetLocalDevices } from "@/anet-services/contract.js";
import { TitleWithHint } from "@/components/InfoHint.js";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import type { ANetLocalController } from "@/anet-services/app/useANetLocal.js";
import {
  ANET_LOCAL_PAIRING_WINDOW_SECONDS,
  countdownText,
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
