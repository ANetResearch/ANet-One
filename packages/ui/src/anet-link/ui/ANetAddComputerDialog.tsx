import { ChevronRight, Monitor, Users } from "lucide-react";
import { useEffect, useId, useState } from "react";
import type { ANetInboxComputer } from "@/anet-link/contract.js";
import { InfoHint, TitleWithHint } from "@/components/InfoHint.js";
import { Button } from "@/components/ui/button.js";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible.js";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.js";
import { Input } from "@/components/ui/input.js";
import { Label } from "@/components/ui/label.js";
import { Spinner } from "@/components/ui/spinner.js";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.js";
import { toast } from "@/components/ui/toast.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import type { ANetComputersController } from "@/anet-link/app/useANetComputers.js";
import { useNowSeconds } from "@/anet-link/app/useNowSeconds.js";
import {
  ANET_INBOX_DOWNLOAD_COMMANDS,
  ANET_INBOX_PAIR_COMMAND,
  ANET_INBOX_SETUP_COMMANDS,
  cleanInboxName,
  computerRefusalMessageId,
  isComputerNameValid,
  isInboxAid,
  joinTextViewOf,
} from "@/anet-link/domain/computers.js";
import { ANetCopyButton } from "@/anet-link/ui/ANetCopyButton.js";

/** A block of shell commands with one copy button for all of them. */
export function ANetCommandBlock({
  commands,
  testId,
}: {
  commands: readonly string[];
  testId: string;
}) {
  return (
    <div className="flex min-w-0 items-start gap-2 rounded-lg border border-border bg-surface py-1 pr-1 pl-3">
      <pre
        className="min-w-0 flex-1 overflow-x-auto py-1 font-mono text-ui-sm whitespace-pre text-foreground"
        data-testid={testId}
      >
        {commands.join("\n")}
      </pre>
      <ANetCopyButton
        value={commands.join("\n")}
        copyLabelId="anetLink.computers.copyCommands"
        copiedLabelId="anetLink.computers.commandsCopied"
        testId={`${testId}-copy`}
      />
    </div>
  );
}

function Step({
  title,
  hint,
  children,
}: {
  title: string;
  /** What the step's commands do, shown from an (i) after the title. */
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex min-w-0 flex-col gap-2">
      <h3 className="text-ui-base font-medium text-foreground">
        <TitleWithHint hint={hint}>{title}</TitleWithHint>
      </h3>
      {children}
    </section>
  );
}

/**
 * The owner's other computer: the pairing text in a labelled field, its confirmation, Join; the
 * steps that produce the text on the other computer are collapsed below.
 */
export function OwnComputerForm({
  controller,
  computers,
  nowSeconds,
  onDone,
}: {
  controller: ANetComputersController;
  computers: readonly ANetInboxComputer[];
  nowSeconds: number;
  onDone: () => void;
}) {
  const { intl, locale } = useANetOneIntl();
  const textId = useId();
  const [text, setText] = useState("");
  const [joining, setJoining] = useState(false);
  const [refusal, setRefusal] = useState<{ reason: string | null; detail: string | null } | null>(
    null,
  );
  const view = joinTextViewOf(text, { nowSeconds, ownAid: controller.ownAid, computers });
  const remaining =
    view.kind === "ready" && view.remainingSeconds !== null
      ? new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(
          view.remainingSeconds < 120
            ? view.remainingSeconds
            : Math.ceil(view.remainingSeconds / 60),
          view.remainingSeconds < 120 ? "second" : "minute",
        )
      : null;

  const join = async () => {
    if (view.kind !== "ready") return;
    setJoining(true);
    setRefusal(null);
    try {
      const outcome = await controller.join(text);
      if (outcome.kind === "failed") {
        toast(intl.formatMessage({ id: "anetLink.computers.actionFailed" }));
        return;
      }
      if (outcome.kind === "offline") {
        setRefusal({ reason: "offline", detail: null });
        return;
      }
      if (outcome.result.outcome === "refused") {
        setRefusal({ reason: outcome.result.reason, detail: outcome.result.detail });
        return;
      }
      toast(
        intl.formatMessage(
          { id: "anetLink.computers.joined" },
          { name: outcome.result.computer?.name ?? view.name ?? view.aid },
        ),
      );
      onDone();
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex min-w-0 flex-col gap-1.5">
        <div className="flex items-center gap-1.5">
          <Label htmlFor={textId}>
            {intl.formatMessage({ id: "anetLink.computers.addDialog.paste.label" })}
          </Label>
          <InfoHint>
            {intl.formatMessage({ id: "anetLink.computers.addDialog.paste.hint" })}
          </InfoHint>
        </div>
        <Input
          id={textId}
          value={text}
          spellCheck={false}
          autoComplete="off"
          className="font-mono"
          placeholder="anet-inbox:1;aid=…;code=…;name=…;exp=…"
          onChange={(event) => {
            setText(event.target.value);
            setRefusal(null);
          }}
          data-testid="anet-join-text"
        />
        {view.kind === "problem" ? (
          <p className="text-ui-sm text-foreground" role="alert" data-testid="anet-join-problem">
            {intl.formatMessage({ id: `anetLink.computers.addDialog.problem.${view.problem}` })}
          </p>
        ) : null}
      </div>
      {view.kind === "ready" ? (
        <div
          className="flex min-w-0 flex-col gap-2 rounded-lg border border-border px-3 py-3"
          data-testid="anet-join-confirm"
        >
          <span className="text-ui-sm text-foreground-subtle">
            {intl.formatMessage({ id: "anetLink.computers.addDialog.confirm.title" })}
          </span>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-ui-base">
            <dt className="text-foreground-subtle">
              {intl.formatMessage({ id: "anetLink.computers.addDialog.confirm.name" })}
            </dt>
            <dd className="min-w-0 break-words text-foreground">
              {view.name ??
                intl.formatMessage({ id: "anetLink.computers.addDialog.confirm.unnamed" })}
            </dd>
            <dt className="text-foreground-subtle">
              {intl.formatMessage({ id: "anetLink.computers.addDialog.confirm.aid" })}
            </dt>
            <dd className="min-w-0 font-mono text-ui-sm break-all text-foreground">{view.aid}</dd>
          </dl>
          {remaining ? (
            <span className="text-ui-sm text-foreground-subtle">
              {intl.formatMessage(
                { id: "anetLink.computers.addDialog.confirm.remaining" },
                { time: remaining },
              )}
            </span>
          ) : null}
          <span className="text-ui-sm text-foreground-subtle">
            {view.already
              ? intl.formatMessage(
                  { id: "anetLink.computers.addDialog.confirm.already" },
                  { name: view.already.name },
                )
              : intl.formatMessage({ id: "anetLink.computers.addDialog.confirm.compare" })}
          </span>
        </div>
      ) : null}
      {refusal ? <RefusalText refusal={refusal} /> : null}
      <Collapsible className="flex min-w-0 flex-col gap-3 rounded-lg border border-border px-3 py-2">
        <CollapsibleTrigger
          className="group flex w-full items-center gap-1.5 text-left text-ui-sm font-medium text-foreground"
          data-testid="anet-join-setup-toggle"
        >
          <ChevronRight
            className="size-3.5 shrink-0 text-foreground-subtle transition-transform group-data-[state=open]:rotate-90"
            aria-hidden="true"
          />
          {intl.formatMessage({ id: "anetLink.computers.addDialog.setup.toggle" })}
        </CollapsibleTrigger>
        <CollapsibleContent className="flex min-w-0 flex-col gap-5 pb-2">
          <Step
            title={intl.formatMessage({ id: "anetLink.computers.addDialog.install.title" })}
            hint={intl.formatMessage({ id: "anetLink.computers.addDialog.install.hint" })}
          >
            <p className="text-ui-sm text-foreground-subtle">
              {intl.formatMessage({ id: "anetLink.computers.addDialog.install.text" })}
            </p>
            <ANetCommandBlock
              commands={ANET_INBOX_DOWNLOAD_COMMANDS}
              testId="anet-install-commands"
            />
            <p className="text-ui-sm text-foreground-subtle">
              {intl.formatMessage({ id: "anetLink.computers.addDialog.install.setup" })}
            </p>
            <ANetCommandBlock commands={ANET_INBOX_SETUP_COMMANDS} testId="anet-setup-commands" />
            <p className="text-ui-sm text-foreground-subtle">
              {intl.formatMessage({ id: "anetLink.computers.addDialog.install.withANetOne" })}
            </p>
          </Step>
          <Step
            title={intl.formatMessage({ id: "anetLink.computers.addDialog.pair.title" })}
            hint={intl.formatMessage({ id: "anetLink.computers.addDialog.pair.text" })}
          >
            <ANetCommandBlock commands={[ANET_INBOX_PAIR_COMMAND]} testId="anet-pair-command" />
          </Step>
        </CollapsibleContent>
      </Collapsible>
      <DialogFooter>
        <Button
          type="button"
          disabled={view.kind !== "ready" || joining}
          onClick={() => void join()}
          data-testid="anet-join"
        >
          {joining ? <Spinner className="size-4" /> : null}
          {intl.formatMessage({
            id: joining
              ? "anetLink.computers.addDialog.joining"
              : "anetLink.computers.addDialog.join",
          })}
        </Button>
      </DialogFooter>
    </div>
  );
}

function RefusalText({ refusal }: { refusal: { reason: string | null; detail: string | null } }) {
  const { intl } = useANetOneIntl();
  return (
    <div className="flex flex-col gap-1" role="alert" data-testid="anet-computer-refusal">
      <p className="text-ui-sm text-foreground">
        {refusal.reason === "offline"
          ? intl.formatMessage({ id: "anetLink.computers.offline" })
          : intl.formatMessage(
              { id: computerRefusalMessageId(refusal.reason) },
              { reason: refusal.reason ?? "unknown" },
            )}
      </p>
      {refusal.detail ? (
        <p className="text-ui-xs break-words text-foreground-subtle">{refusal.detail}</p>
      ) : null}
    </div>
  );
}

/** Another person's computer, by its AID, after that person made a collaborator grant for this one. */
function PeerComputerForm({
  controller,
  computers,
  onDone,
}: {
  controller: ANetComputersController;
  computers: readonly ANetInboxComputer[];
  onDone: () => void;
}) {
  const { intl } = useANetOneIntl();
  const aidId = useId();
  const nameId = useId();
  const [aid, setAid] = useState("");
  const [name, setName] = useState("");
  const [adding, setAdding] = useState(false);
  const [refusal, setRefusal] = useState<{ reason: string | null; detail: string | null } | null>(
    null,
  );
  const trimmedAid = aid.trim();
  const aidProblem =
    trimmedAid === ""
      ? null
      : !isInboxAid(trimmedAid)
        ? "invalid"
        : trimmedAid === controller.ownAid
          ? "own"
          : null;
  const already = computers.find((computer) => computer.aid === trimmedAid) ?? null;
  const nameProblem = name.trim() !== "" && !isComputerNameValid(name);
  const ready =
    trimmedAid !== "" && aidProblem === null && name.trim() !== "" && !nameProblem && !already;

  const add = async () => {
    if (!ready) return;
    setAdding(true);
    setRefusal(null);
    try {
      const outcome = await controller.addPeer(trimmedAid, cleanInboxName(name));
      if (outcome.kind === "failed") {
        toast(intl.formatMessage({ id: "anetLink.computers.actionFailed" }));
        return;
      }
      if (outcome.kind === "offline") {
        setRefusal({ reason: "offline", detail: null });
        return;
      }
      if (outcome.result.outcome === "refused") {
        setRefusal({ reason: outcome.result.reason, detail: outcome.result.detail });
        return;
      }
      toast(
        intl.formatMessage(
          { id: "anetLink.computers.addDialog.peer.added" },
          { name: cleanInboxName(name) },
        ),
      );
      onDone();
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <p className="text-ui-sm text-foreground-subtle">
        {intl.formatMessage({ id: "anetLink.computers.addDialog.peer.text" })}
      </p>
      {controller.ownAid ? (
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-ui-sm text-foreground-subtle">
            {intl.formatMessage({ id: "anetLink.computers.ownAid" })}
          </span>
          <div className="flex min-w-0 items-center gap-2 rounded-lg border border-border bg-surface py-1 pr-1 pl-3">
            <code className="min-w-0 flex-1 font-mono text-ui-sm break-all text-foreground">
              {controller.ownAid}
            </code>
            <ANetCopyButton
              value={controller.ownAid}
              copyLabelId="anetLink.computers.copyAid"
              copiedLabelId="anetLink.computers.aidCopied"
              testId="anet-own-aid-copy"
            />
          </div>
        </div>
      ) : null}
      <div className="flex min-w-0 flex-col gap-1.5">
        <Label htmlFor={aidId}>
          {intl.formatMessage({ id: "anetLink.computers.addDialog.peer.aid" })}
        </Label>
        <Input
          id={aidId}
          value={aid}
          spellCheck={false}
          autoComplete="off"
          className="font-mono"
          placeholder="bafy…"
          onChange={(event) => {
            setAid(event.target.value);
            setRefusal(null);
          }}
          data-testid="anet-peer-aid"
        />
        {aidProblem ? (
          <p className="text-ui-sm text-foreground" role="alert">
            {intl.formatMessage({
              id:
                aidProblem === "own"
                  ? "anetLink.computers.addDialog.peer.aidOwn"
                  : "anetLink.computers.addDialog.peer.aidInvalid",
            })}
          </p>
        ) : already ? (
          <p className="text-ui-sm text-foreground" role="alert">
            {intl.formatMessage(
              { id: "anetLink.computers.addDialog.peer.aidAlready" },
              { name: already.name },
            )}
          </p>
        ) : null}
      </div>
      <div className="flex min-w-0 flex-col gap-1.5">
        <Label htmlFor={nameId}>
          {intl.formatMessage({ id: "anetLink.computers.addDialog.peer.name" })}
        </Label>
        <Input
          id={nameId}
          value={name}
          onChange={(event) => setName(event.target.value)}
          data-testid="anet-peer-name"
        />
        {nameProblem ? (
          <p className="text-ui-sm text-foreground" role="alert">
            {intl.formatMessage({ id: "anetLink.computers.addDialog.peer.nameInvalid" })}
          </p>
        ) : null}
      </div>
      <p className="text-ui-sm text-foreground-subtle">
        {intl.formatMessage({ id: "anetLink.computers.addDialog.peer.limits" })}
      </p>
      {refusal ? <RefusalText refusal={refusal} /> : null}
      <DialogFooter>
        <Button
          type="button"
          disabled={!ready || adding}
          onClick={() => void add()}
          data-testid="anet-peer-add"
        >
          {adding ? <Spinner className="size-4" /> : null}
          {intl.formatMessage({ id: "anetLink.computers.addDialog.peer.add" })}
        </Button>
      </DialogFooter>
    </div>
  );
}

/**
 * "Add a computer" (specs/anet-inbox-link.md, "Other computers"): the owner's other computer joins
 * with the pairing text it shows; another person's computer is added by its AID after that person
 * made a collaborator grant for this computer.
 */
export function ANetAddComputerDialog({
  open,
  onOpenChange,
  controller,
  computers,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  controller: ANetComputersController;
  computers: readonly ANetInboxComputer[];
}) {
  const { intl } = useANetOneIntl();
  // The pairing window's remaining time is shown to the second while the dialog is open.
  const nowSeconds = useNowSeconds(1_000, open);
  const [kind, setKind] = useState<"own" | "peer">("own");
  const [generation, setGeneration] = useState(0);
  // Each opening starts with empty fields.
  useEffect(() => {
    if (open) setGeneration((value) => value + 1);
  }, [open]);
  const close = () => onOpenChange(false);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="flex max-h-[85vh] flex-col gap-4 sm:max-w-2xl"
        aria-describedby={undefined}
        data-testid="anet-add-computer"
      >
        <DialogHeader className="flex-row items-center gap-1.5">
          <DialogTitle>{intl.formatMessage({ id: "anetLink.computers.add" })}</DialogTitle>
          <InfoHint>
            {intl.formatMessage({ id: "anetLink.computers.addDialog.description" })}
          </InfoHint>
        </DialogHeader>
        <Tabs
          value={kind}
          onValueChange={(value) => setKind(value === "peer" ? "peer" : "own")}
          className="min-h-0 flex-1 gap-4"
        >
          <TabsList className="max-w-full overflow-x-auto">
            <TabsTrigger value="own" data-testid="anet-add-computer-own">
              <Monitor className="size-3.5" aria-hidden="true" />
              {intl.formatMessage({ id: "anetLink.computers.addDialog.own" })}
            </TabsTrigger>
            <TabsTrigger value="peer" data-testid="anet-add-computer-peer">
              <Users className="size-3.5" aria-hidden="true" />
              {intl.formatMessage({ id: "anetLink.computers.addDialog.peer" })}
            </TabsTrigger>
          </TabsList>
          <div className="min-h-0 flex-1 overflow-y-auto pr-1">
            <TabsContent value="own">
              <OwnComputerForm
                key={generation}
                controller={controller}
                computers={computers}
                nowSeconds={nowSeconds}
                onDone={close}
              />
            </TabsContent>
            <TabsContent value="peer">
              <PeerComputerForm
                key={generation}
                controller={controller}
                computers={computers}
                onDone={close}
              />
            </TabsContent>
          </div>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
