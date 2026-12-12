/**
 * Prompt registry, platform region (docs/anet/developer-mode.rst): byte-identity golden test for
 * the texts that the bootstrap package sends to a model — the built-in /init and /workflow
 * commands, the script-workflow agent prompt, the dynamic-workflow driver texts (ask epilogues,
 * nudge, transient continuation, escalation and search budgets, submit refusals), the session goal
 * state reminders and the permission-denied tool result.
 *
 * The fixture was written once from the code before the migration (PROMPT_GOLDEN_UPDATE=1) and is
 * never regenerated: after the migration the same builders must produce the same bytes.
 */
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { DefaultRuntimeConfig } from "@anet-one/contracts";
import { describe, expect, it } from "vitest";
import {
  BUILTIN_WORKFLOW_COMMAND,
  expandBuiltinWorkflowCommandPrompt,
} from "../src/builtin-workflow-command.js";
import { resolveANetOneBuiltinPromptCommand } from "../src/builtin-prompt-command.js";
import { buildAgentPrompt } from "../src/app/script-workflow-utils.js";
import * as driverHelpers from "../src/app/workflow-driver-helpers.js";
import { qualityEpilogue } from "../src/app/workflow-ask-epilogue.js";
import { webSearchBudgetExhaustedMessage } from "../src/app/workflow-driver-web-search-budget.js";
import { makeSessionEscalatePort } from "../src/app/workflow-driver-escalation.js";
import { makeSessionSubmitPort } from "../src/app/workflow-driver-submit-bridge.js";
import { createSessionFacade } from "../src/app/session-facade.js";
import * as permissionOptions from "../src/permission-options.js";
import {
  PLATFORM_COMMAND_INIT_ADDITIONAL_PROMPT,
  PLATFORM_COMMAND_INIT_PROMPT,
  PLATFORM_COMMAND_WORKFLOW_PROMPT,
  PLATFORM_PERMISSION_DENIED_FEEDBACK_PROMPT,
  PLATFORM_PERMISSION_DENIED_PROMPT,
  PLATFORM_REMINDER_GOAL_CLEARED_PROMPT,
  PLATFORM_REMINDER_GOAL_PAUSED_PROMPT,
  PLATFORM_REMINDER_GOAL_RESUMED_PROMPT,
  PLATFORM_WORKFLOW_ASK_NUDGE_PROMPT,
  PLATFORM_WORKFLOW_ASK_QUALITY_CONFIDENCE_PROMPT,
  PLATFORM_WORKFLOW_ASK_QUALITY_EVIDENCE_PROMPT,
  PLATFORM_WORKFLOW_ASK_QUALITY_PROMPT,
  PLATFORM_WORKFLOW_ASK_SCHEMA_EPILOGUE_PROMPT,
  PLATFORM_WORKFLOW_ASK_TRANSIENT_CONTINUE_PROMPT,
  PLATFORM_WORKFLOW_ASK_TYPED_TOOL_EPILOGUE_PROMPT,
  PLATFORM_WORKFLOW_ESCALATION_BUDGET_PROMPT,
  PLATFORM_WORKFLOW_ESCALATION_NO_ACTIVE_ASK_PROMPT,
  PLATFORM_WORKFLOW_SCRIPT_SKILLS_PROMPT,
  PLATFORM_WORKFLOW_SCRIPT_STRUCTURED_OUTPUT_PROMPT,
  PLATFORM_WORKFLOW_SUBMIT_NO_ACTIVE_ASK_PROMPT,
  PLATFORM_WORKFLOW_SUBMIT_SUPERSEDED_PROMPT,
  PLATFORM_WORKFLOW_SUBMIT_UNTYPED_ASK_PROMPT,
  PLATFORM_WORKFLOW_WEB_SEARCH_BUDGET_PROMPT,
  defaultPromptText,
} from "@anet-one/shared/prompts";

const FIXTURE = join(
  dirname(fileURLToPath(import.meta.url)),
  "fixtures",
  "prompt-registry",
  "platform-bootstrap.json",
);

const SCHEMA = {
  type: "object",
  properties: { title: { type: "string" }, points: { type: "array", items: { type: "string" } } },
  required: ["title"],
};

/** Reads a text that is either a constant (before the migration) or a function (after). */
function textOf(value: unknown): string {
  return typeof value === "function" ? (value as () => string)() : (value as string);
}

async function goalReminders(): Promise<Record<string, string>> {
  const reminders: string[] = [];
  let previous: { status: string; targetID: string } | null = null;
  const noop = async () => undefined;
  const facade = createSessionFacade({
    configResult: { config: DefaultRuntimeConfig },
    sessionId: "goal-session",
    traceContext: { traceId: "goal" },
    prepareUserExecutionBoundary: noop,
    runtime: {
      getActiveTurnInfo: () => undefined,
      ensureSessionPersistedForExternalActivity: noop,
      recordExternalUserPrompt: noop,
      recordTargetChanged: noop,
      recordGoalStateChangeReminder: async (input: { text: string }) => {
        reminders.push(input.text);
      },
    },
    sessionStore: {
      readTarget: async () => previous,
      updateTargetStatus: async (input: { status: string }) => ({
        status: input.status,
        targetID: "t1",
      }),
      clearTarget: async () => true,
    },
  } as never);
  previous = { status: "active", targetID: "t1" };
  await facade.updateTargetStatus("paused" as never);
  previous = { status: "paused", targetID: "t1" };
  await facade.updateTargetStatus("active" as never);
  await facade.clearTarget();
  return {
    "goal.paused": reminders[0] ?? "",
    "goal.resumed": reminders[1] ?? "",
    "goal.cleared": reminders[2] ?? "",
  };
}

async function driverRefusals(): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  const escalate = makeSessionEscalatePort(
    { sessions: new Map(), qidToSession: new Map() } as never,
    "s1" as never,
    { id: "actor#1" } as never,
    { name: "worker" } as never,
  );
  const noAsk = await escalate.escalate({ question: "q" } as never);
  out["escalation.noActiveAsk"] = (noAsk as { message: string }).message;

  const exhaustedState = { currentInstance: { id: "i1" }, escalationsUsed: 3 };
  const exhausted = await makeSessionEscalatePort(
    { sessions: new Map([["s2", exhaustedState]]), qidToSession: new Map() } as never,
    "s2" as never,
    { id: "actor#1" } as never,
    { name: "worker" } as never,
  ).escalate({ question: "q" } as never);
  out["escalation.budgetExhausted"] = (exhausted as { message: string }).message;

  const sink = { askSubmitAttempted: () => undefined };
  const noAskSubmit = await makeSessionSubmitPort(
    { sessions: new Map(), sink } as never,
    "s1" as never,
  ).respond({ result: {} } as never);
  out["submit.noActiveAsk"] = JSON.stringify(noAskSubmit);

  const untypedState = { currentInstance: { id: "i1" }, currentTyped: false };
  const untyped = await makeSessionSubmitPort(
    { sessions: new Map([["s3", untypedState]]), sink } as never,
    "s3" as never,
  ).respond({ result: {} } as never);
  out["submit.untypedAsk"] = JSON.stringify(untyped);

  let superseded = "";
  const typedState = {
    currentInstance: { id: "i1" },
    currentTyped: true,
    pendingSubmit: {
      reject: (error: Error) => {
        superseded = error.message;
      },
    },
  };
  void makeSessionSubmitPort(
    { sessions: new Map([["s4", typedState]]), sink } as never,
    "s4" as never,
  ).respond({ result: {} } as never);
  out["submit.superseded"] = superseded;
  return out;
}

async function collect(): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  out["init.plain"] =
    resolveANetOneBuiltinPromptCommand("/init", { workingDirectory: "/work/repo" }) ?? "";
  out["init.withArgs"] =
    resolveANetOneBuiltinPromptCommand("/init  Keep it short.\nMention the e2e suite. ", {
      workingDirectory: "/work/repo",
    }) ?? "";
  out["workflow.content"] = BUILTIN_WORKFLOW_COMMAND.content;
  out["workflow.bytes"] =
    `${BUILTIN_WORKFLOW_COMMAND.bytesRead}/${BUILTIN_WORKFLOW_COMMAND.sizeBytes}`;
  out["workflow.expanded"] = expandBuiltinWorkflowCommandPrompt("review the parser for leaks");
  out["workflow.expandedEmpty"] = expandBuiltinWorkflowCommandPrompt("");
  out["workflow.resolved"] =
    resolveANetOneBuiltinPromptCommand("/workflow audit the docs", {
      workingDirectory: "/work/repo",
    }) ?? "";

  out["script.plain"] = buildAgentPrompt({ prompt: "Summarize the repo." });
  out["script.full"] = buildAgentPrompt({
    prompt: "Summarize the repo.",
    opts: { instructions: "You are terse.", skills: ["pdf", "docx"], schema: SCHEMA },
  } as never);

  out["ask.quality.none"] = qualityEpilogue(undefined);
  out["ask.quality.schemaPlain"] = qualityEpilogue(SCHEMA);
  out["ask.quality.evidence"] = qualityEpilogue({ properties: { evidence: {} } });
  out["ask.quality.confidence"] = qualityEpilogue({ properties: { confidence: {} } });
  out["ask.quality.both"] = qualityEpilogue({ properties: { evidence: {}, confidence: {} } });
  out["ask.schemaEpilogue"] = driverHelpers.schemaEpilogue(SCHEMA);
  out["ask.schemaEpilogueAny"] = driverHelpers.schemaEpilogue(undefined);
  out["ask.typedToolEpilogue"] = textOf(
    (driverHelpers as Record<string, unknown>).TYPED_TOOL_EPILOGUE ??
      (driverHelpers as Record<string, unknown>).typedToolEpilogue,
  );
  out["ask.nudge"] = textOf(
    (driverHelpers as Record<string, unknown>).NUDGE_PROMPT ??
      (driverHelpers as Record<string, unknown>).nudgePrompt,
  );
  out["ask.transientContinue"] = textOf(
    (driverHelpers as Record<string, unknown>).TRANSIENT_CONTINUE_PROMPT ??
      (driverHelpers as Record<string, unknown>).transientContinuePrompt,
  );
  out["webSearch.budgetExhausted"] = webSearchBudgetExhaustedMessage(7);
  Object.assign(out, await driverRefusals());
  Object.assign(out, await goalReminders());

  const deny = permissionOptions
    .buildProtocolPermissionOptions({ toolName: "Bash", input: { command: "ls" } })
    .find((option) => option.kind === "deny");
  out["permission.denyOption"] = deny?.response.reason ?? "";
  out["permission.denied"] = permissionOptions.buildPermissionDeniedContent(undefined);
  out["permission.deniedBlank"] = permissionOptions.buildPermissionDeniedContent("   ");
  out["permission.deniedFeedback"] = permissionOptions.buildPermissionDeniedContent(
    "  Use the staging database instead.\nThen continue. ",
  );
  return out;
}

describe("prompt registry (platform): bootstrap golden texts", () => {
  it("produces the same bytes as before the migration", async () => {
    const actual = await collect();
    if (process.env.PROMPT_GOLDEN_UPDATE === "1" && !existsSync(FIXTURE)) {
      mkdirSync(dirname(FIXTURE), { recursive: true });
      writeFileSync(FIXTURE, `${JSON.stringify(actual, null, 2)}\n`);
    }
    const expected = JSON.parse(readFileSync(FIXTURE, "utf8")) as Record<string, string>;
    expect(actual).toEqual(expected);
  });

  it("registers each text with a default equal to the fixture", () => {
    const fixture = JSON.parse(readFileSync(FIXTURE, "utf8")) as Record<string, string>;
    const epilogue = (text: string) => `\n\n---\n${text}`;
    const expectedOf = (key: string) =>
      (JSON.parse(fixture[key]!) as { violations: { expected: string }[] }).violations[0]!.expected;
    const initValues = {
      workingDirectory: "/work/repo",
      targetPath: "/work/repo/AGENTS.md",
      anetOneInstructionPath: "/work/repo/.anet-one/AGENTS.md",
      agentsInstructionPath: "/work/repo/.agents/AGENTS.md",
    };
    expect(
      defaultPromptText(PLATFORM_COMMAND_INIT_PROMPT, {
        ...initValues,
        additionalInstructions: "",
      }),
    ).toBe(fixture["init.plain"]);
    expect(
      defaultPromptText(PLATFORM_COMMAND_INIT_PROMPT, {
        ...initValues,
        additionalInstructions: `\n${defaultPromptText(PLATFORM_COMMAND_INIT_ADDITIONAL_PROMPT, {
          instructions: "Keep it short.\nMention the e2e suite.",
        })}`,
      }),
    ).toBe(fixture["init.withArgs"]);
    expect(
      defaultPromptText(PLATFORM_COMMAND_WORKFLOW_PROMPT, { skillName: "dynamic-workflows" }),
    ).toBe(fixture["workflow.content"]);
    expect(
      [
        "You are terse.",
        defaultPromptText(PLATFORM_WORKFLOW_SCRIPT_SKILLS_PROMPT, { skills: "pdf, docx" }),
        "Summarize the repo.",
        defaultPromptText(PLATFORM_WORKFLOW_SCRIPT_STRUCTURED_OUTPUT_PROMPT, {
          schema: JSON.stringify(SCHEMA),
        }),
      ].join("\n\n"),
    ).toBe(fixture["script.full"]);
    const evidence = defaultPromptText(PLATFORM_WORKFLOW_ASK_QUALITY_EVIDENCE_PROMPT);
    const confidence = defaultPromptText(PLATFORM_WORKFLOW_ASK_QUALITY_CONFIDENCE_PROMPT);
    const quality = (schemaFieldNotes: string) =>
      epilogue(defaultPromptText(PLATFORM_WORKFLOW_ASK_QUALITY_PROMPT, { schemaFieldNotes }));
    expect(quality("")).toBe(fixture["ask.quality.none"]);
    expect(quality(`\n${evidence}`)).toBe(fixture["ask.quality.evidence"]);
    expect(quality(`\n${confidence}`)).toBe(fixture["ask.quality.confidence"]);
    expect(quality(`\n${evidence}\n${confidence}`)).toBe(fixture["ask.quality.both"]);
    expect(
      epilogue(
        defaultPromptText(PLATFORM_WORKFLOW_ASK_SCHEMA_EPILOGUE_PROMPT, {
          schema: JSON.stringify(SCHEMA, null, 2),
        }),
      ),
    ).toBe(fixture["ask.schemaEpilogue"]);
    expect(epilogue(defaultPromptText(PLATFORM_WORKFLOW_ASK_TYPED_TOOL_EPILOGUE_PROMPT))).toBe(
      fixture["ask.typedToolEpilogue"],
    );
    expect(defaultPromptText(PLATFORM_WORKFLOW_ASK_NUDGE_PROMPT)).toBe(fixture["ask.nudge"]);
    expect(defaultPromptText(PLATFORM_WORKFLOW_ASK_TRANSIENT_CONTINUE_PROMPT)).toBe(
      fixture["ask.transientContinue"],
    );
    expect(defaultPromptText(PLATFORM_WORKFLOW_WEB_SEARCH_BUDGET_PROMPT, { limit: "7" })).toBe(
      fixture["webSearch.budgetExhausted"],
    );
    expect(defaultPromptText(PLATFORM_WORKFLOW_ESCALATION_NO_ACTIVE_ASK_PROMPT)).toBe(
      fixture["escalation.noActiveAsk"],
    );
    expect(
      defaultPromptText(PLATFORM_WORKFLOW_ESCALATION_BUDGET_PROMPT, { maxEscalations: "3" }),
    ).toBe(fixture["escalation.budgetExhausted"]);
    expect(defaultPromptText(PLATFORM_WORKFLOW_SUBMIT_NO_ACTIVE_ASK_PROMPT)).toBe(
      expectedOf("submit.noActiveAsk"),
    );
    expect(defaultPromptText(PLATFORM_WORKFLOW_SUBMIT_UNTYPED_ASK_PROMPT)).toBe(
      expectedOf("submit.untypedAsk"),
    );
    expect(defaultPromptText(PLATFORM_WORKFLOW_SUBMIT_SUPERSEDED_PROMPT)).toBe(
      fixture["submit.superseded"],
    );
    expect(defaultPromptText(PLATFORM_REMINDER_GOAL_PAUSED_PROMPT)).toBe(fixture["goal.paused"]);
    expect(defaultPromptText(PLATFORM_REMINDER_GOAL_RESUMED_PROMPT)).toBe(fixture["goal.resumed"]);
    expect(defaultPromptText(PLATFORM_REMINDER_GOAL_CLEARED_PROMPT)).toBe(fixture["goal.cleared"]);
    const denial = defaultPromptText(PLATFORM_PERMISSION_DENIED_PROMPT);
    expect(denial).toBe(fixture["permission.denied"]);
    expect(
      defaultPromptText(PLATFORM_PERMISSION_DENIED_FEEDBACK_PROMPT, {
        denial,
        feedback: "Use the staging database instead.\nThen continue.",
      }),
    ).toBe(fixture["permission.deniedFeedback"]);
  });
});
