import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { ANetInboxAsk, ANetInboxComputerRef } from "@/task-list/contract.js";
import { Button } from "@/components/ui/button.js";
import { cn } from "@/components/lib/utils.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { askKindOf, type NeedsYouRow, type RemoteTaskEntry } from "@/task-list/domain/merge.js";
import { formatRowTime } from "@/task-list/domain/rowTime.js";
import { placeLineOf } from "@/task-list/domain/sidebarView.js";
import type { NeedsYouLocalSource } from "@/task-list/app/useNeedsYou.js";
import { useTaskRowText } from "@/task-list/ui/rowText.js";

/** How long an answered request stays as one line before it leaves. */
export const ANSWERED_LINGER_MS = 2_000;
/** How long a request selected by a notification or a link keeps its outline. */
export const HIGHLIGHT_MS = 2_000;

/** What became of an Inbox request answered from a card (the answer controls report it). */
export type NeedsYouAnswerResult =
  | { readonly kind: "answered" }
  | { readonly kind: "failed"; readonly reason: string };

/** Why a card left the view: answered (here or on another device), or expired. */
export type NeedsYouCardExit = "answered" | "expired";

/** One card of the view: one request (Inbox) or one local task with its open requests. */
export type NeedsYouCard =
  | {
      readonly type: "local";
      readonly key: string;
      readonly row: Extract<NeedsYouRow, { type: "local" }>;
    }
  | {
      readonly type: "inbox";
      readonly key: string;
      readonly ask: ANetInboxAsk;
      readonly title: string;
      readonly project: string | null;
      readonly computerRef: ANetInboxComputerRef | null;
      readonly kind: NeedsYouRow["kind"];
      readonly target: RemoteTaskEntry["target"] | null;
      /** The subtask the request comes from (M6); the head then reads "{parent} › {subtask}". */
      readonly subtask: string | null;
    };

/** The cards of the view, oldest request first: requests of Inbox rows one by one. */
export function needsYouCardsOf(rows: readonly NeedsYouRow[]): NeedsYouCard[] {
  return rows.flatMap((row): NeedsYouCard[] => {
    switch (row.type) {
      case "local":
        return [{ type: "local", key: row.key, row }];
      case "ask":
        return [
          {
            type: "inbox",
            key: row.key,
            ask: row.ask,
            title: row.title,
            project: null,
            computerRef: null,
            kind: row.kind,
            target: null,
            subtask: null,
          },
        ];
      case "task":
        return row.asks.map((ask) => ({
          type: "inbox",
          key: `ask:${ask.inbox}:${ask.id}`,
          ask,
          title: row.title,
          project: row.project,
          computerRef: row.computerRef,
          // Each request has its own kind: an approval and a question of one task are two cards.
          kind: askKindOf(ask),
          target: row.target,
          subtask: row.subtask,
        }));
    }
  });
}

/** Why a card that has just left the view left: an Inbox request past its expiry expired. */
export function cardExitOf(card: NeedsYouCard, nowMs: number): NeedsYouCardExit {
  return card.type === "inbox" && card.ask.expires > 0 && card.ask.expires * 1000 <= nowMs
    ? "expired"
    : "answered";
}

interface Ghost {
  readonly card: NeedsYouCard;
  readonly index: number;
  readonly exit: NeedsYouCardExit;
}

/**
 * The cards shown: the current ones, and for 2 seconds each card that has just left (answered here,
 * on another device, or expired), collapsed to one line. Each card that leaves has its own timer, so
 * that cards leaving in quick succession all go after their 2 seconds.
 */
export function useLingeringCards(cards: readonly NeedsYouCard[]): {
  cards: readonly NeedsYouCard[];
  gone: ReadonlyMap<string, NeedsYouCardExit>;
} {
  const previous = useRef<readonly NeedsYouCard[]>(cards);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const [ghosts, setGhosts] = useState<ReadonlyMap<string, Ghost>>(() => new Map());
  useEffect(() => {
    const now = new Set(cards.map((card) => card.key));
    const left = previous.current
      .map((card, index) => ({ card, index }))
      .filter(({ card }) => !now.has(card.key));
    previous.current = cards;
    // A card that came back (the answer was not taken) is no longer a ghost.
    const returned = [...timers.current.keys()].filter((key) => now.has(key));
    for (const key of returned) {
      clearTimeout(timers.current.get(key));
      timers.current.delete(key);
    }
    if (left.length === 0 && returned.length === 0) return;
    const nowMs = Date.now();
    setGhosts((current) => {
      const next = new Map(current);
      for (const key of returned) next.delete(key);
      for (const item of left)
        next.set(item.card.key, { ...item, exit: cardExitOf(item.card, nowMs) });
      return next;
    });
    for (const { card } of left) {
      clearTimeout(timers.current.get(card.key));
      timers.current.set(
        card.key,
        setTimeout(() => {
          timers.current.delete(card.key);
          setGhosts((current) => {
            if (!current.has(card.key)) return current;
            const next = new Map(current);
            next.delete(card.key);
            return next;
          });
        }, ANSWERED_LINGER_MS),
      );
    }
  }, [cards]);
  useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const timer of pending.values()) clearTimeout(timer);
      pending.clear();
    };
  }, []);
  return useMemo(() => {
    const present = new Set(cards.map((card) => card.key));
    const merged = [...cards];
    const gone = new Map<string, NeedsYouCardExit>();
    for (const [key, { card, index, exit }] of ghosts) {
      if (present.has(key)) continue;
      merged.splice(Math.min(index, merged.length), 0, card);
      gone.set(key, exit);
    }
    return { cards: merged, gone };
  }, [cards, ghosts]);
}

/**
 * The Needs you view (2.4.1): one column of request cards, oldest first, at most 720 px wide. A
 * request of an Inbox (another computer, an Inbox agent) is answered in place; a request of a local
 * task names its kind and tool and opens the task, where it is answered. No filters.
 */
export function NeedsYouView({
  count,
  rows,
  local,
  showPlace,
  nowMs,
  highlight,
  renderInboxRequest,
  onOpenLocalTask,
  onOpenRemote,
}: {
  count: number;
  rows: readonly NeedsYouRow[];
  local: ReadonlyMap<string, NeedsYouLocalSource>;
  /** The owner has two or more computers: cards name the computer. */
  showPlace: boolean;
  nowMs: number;
  /**
   * The card selected by a notification, a link or a sidebar row (scrolled into view and outlined
   * for 2 seconds). A new object selects again; the card is outlined once it is shown.
   */
  highlight?: { readonly key: string } | null;
  /**
   * The answer controls of an Inbox request (anet-link's answer form). They report the outcome of an
   * answer through onResult: a refused or failed answer keeps the card with the error line.
   */
  renderInboxRequest(
    ask: ANetInboxAsk,
    onResult: (result: NeedsYouAnswerResult) => void,
  ): ReactNode;
  onOpenLocalTask(source: NeedsYouLocalSource): void;
  /** Opens the task of another computer; with a request, the detail scrolls to it. */
  onOpenRemote(target: RemoteTaskEntry["target"], ask?: ANetInboxAsk): void;
}) {
  const { intl, locale } = useANetOneIntl();
  const text = useTaskRowText();
  const current = useMemo(() => needsYouCardsOf(rows), [rows]);
  const { cards, gone } = useLingeringCards(current);
  const [failures, setFailures] = useState<ReadonlyMap<string, string>>(() => new Map());
  const reportResult = (key: string, result: NeedsYouAnswerResult) =>
    setFailures((current) => {
      if (result.kind === "answered" && !current.has(key)) return current;
      const next = new Map(current);
      if (result.kind === "failed") next.set(key, result.reason);
      else next.delete(key);
      return next;
    });
  const [outlined, setOutlined] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  // The selection waits until its card is shown (the sources may still be loading).
  const handledHighlight = useRef<{ readonly key: string } | null>(null);
  const highlightShown = highlight ? cards.some((card) => card.key === highlight.key) : false;
  useEffect(() => {
    if (!highlight || !highlightShown || handledHighlight.current === highlight) return;
    handledHighlight.current = highlight;
    setOutlined(highlight.key);
    const element = listRef.current?.querySelector(
      `[data-needs-you-card="${CSS.escape(highlight.key)}"]`,
    );
    element?.scrollIntoView?.({ block: "center" });
  }, [highlight, highlightShown]);
  useEffect(() => {
    if (outlined === null) return;
    const timer = setTimeout(() => setOutlined(null), HIGHLIGHT_MS);
    return () => clearTimeout(timer);
  }, [outlined]);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto" data-testid="needs-you-view">
      <div ref={listRef} className="mx-auto flex w-full max-w-[720px] flex-col gap-3 px-4 py-6">
        <header className="flex flex-col gap-0.5 pb-1">
          <h1 className="text-ui-xl font-semibold text-foreground">
            {intl.formatMessage({ id: "needsYou.title" })}
          </h1>
          <p className="text-ui-base text-foreground-subtle" data-testid="needs-you-count">
            {intl.formatMessage({ id: "needsYou.count" }, { n: count })}
          </p>
        </header>
        {cards.length === 0 ? (
          <p className="py-6 text-ui-base text-foreground-subtle" data-testid="needs-you-empty">
            {intl.formatMessage({ id: "needsYou.empty" })}
          </p>
        ) : null}
        {cards.map((card) => {
          const exit = gone.get(card.key) ?? null;
          const failure =
            card.type === "inbox" && exit === null ? failures.get(card.key) : undefined;
          const title =
            card.type === "local"
              ? card.row.title
              : card.subtask !== null
                ? intl.formatMessage(
                    { id: "needsYou.subtaskOf" },
                    { parent: card.title, subtask: card.subtask },
                  )
                : card.title;
          const kind = text.kind(card.type === "local" ? card.row.kind : card.kind);
          const at = card.type === "local" ? card.row.at : card.ask.received * 1000;
          const place = placeLineOf({
            // A collaborator's computer is always named (2.3.2).
            place:
              showPlace || (card.type === "inbox" && card.computerRef?.peer === true)
                ? text.place(
                    card.type === "local" ? null : (card.computerRef ?? computerOf(card.ask)),
                  )
                : null,
            project:
              card.type === "local" ? (card.row.project ?? text.noProject()) : (card.project ?? ""),
            detail: null,
          });
          return (
            <section
              key={card.key}
              data-needs-you-card={card.key}
              data-testid="needs-you-card"
              className={cn(
                "flex flex-col gap-2 rounded-xl border border-border bg-background px-4 py-3 transition-[outline-color] duration-fast",
                outlined === card.key && "outline-2 outline-offset-0 outline-foreground",
              )}
            >
              <div className="flex min-w-0 items-baseline gap-2">
                <h2 className="min-w-0 flex-1 truncate text-ui-base font-medium text-foreground">
                  {kind} · {title}
                </h2>
                <span className="shrink-0 text-ui-sm text-foreground-subtle tabular-nums">
                  {formatRowTime(at, nowMs, locale)}
                </span>
              </div>
              {place ? <p className="text-ui-sm text-foreground-subtle">{place}</p> : null}
              {exit !== null ? (
                <p
                  className="text-ui-sm text-foreground-subtle"
                  data-testid={exit === "expired" ? "needs-you-expired" : "needs-you-answered"}
                >
                  {intl.formatMessage({
                    id: exit === "expired" ? "needsYou.expired" : "needsYou.answered",
                  })}
                </p>
              ) : card.type === "local" ? (
                <>
                  <p className="text-ui-base text-foreground">
                    {card.row.kind === "plan"
                      ? intl.formatMessage({ id: "needsYou.waitingPlan" })
                      : card.row.kind === "approval"
                        ? card.row.toolName
                          ? intl.formatMessage(
                              { id: "needsYou.waitingApproval" },
                              { tool: card.row.toolName },
                            )
                          : intl.formatMessage({ id: "needsYou.waitingApprovalGeneric" })
                        : intl.formatMessage({ id: "needsYou.waitingAnswer" })}
                  </p>
                  {card.row.count > 1 ? (
                    <p className="text-ui-sm text-foreground-subtle">
                      {intl.formatMessage({ id: "tasks.detail.requests" }, { n: card.row.count })}
                    </p>
                  ) : null}
                  <div className="flex justify-end">
                    <Button
                      variant="outline"
                      size="sm"
                      data-testid="needs-you-open-task"
                      onClick={() => {
                        const source = local.get(card.row.key);
                        if (source) onOpenLocalTask(source);
                      }}
                    >
                      {intl.formatMessage({ id: "needsYou.openTask" })}
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <div className="min-w-0">
                    {renderInboxRequest(card.ask, (result) => reportResult(card.key, result))}
                  </div>
                  {failure !== undefined ? (
                    <p
                      role="alert"
                      className="text-ui-sm text-foreground"
                      data-testid="needs-you-answer-failed"
                    >
                      {intl.formatMessage({ id: "needsYou.answerFailed" }, { reason: failure })}
                    </p>
                  ) : null}
                  {card.target ? (
                    <div className="flex justify-end">
                      <Button
                        variant="ghost"
                        size="sm"
                        data-testid="needs-you-open-task"
                        onClick={() => onOpenRemote(card.target!, card.ask)}
                      >
                        {intl.formatMessage({ id: "needsYou.openTask" })}
                      </Button>
                    </div>
                  ) : null}
                </>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function computerOf(ask: ANetInboxAsk): Pick<ANetInboxComputerRef, "name"> | null {
  return ask.inbox === "" ? null : { name: ask.inboxName };
}
