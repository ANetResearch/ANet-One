import { createElement, Fragment, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type {
  ANetInboxAsk,
  ANetInboxRouting,
  ANetInboxTask,
  ANetInboxTaskDetail,
} from "@anet-one/services";
import {
  answerFormKindOf,
  composeAnswer,
  EMPTY_ANSWER_DRAFT,
  offersTaskScope,
} from "@/anet-link/domain/answerForms.js";
import { describeAsk } from "@/anet-link/domain/asks.js";
import {
  addAgentRule,
  isRoutingChanged,
  moveAgentRule,
  removeAgentRule,
  routingChangeOf,
  routingProblemsOf,
} from "@/anet-link/domain/routing.js";
import {
  isAskOpen,
  isTaskMessageValid,
  mergeTaskLists,
  taskProgressOf,
  taskStatusOf,
  taskTimelineOf,
} from "@/anet-link/domain/tasks.js";
import { anetLinkTasksMessagesEnUS } from "@/anet-link/messages/en-US.js";
import { anetLinkTasksMessagesEsES } from "@/anet-link/messages/es-ES.js";
import { anetLinkTasksMessagesHiIN } from "@/anet-link/messages/hi-IN.js";
import { anetLinkTasksMessagesIdID } from "@/anet-link/messages/id-ID.js";
import { anetLinkTasksMessagesJaJP } from "@/anet-link/messages/ja-JP.js";
import { anetLinkTasksMessagesKoKR } from "@/anet-link/messages/ko-KR.js";
import { anetLinkTasksMessagesPtBR } from "@/anet-link/messages/pt-BR.js";
import { anetLinkTasksMessagesRuRU } from "@/anet-link/messages/ru-RU.js";
import { anetLinkTasksMessagesTrTR } from "@/anet-link/messages/tr-TR.js";
import { anetLinkTasksMessagesZhCN } from "@/anet-link/messages/zh-CN.js";
import { Group, NumberField, SwitchRow } from "@/anet-link/ui/ANetRoutingFields.js";
import { ANetOneIntlProvider } from "@/i18n/IntlProvider.js";
import type { ANetComputersController } from "@/anet-link/app/useANetComputers.js";
import { OwnComputerForm } from "@/anet-link/ui/ANetAddComputerDialog.js";
import { TooltipProvider } from "@/components/ui/tooltip.js";

/* The ANet page's tasks, contract 1.1 answer forms and Routing tab (specs/anet-inbox-link.md).
   The answer rules follow the Inbox's answer vectors (contract/vectors/answer.json), so that the
   page only sends answers the Inbox accepts. */

const NOW = 1_796_800_300;

function ask(overrides: Partial<ANetInboxAsk> = {}): ANetInboxAsk {
  return {
    id: "a-1",
    inbox: "",
    inboxName: "Desk",
    state: "waiting",
    received: NOW - 10,
    text: "Which channel should the build use?",
    title: null,
    agent: "Claude Code",
    thread: "claude:anet-card",
    type: "choice",
    risk: 0,
    highRisk: false,
    category: null,
    expires: NOW + 200,
    options: ["Stable", "Pre-release", "Skip"],
    deny: 2,
    reason: null,
    detail: null,
    preview: null,
    verdict: null,
    scopes: [],
    form: "question",
    free: 20,
    multi: null,
    questions: [],
    taskId: "t-1",
    src: "hook:claude",
    ...overrides,
  };
}

function task(overrides: Partial<ANetInboxTask> = {}): ANetInboxTask {
  return {
    id: "t-1",
    thread: "claude:anet-card",
    title: "Update the firmware",
    text: null,
    state: "claimed",
    app: "claude-code",
    agent: "Claude Code",
    from: null,
    after: null,
    created: NOW - 600,
    updated: NOW - 60,
    progress: null,
    result: null,
    waiting: [],
    held: 0,
    session: null,
    ...overrides,
  };
}

const QUESTIONS = ask({
  form: "questions",
  options: ["Answer", "Skip"],
  deny: 1,
  free: 0,
  questions: [
    {
      text: "Which channel?",
      header: "Channel",
      options: [
        { label: "Stable", description: null },
        { label: "Pre-release", description: null },
      ],
      multi: false,
      free: 0,
    },
    { text: "Release note?", header: null, options: [], multi: false, free: 30 },
  ],
});

describe("answer forms", () => {
  it("recognises every form of contract 1.1 and the 1.0 types", () => {
    expect(answerFormKindOf({ form: "plan", type: "approval" })).toBe("plan");
    expect(answerFormKindOf({ form: "confirm", type: "approval" })).toBe("confirm");
    expect(answerFormKindOf({ form: "elicitation", type: "choice" })).toBe("elicitation");
    expect(answerFormKindOf({ form: null, type: "approval" })).toBe("approval");
    expect(answerFormKindOf({ form: null, type: "choice" })).toBe("choice");
    expect(answerFormKindOf({ form: null, type: "context" })).toBe("context");
  });

  it("answers a question with an option, free text, or both", () => {
    const question = ask();
    // answer.json: "question answered in free text", "with a suggestion and a note".
    expect(
      composeAnswer(question, "question", { ...EMPTY_ANSWER_DRAFT, texts: ["Nightly"] }),
    ).toEqual({
      ok: true,
      answer: { text: "Nightly" },
    });
    expect(
      composeAnswer(question, "question", {
        ...EMPTY_ANSWER_DRAFT,
        choice: 1,
        texts: ["Not latest"],
      }),
    ).toEqual({ ok: true, answer: { choice: 1, text: "Not latest" } });
    expect(composeAnswer(question, "question", EMPTY_ANSWER_DRAFT)).toEqual({
      ok: false,
      problem: "choose",
    });
    // answer.json: "free text longer than the request allows" (free counts UTF-8 bytes).
    expect(
      composeAnswer(question, "question", {
        ...EMPTY_ANSWER_DRAFT,
        texts: ["预发布版本，不要推广"],
      }),
    ).toEqual({ ok: false, problem: "text-too-long" });
    // The declining option is never sent as a choice of the form.
    expect(composeAnswer(question, "question", { ...EMPTY_ANSWER_DRAFT, choice: 2 })).toEqual({
      ok: false,
      problem: "choose",
    });
  });

  it("checks the range of a multi-select", () => {
    const multi = ask({
      form: "multi",
      options: ["Card A", "Card B", "Card C", "Skip"],
      deny: 3,
      multi: { min: 1, max: 2 },
      free: 0,
    });
    // answer.json: "multi-select", "multi-select above max", "with the option that declines".
    expect(composeAnswer(multi, "multi", { ...EMPTY_ANSWER_DRAFT, choices: [1, 0] })).toEqual({
      ok: true,
      answer: { choices: [0, 1] },
    });
    expect(composeAnswer(multi, "multi", { ...EMPTY_ANSWER_DRAFT, choices: [0, 1, 2] })).toEqual({
      ok: false,
      problem: "too-many",
    });
    expect(composeAnswer(multi, "multi", { ...EMPTY_ANSWER_DRAFT, choices: [3] })).toEqual({
      ok: false,
      problem: "choose",
    });
    expect(
      composeAnswer({ ...multi, multi: { min: 2, max: 3 } }, "multi", {
        ...EMPTY_ANSWER_DRAFT,
        choices: [0],
      }),
    ).toEqual({ ok: false, problem: "too-few" });
  });

  it("answers several questions with one entry each", () => {
    // answer.json: "several questions answered".
    expect(
      composeAnswer(QUESTIONS, "questions", {
        ...EMPTY_ANSWER_DRAFT,
        labels: [["Pre-release"], []],
        texts: ["", "Fixes the card budget."],
      }),
    ).toEqual({
      ok: true,
      answer: { choice: 0, values: [["Pre-release"], ["Fixes the card budget."]] },
    });
    // answer.json: "no text for a free-text question".
    expect(
      composeAnswer(QUESTIONS, "questions", { ...EMPTY_ANSWER_DRAFT, labels: [["Stable"], []] }),
    ).toEqual({ ok: false, problem: "answer-each-question", question: 1 });
    // answer.json: "two labels for a single-select question".
    expect(
      composeAnswer(QUESTIONS, "questions", {
        ...EMPTY_ANSWER_DRAFT,
        labels: [["Stable", "Pre-release"], []],
        texts: ["", "x"],
      }),
    ).toEqual({ ok: false, problem: "too-many", question: 0 });
    // answer.json: "free text of a question longer than it allows".
    expect(
      composeAnswer(QUESTIONS, "questions", {
        ...EMPTY_ANSWER_DRAFT,
        labels: [["Stable"], []],
        texts: ["", "This note is longer than thirty bytes."],
      }),
    ).toEqual({ ok: false, problem: "text-too-long", question: 1 });
  });

  it("offers the task scope only on this computer, for approvals that name it", () => {
    const approval = ask({
      type: "approval",
      form: null,
      options: ["Allow once", "Deny"],
      deny: 1,
      scopes: ["once", "task", "timed"],
    });
    expect(offersTaskScope(approval, "approval", { remoteControl: false })).toBe(true);
    // answer.json: "a notification may not allow for the task" (a remote surface answers once).
    expect(offersTaskScope(approval, "approval", { remoteControl: true })).toBe(false);
    expect(
      offersTaskScope({ ...approval, highRisk: true }, "approval", { remoteControl: false }),
    ).toBe(false);
    expect(offersTaskScope({ ...approval, scopes: [] }, "approval", { remoteControl: false })).toBe(
      false,
    );
    expect(offersTaskScope(approval, "plan", { remoteControl: false })).toBe(false);
  });

  it("offers only declining on a phone for a high-risk question", () => {
    const view = describeAsk(ask({ highRisk: true, risk: 2 }), NOW, { canAllowHighRisk: false });
    expect(view.allowElsewhere).toBe(true);
    expect(view.actions).toEqual([{ kind: "deny", choice: 2 }]);
  });
});

describe("tasks", () => {
  it("names the status by what the owner needs to do", () => {
    expect(taskStatusOf(task({ waiting: ["a-1"] }))).toBe("waiting");
    expect(taskStatusOf(task())).toBe("running");
    expect(taskStatusOf(task({ state: "open" }))).toBe("queued");
    expect(taskStatusOf(task({ state: "failed", waiting: ["a-1"] }))).toBe("failed");
  });

  it("lists waiting tasks first and a few recently ended ones last", () => {
    const merged = mergeTaskLists(
      [task({ id: "run", updated: NOW }), task({ id: "wait", waiting: ["a"], updated: NOW - 300 })],
      [
        task({ id: "done-1", state: "done", updated: NOW - 10 }),
        task({ id: "done-2", state: "done", updated: NOW - 20 }),
        task({ id: "run", state: "done" }),
      ],
      1,
    );
    expect(merged.map((entry) => entry.id)).toEqual(["wait", "run", "done-1"]);
  });

  it("reports the step and its position", () => {
    expect(
      taskProgressOf(
        task({
          progress: {
            state: "running",
            event: "milestone",
            step: "Run the tests",
            n: 2,
            of: 3,
            percent: null,
          },
        }),
      ),
    ).toEqual({ step: "Run the tests", n: 2, of: 3 });
    expect(taskProgressOf(task())).toBeNull();
  });

  it("builds the conversation from messages, the owner's messages and the requests", () => {
    const detail: ANetInboxTaskDetail = {
      task: task(),
      messages: [
        {
          id: "s-1",
          kind: "status",
          direction: "out",
          peer: null,
          inbox: "",
          inboxName: null,
          at: NOW - 100,
          received: NOW - 100,
          text: "",
          title: null,
          agent: "Claude Code",
          thread: "claude:anet-card",
          replyTo: "t-1",
          progress: { state: "running", step: "Bump the version" },
          priority: null,
        },
        {
          id: "a-1",
          kind: "ask",
          direction: "out",
          peer: null,
          inbox: "",
          inboxName: null,
          at: NOW - 10,
          received: NOW - 10,
          text: "Which channel?",
          title: null,
          agent: "Claude Code",
          thread: "claude:anet-card",
          replyTo: "t-1",
          progress: null,
          priority: 2,
        },
      ],
      asks: [{ ask: ask(), outcome: null }],
      inputs: [
        { id: "in-1", text: "Use the pre-release", at: NOW - 50, from: "Phone", taken: false },
      ],
    };
    expect(taskTimelineOf(detail).map((entry) => [entry.kind, entry.key])).toEqual([
      ["agent", "m:s-1"],
      ["owner", "i:in-1"],
      ["ask", "a:a-1"],
    ]);
    expect(isAskOpen({ ask: ask(), outcome: null }, NOW)).toBe(true);
    expect(
      isAskOpen(
        {
          ask: ask(),
          outcome: {
            state: "chosen",
            choice: 1,
            option: "Pre-release",
            choices: [],
            values: [["Pre-release"]],
            text: null,
            by: "Phone",
            via: "app",
            grant: null,
            scope: "once",
          },
        },
        NOW,
      ),
    ).toBe(false);
  });

  it("checks the owner's message", () => {
    expect(isTaskMessageValid("  ")).toBe(false);
    expect(isTaskMessageValid("Stop after the tests")).toBe(true);
    expect(isTaskMessageValid("字".repeat(4001))).toBe(false);
  });
});

const ROUTING: ANetInboxRouting = {
  classes: {
    card: { decisions: true, lifecycle: true, progress: false, conversation: true },
    phone: { decisions: true, lifecycle: true, progress: true, conversation: true },
    desktop: { decisions: true, lifecycle: true, progress: true, conversation: true },
  },
  deviceOverrides: 0,
  agents: [
    {
      thread: "*",
      routing: true,
      approvals: "always",
      questions: "away",
      progress: "milestones",
      cardTitles: true,
    },
  ],
  apps: {},
  quiet: {
    card: { on: true, from: "22:00", to: "07:30", asks: "hold" },
    phone: { on: false, from: "22:00", to: "07:30", asks: "hold" },
    desktop: { on: false, from: "22:00", to: "07:30", asks: "hold" },
  },
  cardBudget: { alerting: 6, silent: 30 },
  progressEvery: { card: 600, phone: 60, desktop: 10 },
  redact: true,
  retention: { contentDays: 30, auditDays: 90 },
  phoneWake: true,
  followups: true,
  visibleAfter: 120,
  longTask: 120,
  awayAfter: 120,
};

describe("routing", () => {
  it("sends only what the owner changed", () => {
    expect(isRoutingChanged(ROUTING, ROUTING)).toBe(false);
    const draft: ANetInboxRouting = {
      ...ROUTING,
      classes: { ...ROUTING.classes, card: { ...ROUTING.classes.card, lifecycle: false } },
      quiet: { ...ROUTING.quiet, phone: { ...ROUTING.quiet.phone, on: true } },
      apps: { mcp: false },
      progressEvery: { ...ROUTING.progressEvery, desktop: 30 },
      retention: { ...ROUTING.retention, contentDays: 7 },
      phoneWake: false,
    };
    expect(routingChangeOf(ROUTING, draft)).toEqual({
      classes: { card: { lifecycle: false } },
      quiet: { phone: { on: true } },
      apps: { mcp: false },
      progressEvery: { desktop: 30 },
      retention: { contentDays: 7 },
      phoneWake: false,
    });
  });

  it("sends the agent rules as a whole list when they change", () => {
    const agents = addAgentRule(ROUTING.agents, "claude:*");
    expect(agents.map((rule) => rule.thread)).toEqual(["claude:*", "*"]);
    expect(routingChangeOf(ROUTING, { ...ROUTING, agents })).toEqual({ agents });
    expect(moveAgentRule(agents, 0, 1).map((rule) => rule.thread)).toEqual(["*", "claude:*"]);
    expect(moveAgentRule(agents, 0, -1)).toEqual(agents);
    expect(removeAgentRule(agents, 0)).toEqual(ROUTING.agents);
  });

  it("reports values the Inbox would refuse", () => {
    expect(routingProblemsOf(ROUTING)).toEqual([]);
    expect(
      routingProblemsOf({
        ...ROUTING,
        quiet: { ...ROUTING.quiet, card: { ...ROUTING.quiet.card, from: "25:00" } },
        cardBudget: { alerting: 5000, silent: 30 },
        retention: { contentDays: -1, auditDays: 90 },
        agents: [{ ...ROUTING.agents[0]!, thread: "claude code" }],
        progressEvery: { ...ROUTING.progressEvery, phone: Number.NaN },
      }),
    ).toEqual([
      { field: "quiet", cls: "card" },
      { field: "progressEvery", cls: "phone" },
      { field: "cardBudget" },
      { field: "retention" },
      { field: "agents", index: 0 },
    ]);
  });
});

describe("explanations", () => {
  // The app root provides the tooltip context (Root.tsx); the test does the same.
  const render = (element: ReactElement) =>
    renderToStaticMarkup(
      createElement(ANetOneIntlProvider, {
        initialLocale: "en-US",
        children: createElement(TooltipProvider, { children: element }),
      }),
    );
  const hints = (html: string) => html.match(/data-slot="info-hint"/g)?.length ?? 0;

  it("shows a routing group's and its rows' explanations from (i) hints, not as text", () => {
    const html = render(
      createElement(Group, {
        title: "Quiet hours",
        description: "Group explanation.",
        children: createElement(
          Fragment,
          null,
          createElement(SwitchRow, {
            label: "Cards",
            description: "Switch explanation.",
            checked: false,
            disabled: false,
            onChange: () => {},
          }),
          createElement(NumberField, {
            label: "Away threshold (s)",
            description: "Number explanation.",
            value: 120,
            min: 0,
            max: 86_400,
            disabled: false,
            onChange: () => {},
          }),
        ),
      }),
    );
    expect(html).not.toContain('data-slot="card-description"');
    expect(hints(html)).toBe(3);
    // The (i) stays outside every <label>, so pointing at it never toggles the control.
    for (const label of html.match(/<label[\s\S]*?<\/label>/g) ?? []) {
      expect(label).not.toContain("info-hint");
    }
  });

  it("asks for the pairing text in a labelled field, with the setup steps collapsed", () => {
    const controller = {
      ownAid: null,
      join: async () => ({ kind: "failed" }),
    } as unknown as ANetComputersController;
    const html = render(
      createElement(OwnComputerForm, {
        controller,
        computers: [],
        nowSeconds: 0,
        onDone: () => {},
      }),
    );
    const label = html.match(/<label[^>]*for="([^"]+)"[^>]*>([\s\S]*?)<\/label>/);
    expect(label?.[2]).toContain("Pairing text");
    expect(label?.[0]).not.toContain("info-hint");
    expect(html).toMatch(
      new RegExp(`<input[^>]*id="${label?.[1]}"[^>]*data-testid="anet-join-text"`),
    );
    expect(html).not.toContain("<textarea");
    expect(hints(html)).toBe(1);
    expect(html).toContain("Prepare the other computer");
    expect(html).not.toContain('data-testid="anet-install-commands"');
  });

  it("adds no (i) to a row without an explanation", () => {
    const html = render(
      createElement(SwitchRow, {
        label: "Cards",
        checked: true,
        disabled: false,
        onChange: () => {},
      }),
    );
    expect(hints(html)).toBe(0);
  });
});

describe("copy", () => {
  const locales: Record<string, Record<string, string>> = {
    "zh-CN": anetLinkTasksMessagesZhCN,
    "ja-JP": anetLinkTasksMessagesJaJP,
    "ko-KR": anetLinkTasksMessagesKoKR,
    "es-ES": anetLinkTasksMessagesEsES,
    "pt-BR": anetLinkTasksMessagesPtBR,
    "ru-RU": anetLinkTasksMessagesRuRU,
    "tr-TR": anetLinkTasksMessagesTrTR,
    "id-ID": anetLinkTasksMessagesIdID,
    "hi-IN": anetLinkTasksMessagesHiIN,
  };

  it("has every English key in every language, with the same placeholders", () => {
    const keys = Object.keys(anetLinkTasksMessagesEnUS).sort();
    const placeholders = (text: string) =>
      [...new Set([...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]))].sort();
    for (const [locale, messages] of Object.entries(locales)) {
      expect(Object.keys(messages).sort(), locale).toEqual(keys);
      for (const key of keys) {
        expect(placeholders(messages[key]!), `${locale} ${key}`).toEqual(
          placeholders(anetLinkTasksMessagesEnUS[key]!),
        );
      }
    }
  });

  it("is formal: no exclamation marks", () => {
    for (const messages of [anetLinkTasksMessagesEnUS, ...Object.values(locales)]) {
      for (const text of Object.values(messages)) expect(text).not.toMatch(/[!！]/);
    }
  });
});
