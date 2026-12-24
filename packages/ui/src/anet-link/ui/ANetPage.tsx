import { Link2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type {
  ANetInboxDevice,
  ANetInboxGrant,
  ANetInboxIdentity,
  ANetLocalDeviceSummary,
  ANetPageProps,
} from "@/anet-link/contract.js";
import { Button } from "@/components/ui/button.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import {
  clearANetPageScrollRequest,
  clearANetPairRequest,
  useANetPageScrollRequest,
  useANetPairRequest,
} from "@/anet-link/app/anetPageNavigation.js";
import { useANetCollaborators } from "@/anet-link/app/useANetCollaborators.js";
import { useANetComputerAccept } from "@/anet-link/app/useANetComputerAccept.js";
import { useANetComputers } from "@/anet-link/app/useANetComputers.js";
import { useANetInbox } from "@/anet-link/app/useANetInbox.js";
import { useDocumentVisible } from "@/anet-link/app/useDocumentVisible.js";
import {
  anetSetupStateOf,
  mergeComputers,
  thisComputerSummaryOf,
} from "@/anet-link/domain/anetPage.js";
import { mergeDevices } from "@/anet-link/domain/devices.js";
import { anetPageSectionElementId } from "@/anet-link/domain/sections.js";
import {
  ANetCollaboratorDetail,
  ANetCollaboratorsSection,
} from "@/anet-link/ui/ANetCollaboratorsSection.js";
import { ANetAddComputerDialog } from "@/anet-link/ui/ANetAddComputerDialog.js";
import { ANetComputerDetail, ANetComputersSection } from "@/anet-link/ui/ANetComputersSection.js";
import {
  ANetThisComputerDetail,
  ANetThisComputerRow,
} from "@/anet-link/ui/ANetConnectionSection.js";
import { ANetDetailPanel } from "@/anet-link/ui/ANetDetailPanel.js";
import { ANetDeviceDetail, ANetDevicesSection } from "@/anet-link/ui/ANetDevicesSection.js";
import { ANetSetupNotice, ANetStaleNotice } from "@/anet-link/ui/ANetOfflineNotice.js";
import { ANetMutedLine, ANetPageSection } from "@/anet-link/ui/ANetPageParts.js";
import { ANetPairDialog } from "@/anet-link/ui/ANetPairDialog.js";

/** What the detail panel shows. */
type Selection =
  | { readonly kind: "this" }
  | { readonly kind: "computer"; readonly aid: string }
  | { readonly kind: "device"; readonly key: string }
  | { readonly kind: "collaborator"; readonly id: string };

/** The last answer of the Inbox, kept while it does not answer so the page can show it as stale. */
function useLastKnown<T>(value: T | null, keep: boolean): T | null {
  const [last, setLast] = useState<T | null>(value);
  useEffect(() => {
    if (value !== null) setLast(value);
    else if (!keep) setLast(null);
  }, [keep, value]);
  return value ?? (keep ? last : null);
}

/**
 * The ANet page (ia-spec 2.8): no tabs; This computer, Computers, Devices and Collaborators in one
 * column at most 880 px wide, Pair a device in the header, and the detail panel at the right. The
 * page shows the connection only when its content may be stale. Without ANet Inbox it shows the
 * setup states of 2.8.4. Requests are in Needs you; the settings of ANet are in Settings > ANet.
 */
export function ANetPage({ service, active, remoteControl = false, sections }: ANetPageProps) {
  const { intl } = useANetOneIntl();
  const documentVisible = useDocumentVisible();
  const visible = active && documentVisible;
  const extensions = sections ?? {};
  const controller = useANetInbox(service, active, { panel: false });
  const { state } = controller;
  const setup = anetSetupStateOf(state.connection);
  const stale = setup === "not-responding";
  const reading = visible && (setup === "ready" || stale);

  const identity = useLastKnown<ANetInboxIdentity>(state.identity, stale);
  const inboxDevices = useLastKnown<readonly ANetInboxDevice[]>(state.devices, stale);
  const computers = useANetComputers(service, reading);
  const collaborators = useANetCollaborators(service, reading);
  const accept = useANetComputerAccept(service, reading);
  const [localDevices, setLocalDevices] = useState<readonly ANetLocalDeviceSummary[] | null>(null);
  const LocalReader = extensions.localDevices?.Reader ?? null;

  // While the Inbox does not answer (or one of its reads fails), the last answer stays on the
  // page under the stale notice; what was never read says that it is not available (2.8.4).
  const upstreams = useLastKnown(
    computers.load.kind === "ready" ? computers.load.computers : null,
    stale || computers.load.kind === "offline",
  );
  const grants = useLastKnown<readonly ANetInboxGrant[]>(
    collaborators.load.kind === "ready" ? collaborators.load.grants : null,
    stale || collaborators.load.kind === "offline",
  );
  const selfAid = identity?.aid ?? null;
  const computerRows = useMemo(
    () => mergeComputers(upstreams ?? [], inboxDevices, accept.computers, selfAid),
    [accept.computers, inboxDevices, selfAid, upstreams],
  );
  const deviceRows = useMemo(
    () => mergeDevices(inboxDevices, localDevices),
    [inboxDevices, localDevices],
  );
  const summary = thisComputerSummaryOf(deviceRows.length, grants);
  const computersKnown = upstreams !== null || computers.load.kind === "unsupported";
  const computersLoading = !computersKnown && !stale && computers.load.kind === "loading";

  const [selection, setSelection] = useState<Selection | null>(null);
  const [pairing, setPairing] = useState(false);
  const [adding, setAdding] = useState(false);
  const close = () => setSelection(null);

  // A request for a section scrolls the page to it (requestANetPageOpen, ia-spec 2.8.5).
  const scrollRequest = useANetPageScrollRequest();
  useEffect(() => {
    if (!active || !scrollRequest || scrollRequest.serial <= 0 || setup !== "ready") return;
    const element = document.getElementById(anetPageSectionElementId(scrollRequest.section));
    if (!element) return;
    clearANetPageScrollRequest(scrollRequest.serial);
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    element.scrollIntoView?.({ block: "start", behavior: reduced ? "auto" : "smooth" });
  }, [active, scrollRequest, setup]);

  // `anet-one://anet/pair` opens Pair a device (ia-spec 2.12.2) once the page knows ANet answers;
  // without ANet, while it does not answer and on the phone the request only opens the page.
  const pairRequest = useANetPairRequest();
  useEffect(() => {
    if (!active || pairRequest === 0 || setup === "checking") return;
    clearANetPairRequest(pairRequest);
    if (setup === "ready" && !remoteControl) setPairing(true);
  }, [active, pairRequest, remoteControl, setup]);

  // A row that disappeared (removed here or elsewhere) closes its panel.
  const selectedComputer =
    selection?.kind === "computer"
      ? (computerRows.find((row) => row.aid === selection.aid) ?? null)
      : null;
  const selectedDevice =
    selection?.kind === "device"
      ? (deviceRows.find((row) => row.key === selection.key) ?? null)
      : null;
  const selectedGrant =
    selection?.kind === "collaborator"
      ? (grants?.find((grant) => grant.id === selection.id) ?? null)
      : null;

  const header = (
    <div className="flex min-w-0 items-center justify-between gap-3">
      <h2 className="text-ui-settings-title font-semibold tracking-tight text-foreground lg:text-ui-settings-title-lg">
        {intl.formatMessage({ id: "anetPage.title" })}
      </h2>
      {setup === "ready" && !remoteControl ? (
        <Button type="button" onClick={() => setPairing(true)} data-testid="anet-pair">
          <Link2 className="size-4" aria-hidden="true" />
          {intl.formatMessage({ id: "anetPage.pairDevice" })}
        </Button>
      ) : null}
    </div>
  );

  let body;
  if (setup === "checking") {
    body = (
      <ANetMutedLine loading testId="anet-checking">
        {intl.formatMessage({ id: "anetPage.checking" })}
      </ANetMutedLine>
    );
  } else if (setup === "not-set-up" || setup === "unavailable") {
    body = (
      <ANetSetupNotice
        state={setup}
        setUp={remoteControl ? null : (extensions.setUp ?? null)}
        onRecheck={controller.recheck}
      />
    );
  } else {
    body = (
      <>
        {stale ? <ANetStaleNotice onRecheck={controller.recheck} /> : null}
        <ANetPageSection
          section="overview"
          title={intl.formatMessage({ id: "anetPage.thisComputer" })}
        >
          {identity ? (
            <ANetThisComputerRow
              identity={identity}
              stale={stale}
              summary={summary}
              selected={selection?.kind === "this"}
              onOpen={() => setSelection({ kind: "this" })}
            />
          ) : stale ? (
            <ANetMutedLine testId="anet-this-computer-unavailable">
              {intl.formatMessage({ id: "anetPage.unavailable" })}
            </ANetMutedLine>
          ) : (
            <ANetMutedLine loading>{intl.formatMessage({ id: "anetPage.loading" })}</ANetMutedLine>
          )}
        </ANetPageSection>
        <ANetComputersSection
          rows={computerRows}
          loading={computersLoading}
          unavailable={!computersKnown && !computersLoading}
          controller={computers}
          selected={selection?.kind === "computer" ? selection.aid : null}
          remoteControl={remoteControl}
          onOpen={(aid) => setSelection({ kind: "computer", aid })}
          onAdd={computers.load.kind === "ready" && !stale ? () => setAdding(true) : null}
        />
        <ANetDevicesSection
          rows={deviceRows}
          loading={inboxDevices === null && !stale}
          unavailable={inboxDevices === null && stale}
          selected={selection?.kind === "device" ? selection.key : null}
          onOpen={(key) => setSelection({ kind: "device", key })}
        />
        <ANetCollaboratorsSection
          controller={collaborators}
          grants={grants}
          stale={stale}
          selected={selection?.kind === "collaborator" ? selection.id : null}
          remoteControl={remoteControl || stale}
          onOpen={(id) => setSelection({ kind: "collaborator", id })}
        />
      </>
    );
  }

  let panel = null;
  if (setup === "ready" || stale) {
    if (selection?.kind === "this" && identity) {
      panel = (
        <ANetDetailPanel
          title={identity.name}
          subtitle={intl.formatMessage({ id: "anetPage.thisComputer" })}
          onClose={close}
          testId="anet-this-computer-detail"
        >
          <ANetThisComputerDetail identity={identity} />
        </ANetDetailPanel>
      );
    } else if (selectedComputer) {
      panel = (
        <ANetComputerDetail
          key={selectedComputer.aid}
          row={selectedComputer}
          service={service}
          controller={computers}
          accept={accept}
          remoteControl={remoteControl || stale}
          onClose={close}
        />
      );
    } else if (selectedDevice) {
      panel = (
        <ANetDeviceDetail
          key={selectedDevice.key}
          row={selectedDevice}
          service={service}
          remoteControl={remoteControl || stale}
          localControls={
            selectedDevice.local && extensions.localDevices
              ? extensions.localDevices.renderDetail(selectedDevice.local.id)
              : null
          }
          onRemoved={() => {
            close();
            controller.recheck();
          }}
          onClose={close}
        />
      );
    } else if (selectedGrant) {
      panel = (
        <ANetCollaboratorDetail
          key={selectedGrant.id}
          grant={selectedGrant}
          controller={collaborators}
          remoteControl={remoteControl || stale}
          onClose={close}
        />
      );
    }
  }

  return (
    <div
      className="flex min-w-0 items-start gap-6"
      data-testid="anet-page"
      data-connection={state.connection}
    >
      <div className="flex w-full max-w-[880px] min-w-0 flex-1 flex-col gap-6">
        {header}
        {remoteControl && (setup === "ready" || stale) ? (
          <p className="-mt-4 text-ui-sm text-foreground-subtle" data-testid="anet-read-only">
            {intl.formatMessage({ id: "anetPage.readOnly" })}
          </p>
        ) : null}
        {body}
      </div>
      {panel}
      {LocalReader && (setup === "ready" || stale) ? (
        <LocalReader active={visible} onDevices={setLocalDevices} />
      ) : null}
      {/* The dialogs stay mounted while ANet briefly stops answering: only the owner closes them. */}
      {!remoteControl ? (
        <>
          <ANetPairDialog
            open={pairing}
            onOpenChange={setPairing}
            service={service}
            offline={setup !== "ready"}
            renderCardPairing={extensions.localDevices?.renderCardPairing ?? null}
          />
          <ANetAddComputerDialog
            open={adding}
            onOpenChange={setAdding}
            controller={computers}
            computers={upstreams ?? []}
          />
        </>
      ) : null}
    </div>
  );
}
