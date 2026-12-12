import { CornerDownRight, MessageSquareText, Send, SquareArrowOutUpRight } from "lucide-react";
import { useState } from "react";
import type {
  ANetInboxAskOutcome,
  ANetInboxSessionRef,
  ANetInboxTask,
} from "@/anet-link/contract.js";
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
import type { ANetTasksController } from "@/anet-link/app/useANetTasks.js";
import { describeAsk } from "@/anet-link/domain/asks.js";
import {
  isAskOpen,
  isTaskEnded,
  isTaskMessageValid,
  taskAppOf,
  taskTimelineOf,
  type ANetTaskTimelineEntry,
} from "@/anet-link/domain/tasks.js";
import { ANetAskItem, useANetAnswerSubmit } from "@/anet-link/ui/ANetApprovalsSection.js";
import { ANetTaskStatusLabel, useRelativeTime } from "@/anet-link/ui/ANetTaskStatus.js";

function outcomeSummary(outcome: ANetInboxAskOutcome | null, intl: IntlInstance): string {
  if (!outcome) return intl.formatMessage({ id: "anetLink.tasks.ask.unknown" });
  const device = outcome.by ?? "";
  const answer = [
    ...outcome.values.flat(),
    ...(outcome.values.length === 0 && outcome.option ? [outcome.option] : []),
    ...(outcome.values.length === 0 && outcome.text ? [outcome.text] : []),
  ].join(", ");
  switch (outcome.state) {
    case "allowed":
      if (outcome.grant) return intl.formatMessage({ id: "anetLink.tasks.ask.granted" });
      return device
        ? intl.formatMessage({ id: "anetLink.tasks.ask.allowedBy" }, { device })
        : intl.formatMessage({ id: "anetLink.tasks.ask.allowed" });
    case "denied":
      return device
        ? intl.formatMessage({ id: "anetLink.tasks.ask.deniedBy" }, { device })
        : intl.formatMessage({ id: "anetLink.tasks.ask.denied" });
    case "chosen":
      if (!answer) {
        return device
          ? intl.formatMessage({ id: "anetLink.tasks.ask.skippedBy" }, { device })
          : intl.formatMessage({ id: "anetLink.tasks.ask.skipped" });
      }
      return device
        ? intl.formatMessage({ id: "anetLink.tasks.ask.chosenBy" }, { device, answer })
        : intl.formatMessage({ id: "anetLink.tasks.ask.chosen" }, { answer });
    case "expired":
      return intl.formatMessage({ id: "anetLink.tasks.ask.expired" });
    case "cancelled":
      return intl.formatMessage({ id: "anetLink.tasks.ask.cancelled" });
    default:
      return intl.formatMessage({ id: "anetLink.tasks.ask.waiting" });
  }
}

function TimelineEntry({
  entry,
  nowSeconds,
  inbox,
  remoteControl,
  canAllowHighRisk,
  onAnswered,
}: {
  entry: ANetTaskTimelineEntry;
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
    if (isAskOpen(entry, nowSeconds)) {
      const ask = { ...entry.ask, state: "waiting" };
      return (
        <li className="rounded-lg border border-border px-3 py-3" data-testid="anet-task-ask">
          <ANetAskItem
            ask={ask}
            view={describeAsk(ask, nowSeconds, { canAllowHighRisk })}
            nowSeconds={nowSeconds}
            busy={inbox.answering.has(ask.id)}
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
          {outcomeSummary(entry.outcome, intl)}
          {entry.outcome?.scope === "task"
            ? ` · ${intl.formatMessage({ id: "anetLink.tasks.ask.forTask" })}`
            : entry.outcome?.scope === "session"
              ? ` · ${intl.formatMessage({ id: "anetLink.sessions.ask.forSession" })}`
              : null}
        </span>
      </li>
    );
  }
  if (entry.kind === "owner") {
    return (
      <li className="flex min-w-0 flex-col items-end gap-1" data-testid="anet-task-owner-message">
        <span className="max-w-[85%] rounded-lg bg-surface px-3 py-2 text-ui-base break-words whitespace-pre-wrap text-foreground">
          {entry.text}
        </span>
        <span className="flex items-center gap-2 text-ui-xs text-foreground-subtle">
          {entry.from
            ? intl.formatMessage({ id: "anetLink.tasks.message.from" }, { device: entry.from })
            : null}
          {entry.taken ? null : intl.formatMessage({ id: "anetLink.tasks.message.pending" })}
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
 * The detail of one task: its conversation, its requests (open ones with their answer forms), the
 * owner's message box and actions (cancel, start held messages as a new task, open the ANet One
 * conversation of the computer's own sessions).
 */
export function ANetTaskDetailDialog({
  tasks,
  summary,
  nowSeconds,
  inbox,
  remoteControl,
  canAllowHighRisk,
  onOpenSession,
}: {
  tasks: ANetTasksController;
  summary: ANetInboxTask | null;
  nowSeconds: number;
  inbox: Pick<ANetInboxController, "answer" | "answering">;
  remoteControl: boolean;
  canAllowHighRisk: boolean;
  onOpenSession?: (session: ANetInboxSessionRef) => void;
}) {
  const { intl } = useANetOneIntl();
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const selected = tasks.selected;
  const detail = selected?.detail ?? null;
  const task = detail?.task ?? summary;
  const ended = task ? isTaskEnded(task) : false;
  const timeline = detail ? taskTimelineOf(detail) : [];
  const session = task?.session ?? null;

  const close = () => {
    tasks.close();
    setDraft("");
  };

  const send = async () => {
    if (!task || !isTaskMessageValid(draft)) return;
    setSending(true);
    try {
      const outcome = await tasks.sendMessage(task.id, draft.trim());
      if (outcome.kind === "failed") {
        toast(intl.formatMessage({ id: "anetLink.tasks.message.failed" }));
        return;
      }
      if (outcome.kind !== "done") return;
      const result = outcome.result;
      if (result.outcome === "refused") {
        toast(
          intl.formatMessage(
            { id: "anetLink.tasks.message.refused" },
            { reason: result.reason ?? "unknown" },
          ),
        );
        return;
      }
      setDraft("");
      if (result.outcome === "accepted") {
        toast(intl.formatMessage({ id: "anetLink.tasks.message.followup" }));
      }
    } finally {
      setSending(false);
    }
  };

  const runAction = async (action: "cancel" | "held") => {
    if (!task) return;
    const outcome =
      action === "cancel" ? await tasks.cancel(task.id) : await tasks.startHeld(task.id);
    if (outcome.kind === "failed") {
      toast(intl.formatMessage({ id: "anetLink.tasks.action.failed" }));
      return;
    }
    if (outcome.kind === "done" && outcome.result.outcome === "refused") {
      toast(
        intl.formatMessage(
          { id: "anetLink.tasks.action.refused" },
          { reason: outcome.result.reason ?? "unknown" },
        ),
      );
      return;
    }
    if (outcome.kind === "done") {
      toast(
        intl.formatMessage({
          id:
            action === "cancel" ? "anetLink.tasks.action.cancelled" : "anetLink.tasks.action.held",
        }),
      );
    }
  };

  return (
    <Dialog open={selected !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent
        className="flex max-h-[85vh] flex-col gap-4 sm:max-w-2xl"
        data-testid="anet-task-detail"
      >
        <DialogHeader>
          <DialogTitle className="break-words">
            {task?.title ?? intl.formatMessage({ id: "anetLink.tasks.loading" })}
          </DialogTitle>
          <DialogDescription asChild>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-ui-sm text-foreground-subtle">
              {task ? (
                <>
                  <span>
                    {task.agent ??
                      intl.formatMessage({ id: `anetLink.tasks.app.${taskAppOf(task)}` })}
                  </span>
                  <ANetTaskStatusLabel task={task} />
                  {task.from ? (
                    <span>
                      {intl.formatMessage({ id: "anetLink.tasks.from" }, { device: task.from })}
                    </span>
                  ) : null}
                </>
              ) : null}
            </div>
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          {selected && !detail ? (
            selected.reason ? (
              <p className="text-ui-base text-foreground-subtle">
                {intl.formatMessage({
                  id:
                    selected.reason === "unsupported"
                      ? "anetLink.tasks.unsupported"
                      : selected.reason === "offline"
                        ? "anetLink.tasks.detail.offline"
                        : "anetLink.tasks.detail.missing",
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
              {task?.text ? (
                <li className="text-ui-base break-words whitespace-pre-wrap text-foreground">
                  {task.text}
                </li>
              ) : null}
              {timeline.map((entry) => (
                <TimelineEntry
                  key={entry.key}
                  entry={entry}
                  nowSeconds={nowSeconds}
                  inbox={inbox}
                  remoteControl={remoteControl}
                  canAllowHighRisk={canAllowHighRisk}
                  onAnswered={() => void tasks.refresh()}
                />
              ))}
              {task?.result ? (
                <li className="rounded-lg border border-border px-3 py-2 text-ui-base break-words whitespace-pre-wrap text-foreground">
                  {task.result}
                </li>
              ) : null}
            </ul>
          )}
        </div>
        {task ? (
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
            <div className="flex flex-wrap items-center justify-end gap-2">
              {session && onOpenSession && !remoteControl ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    close();
                    onOpenSession(session);
                  }}
                  data-testid="anet-task-open-session"
                >
                  <SquareArrowOutUpRight className="size-4" aria-hidden="true" />
                  {intl.formatMessage({ id: "anetLink.tasks.openSession" })}
                </Button>
              ) : null}
              {ended && task.held > 0 ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void runAction("held")}
                  data-testid="anet-task-start-held"
                >
                  <MessageSquareText className="size-4" aria-hidden="true" />
                  {intl.formatMessage({ id: "anetLink.tasks.startHeld" }, { count: task.held })}
                </Button>
              ) : null}
              {!ended ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setConfirmCancel(true)}
                  data-testid="anet-task-cancel"
                >
                  {intl.formatMessage({ id: "anetLink.tasks.cancel" })}
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}
        <AlertDialog open={confirmCancel} onOpenChange={setConfirmCancel}>
          <AlertDialogContent data-testid="anet-task-cancel-confirm">
            <AlertDialogHeader>
              <AlertDialogTitle>
                {intl.formatMessage({ id: "anetLink.tasks.cancelConfirm.title" })}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {intl.formatMessage({ id: "anetLink.tasks.cancelConfirm.description" })}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>
                {intl.formatMessage({ id: "anetLink.tasks.cancelConfirm.keep" })}
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  setConfirmCancel(false);
                  void runAction("cancel");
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
