import { CornerDownRight, Play, Send, SquareArrowOutUpRight, Wrench } from "lucide-react";
import { useState } from "react";
import type {
  ANetInboxAsk,
  ANetInboxComputerRef,
  ANetInboxSessionTurn,
  IANetInboxService,
} from "@/anet-link/contract.js";
import { InfoHint } from "@/components/InfoHint.js";
import { Button } from "@/components/ui/button.js";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.js";
import { Spinner } from "@/components/ui/spinner.js";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.js";
import { Textarea } from "@/components/ui/textarea.js";
import { toast } from "@/components/ui/toast.js";
import { useANetOneIntl, type IntlInstance } from "@/i18n/IntlProvider.js";
import type { ANetInboxController } from "@/anet-link/app/useANetInbox.js";
import type {
  ANetSessionSendResult,
  ANetSessionsController,
  ANetSessionSourceState,
} from "@/anet-link/app/useANetSessions.js";
import { useANetTranscript, type ANetTranscriptCache } from "@/anet-link/app/useANetTranscript.js";
import { describeAsk } from "@/anet-link/domain/asks.js";
import { remoteTaskRefusalMessageId } from "@/anet-link/domain/remoteTasks.js";
import {
  isUnreachableReason,
  resumeFeedbackOf,
  sessionComposerOf,
  sessionPlaceOf,
  sessionStatusOf,
  transcriptNoticeOf,
  type ANetComputerReach,
} from "@/anet-link/domain/sessions.js";
import { isAskOpen, isTaskMessageValid, taskAppOf } from "@/anet-link/domain/tasks.js";
import { ANetAskItem, useANetAnswerSubmit } from "@/anet-link/ui/ANetApprovalsSection.js";
import { ANetSessionComputer } from "@/anet-link/ui/ANetSessionRow.js";
import { ANetSessionStatusLabel, useClockTime } from "@/anet-link/ui/ANetSessionStatus.js";
import { ANetTaskStatusLabel, useRelativeTime } from "@/anet-link/ui/ANetTaskStatus.js";
import { ANetTranscriptView } from "@/anet-link/ui/ANetTranscriptView.js";

type SessionTab = "turns" | "conversation";

/** The feedback of the message box, as one line; null when the result needs none. */
function sendFeedback(
  result: ANetSessionSendResult,
  computer: string,
  intl: IntlInstance,
): string | null {
  switch (result.kind) {
    case "resume": {
      const feedback = resumeFeedbackOf(result.result, computer);
      return intl.formatMessage({ id: feedback.id }, feedback.values);
    }
    case "remote":
      return result.result.outcome === "refused"
        ? intl.formatMessage(
            { id: remoteTaskRefusalMessageId(result.result.reason) },
            { reason: result.result.reason ?? "unknown" },
          )
        : intl.formatMessage({ id: "anetLink.remoteTasks.message.queued" }, { computer });
    case "message":
      if (result.result.outcome === "refused") {
        return intl.formatMessage(
          { id: "anetLink.tasks.message.refused" },
          { reason: result.result.reason ?? "unknown" },
        );
      }
      return result.result.outcome === "accepted"
        ? intl.formatMessage({ id: "anetLink.tasks.message.followup" })
        : null;
  }
}

function sendSucceeded(result: ANetSessionSendResult): boolean {
  return result.result.outcome !== "refused";
}

function TurnItem({
  turn,
  tool,
  asks,
  computer,
  nowSeconds,
  inbox,
  remoteControl,
  canAllowHighRisk,
  onAnswered,
  onOpenTask,
}: {
  turn: ANetInboxSessionTurn;
  /** The tool now running, for the open turn. */
  tool: string | null;
  asks: readonly ANetInboxAsk[];
  computer: ANetInboxComputerRef | null;
  nowSeconds: number;
  inbox: Pick<ANetInboxController, "answer" | "answering">;
  remoteControl: boolean;
  canAllowHighRisk: boolean;
  onAnswered: () => void;
  onOpenTask: (() => void) | null;
}) {
  const { intl } = useANetOneIntl();
  const relative = useRelativeTime();
  const submit = useANetAnswerSubmit(inbox);
  const open = asks.filter((ask) => isAskOpen({ ask, outcome: null }, nowSeconds));
  return (
    <li
      className="flex min-w-0 flex-col gap-2 rounded-lg border border-border px-3 py-3"
      data-testid="anet-session-turn"
      data-turn={turn.n}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-ui-sm text-foreground-subtle">
        <span className="font-medium text-foreground">
          {intl.formatMessage({ id: "anetLink.sessions.turn" }, { n: turn.n })}
        </span>
        {turn.origin === "system" ? (
          <span data-testid="anet-session-turn-system">
            {intl.formatMessage({ id: "anetLink.sessions.turn.system" })}
          </span>
        ) : null}
        <ANetTaskStatusLabel task={turn} />
        <span className="ml-auto shrink-0">{relative(turn.started, nowSeconds)}</span>
      </div>
      {turn.prompt ? (
        <p
          className="max-h-40 overflow-y-auto rounded-lg bg-surface px-3 py-2 text-ui-base break-words whitespace-pre-wrap text-foreground"
          data-testid="anet-session-prompt"
        >
          <span className="sr-only">
            {`${intl.formatMessage({ id: "anetLink.sessions.turn.prompt" })}: `}
          </span>
          {turn.prompt}
        </p>
      ) : (
        <p className="text-ui-base font-medium break-words text-foreground">{turn.title}</p>
      )}
      {turn.steps.length > 0 ? (
        <ol className="flex min-w-0 flex-col gap-0.5 text-ui-sm text-foreground-subtle">
          {turn.steps.map((step, index) => (
            <li key={`${index}:${step.text}`} className="flex min-w-0 items-start gap-1.5">
              <CornerDownRight className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              <span className="min-w-0 break-words">{step.text}</span>
              {step.n !== null && step.of !== null && step.of > 0 ? (
                <span className="shrink-0 tabular-nums">
                  {intl.formatMessage(
                    { id: "anetLink.tasks.progress" },
                    { n: Math.min(step.n, step.of), of: step.of },
                  )}
                </span>
              ) : null}
            </li>
          ))}
        </ol>
      ) : null}
      {tool ? (
        <p
          className="flex min-w-0 items-center gap-1.5 text-ui-sm text-foreground-subtle"
          data-testid="anet-session-turn-tool"
        >
          <Wrench className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="sr-only">
            {intl.formatMessage({ id: "anetLink.sessions.currentTool" })}
          </span>
          <span className="min-w-0 truncate font-mono">{tool}</span>
        </p>
      ) : null}
      {open.map((ask) => (
        <div
          key={`${ask.inbox}:${ask.id}`}
          className="rounded-lg border border-border px-3 py-3"
          data-testid="anet-session-ask"
        >
          <ANetAskItem
            ask={ask}
            view={describeAsk(ask, nowSeconds, {
              canAllowHighRisk,
              peer: computer?.peer === true,
            })}
            nowSeconds={nowSeconds}
            busy={inbox.answering.has(ask.id)}
            remoteControl={remoteControl}
            showSource={false}
            onSubmit={(target, input) =>
              void submit(target, input).then((answered) => answered && onAnswered())
            }
          />
        </div>
      ))}
      {turn.result ? (
        <p
          className="text-ui-base break-words whitespace-pre-wrap text-foreground"
          data-testid="anet-session-result"
        >
          {turn.result}
        </p>
      ) : null}
      {onOpenTask ? (
        <div className="flex justify-end">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onOpenTask}
            data-testid="anet-session-turn-open"
          >
            <SquareArrowOutUpRight className="size-3.5" aria-hidden="true" />
            {intl.formatMessage({ id: "anetLink.sessions.turn.details" })}
          </Button>
        </div>
      ) : null}
    </li>
  );
}

/**
 * The view of one session (contract 1.2): its turns with the prompt, steps, result and the tool
 * now running, open requests with their answer forms, the compact transcript in the conversation
 * view (read only while that view is open), and the message box, which continues an ended session
 * on its computer when ANet Inbox allows it.
 */
export function ANetSessionDialog({
  service,
  sessions,
  source,
  computer,
  localName,
  asks,
  transcriptCache,
  visible,
  nowSeconds,
  inbox,
  remoteControl,
  canAllowHighRisk,
  onOpenTask,
}: {
  service: IANetInboxService;
  sessions: ANetSessionsController;
  /** The sessions list of the selected session's computer. */
  source: ANetSessionSourceState | null;
  computer: ANetInboxComputerRef | null;
  /** This computer's ANet Inbox name. */
  localName: string | null;
  /** The panel's requests (this computer's and those of other computers). */
  asks: readonly ANetInboxAsk[];
  transcriptCache: ANetTranscriptCache;
  /** The page and the window are visible. */
  visible: boolean;
  nowSeconds: number;
  inbox: Pick<ANetInboxController, "answer" | "answering">;
  remoteControl: boolean;
  canAllowHighRisk: boolean;
  /** Opens a turn as a task (its full conversation and actions); null for none. */
  onOpenTask: ((computer: string | null, task: string) => void) | null;
}) {
  const { intl } = useANetOneIntl();
  const clock = useClockTime();
  const [tab, setTab] = useState<SessionTab>("turns");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const selected = sessions.selected;
  const session = selected?.session ?? selected?.summary ?? null;
  const computerAid = selected?.computer ?? null;
  const computerName =
    computer?.name ?? localName ?? intl.formatMessage({ id: "anetLink.sessions.thisComputer" });
  const readFailing = isUnreachableReason(selected?.reason) ? selected!.reason : null;
  const reach: ANetComputerReach | null = readFailing
    ? {
        lastOkAt: selected?.fetchedAt ?? source?.reach.lastOkAt ?? null,
        failing: readFailing,
      }
    : (source?.reach ?? null);
  const status = session ? sessionStatusOf(session, reach) : "idle";
  // A session built from task rows says nothing about its transcript until the Inbox answers for it.
  const derived = selected?.derived === true && selected.session === null;
  const notice = session
    ? transcriptNoticeOf(null, { transcript: session.transcript, derived })
    : null;
  const transcript = useANetTranscript(
    service,
    selected && session ? { computer: computerAid, session: session.id } : null,
    {
      open: selected !== null && tab === "conversation",
      visible,
      status,
      blockedBySession: notice !== null,
      cache: transcriptCache,
    },
  );
  const transcriptNotice = session
    ? transcriptNoticeOf(transcript.reason, { transcript: session.transcript, derived })
    : null;
  const turns =
    selected && selected.session === null && selected.turns.length === 0
      ? selected.fallbackTurns
      : (selected?.turns ?? []);
  const composer = session ? sessionComposerOf(session) : { kind: "none" as const };
  const asOf =
    reach && isUnreachableReason(reach.failing) && reach.lastOkAt !== null
      ? intl.formatMessage(
          { id: "anetLink.sessions.asOf" },
          { time: clock(reach.lastOkAt, nowSeconds) },
        )
      : null;
  const inboxOf = computerAid ?? "";
  // A turn's open requests; the latest turn also shows those the session lists as waiting.
  const asksOf = (turn: ANetInboxSessionTurn, latest: boolean) =>
    asks.filter(
      (ask) =>
        ask.inbox === inboxOf &&
        (turn.waiting.includes(ask.id) ||
          ask.taskId === turn.task ||
          (latest && session?.waiting.includes(ask.id) === true)),
    );
  const unreadable = (): string => {
    switch (selected?.reason) {
      case "unknown_session":
        return intl.formatMessage({ id: "anetLink.sessions.missing" });
      case "offline":
        return intl.formatMessage({ id: "anetLink.sessions.offline" });
      case "unsupported":
        return intl.formatMessage(
          { id: "anetLink.sessions.unsupported" },
          { computer: computerName },
        );
      default:
        return isUnreachableReason(selected?.reason)
          ? intl.formatMessage({ id: "anetLink.sessions.unreachable" }, { computer: computerName })
          : intl.formatMessage({ id: "anetLink.sessions.turns.empty" });
    }
  };

  const close = () => {
    sessions.close();
    setDraft("");
  };

  const send = async () => {
    if (!selected || composer.kind === "none" || !isTaskMessageValid(draft)) return;
    setSending(true);
    try {
      const outcome = await sessions.send(selected.computer, composer, draft.trim());
      if (outcome.kind === "failed") {
        toast(intl.formatMessage({ id: "anetLink.tasks.message.failed" }));
        return;
      }
      if (outcome.kind === "offline") {
        toast(intl.formatMessage({ id: "anetLink.sessions.offline" }));
        return;
      }
      const feedback = sendFeedback(outcome.result, computerName, intl);
      if (feedback) toast(feedback);
      if (sendSucceeded(outcome.result)) setDraft("");
    } finally {
      setSending(false);
    }
  };

  const app = session ? taskAppOf({ app: session.app }) : null;
  const place = session ? sessionPlaceOf(session) : null;

  return (
    <Dialog open={selected !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent
        className="flex h-[85vh] max-h-[85vh] flex-col gap-4 sm:max-w-3xl"
        data-testid="anet-session-detail"
        data-status={status}
      >
        <DialogHeader>
          <DialogTitle className="break-words">
            {session?.title ?? intl.formatMessage({ id: "anetLink.sessions.loading" })}
          </DialogTitle>
          <DialogDescription asChild>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-ui-sm text-foreground-subtle">
              {session ? (
                <>
                  <ANetSessionStatusLabel
                    status={status}
                    computer={computerName}
                    since={reach?.lastOkAt ?? null}
                    nowSeconds={nowSeconds}
                  />
                  <span className="inline-flex min-w-0 items-center gap-1.5">
                    <ANetSessionComputer computer={computer} localName={localName} />
                    {place ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{place}</span>
                      </>
                    ) : null}
                  </span>
                  <span>
                    {session.agent ??
                      intl.formatMessage({ id: `anetLink.tasks.app.${app ?? "other"}` })}
                  </span>
                  {session.turns > 0 ? (
                    <span className="tabular-nums">
                      {intl.formatMessage(
                        { id: "anetLink.sessions.turnCount" },
                        { count: session.turns },
                      )}
                    </span>
                  ) : null}
                  {asOf ? <span data-testid="anet-session-as-of">{asOf}</span> : null}
                </>
              ) : null}
            </div>
          </DialogDescription>
        </DialogHeader>
        <Tabs
          value={tab}
          onValueChange={(value) => setTab(value === "conversation" ? "conversation" : "turns")}
          className="min-h-0 flex-1 gap-3"
        >
          <TabsList>
            <TabsTrigger value="turns" data-testid="anet-session-tab-turns">
              {intl.formatMessage({ id: "anetLink.sessions.tab.turns" })}
            </TabsTrigger>
            <TabsTrigger value="conversation" data-testid="anet-session-tab-conversation">
              {intl.formatMessage({ id: "anetLink.sessions.tab.conversation" })}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="turns" className="min-h-0 flex-1 overflow-y-auto pr-1">
            {selected && !selected.loaded && turns.length === 0 ? (
              <div className="flex items-center gap-2 text-ui-sm text-foreground-subtle">
                <Spinner className="size-3.5" />
                {intl.formatMessage({ id: "anetLink.sessions.loading" })}
              </div>
            ) : turns.length === 0 ? (
              <p className="text-ui-base text-foreground-subtle" data-testid="anet-session-unread">
                {unreadable()}
              </p>
            ) : (
              <ul className="flex min-w-0 flex-col gap-3" data-testid="anet-session-turns">
                {turns.map((turn, index) => (
                  <TurnItem
                    key={turn.task}
                    turn={turn}
                    tool={
                      index === 0 && (session?.state === "working" || session?.state === "waiting")
                        ? (session.last?.tool ?? null)
                        : null
                    }
                    asks={asksOf(turn, index === 0)}
                    computer={computer}
                    nowSeconds={nowSeconds}
                    inbox={inbox}
                    remoteControl={remoteControl}
                    canAllowHighRisk={canAllowHighRisk}
                    onAnswered={() => void sessions.refresh()}
                    onOpenTask={
                      onOpenTask
                        ? () => {
                            close();
                            onOpenTask(computerAid, turn.task);
                          }
                        : null
                    }
                  />
                ))}
                {selected?.more ? (
                  <li className="flex justify-center">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={selected.loadingOlder}
                      onClick={() => void sessions.loadOlderTurns()}
                      data-testid="anet-session-older-turns"
                    >
                      {selected.loadingOlder ? <Spinner className="size-3" /> : null}
                      {intl.formatMessage({ id: "anetLink.sessions.turns.older" })}
                    </Button>
                  </li>
                ) : null}
              </ul>
            )}
          </TabsContent>
          <TabsContent value="conversation" className="flex min-h-0 flex-1 flex-col">
            <ANetTranscriptView
              controller={transcript}
              notice={transcriptNotice}
              computer={computerName}
              nowSeconds={nowSeconds}
            />
          </TabsContent>
        </Tabs>
        {session && composer.kind !== "none" ? (
          <div className="flex flex-col gap-2 border-t border-border pt-3">
            <div className="flex items-end gap-2">
              <Textarea
                value={draft}
                rows={2}
                className="min-h-16 flex-1 resize-y"
                aria-label={intl.formatMessage({ id: "anetLink.sessions.message.label" })}
                placeholder={intl.formatMessage({
                  id:
                    composer.kind === "resume"
                      ? "anetLink.sessions.message.placeholderResume"
                      : session.state === "working" || session.state === "waiting"
                        ? "anetLink.tasks.message.placeholder"
                        : "anetLink.sessions.message.placeholderIdle",
                })}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                    event.preventDefault();
                    void send();
                  }
                }}
                data-testid="anet-session-message"
              />
              {composer.kind === "resume" ? (
                <Button
                  type="button"
                  size="lg"
                  disabled={sending || !isTaskMessageValid(draft)}
                  onClick={() => void send()}
                  data-testid="anet-session-resume"
                >
                  {sending ? (
                    <Spinner className="size-4" />
                  ) : (
                    <Play className="size-4" aria-hidden="true" />
                  )}
                  {intl.formatMessage(
                    { id: "anetLink.sessions.resume.action" },
                    { computer: computerName },
                  )}
                </Button>
              ) : (
                <Button
                  type="button"
                  size="icon"
                  disabled={sending || !isTaskMessageValid(draft)}
                  aria-label={intl.formatMessage({ id: "anetLink.tasks.message.send" })}
                  onClick={() => void send()}
                  data-testid="anet-session-send"
                >
                  {sending ? (
                    <Spinner className="size-4" />
                  ) : (
                    <Send className="size-4" aria-hidden="true" />
                  )}
                </Button>
              )}
            </div>
            {session.state === "idle" || session.state === "ended" ? (
              <p className="flex items-center gap-1.5 text-ui-sm text-foreground-subtle">
                {intl.formatMessage({
                  id:
                    composer.kind === "resume"
                      ? "anetLink.sessions.resume.note"
                      : "anetLink.sessions.message.idleNote",
                })}
                <InfoHint>
                  {intl.formatMessage(
                    {
                      id:
                        composer.kind === "resume"
                          ? "anetLink.sessions.resume.hint"
                          : "anetLink.sessions.message.idleHint",
                    },
                    { computer: computerName },
                  )}
                </InfoHint>
              </p>
            ) : null}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
