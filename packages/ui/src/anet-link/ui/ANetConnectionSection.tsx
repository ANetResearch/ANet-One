import { Laptop } from "lucide-react";
import type { ANetInboxIdentity } from "@/anet-link/contract.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import type { ANetThisComputerSummary } from "@/anet-link/domain/anetPage.js";
import { shortAid } from "@/anet-link/domain/devices.js";
import { ANetCopyButton } from "@/anet-link/ui/ANetCopyButton.js";
import { ANetDetailField } from "@/anet-link/ui/ANetDetailPanel.js";
import { ANetRow, ANetRowList } from "@/anet-link/ui/ANetPageParts.js";

/**
 * This computer (ia-spec 2.8.1): name, state, counts and version in one row. Its panel holds the
 * status of ANet on this computer.
 */
export function ANetThisComputerRow({
  identity,
  stale,
  summary,
  selected,
  onOpen,
}: {
  identity: ANetInboxIdentity;
  stale: boolean;
  summary: ANetThisComputerSummary;
  selected: boolean;
  onOpen: () => void;
}) {
  const { intl } = useANetOneIntl();
  return (
    <ANetRowList testId="anet-this-computer">
      <ANetRow
        icon={Laptop}
        title={identity.name}
        line={intl.formatMessage(
          { id: "anetPage.summary" },
          {
            devices: summary.devices,
            collaborators: summary.collaborators,
            version: identity.version,
          },
        )}
        trailing={intl.formatMessage({
          id: stale ? "anetPage.notResponding" : "anetPage.connected",
        })}
        selected={selected}
        onOpen={onOpen}
        testId="anet-this-computer-row"
      />
    </ANetRowList>
  );
}

/**
 * The panel of This computer: the status of ANet on it, in everyday words (ia-spec 1.2): name,
 * version, ID (copyable, for a collaborator) and whether its network answers.
 */
export function ANetThisComputerDetail({ identity }: { identity: ANetInboxIdentity }) {
  const { intl } = useANetOneIntl();
  return (
    <dl className="flex flex-col gap-3" data-testid="anet-connection">
      <ANetDetailField label={intl.formatMessage({ id: "anetDetail.name" })}>
        <span className="min-w-0 truncate">{identity.name}</span>
      </ANetDetailField>
      <ANetDetailField label={intl.formatMessage({ id: "anetLink.connection.version" })}>
        <span className="font-mono text-ui-sm">{identity.version}</span>
      </ANetDetailField>
      <ANetDetailField label={intl.formatMessage({ id: "anetDetail.id" })}>
        <span className="min-w-0 truncate font-mono text-ui-sm" title={identity.aid}>
          {shortAid(identity.aid)}
        </span>
        <ANetCopyButton
          value={identity.aid}
          copyLabelId="anetDetail.copyId"
          copiedLabelId="anetDetail.idCopied"
          testId="anet-copy-aid"
          compact
        />
      </ANetDetailField>
      <ANetDetailField label={intl.formatMessage({ id: "anetDetail.network" })}>
        {identity.nodeUp
          ? identity.nodeVersion
            ? intl.formatMessage(
                { id: "anetDetail.networkConnectedVersion" },
                { version: identity.nodeVersion },
              )
            : intl.formatMessage({ id: "anetDetail.networkConnected" })
          : intl.formatMessage({ id: "anetDetail.networkNotResponding" })}
      </ANetDetailField>
    </dl>
  );
}
