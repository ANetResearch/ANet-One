// @vitest-environment jsdom
import { act, createElement, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ANetInboxAsk } from "@anet-one/services";
import { TooltipProvider } from "@/components/ui/tooltip.js";
import { ANetOneIntlProvider } from "@/i18n/IntlProvider.js";
import { ANetRequestAnswer } from "@/anet-link/ui/ANetRequestAnswer.js";
import {
  ANSWERED_LINGER_MS,
  NeedsYouView,
  cardExitOf,
  needsYouCardsOf,
  useLingeringCards,
  type NeedsYouAnswerResult,
  type NeedsYouCard,
  type NeedsYouRow,
} from "@/task-list/index.js";

/**
 * The cards of the Needs you view (ia-spec 2.4.1): each request keeps its own kind, a subtask's
 * request reads "{parent} › {subtask}", cards that leave in quick succession all leave after their
 * 2 seconds, an expired request says so, a refused answer leaves the card with the error line, and
 * the answer controls follow the remote-control rules of the ANet page.
 */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const NOW = 1_796_800_300;
const SERVER = { aid: `bafy${"s".repeat(55)}`, name: "Mac mini", peer: false };

function ask(overrides: Partial<ANetInboxAsk> = {}): ANetInboxAsk {
  return {
    id: "a-1",
    inbox: SERVER.aid,
    inboxName: "Mac mini",
    state: "waiting",
    received: NOW - 10,
    text: "Bash: npm test",
    title: null,
    agent: "Coding agent",
    thread: "agent:anet-card",
    type: "approval",
    risk: 1,
    highRisk: false,
    category: null,
    expires: NOW + 600,
    options: ["Allow", "Deny"],
    deny: 1,
    reason: null,
    detail: null,
    preview: null,
    verdict: null,
    scopes: ["once"],
    form: null,
    free: 0,
    multi: null,
    questions: [],
    taskId: null,
    src: "hook:agent",
    ...overrides,
  };
}

function taskRow(asks: readonly ANetInboxAsk[], subtask: string | null = null): NeedsYouRow {
  return {
    type: "task",
    key: subtask ? `row:mini~s-1>${subtask}` : "row:mini~s-1",
    rowKey: "mini~s-1",
    title: "Draft the Q1 report",
    project: "reports",
    computerRef: SERVER,
    subtask,
    kind: "approval",
    count: asks.length,
    asks,
    at: asks[0]!.received * 1000,
    target: { computer: SERVER.aid, session: "s-1" },
  };
}

const withIntl = (element: ReactElement) =>
  createElement(ANetOneIntlProvider, {
    initialLocale: "en-US",
    children: createElement(TooltipProvider, { children: element }),
  });

describe("the cards of a row", () => {
  it("give each request its own kind and carry the subtask", () => {
    const approval = ask({ id: "a-1", received: NOW - 30 });
    const question = ask({ id: "a-2", type: "choice", form: "question", options: ["A", "B"] });
    const cards = needsYouCardsOf([taskRow([approval, question], "Check the figures")]);
    expect(cards.map((card) => (card.type === "inbox" ? card.kind : null))).toEqual([
      "approval",
      "question",
    ]);
    expect(
      cards.every((card) => card.type === "inbox" && card.subtask === "Check the figures"),
    ).toBe(true);
  });

  it("call a card that left after its expiry expired, any other answered", () => {
    const [card] = needsYouCardsOf([taskRow([ask({ expires: NOW + 5 })])]);
    expect(cardExitOf(card!, (NOW + 4) * 1000)).toBe("answered");
    expect(cardExitOf(card!, (NOW + 5) * 1000)).toBe("expired");
  });
});

describe("in the window", () => {
  let host: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    vi.useFakeTimers();
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
    vi.useRealTimers();
  });

  it("removes every card that left, also when cards leave within 2 seconds of each other", async () => {
    const cardsOf = (ids: readonly string[]): NeedsYouCard[] =>
      needsYouCardsOf([taskRow(ids.map((id, index) => ask({ id, received: NOW - 100 + index })))]);
    let shown: { cards: readonly NeedsYouCard[]; gone: ReadonlyMap<string, string> } | null = null;
    function Probe({ cards }: { cards: readonly NeedsYouCard[] }) {
      shown = useLingeringCards(cards);
      return null;
    }
    await act(async () => root.render(createElement(Probe, { cards: cardsOf(["a", "b", "c"]) })));
    // A is answered; 500 ms later B is answered too.
    await act(async () => root.render(createElement(Probe, { cards: cardsOf(["b", "c"]) })));
    await act(async () => vi.advanceTimersByTime(500));
    await act(async () => root.render(createElement(Probe, { cards: cardsOf(["c"]) })));
    expect([...shown!.gone.keys()].sort()).toEqual([`ask:${SERVER.aid}:a`, `ask:${SERVER.aid}:b`]);
    await act(async () => vi.advanceTimersByTime(ANSWERED_LINGER_MS - 500));
    expect([...shown!.gone.keys()]).toEqual([`ask:${SERVER.aid}:b`]);
    await act(async () => vi.advanceTimersByTime(500));
    expect(shown!.gone.size).toBe(0);
    expect(shown!.cards.map((card) => card.key)).toEqual([`ask:${SERVER.aid}:c`]);
  });

  it("shows the subtask title, the expiry, and the error line of a refused answer", async () => {
    vi.setSystemTime(NOW * 1000);
    const refused = ask({ id: "a-refused", received: NOW - 60 });
    const expiring = ask({ id: "a-expiring", received: NOW - 30, expires: NOW + 1 });
    let report: ((result: NeedsYouAnswerResult) => void) | null = null;
    const view = (rows: readonly NeedsYouRow[]) =>
      withIntl(
        createElement(NeedsYouView, {
          count: rows.reduce((sum, row) => sum + row.count, 0),
          rows,
          local: new Map(),
          showPlace: true,
          nowMs: NOW * 1000,
          renderInboxRequest: (request, onResult) => {
            if (request.id === "a-refused") report = onResult;
            return createElement("span", { "data-answer": request.id });
          },
          onOpenLocalTask: () => {},
          onOpenRemote: () => {},
        }),
      );
    await act(async () => root.render(view([taskRow([refused, expiring], "Check the figures")])));
    const heads = [...host.querySelectorAll("[data-testid=needs-you-card] h2")].map(
      (head) => head.textContent,
    );
    expect(heads).toEqual([
      "Approval · Draft the Q1 report › Check the figures",
      "Approval · Draft the Q1 report › Check the figures",
    ]);
    await act(async () => report!({ kind: "failed", reason: "This request was already decided." }));
    expect(host.querySelector("[data-testid=needs-you-answer-failed]")?.textContent).toBe(
      "The answer was not accepted: This request was already decided.",
    );
    // The card stays in place with its controls.
    expect(host.querySelector('[data-answer="a-refused"]')).not.toBeNull();
    await act(async () => report!({ kind: "answered" }));
    expect(host.querySelector("[data-testid=needs-you-answer-failed]")).toBeNull();

    // The second request expires and leaves the list.
    vi.setSystemTime((NOW + 2) * 1000);
    await act(async () => root.render(view([taskRow([refused], "Check the figures")])));
    expect(host.querySelector("[data-testid=needs-you-expired]")?.textContent).toBe(
      "This request has expired.",
    );
    expect(host.querySelector("[data-testid=needs-you-answered]")).toBeNull();
  });
});

describe("the answer controls of a card", () => {
  const inbox = {
    answer: async () => ({ kind: "failed" as const }),
    answering: new Set<string>(),
    state: { panel: null } as never,
  };
  const controls = (request: ANetInboxAsk, remoteControl: boolean) =>
    renderToStaticMarkup(
      withIntl(createElement(ANetRequestAnswer, { ask: request, inbox, remoteControl })),
    );

  // The controls read the real clock: the requests expire in an hour from now.
  const later = () => Math.floor(Date.now() / 1000) + 3_600;

  it("offer Allow in this task on the desktop and not in remote control", () => {
    const scoped = ask({ scopes: ["once", "task"], taskId: "t-1", expires: later() });
    expect(controls(scoped, false)).toContain("Allow for the rest of this task");
    expect(controls(scoped, true)).not.toContain("Allow for the rest of this task");
  });

  it("offer no Allow for a high-risk request in remote control while the protection is on", () => {
    const danger = ask({ risk: 2, highRisk: true, expires: later() });
    const elsewhere = "High-risk requests can be allowed only on the computer itself";
    expect(controls(danger, false)).not.toContain(elsewhere);
    expect(controls(danger, true)).toContain(elsewhere);
  });
});
