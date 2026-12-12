import { Monitor, Users } from "lucide-react";
import type { ANetInboxComputerRef } from "@/anet-link/contract.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";

/**
 * The name of another computer with its kind told by the icon and, for assistive technology, in
 * words: the owner's own computer (Monitor) or another person's (Users).
 */
export function ANetComputerName({
  computer,
  className,
}: {
  computer: Pick<ANetInboxComputerRef, "name" | "peer">;
  className?: string;
}) {
  const { intl } = useANetOneIntl();
  const Icon = computer.peer ? Users : Monitor;
  const kind = intl.formatMessage({
    id: computer.peer ? "anetLink.computers.kind.peer" : "anetLink.computers.kind.own",
  });
  return (
    <span
      className={`inline-flex min-w-0 items-center gap-1.5 ${className ?? ""}`}
      title={kind}
      data-peer={computer.peer ? "true" : "false"}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      <span className="truncate">{computer.name}</span>
      <span className="sr-only">{` (${kind})`}</span>
    </span>
  );
}
