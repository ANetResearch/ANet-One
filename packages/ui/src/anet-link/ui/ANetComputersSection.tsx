import {
  Activity,
  ListFilter,
  Monitor,
  Plus,
  RefreshCw,
  SquarePen,
  Trash2,
  Users,
} from "lucide-react";
import { useId, useState } from "react";
import type { IANetInboxService } from "@/anet-link/contract.js";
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
import { Label } from "@/components/ui/label.js";
import { Spinner } from "@/components/ui/spinner.js";
import { Switch } from "@/components/ui/switch.js";
import { toast } from "@/components/ui/toast.js";
import { useANetOneIntl, type IntlInstance } from "@/i18n/IntlProvider.js";
import {
  requestNewTaskOn,
  requestShowComputerTasks,
  useNewTaskOnAvailable,
  useShowComputerTasksAvailable,
} from "@/anet-link/app/anetPageNavigation.js";
import type { ANetComputerAcceptController } from "@/anet-link/app/useANetComputerAccept.js";
import { useNowSeconds } from "@/anet-link/app/useNowSeconds.js";
import type {
  ANetComputerActivity,
  ANetComputersController,
} from "@/anet-link/app/useANetComputers.js";
import {
  anetDetailRefusalMessageId,
  computerStateOf,
  type ANetComputerStateView,
  type ANetPageComputerRow,
} from "@/anet-link/domain/anetPage.js";
import { computerRefusalMessageId } from "@/anet-link/domain/computers.js";
import { shortAid } from "@/anet-link/domain/devices.js";
import { ANetCopyButton } from "@/anet-link/ui/ANetCopyButton.js";
import { ANetDetailField, ANetDetailPanel } from "@/anet-link/ui/ANetDetailPanel.js";
import {
  ANetCommandLine,
  ANetMutedLine,
  ANetPageSection,
  ANetRow,
  ANetRowList,
  useANetMoment,
} from "@/anet-link/ui/ANetPageParts.js";
import { ANetRemoteNewTaskDialog } from "@/anet-link/ui/ANetRemoteNewTaskDialog.js";

/** Contract 1.3 presence ages within minutes: the state words are read again every 30 seconds. */
const PRESENCE_TICK_MS = 30_000;

function refusalText(
  intl: IntlInstance,
  result: { readonly reason: string | null; readonly detail: string | null },
): string {
  return intl.formatMessage(
    { id: computerRefusalMessageId(result.reason) },
    { reason: result.reason ?? "unknown" },
  );
}

function useStateText(): (state: ANetComputerStateView) => string | null {
  const { intl } = useANetOneIntl();
  const moment = useANetMoment();
  return (state) => {
    if (state === null) return null;
    switch (state.kind) {
      case "connected":
        return intl.formatMessage({ id: "anetPage.connected" });
      case "not-responding":
        return state.since === null
          ? intl.formatMessage({ id: "anetPage.notResponding" })
          : intl.formatMessage(
              { id: "anetPage.notRespondingSince" },
              { time: moment(state.since) },
            );
      case "last-seen":
        return intl.formatMessage({ id: "anetPage.lastSeen" }, { time: moment(state.at) });
    }
  };
}

/**
 * Computers (ia-spec 2.8.1): the computers whose Inbox this computer joined (today's rows) and the
 * desktops of this Inbox's group. A state word is shown only when it is known; a row opens the
 * computer panel. "Add a computer" opens today's dialog; it is absent on the phone.
 */
export function ANetComputersSection({
  rows,
  loading,
  unavailable,
  controller,
  selected,
  remoteControl,
  onOpen,
  onAdd,
}: {
  rows: readonly ANetPageComputerRow[];
  loading: boolean;
  /** Nothing was read and ANet does not answer: a neutral line, never the empty-list sentence. */
  unavailable: boolean;
  controller: ANetComputersController;
  selected: string | null;
  remoteControl: boolean;
  onOpen: (aid: string) => void;
  onAdd: (() => void) | null;
}) {
  const { intl } = useANetOneIntl();
  const stateText = useStateText();
  const nowSeconds = useNowSeconds(PRESENCE_TICK_MS, rows.length > 0);
  return (
    <ANetPageSection
      section="computers"
      title={intl.formatMessage({ id: "anetPage.computers" })}
      action={
        onAdd && !remoteControl ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onAdd}
            data-testid="anet-computers-add"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            {intl.formatMessage({ id: "anetPage.addComputer" })}
          </Button>
        ) : null
      }
    >
      {rows.length === 0 ? (
        <ANetMutedLine
          loading={loading}
          testId={unavailable ? "anet-computers-unavailable" : "anet-computers-empty"}
        >
          {intl.formatMessage({
            id: unavailable
              ? "anetPage.unavailable"
              : loading
                ? "anetPage.loading"
                : "anetPage.computersEmpty",
          })}
        </ANetMutedLine>
      ) : (
        <ANetRowList testId="anet-computers">
          {rows.map((row) => {
            const state = stateText(
              computerStateOf(row, controller.activity.get(row.aid)?.check ?? null, nowSeconds),
            );
            const working =
              row.working > 0
                ? intl.formatMessage({ id: "anetPage.tasksWorking" }, { n: row.working })
                : null;
            const line = [state, working].filter(Boolean).join(" · ");
            return (
              <ANetRow
                key={row.aid}
                icon={row.peer ? Users : Monitor}
                title={row.name}
                line={
                  line ||
                  intl.formatMessage({
                    id: row.peer ? "anetLink.computers.kind.peer" : "anetLink.computers.kind.own",
                  })
                }
                selected={selected === row.aid}
                onOpen={() => onOpen(row.aid)}
                testId="anet-computer"
                data={{ "data-peer": row.peer ? "true" : "false" }}
              />
            );
          })}
        </ANetRowList>
      )}
    </ANetPageSection>
  );
}

/** The last check or refresh of a computer during this page's life, in words. */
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
  if (check && check.outcome !== "reachable") lines.push(refusalText(intl, check));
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

/**
 * The computer panel (ia-spec 2.8.2): state and version, New task on {name}, Show its tasks, the
 * switch Accept subtasks from {name} (ANet Inbox 0.4 only), last contact, Command line and
 * Remove. On the phone the panel only reads.
 */
export function ANetComputerDetail({
  row,
  service,
  controller,
  accept,
  remoteControl,
  onClose,
}: {
  row: ANetPageComputerRow;
  service: IANetInboxService;
  controller: ANetComputersController;
  accept: ANetComputerAcceptController;
  remoteControl: boolean;
  onClose: () => void;
}) {
  const { intl } = useANetOneIntl();
  const stateText = useStateText();
  const moment = useANetMoment();
  const switchId = useId();
  const switchDescriptionId = useId();
  const newTaskElsewhere = useNewTaskOnAvailable();
  // Show its tasks filters the task list by one of the owner's computers; the list's Computer
  // filter does not offer another person's computer, so the action is not offered for it.
  const showTasksAvailable = useShowComputerTasksAvailable() && !row.peer;
  const [removing, setRemoving] = useState(false);
  const [newTaskOpen, setNewTaskOpen] = useState(false);
  const [newTaskKey, setNewTaskKey] = useState(0);
  const activity = controller.activity.get(row.aid);
  const check = activity?.check ?? null;
  const nowSeconds = useNowSeconds(PRESENCE_TICK_MS, true);
  const state = stateText(computerStateOf(row, check, nowSeconds));
  const version =
    check?.outcome === "reachable" && check.version
      ? intl.formatMessage({ id: "anetDetail.version" }, { version: check.version })
      : null;
  const subtitle = [state, version].filter(Boolean).join(" · ") || null;
  const target = { aid: row.aid, name: row.name };
  // New task on {name}, only for a joined computer (ia-spec 2.7): the owner's own computer opens
  // New task with Run on when it listens; another person's computer, which Run on does not list,
  // and any computer while Run on does not listen, opens the ANet task dialog. Neither for a
  // desktop of the group without a joined Inbox.
  const canNewTask = !remoteControl && row.upstream !== null;
  const viaRunOn = newTaskElsewhere && !row.peer;
  const acceptEntry = accept.supported && !row.peer ? row.accept : null;
  const busy = activity?.busy ?? null;

  const remove = async () => {
    let failed = false;
    let refused: string | null = null;
    if (row.upstream) {
      const outcome = await controller.remove(row.aid);
      if (outcome.kind !== "done") failed = true;
      else if (outcome.result.outcome !== "done") {
        refused = intl.formatMessage({ id: anetDetailRefusalMessageId(outcome.result.reason) });
      }
    }
    if (!failed && refused === null && row.device) {
      try {
        const reply = await service.removeDevice(row.aid);
        if (reply.state !== "connected") failed = true;
        else if (reply.result.outcome === "refused") {
          refused = intl.formatMessage({ id: anetDetailRefusalMessageId(reply.result.reason) });
        }
      } catch {
        failed = true;
      }
    }
    if (failed) {
      toast(intl.formatMessage({ id: "anetDetail.failed" }));
      return;
    }
    if (refused !== null) {
      toast(refused);
      return;
    }
    toast(intl.formatMessage({ id: "anetDetail.removed" }, { name: row.name }));
    onClose();
  };

  const setAccept = async (value: boolean) => {
    const outcome = await accept.set(row.aid, value);
    if (outcome.kind !== "done") toast(intl.formatMessage({ id: "anetDetail.failed" }));
    else if (outcome.result.outcome === "refused") {
      toast(intl.formatMessage({ id: anetDetailRefusalMessageId(outcome.result.reason) }));
    }
  };

  const commands = acceptEntry
    ? [`anet-inbox computers accept ${row.aid} ${acceptEntry.acceptsWork ? "off" : "on"}`]
    : [];

  return (
    <ANetDetailPanel
      title={row.name}
      subtitle={subtitle}
      onClose={onClose}
      testId="anet-computer-detail"
    >
      {row.peer ? (
        <p className="text-ui-sm text-foreground-subtle">
          {intl.formatMessage({ id: "anetLink.computers.kind.peer" })}
        </p>
      ) : null}
      {canNewTask || showTasksAvailable ? (
        <div className="flex flex-col gap-2">
          {canNewTask ? (
            <Button
              type="button"
              variant="outline"
              className="justify-start"
              data-testid="anet-computer-new-task"
              onClick={() => {
                if (viaRunOn && requestNewTaskOn(target)) return;
                setNewTaskKey((value) => value + 1);
                setNewTaskOpen(true);
              }}
            >
              <SquarePen className="size-4" aria-hidden="true" />
              {intl.formatMessage({ id: "anetDetail.newTaskOn" }, { name: row.name })}
            </Button>
          ) : null}
          {showTasksAvailable ? (
            <Button
              type="button"
              variant="outline"
              className="justify-start"
              data-testid="anet-computer-show-tasks"
              onClick={() => requestShowComputerTasks(target)}
            >
              <ListFilter className="size-4" aria-hidden="true" />
              {intl.formatMessage({ id: "anetDetail.showTasks" })}
            </Button>
          ) : null}
        </div>
      ) : null}
      {acceptEntry && !remoteControl ? (
        <div className="flex items-start justify-between gap-4" data-testid="anet-computer-accept">
          <div className="flex min-w-0 flex-col gap-0.5">
            <Label htmlFor={switchId} className="text-ui-base text-foreground">
              {intl.formatMessage({ id: "anetDetail.accept" }, { name: row.name })}
            </Label>
            <p id={switchDescriptionId} className="text-ui-sm text-foreground-subtle">
              {intl.formatMessage({ id: "anetDetail.acceptDescription" }, { name: row.name })}
            </p>
          </div>
          <Switch
            id={switchId}
            aria-describedby={switchDescriptionId}
            checked={acceptEntry.acceptsWork}
            disabled={accept.pending.has(row.aid)}
            onCheckedChange={(value) => void setAccept(value)}
            data-testid="anet-computer-accept-switch"
          />
        </div>
      ) : null}
      {row.lastSeen !== null ? (
        <p className="text-ui-sm text-foreground-subtle" data-testid="anet-computer-last-seen">
          {intl.formatMessage({ id: "anetPage.lastSeen" }, { time: moment(row.lastSeen) })}
        </p>
      ) : null}
      <dl className="flex flex-col gap-3">
        <ANetDetailField label={intl.formatMessage({ id: "anetDetail.id" })}>
          <span className="min-w-0 truncate font-mono text-ui-sm" title={row.aid}>
            {shortAid(row.aid)}
          </span>
          <ANetCopyButton
            value={row.aid}
            copyLabelId="anetDetail.copyId"
            copiedLabelId="anetDetail.idCopied"
            testId="anet-computer-copy-aid"
            compact
          />
        </ANetDetailField>
      </dl>
      {row.upstream ? (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy !== null}
              onClick={() => void controller.refresh(row.aid)}
              data-testid="anet-computer-refresh"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              {intl.formatMessage({ id: "anetLink.computers.refresh" })}
            </Button>
            {remoteControl ? null : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busy !== null}
                title={intl.formatMessage({ id: "anetLink.computers.checkHint" })}
                onClick={() => void controller.check(row.aid)}
                data-testid="anet-computer-check"
              >
                <Activity className="size-3.5" aria-hidden="true" />
                {intl.formatMessage({ id: "anetLink.computers.check" })}
              </Button>
            )}
          </div>
          {activity ? <ActivityLine activity={activity} /> : null}
        </div>
      ) : null}
      {commands.length > 0 && !remoteControl ? (
        <ANetCommandLine commands={commands} testId="anet-computer-commands" />
      ) : null}
      {remoteControl ? null : (
        <div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={busy !== null}
            onClick={() => setRemoving(true)}
            data-testid="anet-computer-remove"
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
            {intl.formatMessage({ id: "anetDetail.remove" })}
          </Button>
        </div>
      )}
      <AlertDialog open={removing} onOpenChange={setRemoving}>
        <AlertDialogContent data-testid="anet-computer-remove-confirm">
          <AlertDialogHeader>
            <AlertDialogTitle>{intl.formatMessage({ id: "anetDetail.remove" })}</AlertDialogTitle>
            <AlertDialogDescription>
              {intl.formatMessage({ id: "anetDetail.removeComputerConfirm" }, { name: row.name })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{intl.formatMessage({ id: "anetDetail.keep" })}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setRemoving(false);
                void remove();
              }}
              data-testid="anet-computer-remove-confirm-action"
            >
              {intl.formatMessage({ id: "anetDetail.remove" })}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {/* Also the fallback when Run on does not take the request (New task is not mounted). */}
      {row.upstream ? (
        <ANetRemoteNewTaskDialog
          key={newTaskKey}
          open={newTaskOpen}
          onOpenChange={setNewTaskOpen}
          computers={[{ aid: row.aid, name: row.name, peer: row.peer }]}
          initialComputer={row.aid}
          tasks={{
            submit: async (computer, thread, text) => {
              try {
                const reply = await service.submitRemoteTask({ computer, thread, text });
                return reply.state === "connected"
                  ? { kind: "done", result: reply.sent }
                  : { kind: "offline" };
              } catch {
                return { kind: "failed" };
              }
            },
          }}
        />
      ) : null}
    </ANetDetailPanel>
  );
}
