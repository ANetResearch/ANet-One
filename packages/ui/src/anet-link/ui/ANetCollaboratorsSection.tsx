import { Plus, ShieldCheck, Trash2, User } from "lucide-react";
import { useId, useMemo, useState } from "react";
import type { ANetInboxGrant } from "@/anet-link/contract.js";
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
import { InfoHint } from "@/components/InfoHint.js";
import { Badge } from "@/components/ui/badge.js";
import { Button } from "@/components/ui/button.js";
import { Checkbox } from "@/components/ui/checkbox.js";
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
import { Switch } from "@/components/ui/switch.js";
import { Textarea } from "@/components/ui/textarea.js";
import { toast } from "@/components/ui/toast.js";
import { useANetOneIntl, type IntlInstance } from "@/i18n/IntlProvider.js";
import type { ANetCollaboratorsController } from "@/anet-link/app/useANetCollaborators.js";
import { useNowSeconds } from "@/anet-link/app/useNowSeconds.js";
import {
  ANET_GRANT_DURATIONS,
  ANET_INBOX_PEER_MAYS,
  EMPTY_GRANT_FORM,
  collaboratorCommandOf,
  grantFormProblemsOf,
  grantProblemFieldOf,
  grantProblemMessageId,
  grantRefusalMessageId,
  grantRequestOf,
  mayMessageId,
  sortGrantsForDisplay,
  type ANetGrantField,
  type ANetGrantForm,
} from "@/anet-link/domain/collaborators.js";
import { shortAid } from "@/anet-link/domain/devices.js";
import { ANetCopyButton } from "@/anet-link/ui/ANetCopyButton.js";
import { ANetDetailField, ANetDetailPanel } from "@/anet-link/ui/ANetDetailPanel.js";
import {
  ANetCommandLine,
  ANetMutedLine,
  ANetPageSection,
  ANetRow,
  ANetRowList,
  useANetDate,
} from "@/anet-link/ui/ANetPageParts.js";

function refusalText(intl: IntlInstance, reason: string | null): string {
  return intl.formatMessage({ id: grantRefusalMessageId(reason) }, { reason: reason ?? "unknown" });
}

function useDateTime(): (seconds: number) => string {
  const { locale } = useANetOneIntl();
  return useMemo(() => {
    const format = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });
    return (seconds: number) => format.format(new Date(seconds * 1000));
  }, [locale]);
}

function FieldProblems({ messages, id }: { messages: readonly string[]; id: string }) {
  if (messages.length === 0) return null;
  return (
    <div id={id} className="flex flex-col gap-0.5 text-ui-sm text-foreground" role="status">
      {messages.map((message) => (
        <p key={message}>{message}</p>
      ))}
    </div>
  );
}

/**
 * The form of a collaborator grant: the collaborator's computer AID, a name, the threads, the
 * permissions and the duration. The rules of ANet Inbox are checked as the owner types, and the
 * grant is sent only when none is broken; a refusal of the Inbox is shown by reason.
 */
function ANetGrantDialog({
  open,
  onOpenChange,
  controller,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  controller: ANetCollaboratorsController;
}) {
  const { intl } = useANetOneIntl();
  const ids = useId();
  const nowSeconds = useNowSeconds(30_000, open);
  const [form, setForm] = useState<ANetGrantForm>(EMPTY_GRANT_FORM);
  const [touched, setTouched] = useState<ReadonlySet<ANetGrantField>>(new Set());
  const [sending, setSending] = useState(false);
  const [refusal, setRefusal] = useState<{ reason: string | null; detail: string | null } | null>(
    null,
  );
  const problems = grantFormProblemsOf(form, {
    nowSeconds,
    ownAid: controller.ownAid,
    deviceAids: controller.deviceAids,
  });
  const messagesFor = (field: ANetGrantField) =>
    touched.has(field)
      ? problems
          .filter((problem) => grantProblemFieldOf(problem) === field)
          .map((problem) =>
            intl.formatMessage(
              { id: grantProblemMessageId(problem) },
              { thread: problem.kind === "thread" ? problem.thread : "" },
            ),
          )
      : [];
  const change = (field: ANetGrantField, next: Partial<ANetGrantForm>) => {
    setForm((current) => ({ ...current, ...next }));
    setTouched((current) => new Set(current).add(field));
    setRefusal(null);
  };

  const reset = () => {
    setForm(EMPTY_GRANT_FORM);
    setTouched(new Set());
    setRefusal(null);
  };

  const submit = async () => {
    setTouched(new Set<ANetGrantField>(["aid", "label", "threads", "may", "days"]));
    if (problems.length > 0) return;
    setSending(true);
    try {
      const outcome = await controller.create(grantRequestOf(form));
      if (outcome.kind === "failed") {
        toast(intl.formatMessage({ id: "anetLink.collaborators.actionFailed" }));
        return;
      }
      if (outcome.kind !== "done") return;
      const result = outcome.result;
      if (result.outcome === "refused") {
        setRefusal({ reason: result.reason, detail: result.detail });
        return;
      }
      toast(
        intl.formatMessage(
          { id: "anetLink.collaborators.created" },
          { name: result.grant?.label ?? form.label },
        ),
      );
      reset();
      onOpenChange(false);
    } finally {
      setSending(false);
    }
  };

  const field = (name: ANetGrantField) => {
    const messages = messagesFor(name);
    return { invalid: messages.length > 0, messages, describedBy: `${ids}-${name}-problem` };
  };
  const aid = field("aid");
  const label = field("label");
  const threads = field("threads");
  const may = field("may");

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) reset();
        onOpenChange(next);
      }}
    >
      <DialogContent
        className="flex max-h-[85vh] flex-col gap-4 sm:max-w-lg"
        aria-describedby={undefined}
        data-testid="anet-grant-dialog"
      >
        <DialogHeader className="flex-row items-center gap-1.5">
          <DialogTitle>
            {intl.formatMessage({ id: "anetLink.collaborators.form.title" })}
          </DialogTitle>
          <InfoHint>
            {intl.formatMessage({ id: "anetLink.collaborators.form.description" })}
          </InfoHint>
        </DialogHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pr-1">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${ids}-aid`}>
              {intl.formatMessage({ id: "anetLink.collaborators.form.aid" })}
            </Label>
            <Input
              id={`${ids}-aid`}
              value={form.aid}
              spellCheck={false}
              autoComplete="off"
              className="font-mono"
              aria-invalid={aid.invalid}
              aria-describedby={aid.describedBy}
              onChange={(event) => change("aid", { aid: event.target.value })}
              data-testid="anet-grant-aid"
            />
            <FieldProblems messages={aid.messages} id={aid.describedBy} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${ids}-label`}>
              {intl.formatMessage({ id: "anetLink.collaborators.form.label" })}
            </Label>
            <Input
              id={`${ids}-label`}
              value={form.label}
              autoComplete="off"
              aria-invalid={label.invalid}
              aria-describedby={label.describedBy}
              onChange={(event) => change("label", { label: event.target.value })}
              data-testid="anet-grant-label"
            />
            <FieldProblems messages={label.messages} id={label.describedBy} />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="flex min-w-0 items-center gap-1.5">
              <Label htmlFor={`${ids}-threads`}>
                {intl.formatMessage({ id: "anetLink.collaborators.form.threads" })}
              </Label>
              <InfoHint>
                {intl.formatMessage({ id: "anetLink.collaborators.form.threadsHint" })}
              </InfoHint>
            </span>
            <Textarea
              id={`${ids}-threads`}
              value={form.threads}
              rows={2}
              spellCheck={false}
              placeholder="claude:anet-card"
              className="min-h-14 resize-y font-mono"
              aria-invalid={threads.invalid}
              aria-describedby={threads.describedBy}
              onChange={(event) => change("threads", { threads: event.target.value })}
              data-testid="anet-grant-threads"
            />
            <FieldProblems messages={threads.messages} id={threads.describedBy} />
          </div>
          <fieldset className="flex flex-col gap-2" aria-describedby={may.describedBy}>
            <legend className="mb-1.5 text-ui-base font-medium text-foreground">
              {intl.formatMessage({ id: "anetLink.collaborators.form.may" })}
            </legend>
            {ANET_INBOX_PEER_MAYS.map((entry) => (
              <div key={entry} className="flex min-w-0 items-center gap-2">
                <Checkbox
                  id={`${ids}-may-${entry}`}
                  checked={form.may.includes(entry)}
                  onCheckedChange={(checked) =>
                    change("may", {
                      may:
                        checked === true
                          ? [...form.may.filter((value) => value !== entry), entry]
                          : form.may.filter((value) => value !== entry),
                    })
                  }
                  data-testid={`anet-grant-may-${entry}`}
                />
                <Label
                  htmlFor={`${ids}-may-${entry}`}
                  className="min-w-0 text-ui-base font-normal text-foreground"
                >
                  {intl.formatMessage({ id: mayMessageId(entry) })}
                </Label>
                <InfoHint>
                  {intl.formatMessage({ id: `anetLink.collaborators.mayHint.${entry}` })}
                </InfoHint>
              </div>
            ))}
            <FieldProblems messages={may.messages} id={may.describedBy} />
          </fieldset>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${ids}-days`}>
              {intl.formatMessage({ id: "anetLink.collaborators.form.days" })}
            </Label>
            <Select
              value={String(form.days)}
              onValueChange={(value) => change("days", { days: Number(value) })}
            >
              <SelectTrigger
                id={`${ids}-days`}
                className="w-full min-w-0 justify-between sm:w-48"
                data-testid="anet-grant-days"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ANET_GRANT_DURATIONS.map((days) => (
                  <SelectItem key={days} value={String(days)}>
                    {intl.formatMessage({ id: `anetLink.collaborators.form.duration.${days}` })}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <p className="flex items-start gap-1.5 text-ui-sm text-foreground-subtle">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            {intl.formatMessage({ id: "anetLink.collaborators.form.limits" })}
          </p>
          {refusal ? (
            <div
              className="flex flex-col gap-1 rounded-lg border border-border px-3 py-2 text-ui-sm"
              role="alert"
              data-testid="anet-grant-refusal"
              data-reason={refusal.reason ?? ""}
            >
              <p className="text-foreground">{refusalText(intl, refusal.reason)}</p>
              {refusal.detail ? (
                <p className="break-words text-foreground-subtle">{refusal.detail}</p>
              ) : null}
            </div>
          ) : null}
        </div>
        <DialogFooter>
          <Button
            type="button"
            disabled={sending}
            onClick={() => void submit()}
            data-testid="anet-grant-submit"
          >
            {sending ? <Spinner className="size-4" /> : null}
            {intl.formatMessage({
              id: sending
                ? "anetLink.collaborators.form.creating"
                : "anetLink.collaborators.form.create",
            })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** The line of a collaborator's row: what they may do, and until when or since when not. */
function useGrantLine(): (grant: ANetInboxGrant) => string {
  const { intl } = useANetOneIntl();
  const date = useANetDate();
  return (grant) => {
    const may = grant.may
      .map((entry) => intl.formatMessage({ id: mayMessageId(entry) }))
      .join(", ");
    const when =
      grant.state === "active"
        ? grant.until > 0
          ? intl.formatMessage({ id: "anetPage.collaboratorUntil" }, { date: date(grant.until) })
          : null
        : intl.formatMessage(
            { id: "anetPage.collaboratorEnded" },
            { date: date(grant.revoked ?? grant.until) },
          );
    return [may, when].filter(Boolean).join(" · ");
  };
}

/**
 * Collaborators (ia-spec 2.8.1; specs/anet-inbox-link.md, "Collaborators"): the grants that let
 * another person's computer work with the agents of named threads on this computer, for at most
 * 30 days. A row opens the collaborator panel. Grants are made and revoked only on this computer;
 * on the phone the section only reads.
 */
export function ANetCollaboratorsSection({
  controller,
  grants: known,
  stale,
  selected,
  remoteControl,
  onOpen,
}: {
  controller: ANetCollaboratorsController;
  /** The grants last read; kept while ANet does not answer (null: never read). */
  grants: readonly ANetInboxGrant[] | null;
  /** ANet does not answer: the page shows its last content as possibly out of date. */
  stale: boolean;
  selected: string | null;
  remoteControl: boolean;
  onOpen: (id: string) => void;
}) {
  const { intl } = useANetOneIntl();
  const grantLine = useGrantLine();
  const [formOpen, setFormOpen] = useState(false);
  const showAllId = useId();
  const { load } = controller;
  const grants = useMemo(() => (known ? sortGrantsForDisplay(known) : []), [known]);
  const canAdd = load.kind === "ready" && !remoteControl;
  const unavailable = known === null && (stale || load.kind === "offline");

  return (
    <ANetPageSection
      section="collaborators"
      title={intl.formatMessage({ id: "anetPage.collaborators" })}
      action={
        canAdd ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setFormOpen(true)}
            data-testid="anet-collaborators-add"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            {intl.formatMessage({ id: "anetPage.addCollaborator" })}
          </Button>
        ) : null
      }
    >
      {load.kind === "unsupported" ? (
        <ANetMutedLine testId="anet-collaborators-unsupported">
          {intl.formatMessage({ id: "anetLink.collaborators.unsupported" })}
        </ANetMutedLine>
      ) : unavailable ? (
        <ANetMutedLine testId="anet-collaborators-unavailable">
          {intl.formatMessage({ id: "anetPage.unavailable" })}
        </ANetMutedLine>
      ) : known === null ? (
        <ANetMutedLine loading>{intl.formatMessage({ id: "anetPage.loading" })}</ANetMutedLine>
      ) : grants.length === 0 ? (
        <ANetMutedLine testId="anet-collaborators-empty">
          {intl.formatMessage({ id: "anetPage.collaboratorsEmpty" })}
        </ANetMutedLine>
      ) : (
        <ANetRowList testId="anet-collaborators">
          {grants.map((grant) => (
            <ANetRow
              key={grant.id}
              icon={User}
              title={grant.label}
              line={grantLine(grant)}
              selected={selected === grant.id}
              onOpen={() => onOpen(grant.id)}
              testId="anet-grant"
              data={{ "data-state": grant.state }}
            />
          ))}
        </ANetRowList>
      )}
      {load.kind === "ready" ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {!remoteControl && controller.ownAid ? (
            <ANetCommandLine
              commands={[collaboratorCommandOf(controller.ownAid, controller.ownName ?? "")]}
              testId="anet-collaborators-command"
            />
          ) : (
            <span />
          )}
          <span className="flex items-center gap-2">
            <Label htmlFor={showAllId} className="text-ui-sm text-foreground-subtle">
              {intl.formatMessage({ id: "anetPage.showEnded" })}
            </Label>
            <Switch
              id={showAllId}
              checked={controller.showAll}
              onCheckedChange={controller.setShowAll}
              data-testid="anet-collaborators-show-all"
            />
          </span>
        </div>
      ) : null}
      {remoteControl ? null : (
        <ANetGrantDialog open={formOpen} onOpenChange={setFormOpen} controller={controller} />
      )}
    </ANetPageSection>
  );
}

/** The collaborator panel (ia-spec 2.8.2): today's grant details and Revoke. */
export function ANetCollaboratorDetail({
  grant,
  controller,
  remoteControl,
  onClose,
}: {
  grant: ANetInboxGrant;
  controller: ANetCollaboratorsController;
  remoteControl: boolean;
  onClose: () => void;
}) {
  const { intl } = useANetOneIntl();
  const dateTime = useDateTime();
  const [revoking, setRevoking] = useState(false);

  const revoke = async () => {
    const outcome = await controller.revoke(grant.id);
    if (outcome.kind === "failed") {
      toast(intl.formatMessage({ id: "anetLink.collaborators.actionFailed" }));
      return;
    }
    if (outcome.kind !== "done") return;
    toast(
      outcome.result.outcome === "revoked"
        ? intl.formatMessage({ id: "anetLink.collaborators.revoked" }, { name: grant.label })
        : refusalText(intl, outcome.result.reason),
    );
  };

  const stateText =
    grant.state === "active"
      ? intl.formatMessage(
          { id: "anetLink.collaborators.state.active" },
          { time: dateTime(grant.until) },
        )
      : grant.state === "expired"
        ? intl.formatMessage(
            { id: "anetLink.collaborators.state.expired" },
            { time: dateTime(grant.until) },
          )
        : intl.formatMessage(
            { id: "anetLink.collaborators.state.revoked" },
            { time: dateTime(grant.revoked ?? grant.until) },
          );

  return (
    <ANetDetailPanel
      title={grant.label}
      subtitle={stateText}
      onClose={onClose}
      testId="anet-collaborator-detail"
    >
      <dl className="flex flex-col gap-3">
        <ANetDetailField label={intl.formatMessage({ id: "anetDetail.id" })}>
          <span className="min-w-0 truncate font-mono text-ui-sm" title={grant.aid}>
            {shortAid(grant.aid)}
          </span>
          <ANetCopyButton
            value={grant.aid}
            copyLabelId="anetDetail.copyId"
            copiedLabelId="anetDetail.idCopied"
            testId="anet-grant-copy-aid"
            compact
          />
        </ANetDetailField>
      </dl>
      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
        <span className="text-ui-sm text-foreground-subtle">
          {intl.formatMessage({ id: "anetLink.collaborators.threads" })}
        </span>
        {grant.threads.map((thread) => (
          <Badge key={thread} variant="outline" className="font-mono">
            {thread}
          </Badge>
        ))}
      </div>
      <p className="text-ui-sm text-foreground-subtle">
        {intl.formatMessage(
          { id: "anetLink.collaborators.mayList" },
          {
            may: grant.may
              .map((entry) => intl.formatMessage({ id: mayMessageId(entry) }))
              .join(", "),
          },
        )}
      </p>
      {grant.state === "active" && !remoteControl ? (
        <div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setRevoking(true)}
            data-testid="anet-grant-revoke"
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
            {intl.formatMessage({ id: "anetLink.collaborators.revoke" })}
          </Button>
        </div>
      ) : null}
      <AlertDialog open={revoking} onOpenChange={setRevoking}>
        <AlertDialogContent data-testid="anet-grant-revoke-confirm">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {intl.formatMessage(
                { id: "anetLink.collaborators.revokeConfirm.title" },
                { name: grant.label },
              )}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {intl.formatMessage(
                { id: "anetLink.collaborators.revokeConfirm.description" },
                { name: grant.label },
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              {intl.formatMessage({ id: "anetLink.collaborators.revokeConfirm.keep" })}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setRevoking(false);
                void revoke();
              }}
              data-testid="anet-grant-revoke-confirm-action"
            >
              {intl.formatMessage({ id: "anetLink.collaborators.revokeConfirm.action" })}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </ANetDetailPanel>
  );
}
