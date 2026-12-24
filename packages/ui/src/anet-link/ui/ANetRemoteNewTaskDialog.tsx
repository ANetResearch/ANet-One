import { useId, useState } from "react";
import type { ANetInboxComputerRef } from "@/anet-link/contract.js";
import { InfoHint } from "@/components/InfoHint.js";
import { Button } from "@/components/ui/button.js";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.js";
import { Input } from "@/components/ui/input.js";
import { Label } from "@/components/ui/label.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { Spinner } from "@/components/ui/spinner.js";
import { Textarea } from "@/components/ui/textarea.js";
import { toast } from "@/components/ui/toast.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import type { ANetRemoteTasksController } from "@/anet-link/app/useANetRemoteTasks.js";
import { remoteNewTaskOutcomeOf } from "@/anet-link/app/remoteNewTask.js";
import { newRemoteTaskProblemsOf } from "@/anet-link/domain/remoteTasks.js";

/**
 * A new task for the agents of another computer (specs/anet-inbox-link.md, "Tasks of other
 * computers"): the computer, a thread (empty for that computer's default thread) and the text.
 * ANet Inbox queues it for that computer; the task appears in the list once that computer reports
 * it. The send logic is shared with Run on of New task (`sendANetRemoteNewTask`,
 * `remoteNewTaskOutcomeOf`), which opens no dialog.
 */
export function ANetRemoteNewTaskDialog({
  open,
  onOpenChange,
  computers,
  initialComputer,
  tasks,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  computers: readonly ANetInboxComputerRef[];
  initialComputer: string | null;
  tasks: Pick<ANetRemoteTasksController, "submit">;
}) {
  const { intl } = useANetOneIntl();
  const ids = useId();
  // The parent mounts the dialog afresh for each opening (key), so the fields start empty.
  const [computer, setComputer] = useState<string>(
    () => initialComputer ?? computers[0]?.aid ?? "",
  );
  const [thread, setThread] = useState("");
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  const target = computers.find((entry) => entry.aid === computer) ?? null;
  const problems = newRemoteTaskProblemsOf({ thread, text });
  const threadInvalid = problems.includes("thread");

  const submit = async () => {
    if (!target || problems.length > 0) return;
    setSending(true);
    try {
      const outcome = await tasks.submit(target.aid, thread.trim(), text.trim());
      if (outcome.kind === "failed") {
        toast(intl.formatMessage({ id: "anetLink.tasks.action.failed" }));
        return;
      }
      if (outcome.kind !== "done") return;
      const result = remoteNewTaskOutcomeOf(outcome.result);
      if (result.kind === "refused") {
        toast(intl.formatMessage({ id: result.messageId }, { reason: result.reason ?? "unknown" }));
        return;
      }
      toast(
        intl.formatMessage({ id: "anetLink.remoteTasks.newTask.sent" }, { computer: target.name }),
      );
      onOpenChange(false);
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-lg"
        aria-describedby={undefined}
        data-testid="anet-remote-new-task"
      >
        <DialogHeader className="flex-row items-center gap-1.5">
          <DialogTitle>
            {intl.formatMessage({ id: "anetLink.remoteTasks.newTask.title" })}
          </DialogTitle>
          <InfoHint>
            {intl.formatMessage({ id: "anetLink.remoteTasks.newTask.description" })}
          </InfoHint>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${ids}-computer`}>
              {intl.formatMessage({ id: "anetLink.remoteTasks.newTask.computer" })}
            </Label>
            <Select value={computer} onValueChange={setComputer}>
              <SelectTrigger
                id={`${ids}-computer`}
                className="w-full min-w-0 justify-between"
                data-testid="anet-remote-new-task-computer"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {computers.map((entry) => (
                  <SelectItem key={entry.aid} value={entry.aid}>
                    {entry.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {target?.peer ? (
              <p className="text-ui-sm text-foreground-subtle">
                {intl.formatMessage({ id: "anetLink.remoteTasks.newTask.peerNote" })}
              </p>
            ) : null}
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="flex min-w-0 items-center gap-1.5">
              <Label htmlFor={`${ids}-thread`}>
                {intl.formatMessage({ id: "anetLink.remoteTasks.newTask.thread" })}
              </Label>
              <InfoHint>
                {intl.formatMessage({ id: "anetLink.remoteTasks.newTask.threadHint" })}
              </InfoHint>
            </span>
            <Input
              id={`${ids}-thread`}
              value={thread}
              maxLength={64}
              spellCheck={false}
              autoComplete="off"
              aria-invalid={threadInvalid}
              aria-describedby={threadInvalid ? `${ids}-thread-problem` : undefined}
              onChange={(event) => setThread(event.target.value)}
              data-testid="anet-remote-new-task-thread"
            />
            {threadInvalid ? (
              <p id={`${ids}-thread-problem`} className="text-ui-sm text-foreground">
                {intl.formatMessage({ id: "anetLink.remoteTasks.newTask.threadInvalid" })}
              </p>
            ) : null}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${ids}-text`}>
              {intl.formatMessage({ id: "anetLink.remoteTasks.newTask.text" })}
            </Label>
            <Textarea
              id={`${ids}-text`}
              value={text}
              rows={4}
              className="min-h-24 resize-y"
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                  event.preventDefault();
                  void submit();
                }
              }}
              data-testid="anet-remote-new-task-text"
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            type="button"
            disabled={sending || target === null || problems.length > 0}
            onClick={() => void submit()}
            data-testid="anet-remote-new-task-submit"
          >
            {sending ? <Spinner className="size-4" /> : null}
            {intl.formatMessage({
              id: sending
                ? "anetLink.remoteTasks.newTask.sending"
                : "anetLink.remoteTasks.newTask.submit",
            })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
