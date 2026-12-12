import { CornerDownRight, RefreshCw, Send } from "lucide-react";
import { useState } from "react";
import type { ANetInboxComputerRef, ANetInboxRemoteTask } from "@/anet-link/contract.js";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.js";
import { Spinner } from "@/components/ui/spinner.js";
import { Textarea } from "@/components/ui/textarea.js";
import { toast } from "@/components/ui/toast.js";
import { useANetOneIntl, type IntlInstance } from "@/i18n/IntlProvider.js";
import type { ANetInboxController } from "@/anet-link/app/useANetInbox.js";
import type { ANetRemoteTasksController } from "@/anet-link/app/useANetRemoteTasks.js";
import { describeAsk } from "@/anet-link/domain/asks.js";
import {
  remoteAskOutcomeOf,
  remoteTaskRefusalMessageId,
  remoteTaskTimelineOf,
  sentStateMessageId,
  type ANetRemoteTimelineEntry,
} from "@/anet-link/domain/remoteTasks.js";
import { isTaskEnded, isTaskMessageValid, taskAppOf } from "@/anet-link/domain/tasks.js";
import { ANetAskItem, useANetAnswerSubmit } from "@/anet-link/ui/ANetApprovalsSection.js";
import { ANetComputerName } from "@/anet-link/ui/ANetComputerName.js";
import { ANetTaskStatusLabel, useRelativeTime } from "@/anet-link/ui/ANetTaskStatus.js";

function refusalText(intl: IntlInstance, reason: string | null): string {
  return intl.formatMessage(
    { id: remoteTaskRefusalMessageId(reason) },
    { reason: reason ?? "unknown" },
  );
}

function closedAskText(
  entry: Extract<ANetRemoteTimelineEntry, { kind: "ask" }>,
  computer: ANetInboxComputerRef,
  nowSeconds: number,
  intl: IntlInstance,
): string | null {
  const outcome = remoteAskOutcomeOf(entry.ask, nowSeconds);
  switch (outcome.kind) {
    case "open":
      return null;
    case "answering":
      return intl.formatMessage(
        { id: "anetLink.remoteTasks.ask.answering" },
        { computer: computer.name },
      );
    case "answered":
      return intl.formatMessage(
        { id: "anetLink.remoteTasks.ask.answered" },
        { computer: computer.name },
      );
    case "expired":
      return intl.formatMessage({ id: "anetLink.remoteTasks.ask.expired" });
    case "refused":
      return intl.formatMessage(
        { id: "anetLink.remoteTasks.ask.refused" },
        { computer: computer.name },
      );
    case "closed":
      return outcome.by
        ? intl.formatMessage({ id: "anetLink.remoteTasks.ask.closedBy" }, { device: outcome.by })
        : intl.formatMessage({ id: "anetLink.remoteTasks.ask.closed" });
  }
}

function TimelineEntry({
  entry,
  computer,
  nowSeconds,
  inbox,
  remoteControl,
  canAllowHighRisk,
  onAnswered,
}: {
  entry: ANetRemoteTimelineEntry;
  computer: ANetInboxComputerRef;
  nowSeconds: number;
  inbox: Pick<ANetInboxController, "answer" | "answering">;
  remoteControl: boolean;
  canAllowHighRisk: boolean;
  onAnswered: () => void;
}) {
  const { intl } = useANetOneIntl();
  const relative = useRelativeTime();
  const submit = useANetAnswerSubmit(inbox);
  const time = (
    <span className="shrink-0 text-ui-xs text-foreground-subtle">
      {relative(entry.at, nowSeconds)}
    </span>
  );
  if (entry.kind === "ask") {
    const closed = closedAskText(entry, computer, nowSeconds, intl);
    if (closed === null) {
      return (
        <li className="rounded-lg border border-border px-3 py-3" data-testid="anet-task-ask">
          <ANetAskItem
            ask={entry.ask}
            view={describeAsk(entry.ask, nowSeconds, { canAllowHighRisk, peer: computer.peer })}
            nowSeconds={nowSeconds}
            busy={inbox.answering.has(entry.ask.id)}
            remoteControl={remoteControl}
            showSource={false}
            onSubmit={(target, input) =>
              void submit(target, input).then((answered) => answered && onAnswered())
            }
          />
        </li>
      );
    }
    return (
      <li className="flex min-w-0 flex-col gap-1" data-testid="anet-task-ask" data-open="false">
        <span className="flex min-w-0 items-start justify-between gap-3">
          <span className="min-w-0 text-ui-base break-words text-foreground">{entry.ask.text}</span>
          {time}
        </span>
        <span className="flex items-center gap-1.5 text-ui-sm text-foreground-subtle">
          <CornerDownRight className="size-3.5 shrink-0" aria-hidden="true" />
          {closed}
        </span>
      </li>
    );
  }
  if (entry.kind === "owner" || entry.kind === "sent") {
    const sent = entry.kind === "sent" ? entry.sent : null;
    const text =
      sent?.kind === "cancel"
        ? intl.formatMessage({ id: "anetLink.remoteTasks.sent.cancel" })
        : entry.kind === "sent"
          ? entry.sent.text
          : entry.text;
    return (
      <li
        className="flex min-w-0 flex-col items-end gap-1"
        data-testid="anet-task-owner-message"
        data-state={sent?.state ?? "elsewhere"}
      >
        <span className="max-w-[85%] rounded-lg bg-surface px-3 py-2 text-ui-base break-words whitespace-pre-wrap text-foreground">
          {text}
        </span>
        <span className="flex flex-wrap items-center justify-end gap-2 text-ui-xs text-foreground-subtle">
          {sent
            ? intl.formatMessage({ id: sentStateMessageId(sent) }, { computer: computer.name })
            : intl.formatMessage({ id: "anetLink.remoteTasks.ownerElsewhere" })}
          {sent?.state === "refused" && sent.reason ? refusalText(intl, sent.reason) : null}
          {relative(entry.at, nowSeconds)}
        </span>
      </li>
    );
  }
  return (
    <li
      className="flex min-w-0 items-start justify-between gap-3"
      data-testid="anet-task-agent-message"
    >
      <span className="min-w-0 text-ui-base break-words whitespace-pre-wrap text-foreground">
        {entry.messageKind === "result" && entry.state
          ? `${intl.formatMessage({ id: `anetLink.tasks.result.${entry.state === "done" || entry.state === "failed" ? entry.state : "cancelled"}` })} `
          : null}
        {entry.text}
      </span>
      {time}
    </li>
  );
}

/**
 * The detail of a task of another computer (specs/anet-inbox-link.md, "Tasks of other
 * computers"): the copy that ANet Inbox keeps of its conversation, read again from that computer
 * when the dialog opens and on request; its requests with their answer forms (the answer goes to
 * that computer, whose ANet Inbox decides); the owner's messages with their delivery; cancel.
 */
export function ANetRemoteTaskDetailDialog({
  tasks,
  summary,
  nowSeconds,
  inbox,
  remoteControl,
  canAllowHighRisk,
}: {
  tasks: ANetRemoteTasksController;
  summary: ANetInboxRemoteTask | null;
  nowSeconds: number;
  inbox: Pick<ANetInboxController, "answer" | "answering">;
  remoteControl: boolean;
  canAllowHighRisk: boolean;
}) {
  const { intl } = useANetOneIntl();
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const selected = tasks.selected;
  const detail = selected?.detail ?? null;
  const task = detail?.task ?? summary;
  const computer =
    task?.computer ??
    (selected
      ? (tasks.state.computers.find((entry) => entry.aid === selected.computer) ?? {
          aid: selected.computer,
          name: selected.computer,
          peer: false,
        })
      : null);
  const ended = task ? isTaskEnded(task) : false;
  const timeline = detail ? remoteTaskTimelineOf(detail) : [];

  const close = () => {
    tasks.close();
    setDraft("");
  };

  const report = (
    outcome: Awaited<ReturnType<ANetRemoteTasksController["sendMessage"]>>,
    queuedId: string,
  ): boolean => {
    if (outcome.kind === "failed") {
      toast(intl.formatMessage({ id: "anetLink.tasks.action.failed" }));
      return false;
    }
    if (outcome.kind !== "done") return false;
    if (outcome.result.outcome === "refused") {
      toast(refusalText(intl, outcome.result.reason));
      return false;
    }
    toast(intl.formatMessage({ id: queuedId }, { computer: computer?.name ?? "" }));
    return true;
  };

  const send = async () => {
    if (!task || !computer || !isTaskMessageValid(draft)) return;
    setSending(true);
    try {
      const outcome = await tasks.sendMessage(computer.aid, task.id, draft.trim());
      if (report(outcome, "anetLink.remoteTasks.message.queued")) setDraft("");
    } finally {
      setSending(false);
    }
  };

  const cancel = async () => {
    if (!task || !computer) return;
    report(await tasks.cancel(computer.aid, task.id), "anetLink.remoteTasks.cancel.queued");
  };

  return (
    <Dialog open={selected !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent
        className="flex max-h-[85vh] flex-col gap-4 sm:max-w-2xl"
        data-testid="anet-remote-task-detail"
      >
        <DialogHeader>
          <DialogTitle className="break-words">
            {task?.title ?? intl.formatMessage({ id: "anetLink.tasks.loading" })}
          </DialogTitle>
          <DialogDescription asChild>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-ui-sm text-foreground-subtle">
              {computer ? <ANetComputerName computer={computer} /> : null}
              {task ? (
                <>
                  <span>
                    {task.agent ??
                      intl.formatMessage({ id: `anetLink.tasks.app.${taskAppOf(task)}` })}
                  </span>
                  <ANetTaskStatusLabel task={task} />
                </>
              ) : null}
            </div>
          </DialogDescription>
        </DialogHeader>
        {selected && computer ? (
          <div
            className="flex flex-wrap items-center justify-between gap-2 text-ui-sm text-foreground-subtle"
            data-testid="anet-remote-task-reading"
          >
            <span className="flex min-w-0 items-center gap-2">
              {selected.reading ? <Spinner className="size-3.5 shrink-0" /> : null}
              {selected.reading
                ? intl.formatMessage(
                    { id: "anetLink.remoteTasks.detail.reading" },
                    { computer: computer.name },
                  )
                : selected.readFailure
                  ? `${refusalText(intl, selected.readFailure)} ${intl.formatMessage({
                      id: detail
                        ? "anetLink.remoteTasks.detail.copyShown"
                        : "anetLink.remoteTasks.detail.noCopy",
                    })}`
                  : null}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={selected.reading}
              onClick={() => void tasks.readFromComputer()}
              data-testid="anet-remote-task-read-again"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              {intl.formatMessage(
                { id: "anetLink.remoteTasks.detail.readAgain" },
                { computer: computer.name },
              )}
            </Button>
          </div>
        ) : null}
        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          {selected && !detail ? (
            selected.reason && !selected.reading ? (
              <p className="text-ui-base text-foreground-subtle">
                {intl.formatMessage({
                  id:
                    selected.reason === "offline"
                      ? "anetLink.tasks.detail.offline"
                      : "anetLink.remoteTasks.detail.missing",
                })}
              </p>
            ) : (
              <div className="flex items-center gap-2 text-ui-sm text-foreground-subtle">
                <Spinner className="size-3.5" />
                {intl.formatMessage({ id: "anetLink.tasks.loading" })}
              </div>
            )
          ) : timeline.length === 0 ? (
            <p className="text-ui-base text-foreground-subtle">
              {intl.formatMessage({ id: "anetLink.tasks.detail.empty" })}
            </p>
          ) : (
            <ul className="flex flex-col gap-3" data-testid="anet-task-timeline">
              {computer
                ? timeline.map((entry) => (
                    <TimelineEntry
                      key={entry.key}
                      entry={entry}
                      computer={computer}
                      nowSeconds={nowSeconds}
                      inbox={inbox}
                      remoteControl={remoteControl}
                      canAllowHighRisk={canAllowHighRisk}
                      onAnswered={() => void tasks.refresh()}
                    />
                  ))
                : null}
              {task?.result ? (
                <li className="rounded-lg border border-border px-3 py-2 text-ui-base break-words whitespace-pre-wrap text-foreground">
                  {task.result}
                </li>
              ) : null}
            </ul>
          )}
        </div>
        {task && computer ? (
          <div className="flex flex-col gap-3 border-t border-border pt-3">
            <div className="flex items-end gap-2">
              <Textarea
                value={draft}
                rows={2}
                className="min-h-16 flex-1 resize-y"
                aria-label={intl.formatMessage({ id: "anetLink.tasks.message.label" })}
                placeholder={intl.formatMessage({
                  id: ended
                    ? "anetLink.tasks.message.placeholderEnded"
                    : "anetLink.tasks.message.placeholder",
                })}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                    event.preventDefault();
                    void send();
                  }
                }}
                data-testid="anet-task-message"
              />
              <Button
                type="button"
                size="icon"
                disabled={sending || !isTaskMessageValid(draft)}
                aria-label={intl.formatMessage({ id: "anetLink.tasks.message.send" })}
                onClick={() => void send()}
                data-testid="anet-task-send"
              >
                {sending ? (
                  <Spinner className="size-4" />
                ) : (
                  <Send className="size-4" aria-hidden="true" />
                )}
              </Button>
            </div>
            {!ended ? (
              <div className="flex flex-wrap items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setConfirmCancel(true)}
                  data-testid="anet-task-cancel"
                >
                  {intl.formatMessage({ id: "anetLink.tasks.cancel" })}
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}
        <AlertDialog open={confirmCancel} onOpenChange={setConfirmCancel}>
          <AlertDialogContent data-testid="anet-task-cancel-confirm">
            <AlertDialogHeader>
              <AlertDialogTitle>
                {intl.formatMessage({ id: "anetLink.tasks.cancelConfirm.title" })}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {intl.formatMessage(
                  { id: "anetLink.remoteTasks.cancelConfirm.description" },
                  { computer: computer?.name ?? "" },
                )}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>
                {intl.formatMessage({ id: "anetLink.tasks.cancelConfirm.keep" })}
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  setConfirmCancel(false);
                  void cancel();
                }}
                data-testid="anet-task-cancel-confirm-action"
              >
                {intl.formatMessage({ id: "anetLink.tasks.cancelConfirm.action" })}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DialogContent>
    </Dialog>
  );
}
