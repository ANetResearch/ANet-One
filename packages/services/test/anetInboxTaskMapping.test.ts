import { describe, expect, it } from "vitest";
import type { ANetOneUserInputRequestParams } from "@anet-one/shared";
import {
  agentTaskOf,
  interactionAnswerOf,
  lifecycleOf,
  planItemsOf,
  questionContentOf,
  taskResultOf,
  taskTitleOf,
  textLocaleOf,
  userInputRouteOf,
  type UserInputRoute,
} from "../src/anet-inbox/taskMapping.js";

/* Mapping vectors between ANet One's own sessions and ANet Inbox contract 1.1
   (specs/anet-inbox-link.md, "Task routing"). The request shapes follow the Inbox's ask
   validation (contract.CheckAsk) and form shaping; the decisions follow the Inbox's answer
   vectors (contract/vectors/answer.json: question, multi and questions verdicts). The answer
   content is the shape the conversation view sends for the same interaction. */

const NOW = 1_796_800_000_000;
const CONTEXT = {
  workspacePath: "/home/owner/firmware",
  title: "Update the firmware version",
  locale: "en" as const,
  nowMs: NOW,
};

function userInput(
  overrides: Partial<ANetOneUserInputRequestParams> = {},
): ANetOneUserInputRequestParams {
  return {
    requestId: "ui-1",
    sessionId: "sess-1",
    turnId: "turn-1",
    toolCallId: "call-1",
    toolName: "AskUserQuestion",
    questions: [
      {
        question: "Which channel should the build use?",
        header: "Channel",
        multiSelect: false,
        options: [
          { value: "Stable", label: "Stable", description: "The released firmware" },
          { value: "Pre-release", label: "Pre-release" },
        ],
      },
    ],
    ...overrides,
  } as ANetOneUserInputRequestParams;
}

function askRoute(route: UserInputRoute): Extract<UserInputRoute, { kind: "ask" }> {
  expect(route.kind).toBe("ask");
  return route as Extract<UserInputRoute, { kind: "ask" }>;
}

describe("session lifecycle", () => {
  it("reads the phases of the sessions index", () => {
    expect(lifecycleOf({ phase: "draft" })).toBe("idle");
    expect(lifecycleOf({ phase: "prewarming" })).toBe("running");
    expect(lifecycleOf({ phase: "running" })).toBe("running");
    expect(lifecycleOf({ phase: "completedSuccess" })).toBe("done");
    expect(lifecycleOf({ phase: "completedInterrupted" })).toBe("interrupted");
    expect(lifecycleOf({ phase: "error" })).toBe("failed");
  });

  it("declares a provisional task that becomes visible after 60 seconds", () => {
    expect(
      agentTaskOf({
        workspacePath: "/home/owner/firmware",
        workspaceIdentity: "ws-1",
        sessionId: "sess-1",
        title: "Update the firmware version\nand run the tests",
        locale: "en",
      }),
    ).toEqual({
      thread: "anet-one:firmware",
      agent: "ANet One",
      app: "anet-one",
      source: "anet-one",
      title: "Update the firmware version",
      source_ref: "ws-1\u0000sess-1",
      provisional: true,
      visible_after_s: 60,
    });
  });

  it("names an untitled session and clips long titles to 120 bytes", () => {
    expect(taskTitleOf("", "en")).toBe("ANet One session");
    expect(taskTitleOf(null, "zh")).toBe("ANet One 会话");
    const long = taskTitleOf("任".repeat(100), "en");
    expect(Buffer.byteLength(long, "utf8")).toBeLessThanOrEqual(120);
    expect(long.endsWith("…")).toBe(true);
  });

  it("follows the interface language for the texts it sends", () => {
    expect(textLocaleOf("zh-CN")).toBe("zh");
    expect(textLocaleOf("en-US")).toBe("en");
    expect(textLocaleOf("ja-JP")).toBe("en");
    expect(textLocaleOf(null)).toBe("en");
  });

  it("reports the result of a run", () => {
    expect(taskResultOf("done", "Flashed and verified.", "en")).toEqual({
      state: "done",
      text: "Flashed and verified.",
    });
    expect(taskResultOf("done", "", "zh")).toEqual({ state: "done", text: "已完成。" });
    expect(taskResultOf("failed", null, "en")).toEqual({
      state: "failed",
      text: "The session ended with an error.",
    });
    expect(taskResultOf("interrupted", "partial", "en")).toEqual({
      state: "cancelled",
      text: "Stopped on the computer.",
    });
    expect(taskResultOf("idle", null, "en")).toEqual({
      state: "cancelled",
      text: "The session is no longer running on the computer.",
    });
  });
});

describe("questions to requests", () => {
  it("offers one question as the form question with free text", () => {
    const route = askRoute(userInputRouteOf(userInput(), CONTEXT));
    expect(route.interaction).toBe("question");
    expect(route.deny).toBe(2);
    expect(route.ask).toEqual({
      thread: "anet-one:firmware",
      agent: "ANet One",
      source: "anet-one",
      app: "anet-one",
      text: "Which channel should the build use?",
      type: "choice",
      form: "question",
      risk: 0,
      options: ["Stable", "Pre-release"],
      free: 500,
      detail: "Stable: The released firmware",
    });
  });

  it("offers one multi-select question as the form multi", () => {
    const route = askRoute(
      userInputRouteOf(
        userInput({
          questions: [
            {
              question: "Which boards should be flashed?",
              header: "Boards",
              multiSelect: true,
              options: [
                { value: "card-a", label: "Card A" },
                { value: "card-b", label: "Card B" },
                { value: "card-c", label: "Card C" },
              ],
            },
          ],
        }),
        CONTEXT,
      ),
    );
    expect(route.ask).toMatchObject({
      form: "multi",
      options: ["Card A", "Card B", "Card C"],
      multi: { min: 1, max: 3 },
      free: 500,
    });
    expect(route.deny).toBe(3);
  });

  it("offers several questions as the form questions", () => {
    const route = askRoute(
      userInputRouteOf(
        userInput({
          questions: [
            {
              question: "Which channel should the build use?",
              header: "Release channel",
              multiSelect: false,
              options: [
                { value: "Stable", label: "Stable" },
                { value: "Pre-release", label: "Pre-release" },
              ],
            },
            {
              question: "Which boards should be flashed?",
              header: "Boards",
              multiSelect: true,
              options: [
                { value: "card-a", label: "Card A", description: "Desk" },
                { value: "card-b", label: "Card B" },
              ],
            },
          ],
        }),
        CONTEXT,
      ),
    );
    expect(route.deny).toBe(1);
    expect(route.ask).toMatchObject({
      text: "Which channel should the build use? (+1)",
      type: "choice",
      form: "questions",
      questions: [
        {
          text: "Which channel should the build use?",
          header: "Release chan",
          options: [{ label: "Stable" }, { label: "Pre-release" }],
          multi: false,
          free: 500,
        },
        {
          text: "Which boards should be flashed?",
          header: "Boards",
          options: [{ label: "Card A", desc: "Desk" }, { label: "Card B" }],
          multi: true,
          free: 500,
        },
      ],
    });
    expect(route.ask).not.toHaveProperty("options");
    expect(route.ask).not.toHaveProperty("free");
  });

  it("offers a plan approval as the form plan with the plan as detail", () => {
    const route = askRoute(
      userInputRouteOf(
        userInput({
          toolName: "ExitPlanMode",
          prompt: "Review this implementation plan.",
          questions: [
            {
              question: "Review this implementation plan.",
              multiSelect: false,
              options: [{ value: "approve", label: "Approve" }],
            },
          ],
          input: { plan: "1. Bump the version\n2. Run the tests" },
          schema: { interaction: "plan_approval", toolName: "ExitPlanMode" },
        }),
        CONTEXT,
      ),
    );
    expect(route.interaction).toBe("plan");
    expect(route.ask).toEqual({
      thread: "anet-one:firmware",
      agent: "ANet One",
      source: "anet-one",
      app: "anet-one",
      text: "Approve the plan: Update the firmware version",
      type: "approval",
      form: "plan",
      category: "other",
      risk: 1,
      detail: "1. Bump the version\n2. Run the tests",
    });
  });

  it("follows ANet One's own automatic answer with the request's lifetime", () => {
    const route = askRoute(
      userInputRouteOf(userInput(), { ...CONTEXT, deadlineAtMs: NOW + 120_000 }),
    );
    expect(route.ask.ttl_s).toBe(120);
    const short = askRoute(userInputRouteOf(userInput(), { ...CONTEXT, deadlineAtMs: NOW + 1 }));
    expect(short.ask.ttl_s).toBe(30);
  });

  it("asks for attention on the computer for what a device cannot answer", () => {
    expect(
      userInputRouteOf(
        userInput({
          toolName: "McpElicitation",
          schema: { interaction: "mcp_elicitation" },
          questions: [],
        }),
        CONTEXT,
      ),
    ).toEqual({
      kind: "attention",
      text: "Needs attention on the computer: Update the firmware version",
    });
    const longLabel = userInput({
      questions: [
        {
          question: "Pick one",
          multiSelect: false,
          options: [
            { value: "a", label: "x".repeat(65) },
            { value: "b", label: "Short" },
          ],
        },
      ],
    });
    expect(userInputRouteOf(longLabel, CONTEXT).kind).toBe("attention");
    const repeated = userInput({
      questions: [
        {
          question: "Pick one",
          multiSelect: false,
          options: [
            { value: "a", label: "Same" },
            { value: "b", label: "Same" },
          ],
        },
      ],
    });
    expect(userInputRouteOf(repeated, CONTEXT).kind).toBe("attention");
  });
});

describe("decisions to answers", () => {
  const single = askRoute(userInputRouteOf(userInput(), CONTEXT));

  it("answers a question chosen on a device with the option value", () => {
    // answer.json: "question answered by a card that got a single choice".
    expect(
      interactionAnswerOf(single, { state: "chosen", choice: 0, values: [["Stable"]] }),
    ).toEqual({
      outcome: "answered",
      answer: {
        action: "accept",
        content: {
          answers: { "Which channel should the build use?": "Stable" },
          answer_0: "Stable",
          answer: "Stable",
        },
      },
    });
  });

  it("answers free text and a suggestion with a note", () => {
    // answer.json: "question answered in free text" and "with a suggestion and a note".
    expect(interactionAnswerOf(single, { state: "chosen", values: [["Nightly"]] })?.answer).toEqual(
      {
        action: "accept",
        content: {
          answers: { "Which channel should the build use?": "Nightly" },
          answer_0: "Nightly",
          answer: "Nightly",
        },
      },
    );
    expect(
      interactionAnswerOf(single, { state: "chosen", choice: 1, text: "Not latest" })?.answer,
    ).toEqual({
      action: "accept",
      content: {
        answers: { "Which channel should the build use?": "Pre-release, Not latest" },
        answer_0: "Pre-release",
        answer: "Pre-release",
      },
    });
  });

  it("declines a skipped question", () => {
    // answer.json: "question skipped".
    expect(interactionAnswerOf(single, { state: "chosen", choice: 2 })).toEqual({
      outcome: "skipped",
      answer: { action: "decline" },
    });
  });

  it("answers a multi-select with every chosen value", () => {
    const multi = askRoute(
      userInputRouteOf(
        userInput({
          questions: [
            {
              question: "Which boards?",
              multiSelect: true,
              options: [
                { value: "card-a", label: "Card A" },
                { value: "card-b", label: "Card B" },
                { value: "card-c", label: "Card C" },
              ],
            },
          ],
        }),
        CONTEXT,
      ),
    );
    // answer.json: "multi-select" and "answered by a card that got a single choice".
    expect(interactionAnswerOf(multi, { state: "chosen", choices: [0, 1] })?.answer).toEqual({
      action: "accept",
      content: {
        answers: { "Which boards?": "card-a, card-b" },
        answer_0: ["card-a", "card-b"],
        answer: ["card-a", "card-b"],
      },
    });
    expect(
      interactionAnswerOf(multi, { state: "chosen", choice: 2, choices: [2] })?.answer,
    ).toMatchObject({ content: { answer_0: ["card-c"] } });
    // answer.json: "multi-select declined".
    expect(interactionAnswerOf(multi, { state: "chosen", choice: 3 })?.outcome).toBe("skipped");
  });

  it("answers several questions from the values", () => {
    const route = askRoute(
      userInputRouteOf(
        userInput({
          questions: [
            {
              question: "Which channel?",
              multiSelect: false,
              options: [
                { value: "stable", label: "Stable" },
                { value: "pre", label: "Pre-release" },
              ],
            },
            {
              question: "Release note?",
              multiSelect: false,
              options: [
                { value: "none", label: "None." },
                { value: "short", label: "Short" },
              ],
            },
          ],
        }),
        CONTEXT,
      ),
    );
    // answer.json: "several questions answered".
    expect(
      interactionAnswerOf(route, {
        state: "chosen",
        choice: 0,
        values: [["Pre-release"], ["Fixes the card budget."]],
      })?.answer,
    ).toEqual({
      action: "accept",
      content: {
        answers: { "Which channel?": "pre", "Release note?": "Fixes the card budget." },
        answer_0: "pre",
        answer_1: "Fixes the card budget.",
      },
    });
    // answer.json: "several questions skipped".
    expect(interactionAnswerOf(route, { state: "chosen", choice: 1 })?.outcome).toBe("skipped");
  });

  it("approves or keeps planning a plan", () => {
    const plan = askRoute(
      userInputRouteOf(
        userInput({
          toolName: "ExitPlanMode",
          questions: [],
          input: { plan: "1. Bump" },
          schema: { interaction: "plan_approval" },
        }),
        CONTEXT,
      ),
    );
    // answer.json: "plan approved on a card".
    expect(interactionAnswerOf(plan, { state: "allowed", choice: 0 })).toEqual({
      outcome: "approved",
      answer: {
        action: "accept",
        content: {
          answers: { "Review this implementation plan.": "approve" },
          answer_0: "approve",
          answer: "approve",
        },
      },
    });
    expect(interactionAnswerOf(plan, { state: "denied", choice: 1 })).toEqual({
      outcome: "kept-planning",
      answer: { action: "decline" },
    });
  });

  it("leaves the local dialog alone when a request expires or is withdrawn", () => {
    expect(interactionAnswerOf(single, { state: "expired" })).toBeNull();
    expect(interactionAnswerOf(single, { state: "cancelled" })).toBeNull();
    expect(interactionAnswerOf(single, { state: "allowed", choice: 0 })).toBeNull();
  });

  it("builds the conversation view's content shape", () => {
    expect(
      questionContentOf(
        [{ question: "Q", multi: false, labels: ["A"], values: ["a"] }],
        [["", " "]],
      ),
    ).toEqual({ answers: {} });
  });
});

describe("milestones", () => {
  it("maps the session plan to plan items", () => {
    expect(
      planItemsOf([
        { id: "1", content: "Bump the version", status: "completed" },
        { id: "2", content: "Run   the\ntests", status: "inProgress" },
        { id: "3", content: "Flash", status: "pending" },
      ]),
    ).toEqual([
      { id: "1", subject: "Bump the version", status: "completed" },
      { id: "2", subject: "Run the tests", status: "in_progress" },
      { id: "3", subject: "Flash", status: "pending" },
    ]);
  });
});
