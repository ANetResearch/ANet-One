import { Play, Send } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type {
  ANetInboxAsk,
  ANetInboxComputerRef,
  ANetInboxSessionTurn,
  IANetInboxService,
} from "@/anet-link/contract.js";
import { InfoHint } from "@/components/InfoHint.js";
import { Button } from "@/components/ui/button.js";
import { Spinner } from "@/components/ui/spinner.js";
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
import { sessionOpenAsksOf } from "@/anet-link/domain/taskList.js";
import { isTaskMessageValid } from "@/anet-link/domain/tasks.js";
import { ANetAskItem, useANetAnswerSubmit } from "@/anet-link/ui/ANetAskItem.js";
import { ANetMarkdown } from "@/anet-link/ui/ANetMarkdown.js";
import { useClockTime } from "@/anet-link/ui/ANetSessionStatus.js";
import { useRemoteRequestFocus } from "@/anet-link/app/remoteRequestFocus.js";
import { cn } from "@/components/lib/utils.js";
import { TaskStateIcon, remoteSessionStateOf, type TaskState } from "@/task-list/index.js";
import {
  ANetTranscriptNoticeLine,
  ANetTranscriptView,
  ANetTurnDivider,
} from "@/anet-link/ui/ANetTranscriptView.js";
import { ANetVisibleText } from "@/anet-link/ui/ANetVisibleText.js";
import { revealInvisibleText } from "@/components/ai-elements/message.js";
import {
  ANetMessagesNotAllowedLine,
  ANetNotSharedLine,
} from "@/anet-link/ui/ANetSessionPaneParts.js";

/** Message id of a state's label (section 6.1). */
const TASK_STATE_MESSAGE: Record<TaskState, string> = {
  "needs-you": "tasks.state.needsYou",
  working: "tasks.state.working",
  done: "tasks.state.done",
  failed: "tasks.state.failed",
};

/** How long a request opened from Needs you or a notification stays outlined. */
const REQUEST_OUTLINE_MS = 2_000;

/** Near the bottom of the scrolled turns, in pixels. */
const EDGE_PX = 48;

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

/**
 * A turn as conversation when the transcript cannot be read: its header, the owner's prompt and
 * the result, as Markdown.
 */
function TurnSummary({
  turn,
  nowSeconds,
  onOpen,
}: {
  turn: ANetInboxSessionTurn;
  nowSeconds: number;
  onOpen: (() => void) | null;
}) {
  const { intl } = useANetOneIntl();
  return (
    <li
      className="flex min-w-0 flex-col gap-2.5"
      data-testid="anet-session-turn"
      data-turn={turn.n}
    >
      <ANetTurnDivider n={turn.n} turn={turn} nowSeconds={nowSeconds} onOpen={onOpen} />
      {turn.prompt ? (
        <div className="flex min-w-0 flex-col items-end">
          <span className="sr-only">
            {`${intl.formatMessage({ id: "anetLink.sessions.turn.prompt" })}: `}
          </span>
          <ANetMarkdown
            className="max-w-[85%] rounded-lg bg-surface px-3 py-2 text-foreground"
            text={turn.prompt}
            testId="anet-session-prompt"
          />
        </div>
      ) : (
        <p className="text-ui-base font-medium break-words text-foreground">
          <ANetVisibleText text={turn.title} />
        </p>
      )}
      {turn.result ? (
        <ANetMarkdown className="text-foreground" text={turn.result} testId="anet-session-result" />
      ) : null}
    </li>
  );
}

/**
 * One session in the Tasks destination (contract 1.2), as one continuous view: its open requests
 * with their answer forms at the top, then the conversation (the compact transcript, each turn
 * introduced by its header with status and milestones; the turns' prompts and results when the
 * transcript cannot be read), and the message box at the bottom, which continues an ended session
 * on its computer when ANet Inbox allows it. The stored copy is shown at once and labelled with its
 * time while the computer cannot be reached.
 */
export function ANetSessionPane({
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
  /** The destination and the window are visible. */
  visible: boolean;
  nowSeconds: number;
  inbox: Pick<ANetInboxController, "answer" | "answering">;
  remoteControl: boolean;
  canAllowHighRisk: boolean;
  /** Opens a turn as a task (its full timeline and actions); null for none. */
  onOpenTask: ((computer: string | null, task: string) => void) | null;
}) {
  const { intl } = useANetOneIntl();
  const clock = useClockTime();
  const submit = useANetAnswerSubmit(inbox);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const turnsScroller = useRef<HTMLDivElement | null>(null);
  // A request opened from Needs you, a notification or a deep link: scrolled into view and
  // outlined for 2 s once this task shows it (2.4.1).
  const [requestFocus, clearRequestFocus] = useRemoteRequestFocus();
  const [outlinedAsk, setOutlinedAsk] = useState<string | null>(null);
  const turnsAtBottom = useRef(true);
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
      open: selected !== null,
      visible,
      status,
      blockedBySession: notice !== null,
      cache: transcriptCache,
    },
  );
  const transcriptNotice = session
    ? transcriptNoticeOf(transcript.reason, { transcript: session.transcript, derived })
    : null;
  const turns = useMemo(
    () =>
      selected && selected.session === null && selected.turns.length === 0
        ? selected.fallbackTurns
        : (selected?.turns ?? []),
    [selected],
  );
  const turnsByNumber = useMemo(() => new Map(turns.map((turn) => [turn.n, turn])), [turns]);
  const oldestFirst = useMemo(() => [...turns].sort((a, b) => a.n - b.n), [turns]);
  const composer = session ? sessionComposerOf(session) : { kind: "none" as const };
  const asOf =
    reach && isUnreachableReason(reach.failing) && reach.lastOkAt !== null
      ? intl.formatMessage(
          { id: "anetLink.sessions.asOf" },
          { time: clock(reach.lastOkAt, nowSeconds) },
        )
      : null;
  const inboxOf = computerAid ?? "";
  const openAsks = sessionOpenAsksOf({
    asks,
    inbox: inboxOf,
    session,
    turns,
    nowSeconds,
  });
  const focusedAsk =
    requestFocus &&
    openAsks.some((ask) => ask.inbox === requestFocus.inbox && ask.id === requestFocus.id)
      ? `${requestFocus.inbox}:${requestFocus.id}`
      : null;
  useEffect(() => {
    if (focusedAsk === null) return;
    setOutlinedAsk(focusedAsk);
    clearRequestFocus();
  }, [clearRequestFocus, focusedAsk]);
  useEffect(() => {
    if (outlinedAsk === null) return;
    const timer = setTimeout(() => setOutlinedAsk(null), REQUEST_OUTLINE_MS);
    return () => clearTimeout(timer);
  }, [outlinedAsk]);
  const openTurn =
    onOpenTask === null
      ? undefined
      : (turn: ANetInboxSessionTurn) => onOpenTask(computerAid, turn.task);

  // The turns shown in place of the transcript follow the newest one, like the conversation.
  const lastTurn = oldestFirst.at(-1)?.n ?? null;
  useLayoutEffect(() => {
    const element = turnsScroller.current;
    if (element && turnsAtBottom.current) element.scrollTop = element.scrollHeight;
  }, [lastTurn, transcriptNotice]);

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

  if (!selected) return null;
  const place = session ? sessionPlaceOf(session) : null;
  const latestTurn = oldestFirst.at(-1) ?? null;
  const taskState = session
    ? remoteSessionStateOf({
        session,
        openRequests: openAsks.length,
        subtasks: session.children ?? null,
        lastTurnState:
          latestTurn && (session.task === null || latestTurn.task === session.task)
            ? latestTurn.state
            : null,
      })
    : null;

  return (
    <section
      className="flex h-full min-h-0 min-w-0 flex-col gap-3"
      data-testid="anet-session-detail"
      data-status={status}
      data-stored={selected.stored ? "true" : "false"}
      aria-label={session ? revealInvisibleText(session.title) : undefined}
    >
      <header className="flex min-w-0 flex-col gap-1.5">
        <h3 className="text-ui-lg font-semibold break-words text-foreground">
          {session ? (
            <ANetVisibleText text={session.title} />
          ) : (
            intl.formatMessage({ id: "anetLink.sessions.loading" })
          )}
        </h3>
        {session && taskState ? (
          // The task screen's place line (2.5.1, 2.6.2): "{place} · {project} · {state}", with the
          // same state as the task's row in the list.
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-ui-sm text-foreground-subtle">
            <p
              className="flex min-w-0 items-center gap-1.5"
              data-testid="anet-session-place"
              data-task-state={taskState.state}
            >
              <TaskStateIcon state={taskState.state} label={false} className="size-3.5" />
              <span className="min-w-0 truncate">
                {intl.formatMessage(
                  { id: "taskScreen.placeLine" },
                  {
                    place: computer
                      ? computer.name
                      : intl.formatMessage({ id: "tasks.place.thisComputer" }),
                    project: place ?? intl.formatMessage({ id: "tasks.noProject" }),
                    state: intl.formatMessage({ id: TASK_STATE_MESSAGE[taskState.state] }),
                  },
                )}
              </span>
              {taskState.state === "failed" && taskState.canContinue ? (
                <span className="shrink-0">
                  {`· ${intl.formatMessage({ id: "tasks.detail.canContinue" })}`}
                </span>
              ) : null}
            </p>
            {asOf ? <span data-testid="anet-session-as-of">{asOf}</span> : null}
          </div>
        ) : null}
      </header>
      <div className="flex min-h-0 flex-1 flex-col" data-testid="anet-session-conversation">
        {transcriptNotice ? (
          <div className="flex min-h-0 flex-1 flex-col gap-2">
            {transcriptNotice === "off" ? (
              <ANetNotSharedLine />
            ) : (
              <ANetTranscriptNoticeLine notice={transcriptNotice} computer={computerName} />
            )}
            <div
              ref={turnsScroller}
              className="min-h-0 flex-1 overflow-y-auto pr-1"
              onScroll={(event) => {
                const element = event.currentTarget;
                turnsAtBottom.current =
                  element.scrollHeight - element.scrollTop - element.clientHeight < EDGE_PX;
              }}
            >
              {!selected.loaded && turns.length === 0 ? (
                <div className="flex items-center gap-2 text-ui-sm text-foreground-subtle">
                  <Spinner className="size-3.5" />
                  {intl.formatMessage({ id: "anetLink.sessions.loading" })}
                </div>
              ) : turns.length === 0 ? (
                <p
                  className="text-ui-base text-foreground-subtle"
                  data-testid="anet-session-unread"
                >
                  {unreadable()}
                </p>
              ) : (
                <ul className="flex min-w-0 flex-col gap-4" data-testid="anet-session-turns">
                  {selected.more ? (
                    <li className="flex justify-center">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={selected.loadingOlder}
                        onClick={() => {
                          turnsAtBottom.current = false;
                          void sessions.loadOlderTurns();
                        }}
                        data-testid="anet-session-older-turns"
                      >
                        {selected.loadingOlder ? <Spinner className="size-3" /> : null}
                        {intl.formatMessage({ id: "anetLink.sessions.turns.older" })}
                      </Button>
                    </li>
                  ) : null}
                  {oldestFirst.map((turn) => (
                    <TurnSummary
                      key={turn.task}
                      turn={turn}
                      nowSeconds={nowSeconds}
                      onOpen={openTurn ? () => openTurn(turn) : null}
                    />
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : (
          <ANetTranscriptView
            controller={transcript}
            notice={null}
            computer={computerName}
            nowSeconds={nowSeconds}
            turns={turnsByNumber}
            {...(openTurn ? { onOpenTurn: openTurn } : {})}
          />
        )}
      </div>
      {/* ia-o2: the requests of the task come at the end of its conversation (ia-spec 2.6.2). */}
      {openAsks.length > 0 ? (
        <ul
          className="flex max-h-[45%] min-h-0 shrink-0 flex-col gap-2 overflow-y-auto"
          data-testid="anet-session-asks"
        >
          {openAsks.map((ask) => (
            <li
              key={`${ask.inbox}:${ask.id}`}
              ref={
                focusedAsk === `${ask.inbox}:${ask.id}`
                  ? (element) => element?.scrollIntoView({ block: "nearest" })
                  : undefined
              }
              className={cn(
                "rounded-lg border border-border px-3 py-3 transition-[outline-color] duration-fast",
                outlinedAsk === `${ask.inbox}:${ask.id}` &&
                  "outline-2 outline-offset-0 outline-foreground",
              )}
              data-testid="anet-session-ask"
              data-request-key={`${ask.inbox}:${ask.id}`}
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
                  void submit(target, input).then((answered) => answered && void sessions.refresh())
                }
              />
            </li>
          ))}
        </ul>
      ) : null}
      {session && composer.kind !== "none" ? (
        <div className="flex shrink-0 flex-col gap-2 border-t border-border pt-3">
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
      {session && composer.kind === "none" ? <ANetMessagesNotAllowedLine /> : null}
    </section>
  );
}
