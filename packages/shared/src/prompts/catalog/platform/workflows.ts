// Platform region: texts the workflow runtimes of the bootstrap package give to subagents — the
// script-workflow agent prompt, the dynamic-workflow ask epilogues and continuation prompts, and
// the fixed refusals returned by the escalate, submit_result and WebSearch budget ports.
//
// Default texts are copied byte for byte from the code that used to hold them; run-time values are
// `{{placeholders}}` substituted where the prompt is built. Comments that explain why a text is
// worded as it is moved here with the text.
import { definePrompt } from "../../registry.js";

const DRIVER_HELPERS = "apps/anet-one-cli/packages/bootstrap/src/app/workflow-driver-helpers.ts";

// ——— Script workflows (legacy `Workflow` tool) ———

export const PLATFORM_WORKFLOW_SCRIPT_SKILLS_PROMPT = definePrompt({
  id: "workflow.script.skills",
  title: "Script workflow: skills hint",
  component: "workflows",
  usedIn: ["apps/anet-one-cli/packages/bootstrap/src/app/script-workflow-utils.ts"],
  description:
    "Paragraph added to a script-workflow agent prompt when the script lists skills for that agent call.",
  placeholders: ["skills"],
  defaultText: "Use these skills if they are available: {{skills}}",
});

export const PLATFORM_WORKFLOW_SCRIPT_STRUCTURED_OUTPUT_PROMPT = definePrompt({
  id: "workflow.script.structured-output",
  title: "Script workflow: structured output",
  component: "workflows",
  usedIn: ["apps/anet-one-cli/packages/bootstrap/src/app/script-workflow-utils.ts"],
  description:
    "Last paragraph of a script-workflow agent prompt when the agent call has a JSON Schema; the schema follows as compact JSON.",
  placeholders: ["schema"],
  defaultText:
    "Return only JSON that conforms to the provided JSON Schema. Do not wrap it in Markdown.\nSchema:\n{{schema}}",
});

// ——— Dynamic workflows: ask epilogues ———
//
// Each epilogue follows the ask text after two blank lines and a `---` separator, which stay in
// code (the format is the contract, and the GUI folds the epilogue by the length of the ask text).

/**
 * Quality standard appended to every ask, typed or untyped. It once branched on the persona's tool
 * tier: a subagent without tools read "every finding cites what you read or ran", looked for tools
 * it did not have and sent `escalate("placeholder")`. Tool tiers are gone — every subagent has the
 * full working tool set — so the standard is one text again.
 *
 * The bullet about the check the ask names exists because subagents picked the command that turns
 * green fastest as "the tests ran": the ask said the whole suite and it ran one file; the ask said
 * e2e and it ran unit tests. The contract keeps the subagent honest; this bullet keeps the scale.
 */
export const PLATFORM_WORKFLOW_ASK_QUALITY_PROMPT = definePrompt({
  id: "workflow.ask.quality-standard",
  title: "Dynamic workflow ask: quality standard",
  component: "workflows",
  usedIn: ["apps/anet-one-cli/packages/bootstrap/src/app/workflow-ask-epilogue.ts"],
  description:
    "Standard for the result appended to every dynamic-workflow ask; schemaFieldNotes holds the evidence and confidence bullets (each after a line break) when the ask's schema has those fields, else it is empty.",
  placeholders: ["schemaFieldNotes"],
  defaultText: [
    "Standard for this result:",
    "- Every finding cites what you read or ran: path and line for code; the exact command and its output for a check; the part of the ask for material the ask itself gave you.",
    "- A check counts as passed only if you ran it during this ask. Otherwise report it as not run.",
    "- Run the check the ask names, at the scale it names. A narrower or faster substitute — one test file for the suite, a build for the tests — is reported as what it is, never as the ask's check; say the exact command you ran.",
    "- Anything you could not do, verify, or find is stated as such — never filled with a plausible guess.{{schemaFieldNotes}}",
    "- If you are blocked by something outside your reach, call `escalate` instead of inventing a value.",
  ].join("\n"),
});

export const PLATFORM_WORKFLOW_ASK_QUALITY_EVIDENCE_PROMPT = definePrompt({
  id: "workflow.ask.quality-standard.evidence",
  title: "Dynamic workflow ask: evidence field note",
  component: "workflows",
  usedIn: ["apps/anet-one-cli/packages/bootstrap/src/app/workflow-ask-epilogue.ts"],
  description:
    "Bullet added to the quality standard when the ask's schema has a top-level `evidence` property.",
  defaultText: "- Put each finding's citation in its `evidence` field.",
});

export const PLATFORM_WORKFLOW_ASK_QUALITY_CONFIDENCE_PROMPT = definePrompt({
  id: "workflow.ask.quality-standard.confidence",
  title: "Dynamic workflow ask: confidence field note",
  component: "workflows",
  usedIn: ["apps/anet-one-cli/packages/bootstrap/src/app/workflow-ask-epilogue.ts"],
  description:
    "Bullet added to the quality standard when the ask's schema has a top-level `confidence` property.",
  defaultText: "- Rate `confidence` honestly; a low value with a reason beats a confident guess.",
});

/**
 * Schema epilogue of a typed ask for a generic subagent: one sentence asking for the tool call, the
 * JSON Schema indented by two spaces, one sentence constraining `result`. The wording avoids
 * "exactly once": in a repair turn the model legitimately calls submit_result more than once.
 */
export const PLATFORM_WORKFLOW_ASK_SCHEMA_EPILOGUE_PROMPT = definePrompt({
  id: "workflow.ask.schema-epilogue",
  title: "Dynamic workflow ask: schema epilogue",
  component: "workflows",
  usedIn: [DRIVER_HELPERS],
  description:
    "Appended after the quality standard to a typed ask of a subagent whose submit_result tool is generic; schema is the ask's JSON Schema, or (any JSON value).",
  placeholders: ["schema"],
  defaultText: [
    "When you have finished, call the `submit_result` tool to submit your final result. Its `result` argument must be a JSON value conforming to this JSON Schema:",
    "",
    "{{schema}}",
    "",
    "Pass the conforming JSON as the `result` argument — do not wrap it or add commentary.",
  ].join("\n"),
});

/** For a mono subagent the schema is already in the tool declaration; one sentence remains. */
export const PLATFORM_WORKFLOW_ASK_TYPED_TOOL_EPILOGUE_PROMPT = definePrompt({
  id: "workflow.ask.typed-tool-epilogue",
  title: "Dynamic workflow ask: typed tool epilogue",
  component: "workflows",
  usedIn: [DRIVER_HELPERS],
  description:
    "Appended after the quality standard to a typed ask of a subagent whose submit_result tool already declares the schema.",
  defaultText:
    "When you have finished, call the `submit_result` tool to submit your final result. Its `result` argument must match the tool's declared schema — pass the conforming JSON directly, do not wrap it or add commentary.",
});

export const PLATFORM_WORKFLOW_ASK_NUDGE_PROMPT = definePrompt({
  id: "workflow.ask.nudge",
  title: "Dynamic workflow ask: submit nudge",
  component: "workflows",
  usedIn: [DRIVER_HELPERS],
  description:
    "Sent as a new turn to a subagent that ended a typed ask without calling submit_result.",
  defaultText:
    "You ended your turn without submitting a result. Call the submit_result tool now with a payload conforming to the required schema.",
});

export const PLATFORM_WORKFLOW_ASK_TRANSIENT_CONTINUE_PROMPT = definePrompt({
  id: "workflow.ask.transient-continue",
  title: "Dynamic workflow ask: continue after a transient failure",
  component: "workflows",
  usedIn: [DRIVER_HELPERS],
  description:
    "Sent as a new turn to a subagent after its model request failed transiently and was abandoned.",
  defaultText:
    "The previous model request failed transiently and was abandoned; continue from where you left off.",
});

// ——— Dynamic workflows: port refusals returned as tool results ———

/**
 * Beyond the per-ask limit escalation is not an error but a discipline: the next call gets an
 * ordinary result telling the subagent to proceed on its best judgement.
 */
export const PLATFORM_WORKFLOW_ESCALATION_BUDGET_PROMPT = definePrompt({
  id: "workflow.escalation.budget-exhausted",
  title: "Escalation budget exhausted",
  component: "workflows",
  usedIn: [
    DRIVER_HELPERS,
    "apps/anet-one-cli/packages/bootstrap/src/app/workflow-driver-escalation.ts",
  ],
  description:
    "Result of the escalate tool when the subagent has used all escalations allowed for one ask.",
  placeholders: ["maxEscalations"],
  defaultText:
    "Escalation budget exhausted: at most {{maxEscalations}} escalations per task. Do not call escalate again. Proceed on your best judgement with the information you have, and state in your final result the assumptions you relied on and the doubts that remain.",
});

export const PLATFORM_WORKFLOW_ESCALATION_NO_ACTIVE_ASK_PROMPT = definePrompt({
  id: "workflow.escalation.no-active-ask",
  title: "Escalation without an active ask",
  component: "workflows",
  usedIn: ["apps/anet-one-cli/packages/bootstrap/src/app/workflow-driver-escalation.ts"],
  description: "Result of the escalate tool when no ask is in flight for the subagent.",
  defaultText:
    "No ask is in flight, so there is nowhere to park this question and nobody would answer it. Escalate only while working on an ask.",
});

export const PLATFORM_WORKFLOW_SUBMIT_NO_ACTIVE_ASK_PROMPT = definePrompt({
  id: "workflow.submit.no-active-ask",
  title: "submit_result without an active ask",
  component: "workflows",
  usedIn: ["apps/anet-one-cli/packages/bootstrap/src/app/workflow-driver-submit-bridge.ts"],
  description:
    "Expectation reported in the submit_result rejection when no ask is awaiting a submitted result.",
  defaultText: "no active ask is awaiting a submitted result",
});

export const PLATFORM_WORKFLOW_SUBMIT_UNTYPED_ASK_PROMPT = definePrompt({
  id: "workflow.submit.untyped-ask",
  title: "submit_result on an untyped ask",
  component: "workflows",
  usedIn: ["apps/anet-one-cli/packages/bootstrap/src/app/workflow-driver-submit-bridge.ts"],
  description:
    "Expectation reported in the submit_result rejection when the current ask has no schema, so the model answers in plain text instead.",
  defaultText: "this ask does not accept submit_result; provide your answer as your final message",
});

export const PLATFORM_WORKFLOW_SUBMIT_SUPERSEDED_PROMPT = definePrompt({
  id: "workflow.submit.superseded",
  title: "submit_result superseded",
  component: "workflows",
  usedIn: ["apps/anet-one-cli/packages/bootstrap/src/app/workflow-driver-submit-bridge.ts"],
  description:
    "Error returned for an earlier pending submit_result call when a newer one arrives in the same ask.",
  defaultText: "This submit was superseded by a newer submit.",
});

/**
 * Per-ask WebSearch budget (packages/dynamic-workflow/docs/execution-engine.md, "Search budget"):
 * a degraded subagent once sent about 2000 searches in 77 minutes. Stating the cut in the result is
 * the only way the main agent and the user learn that the budget was hit.
 */
export const PLATFORM_WORKFLOW_WEB_SEARCH_BUDGET_PROMPT = definePrompt({
  id: "workflow.web-search.budget-exhausted",
  title: "WebSearch budget exhausted",
  component: "workflows",
  usedIn: ["apps/anet-one-cli/packages/bootstrap/src/app/workflow-driver-web-search-budget.ts"],
  description:
    "Error returned to a workflow subagent's WebSearch call once the per-ask search budget is used up.",
  placeholders: ["limit"],
  defaultText:
    "Search budget exhausted: at most {{limit}} WebSearch calls per task. Do not call WebSearch again in this task. Finish from the information you already have, and state in your result that your search was cut short by the search budget.",
});

// ——— Dynamic workflows: answers to escalated questions (main agent) ———

const ESCALATION_REGISTRY =
  "apps/anet-one-cli/packages/bootstrap/src/app/workflow-escalation-registry.ts";

export const PLATFORM_WORKFLOW_QUESTION_ALREADY_RESOLVED_PROMPT = definePrompt({
  id: "workflow.question.already-resolved",
  title: "Workflow question already answered",
  component: "workflows",
  usedIn: [ESCALATION_REGISTRY],
  description:
    "Error returned to the main agent when it answers a workflow question that was already answered.",
  placeholders: ["questionId"],
  defaultText:
    "Question {{questionId}} was already answered and the subagent has moved on with that answer. No need to answer again; if you have more to add, wait for its next escalation.",
});

export const PLATFORM_WORKFLOW_QUESTION_NOT_IN_FLIGHT_PROMPT = definePrompt({
  id: "workflow.question.run-not-in-flight",
  title: "Workflow question no longer awaited",
  component: "workflows",
  usedIn: [ESCALATION_REGISTRY],
  description:
    "Error returned to the main agent when it answers a workflow question whose ask was cancelled or failed.",
  placeholders: ["questionId"],
  defaultText:
    "The ask that raised question {{questionId}} is no longer in flight (the run was cancelled, or that ask already failed), so nobody is waiting for this answer. Use GetWorkflowRun to see the run's current state before deciding what to do next.",
});

export const PLATFORM_WORKFLOW_QUESTION_UNKNOWN_PROMPT = definePrompt({
  id: "workflow.question.unknown",
  title: "Unknown workflow question",
  component: "workflows",
  usedIn: [ESCALATION_REGISTRY],
  description:
    "Error returned to the main agent when it answers a workflow question id that is not known in this process.",
  placeholders: ["questionId"],
  defaultText:
    "Unknown question id {{questionId}}. It may be misspelled, or it may come from a process that is gone: parked questions are not persisted, so they vanish on restart (a resume makes the subagent ask again under a new id). Use GetWorkflowRun to read the run's pendingQuestions for the ids that are actually awaiting an answer.",
});
