import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button.js";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.js";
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
import type { TaskDelegationPort } from "@/task-screen/contract.js";
import { refusalSentence } from "@/task-screen/domain/refusal.js";

/** At most 12 KiB of brief (spec-base 6.6). */
export const MOVE_BRIEF_MAX_BYTES = 12 * 1024;

function briefFits(text: string): boolean {
  return new TextEncoder().encode(text).length <= MOVE_BRIEF_MAX_BYTES;
}

/**
 * *Move to another computer…* (spec-base 6.6): the owner picks one of the computers that take
 * subtasks from this one and states what it should do; the task is delegated with this task as its
 * parent, and the other computer reports back to it.
 */
export function MoveToComputerDialog({
  open,
  onOpenChange,
  port,
  session,
  title,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  port: TaskDelegationPort;
  session: { workspacePath: string; workspaceIdentity?: string | null; sessionId: string };
  title: string;
}) {
  const { intl } = useANetOneIntl();
  const ids = useId();
  const [computers, setComputers] = useState<readonly { aid: string; name: string }[] | null>(null);
  const [computer, setComputer] = useState("");
  const [brief, setBrief] = useState(title);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void port
      .listOwnerComputers()
      .then((reply) => {
        if (cancelled) return;
        const list =
          reply.state === "connected" && reply.supported
            ? reply.computers.filter((entry) => entry.takesWork)
            : [];
        setComputers(list);
        setComputer((current) => current || list[0]?.aid || "");
      })
      .catch(() => {
        if (!cancelled) setComputers([]);
      });
    return () => {
      cancelled = true;
    };
  }, [open, port]);

  const target = computers?.find((entry) => entry.aid === computer) ?? null;
  const text = brief.trim();
  const valid = target !== null && text.length > 0 && briefFits(text);

  const send = async () => {
    if (!valid || !target) return;
    setSending(true);
    try {
      const reply = await port.delegateTask({
        computer: target.aid,
        brief: text,
        title,
        session,
      });
      if (reply.state !== "connected") {
        toast(intl.formatMessage({ id: "runOn.sendFailed" }));
        return;
      }
      if (reply.result.outcome === "refused") {
        toast(refusalSentence(intl, "taskMenu.move.refused", target.name, reply.result.reason));
        return;
      }
      toast(intl.formatMessage({ id: "taskMenu.move.sent" }, { computer: target.name }));
      onOpenChange(false);
    } catch {
      toast(intl.formatMessage({ id: "runOn.sendFailed" }));
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-lg"
        aria-describedby={undefined}
        data-testid="task-move-dialog"
      >
        <DialogHeader>
          <DialogTitle>{intl.formatMessage({ id: "taskMenu.move.title" })}</DialogTitle>
        </DialogHeader>
        {computers === null ? (
          <Spinner className="size-4" />
        ) : computers.length === 0 ? (
          <p className="text-ui-base text-foreground-subtle" data-testid="task-move-none">
            {intl.formatMessage({ id: "taskMenu.move.none" })}
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`${ids}-computer`}>
                {intl.formatMessage({ id: "taskMenu.move.computer" })}
              </Label>
              <Select value={computer} onValueChange={setComputer}>
                <SelectTrigger id={`${ids}-computer`} className="w-full min-w-0 justify-between">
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
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`${ids}-brief`}>
                {intl.formatMessage({ id: "taskMenu.move.brief" })}
              </Label>
              <Textarea
                id={`${ids}-brief`}
                value={brief}
                rows={5}
                className="min-h-28 resize-y"
                onChange={(event) => setBrief(event.target.value)}
              />
            </div>
          </div>
        )}
        <DialogFooter>
          <Button
            type="button"
            disabled={sending || !valid}
            onClick={() => void send()}
            data-testid="task-move-send"
          >
            {sending ? <Spinner className="size-4" /> : null}
            {intl.formatMessage({ id: "taskMenu.move.send" })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
