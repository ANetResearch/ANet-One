import QRCode from "qrcode";
import { Check, Copy, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { ANetInboxPairing, IANetInboxService } from "@/anet-link/contract.js";
import { Button } from "@/components/ui/button.js";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.js";
import { Spinner } from "@/components/ui/spinner.js";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";
import { useNowSeconds } from "@/anet-link/app/useNowSeconds.js";
import {
  ANET_PAIRING_MINUTES,
  anetDetailRefusalMessageId,
  pairingMinutesLeft,
} from "@/anet-link/domain/anetPage.js";
import { newlyPairedPhoneOf } from "@/anet-link/domain/devices.js";
import { ANetCommandLine } from "@/anet-link/ui/ANetPageParts.js";

/** While a code is shown, the device list is read every 2 seconds to see the phone arrive. */
const PAIRED_POLL_MS = 2_000;
const COPIED_FEEDBACK_MS = 1_500;

type PairingState =
  | { readonly kind: "creating" }
  | { readonly kind: "open"; readonly pairing: ANetInboxPairing; readonly qr: string | null }
  | { readonly kind: "failed"; readonly reason: string }
  | { readonly kind: "paired"; readonly name: string };

/**
 * The ANet Hi tab of Pair a device (ia-spec 2.8.3): a code from ANet Inbox (`POST /v1/pair`) as
 * a QR code with the instruction, its expiry, Copy pairing text and the Command line. When the
 * code expires it is replaced by Show a new code; when the phone has paired (the device list
 * grows), the tab shows "{name} is paired.". The pairing code is never logged.
 */
function HiPairing({
  service,
  active,
  offline,
}: {
  service: IANetInboxService;
  active: boolean;
  offline: boolean;
}) {
  const { intl } = useANetOneIntl();
  const nowSeconds = useNowSeconds(1_000, active);
  const [state, setState] = useState<PairingState>({ kind: "creating" });
  const [copied, setCopied] = useState(false);
  const before = useRef<ReadonlySet<string> | null>(null);
  const attempt = useRef(0);
  // The messages are read through a ref: a new intl (a locale change from another window) must not
  // open a new pairing window and replace the code being scanned.
  const intlRef = useRef(intl);
  intlRef.current = intl;

  const create = useCallback(async () => {
    const intl = intlRef.current;
    const current = ++attempt.current;
    setState({ kind: "creating" });
    // The devices before this code; when the list cannot be read now, the first list read while
    // the code is shown stands in for it.
    before.current = null;
    try {
      const devices = await service.listDevices().catch(() => null);
      if (devices?.state === "connected") {
        before.current = new Set(devices.devices.map((device) => device.aid));
      }
      const reply = await service.openPairing(ANET_PAIRING_MINUTES);
      if (current !== attempt.current) return;
      if (reply.state !== "connected") {
        setState({ kind: "failed", reason: intl.formatMessage({ id: "anetPair.offline" }) });
        return;
      }
      if (reply.result.outcome === "refused") {
        // The Inbox's code and English detail stay out of the copy (ia-spec 1.2).
        setState({
          kind: "failed",
          reason: intl.formatMessage({ id: anetDetailRefusalMessageId(reply.result.reason) }),
        });
        return;
      }
      const pairing = reply.result.pairing;
      let qr: string | null = null;
      try {
        qr = await QRCode.toDataURL(pairing.text, { margin: 1, width: 240 });
      } catch (error) {
        logger.warn("[ANet] the pairing QR code could not be drawn", {
          error: error instanceof Error ? error.message : String(error),
        });
      }
      if (current === attempt.current) setState({ kind: "open", pairing, qr });
    } catch (error) {
      if (current !== attempt.current) return;
      logger.warn("[ANet] opening a pairing window failed", {
        error: error instanceof Error ? error.name : "unknown",
      });
      setState({ kind: "failed", reason: intl.formatMessage({ id: "anetPair.offline" }) });
    }
  }, [service]);

  useEffect(() => {
    if (!active) return;
    void create();
    return () => {
      attempt.current += 1;
    };
  }, [active, create]);

  const open = state.kind === "open" ? state : null;
  const minutesLeft = open ? pairingMinutesLeft(open.pairing.expires, nowSeconds) : 0;
  const expired = open !== null && minutesLeft === 0;

  // The phone has paired when a phone the list did not hold appears.
  useEffect(() => {
    if (!active || !open || expired) return;
    let disposed = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const poll = () => {
      void service
        .listDevices()
        .then((reply) => {
          if (disposed || reply.state !== "connected") return;
          if (before.current === null) {
            before.current = new Set(reply.devices.map((device) => device.aid));
            return;
          }
          const phone = newlyPairedPhoneOf(before.current, reply.devices);
          if (phone) setState({ kind: "paired", name: phone.name || phone.aid });
        })
        .catch(() => undefined)
        .finally(() => {
          if (!disposed) timer = setTimeout(poll, PAIRED_POLL_MS);
        });
    };
    timer = setTimeout(poll, PAIRED_POLL_MS);
    return () => {
      disposed = true;
      clearTimeout(timer);
    };
  }, [active, expired, open, service]);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), COPIED_FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  if (state.kind === "paired") {
    return (
      <p
        className="py-6 text-center text-ui-base text-foreground"
        role="status"
        data-testid="anet-pair-paired"
      >
        {intl.formatMessage({ id: "anetPair.paired" }, { name: state.name })}
      </p>
    );
  }
  if (state.kind === "creating") {
    return (
      <p
        className="flex items-center gap-2 py-6 text-ui-sm text-foreground-subtle"
        data-testid="anet-pair-creating"
      >
        <Spinner className="size-3.5" />
        {intl.formatMessage({ id: "anetPair.creating" })}
      </p>
    );
  }
  if (state.kind === "failed") {
    return (
      <div className="flex flex-col gap-3 py-2" data-testid="anet-pair-failed">
        <p className="text-ui-sm break-words text-foreground" role="alert">
          {intl.formatMessage({ id: "anetPair.failed" }, { reason: state.reason })}
        </p>
        <Button type="button" variant="outline" className="w-fit" onClick={() => void create()}>
          <RefreshCw className="size-3.5" aria-hidden="true" />
          {intl.formatMessage({ id: "anetPair.newCode" })}
        </Button>
      </div>
    );
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(state.pairing.text);
      setCopied(true);
    } catch (error) {
      logger.warn("[ANet] copying the pairing text failed", { error: String(error) });
    }
  };

  return (
    <div className="flex flex-col gap-4" data-testid="anet-pair-hi" data-expired={expired}>
      {offline ? (
        <p
          className="text-ui-sm text-foreground-subtle"
          role="status"
          data-testid="anet-pair-offline"
        >
          {intl.formatMessage({ id: "anetPair.offlineNotice" })}
        </p>
      ) : null}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="flex size-[200px] shrink-0 items-center justify-center rounded-lg border border-border bg-white p-2">
          {expired ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => void create()}
              data-testid="anet-pair-new-code"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              {intl.formatMessage({ id: "anetPair.newCode" })}
            </Button>
          ) : state.qr ? (
            <img
              src={state.qr}
              alt={intl.formatMessage({ id: "anetPair.qrAlt" })}
              className="size-full"
              data-testid="anet-pair-qr"
            />
          ) : null}
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <p className="text-ui-base text-foreground">
            {intl.formatMessage({ id: "anetPair.instruction" })}
          </p>
          <p className="text-ui-sm text-foreground-subtle" data-testid="anet-pair-expiry">
            {expired
              ? intl.formatMessage({ id: "anetPair.expired" })
              : intl.formatMessage({ id: "anetPair.expires" }, { minutes: minutesLeft })}
          </p>
          {expired ? null : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-fit"
              onClick={() => void copy()}
              data-testid="anet-pair-copy"
            >
              {copied ? (
                <Check className="size-3.5" aria-hidden="true" />
              ) : (
                <Copy className="size-3.5" aria-hidden="true" />
              )}
              {intl.formatMessage({ id: copied ? "anetPair.copied" : "anetPair.copyText" })}
            </Button>
          )}
        </div>
      </div>
      <ANetCommandLine
        commands={[`anet-inbox pair --minutes ${ANET_PAIRING_MINUTES}`]}
        testId="anet-pair-commands"
      />
    </div>
  );
}

/**
 * Pair a device (ia-spec 2.8.3): ANet Hi through ANet Inbox, ANet Card through today's pairing of
 * the ANet local core (the tab exists only where the local core pairs cards).
 */
export function ANetPairDialog({
  open,
  onOpenChange,
  service,
  offline = false,
  renderCardPairing,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  service: IANetInboxService;
  /** ANet does not answer just now; the dialog stays open and says so. */
  offline?: boolean;
  renderCardPairing: ((active: boolean) => ReactNode) | null;
}) {
  const { intl } = useANetOneIntl();
  const [tab, setTab] = useState<"hi" | "card">("hi");
  useEffect(() => {
    if (open) setTab("hi");
  }, [open]);
  const hi = <HiPairing service={service} active={open && tab === "hi"} offline={offline} />;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px]" data-testid="anet-pair-dialog">
        <DialogHeader>
          <DialogTitle>{intl.formatMessage({ id: "anetPair.title" })}</DialogTitle>
        </DialogHeader>
        {renderCardPairing ? (
          <Tabs value={tab} onValueChange={(value) => setTab(value === "card" ? "card" : "hi")}>
            <TabsList data-testid="anet-pair-tabs">
              <TabsTrigger value="hi" data-testid="anet-pair-tab-hi">
                {intl.formatMessage({ id: "anetPair.hi" })}
              </TabsTrigger>
              <TabsTrigger value="card" data-testid="anet-pair-tab-card">
                {intl.formatMessage({ id: "anetPair.card" })}
              </TabsTrigger>
            </TabsList>
            <TabsContent value="hi">{hi}</TabsContent>
            <TabsContent value="card">{renderCardPairing(open && tab === "card")}</TabsContent>
          </Tabs>
        ) : (
          hi
        )}
        <DialogFooter>
          <Button type="button" onClick={() => onOpenChange(false)} data-testid="anet-pair-done">
            {intl.formatMessage({ id: "anetPair.done" })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
