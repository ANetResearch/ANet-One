import { Activity, Monitor, Plus, RefreshCw, Trash2, Users } from "lucide-react";
import { useState } from "react";
import type { ANetInboxComputer, IANetInboxService } from "@/anet-link/contract.js";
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
import { TitleWithHint } from "@/components/InfoHint.js";
import { Badge } from "@/components/ui/badge.js";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.js";
import { Spinner } from "@/components/ui/spinner.js";
import { toast } from "@/components/ui/toast.js";
import { useANetOneIntl, type IntlInstance } from "@/i18n/IntlProvider.js";
import {
  useANetComputers,
  type ANetComputerActivity,
  type ANetComputersController,
} from "@/anet-link/app/useANetComputers.js";
import { useNowSeconds } from "@/anet-link/app/useNowSeconds.js";
import {
  useANetAcceptWork,
  type ANetAcceptWorkController,
} from "@/anet-link/app/useANetAcceptWork.js";
import { ANetAcceptWorkSwitch } from "@/anet-link/ui/ANetAcceptWorkSwitch.js";
import { computerRefusalMessageId, sortComputersForDisplay } from "@/anet-link/domain/computers.js";
import { shortAid } from "@/anet-link/domain/devices.js";
import { ANetAddComputerDialog } from "@/anet-link/ui/ANetAddComputerDialog.js";
import { ANetCopyButton } from "@/anet-link/ui/ANetCopyButton.js";
import { useRelativeTime } from "@/anet-link/ui/ANetTaskStatus.js";

function refusalText(
  intl: IntlInstance,
  result: { readonly reason: string | null; readonly detail: string | null },
): string {
  return intl.formatMessage(
    { id: computerRefusalMessageId(result.reason) },
    { reason: result.reason ?? "unknown" },
  );
}

/** The last check or refresh of a computer, in words. */
function ActivityLine({ activity }: { activity: ANetComputerActivity }) {
  const { intl } = useANetOneIntl();
  if (activity.busy) {
    return (
      <span className="flex items-center gap-2 text-ui-sm text-foreground-subtle">
        <Spinner className="size-3.5" />
        {intl.formatMessage({
          id:
            activity.busy === "check"
              ? "anetLink.computers.checking"
              : "anetLink.computers.refreshing",
        })}
      </span>
    );
  }
  const lines: string[] = [];
  const check = activity.check;
  if (check) {
    if (check.outcome === "reachable") {
      const unknown = intl.formatMessage({ id: "anetLink.computers.unknownValue" });
      lines.push(
        intl.formatMessage(
          { id: "anetLink.computers.checked" },
          { version: check.version ?? unknown, contract: check.contract ?? unknown },
        ),
      );
      if (check.registeredContract) {
        lines.push(
          intl.formatMessage(
            { id: "anetLink.computers.registered" },
            { contract: check.registeredContract },
          ),
        );
      }
    } else {
      lines.push(refusalText(intl, check));
    }
  }
  const refresh = activity.refresh;
  if (refresh) {
    lines.push(
      refresh.outcome === "done"
        ? intl.formatMessage({ id: "anetLink.computers.refreshed" }, { count: refresh.tasks ?? 0 })
        : refusalText(intl, refresh),
    );
  }
  if (lines.length === 0) return null;
  return (
    <span
      className="text-ui-sm break-words text-foreground-subtle"
      data-testid="anet-computer-activity"
    >
      {lines.join(" ")}
    </span>
  );
}

function ComputerRow({
  computer,
  activity,
  nowSeconds,
  remoteControl,
  controller,
  acceptWork,
  onRemove,
}: {
  computer: ANetInboxComputer;
  activity: ANetComputerActivity | undefined;
  nowSeconds: number;
  remoteControl: boolean;
  controller: ANetComputersController;
  acceptWork: ANetAcceptWorkController;
  onRemove: () => void;
}) {
  const { intl } = useANetOneIntl();
  const relative = useRelativeTime();
  const Icon = computer.peer ? Users : Monitor;
  const busy = activity?.busy ?? null;
  return (
    <li
      className="flex min-w-0 flex-col gap-2 py-3 first:pt-0 last:pb-0"
      data-testid="anet-computer"
      data-peer={computer.peer ? "true" : "false"}
    >
      <div className="flex min-w-0 items-start gap-3">
        <Icon className="mt-0.5 size-4 shrink-0 text-foreground-subtle" aria-hidden="true" />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-ui-base font-medium text-foreground">{computer.name}</span>
          <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5 text-ui-sm text-foreground-subtle">
            <span>
              {intl.formatMessage({
                id: computer.peer ? "anetLink.computers.kind.peer" : "anetLink.computers.kind.own",
              })}
            </span>
            <span className="inline-flex min-w-0 items-center gap-1">
              <code className="truncate font-mono" title={computer.aid}>
                {shortAid(computer.aid)}
              </code>
              <ANetCopyButton
                value={computer.aid}
                copyLabelId="anetLink.computers.copyAid"
                copiedLabelId="anetLink.computers.aidCopied"
                testId="anet-computer-copy-aid"
                compact
              />
            </span>
            {computer.added > 0 ? (
              <span>
                {intl.formatMessage(
                  { id: "anetLink.computers.joinedAt" },
                  { time: relative(computer.added, nowSeconds) },
                )}
              </span>
            ) : null}
          </span>
          <span className="flex flex-wrap gap-x-3 text-ui-sm text-foreground-subtle tabular-nums">
            <span>
              {intl.formatMessage(
                { id: "anetLink.computers.openTasks" },
                { count: computer.openTasks },
              )}
            </span>
            {computer.waiting > 0 ? (
              <span className="text-foreground">
                {intl.formatMessage(
                  { id: "anetLink.computers.waiting" },
                  { count: computer.waiting },
                )}
              </span>
            ) : null}
          </span>
          {activity ? <ActivityLine activity={activity} /> : null}
        </div>
      </div>
      {computer.peer ? null : (
        <ANetAcceptWorkSwitch
          aid={computer.aid}
          name={computer.name}
          controller={acceptWork}
          readOnly={remoteControl}
        />
      )}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={busy !== null}
          onClick={() => void controller.refresh(computer.aid)}
          data-testid="anet-computer-refresh"
        >
          <RefreshCw className="size-3.5" aria-hidden="true" />
          {intl.formatMessage({ id: "anetLink.computers.refresh" })}
        </Button>
        {remoteControl ? null : (
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy !== null}
              title={intl.formatMessage({ id: "anetLink.computers.checkHint" })}
              onClick={() => void controller.check(computer.aid)}
              data-testid="anet-computer-check"
            >
              <Activity className="size-3.5" aria-hidden="true" />
              {intl.formatMessage({ id: "anetLink.computers.check" })}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={busy !== null}
              onClick={onRemove}
              data-testid="anet-computer-remove"
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              {intl.formatMessage({ id: "anetLink.computers.remove" })}
            </Button>
          </>
        )}
      </div>
    </li>
  );
}

/**
 * The Computers tab (specs/anet-inbox-link.md, "Other computers"): the computers whose ANet Inbox
 * this computer has joined, with their open tasks and requests, Check, Refresh tasks and Remove;
 * "Add a computer" joins another one. On a phone the list is read-only: Refresh tasks only reads.
 */
export function ANetComputersSection({
  service,
  active,
  remoteControl,
}: {
  service: IANetInboxService;
  active: boolean;
  remoteControl: boolean;
}) {
  const { intl } = useANetOneIntl();
  const controller = useANetComputers(service, active);
  const acceptWork = useANetAcceptWork(service, active);
  const nowSeconds = useNowSeconds(15_000, active);
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<ANetInboxComputer | null>(null);
  const { load } = controller;
  const computers = load.kind === "ready" ? sortComputersForDisplay(load.computers) : [];

  const remove = async (computer: ANetInboxComputer) => {
    const outcome = await controller.remove(computer.aid);
    if (outcome.kind === "failed") {
      toast(intl.formatMessage({ id: "anetLink.computers.actionFailed" }));
      return;
    }
    if (outcome.kind === "offline") {
      toast(intl.formatMessage({ id: "anetLink.computers.offline" }));
      return;
    }
    toast(
      outcome.result.outcome === "done"
        ? intl.formatMessage({ id: "anetLink.computers.removed" }, { name: computer.name })
        : refusalText(intl, outcome.result),
    );
  };

  // The explanation is a hint on the title; only a state that blocks the list is shown in words.
  const notice =
    load.kind === "offline"
      ? intl.formatMessage({ id: "anetLink.computers.offline" })
      : load.kind === "unsupported"
        ? intl.formatMessage({ id: "anetLink.computers.unsupported" })
        : null;

  return (
    <Card data-testid="anet-computers" data-load={load.kind}>
      <CardHeader>
        <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1.5">
            <CardTitle className="flex items-center gap-2">
              <TitleWithHint hint={intl.formatMessage({ id: "anetLink.computers.description" })}>
                {intl.formatMessage({ id: "anetLink.computers.title" })}
              </TitleWithHint>
              {load.kind === "ready" ? (
                <Badge variant="secondary" className="tabular-nums">
                  {computers.length}
                </Badge>
              ) : null}
            </CardTitle>
            {notice ? <CardDescription>{notice}</CardDescription> : null}
          </div>
          {load.kind === "ready" && !remoteControl ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => setAdding(true)}
              data-testid="anet-computers-add"
            >
              <Plus className="size-4" aria-hidden="true" />
              {intl.formatMessage({ id: "anetLink.computers.add" })}
            </Button>
          ) : null}
        </div>
      </CardHeader>
      {load.kind === "loading" || load.kind === "ready" ? (
        <CardContent className="flex flex-col gap-3">
          {remoteControl && load.kind === "ready" ? (
            <p className="text-ui-sm text-foreground-subtle" data-testid="anet-computers-read-only">
              {intl.formatMessage({ id: "anetLink.computers.readOnly" })}
            </p>
          ) : null}
          {load.kind === "loading" ? (
            <div className="flex items-center gap-2 text-ui-sm text-foreground-subtle">
              <Spinner className="size-3.5" />
              {intl.formatMessage({ id: "anetLink.computers.loading" })}
            </div>
          ) : computers.length === 0 ? (
            <p className="text-ui-base text-foreground-subtle">
              {intl.formatMessage({ id: "anetLink.computers.empty" })}
            </p>
          ) : (
            <ul className="flex flex-col divide-y divide-border">
              {computers.map((computer) => (
                <ComputerRow
                  key={computer.aid}
                  computer={computer}
                  activity={controller.activity.get(computer.aid)}
                  nowSeconds={nowSeconds}
                  remoteControl={remoteControl}
                  controller={controller}
                  acceptWork={acceptWork}
                  onRemove={() => setRemoving(computer)}
                />
              ))}
            </ul>
          )}
        </CardContent>
      ) : null}
      {remoteControl ? null : (
        <ANetAddComputerDialog
          open={adding}
          onOpenChange={setAdding}
          controller={controller}
          computers={computers}
        />
      )}
      <AlertDialog open={removing !== null} onOpenChange={(open) => !open && setRemoving(null)}>
        <AlertDialogContent data-testid="anet-computer-remove-confirm">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {intl.formatMessage(
                { id: "anetLink.computers.removeConfirm.title" },
                { name: removing?.name ?? "" },
              )}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {intl.formatMessage(
                { id: "anetLink.computers.removeConfirm.description" },
                { name: removing?.name ?? "" },
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              {intl.formatMessage({ id: "anetLink.computers.removeConfirm.keep" })}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                const target = removing;
                setRemoving(null);
                if (target) void remove(target);
              }}
              data-testid="anet-computer-remove-confirm-action"
            >
              {intl.formatMessage({ id: "anetLink.computers.removeConfirm.action" })}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
