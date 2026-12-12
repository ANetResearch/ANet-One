import { afterEach, describe, it } from "vitest";
import { setProtectionState } from "@anet-one/shared";
import {
  createMessageId,
  createSessionId,
  createToolCallId,
  type RuntimeInputPresentation,
} from "@anet-one/contracts";
import type { RuntimeMessageEntry } from "../src/agent/message-history.js";
import { buildCompactPrompt, buildCompactSummaryMessage } from "../src/compact/prompt.js";
import { buildMemoryExtractionPrompt } from "../src/memory/extraction.js";
import { buildMemoryDreamPrompt } from "../src/memory/dream.js";
import { buildMemorySelectorRequest } from "../src/memory/recall/selector.js";
import {
  formatRelevantMemoryAttachment,
  readRecalledMemories,
} from "../src/memory/recall/content.js";
import { formatMemoryIndexContent } from "../src/memory/index-content.js";
import { buildPersistentAgentMemoryPrompt } from "../src/subagent/persistent-memory-prompt.js";
import { buildExploreAgentPrompt } from "../src/subagent/explore.js";
import { buildGeneralPurposeSystemPrompt } from "../src/subagent/general-purpose.js";
import {
  buildSubagentCommonNotes,
  SUBAGENT_LAUNCHER_MESSAGES_NOTE,
} from "../src/subagent/system-prompt.js";
import { collectAgentListingAttachment } from "../src/subagent/listing.js";
import { formatAgentProfilesForPrompt, normalizeAgentProfiles } from "../src/subagent/profile.js";
import { formatBackgroundSubagentStallNotification } from "../src/subagent/background-stall.js";
import { formatLocalAgentTaskNotification } from "../src/subagent/completion-notification.js";
import {
  buildDateChangeReminderBody,
  buildLanguageReminderBody,
  buildOutputStyleInstructionsBody,
  buildPlanModeExitReminderBody,
  buildRuntimeModeReminderBody,
  buildRuntimeOutputStyleReminderBody,
  buildSilentTurnReminderBody,
  buildTodoReminderBody,
  LANGUAGE_CLEARED_REMINDER,
  languageOfReminderBody,
  OUTPUT_STYLE_RESET_REMINDER,
} from "../src/runtime/helpers/runtime-reminders.js";
import { formatIncomingMessage } from "../src/system-reminder/incoming-message.js";
import { buildPromptAttachmentReminderBodies } from "../src/system-reminder/prompt-attachment.js";
import {
  buildRepeatedToolCallReminderBody,
  buildRepeatedToolResultReminderBody,
  buildToolCallBudgetReminderBody,
} from "../src/runtime/helpers/model-anomaly.js";
import { createSyntheticStreamedToolResult } from "../src/runtime/methods/streaming-tool-synthetic-result.js";
import { USER_STOPPED_TOOL_RESULT_CONTENT } from "../src/runtime/methods/interrupt-marker.js";
import { OUTPUT_TOKEN_CONTINUE_PROMPT } from "../src/runtime/methods/turn-output-token-continuation.js";
import { formatPlanFileReference } from "../src/runtime/helpers/plan-file-continuity.js";
import { withConversationQuotes } from "../src/runtime/helpers/conversation-quotes.js";
import { buildReferencedSessionContextReminderBody } from "../src/session-context/references.js";
import { buildCompactTaskStatusEntries } from "../src/runtime/helpers/compact-task-status.js";
import {
  formatConversationForkNoticeBody,
  formatConversationRewindNoticeBody,
} from "../src/runtime/helpers/rewind.js";
import { formatTaskNotification } from "../src/runtime-task/notification.js";
import {
  formatWorkflowProviderStopError,
  formatWorkflowStallNotification,
} from "../src/runtime-task/workflow-notification-copy.js";
import { MemoryFileSystem } from "./memory-test-utils.js";
import { expectPromptGolden } from "./prompt-registry-agent-golden.js";

const FIXTURE = "agent-runtime";
const DAY = 86_400_000;

function entry(value: unknown): RuntimeMessageEntry {
  return value as RuntimeMessageEntry;
}

function userTurn(text: string, time?: number): RuntimeMessageEntry {
  return entry({
    message: { role: "user", content: text },
    metadata: { source: "real_user" },
    ...(time === undefined ? {} : { time }),
  });
}

function assistant(text: string): RuntimeMessageEntry {
  return entry({ message: { role: "assistant", content: text } });
}

function planReminder(): RuntimeMessageEntry {
  return entry({ kind: "attachment", content: "earlier", metadata: { source: "runtime_mode" } });
}

export async function collectRuntimePrompts(): Promise<Record<string, string>> {
  const out: Record<string, string> = {};

  // Compaction
  out["compact.prompt"] = buildCompactPrompt(undefined);
  out["compact.prompt.custom"] = buildCompactPrompt("Focus on the test output.");
  out["compact.summary.plain"] = buildCompactSummaryMessage("Summary:\nDid things.");
  out["compact.summary.all"] = buildCompactSummaryMessage("Summary:\nDid things.", {
    preservedMessagesKept: true,
    replStateCleared: true,
    suppressFollowup: true,
    transcriptPath: "/tmp/transcript.jsonl",
  });
  const now = new Date(Date.UTC(2026, 11, 11, 12, 0, 0));
  const taskEntries = buildCompactTaskStatusEntries({
    tasks: [
      {
        taskId: "agent_1",
        type: "local_agent",
        status: "running",
        description: "Review the parser",
        startedAt: now.getTime() - 60_000,
      },
      {
        taskId: "agent_2",
        type: "local_agent",
        status: "completed",
        description: "Index files",
        error: "partial",
        startedAt: now.getTime() - 120_000,
        completedAt: new Date(now.getTime() - 10_000),
      },
      {
        taskId: "agent_4",
        type: "local_agent",
        status: "killed",
        description: "Old search",
        startedAt: now.getTime() - 120_000,
        completedAt: new Date(now.getTime() - 10_000),
      },
      {
        taskId: "shell_1",
        type: "local_bash",
        status: "running",
        description: "Run tests",
        command: "pnpm test --watch",
        outputFile: "/tmp/out.txt",
        isBackgrounded: true,
        startedAt: now.getTime() - 30_000,
      },
    ] as never,
    branchGeneration: 0,
    now,
    canContinueAgent: true,
    canReadOutputFile: true,
  });
  taskEntries.forEach((taskEntry, index) => {
    out[`compact.taskStatus[${index}]`] = taskEntry.content as string;
  });
  out["compact.taskStatus.noSendMessage"] = buildCompactTaskStatusEntries({
    tasks: [
      {
        taskId: "agent_1",
        type: "local_agent",
        status: "running",
        description: "Review the parser",
        startedAt: now.getTime() - 60_000,
      },
    ] as never,
    branchGeneration: 0,
    now,
    canContinueAgent: false,
    canReadOutputFile: false,
  })
    .map((taskEntry) => taskEntry.content as string)
    .join("\n----\n");

  // Memory
  const manifest = [
    {
      filePath: "/memory/user_role.md",
      filename: "user_role.md",
      mtimeMs: Date.UTC(2026, 0, 2),
      type: "user" as const,
      description: "The user is a data engineer",
    },
    {
      filePath: "/memory/notes.md",
      filename: "notes.md",
      mtimeMs: Date.UTC(2026, 0, 3),
    },
  ];
  out["memory.extraction.empty"] = buildMemoryExtractionPrompt({ manifest: [], messageCount: 12 });
  out["memory.extraction.manifest"] = buildMemoryExtractionPrompt({ manifest, messageCount: 4 });
  out["memory.dream"] = buildMemoryDreamPrompt({
    memoryRoot: "/memory",
    sessionIds: ["sess_a", "sess_b"],
    transcriptRoot: "/transcripts",
  });
  const selector = buildMemorySelectorRequest({
    query: "how do we deploy",
    state: {
      manifest,
      recalledContentCharacters: 0,
      recalledPaths: new Set(),
    },
  });
  selector.messages.forEach((message, index) => {
    out[`memory.selector[${index}]`] = String(message.content);
  });
  const nowMs = Date.UTC(2026, 11, 11);
  const fileSystem = new MemoryFileSystem({
    "/memory/fresh.md": "Fresh fact.",
    "/memory/old.md": "Old fact.",
    "/memory/long.md": Array.from({ length: 250 }, (_, index) => `line ${index}`).join("\n"),
  });
  const recalled = await readRecalledMemories({
    entries: [
      { filePath: "/memory/fresh.md", filename: "fresh.md", mtimeMs: nowMs - DAY / 2 },
      { filePath: "/memory/old.md", filename: "old.md", mtimeMs: nowMs - 10 * DAY },
      { filePath: "/memory/long.md", filename: "long.md", mtimeMs: nowMs - 3 * DAY },
    ],
    fileSystem,
    nowMs,
  });
  out["memory.recall"] = formatRelevantMemoryAttachment(recalled);
  out["memory.index.lines"] = formatMemoryIndexContent(
    Array.from({ length: 205 }, (_, index) => `- [Item ${index}](item-${index}.md) — hook`).join(
      "\n",
    ),
  );
  out["memory.index.chars"] = formatMemoryIndexContent(
    Array.from({ length: 100 }, (_, index) => `- ${"x".repeat(300)} ${index}`).join("\n"),
  );
  out["memory.index.both"] = formatMemoryIndexContent(
    Array.from({ length: 260 }, (_, index) => `- ${"y".repeat(120)} ${index}`).join("\n"),
  );
  out["memory.index.firstLine"] = formatMemoryIndexContent("z".repeat(30_000));
  for (const scope of ["user", "project", "local"] as const) {
    out[`subagent.persistentMemory.${scope}`] = buildPersistentAgentMemoryPrompt({
      indexContent: scope === "user" ? "" : "- [Alpha](alpha.md) — hook",
      rootDir: "/agent-memory/reviewer",
      scope,
    });
  }

  // Subagents
  out["subagent.explore.embedded"] = buildExploreAgentPrompt({ embeddedSearchEnabled: true });
  out["subagent.explore.tools"] = buildExploreAgentPrompt({ embeddedSearchEnabled: false });
  out["subagent.generalPurpose"] = buildGeneralPurposeSystemPrompt();
  out["subagent.launcherNote"] = SUBAGENT_LAUNCHER_MESSAGES_NOTE;
  out["subagent.commonNotes"] = buildSubagentCommonNotes();
  out["subagent.profiles"] = formatAgentProfilesForPrompt([]) ?? "<null>";
  out["subagent.profiles.embedded"] =
    formatAgentProfilesForPrompt([], { embeddedSearchEnabled: true }) ?? "<null>";
  const profiles = normalizeAgentProfiles([
    {
      name: "reviewer",
      description: "Reviews code",
      source: "user",
      systemPrompt: "private",
      tools: ["Read", "Grep"],
    },
  ]);
  const initial = collectAgentListingAttachment({
    definitions: { activeAgents: profiles },
    entries: [],
    tools: [{ name: "Agent" }],
  });
  out["subagent.listing.initial"] = String(initial?.content ?? "<undefined>");
  const changed = collectAgentListingAttachment({
    definitions: {
      activeAgents: [
        ...profiles.filter((profile) => profile.name !== "reviewer"),
        { name: "writer", description: "Writes docs", source: "user", systemPrompt: "private" },
      ],
    },
    entries: initial ? [initial] : [],
    tools: [{ name: "Agent" }],
  });
  out["subagent.listing.changed"] = String(changed?.content ?? "<undefined>");
  const stallBase = {
    agentId: "agent_7",
    description: "Run the full suite",
    runningForMs: 25 * 60_000,
    noProgressForMs: 21 * 60_000,
    lastProgressAt: Date.UTC(2026, 11, 11, 11, 0, 0),
    nextReportInMs: 20 * 60_000,
    ordinal: 1,
  };
  out["subagent.stall.tool"] = formatBackgroundSubagentStallNotification({
    ...stallBase,
    runningTools: [
      { toolName: "Bash", summary: "pnpm test", runningForMs: 20 * 60_000 } as never,
      { toolName: "Read", runningForMs: 60_000 } as never,
    ],
  });
  out["subagent.stall.noTool"] = formatBackgroundSubagentStallNotification({
    ...stallBase,
    runningTools: [],
  });
  const notification = {
    agentId: "agent_3",
    description: "Audit",
    outputFile: "/tmp/agent_3.out",
    parentToolCallId: "call_1",
    result: "Found two issues.",
    totalDurationMs: 1_000,
    totalTokens: 500,
    totalToolUseCount: 3,
  };
  out["subagent.notification.completed"] = formatLocalAgentTaskNotification({
    ...notification,
    status: "completed",
  });
  out["subagent.notification.parked"] = formatLocalAgentTaskNotification({
    ...notification,
    status: "parked",
  });
  out["subagent.notification.failed"] = formatLocalAgentTaskNotification({
    ...notification,
    status: "failed",
    error: "boom",
  });
  out["subagent.notification.killed.model"] = formatLocalAgentTaskNotification({
    ...notification,
    status: "killed",
    stoppedBy: "model",
  });
  out["subagent.notification.killed.user"] = formatLocalAgentTaskNotification({
    ...notification,
    status: "killed",
    stoppedBy: "user",
  });
  out["subagent.notification.killed.system"] = formatLocalAgentTaskNotification({
    ...notification,
    status: "killed",
  });

  // Runtime reminders
  out["reminder.plan.full"] = buildRuntimeModeReminderBody([], "plan") ?? "<null>";
  const sparseHistory: RuntimeMessageEntry[] = [planReminder()];
  for (let index = 0; index < 7; index++) {
    sparseHistory.push(userTurn(`turn ${index}`), assistant(`answer ${index}`));
  }
  out["reminder.plan.sparse"] = buildRuntimeModeReminderBody(sparseHistory, "plan") ?? "<null>";
  out["reminder.plan.subagent.ask"] =
    buildRuntimeModeReminderBody([], "plan", true, { askUserQuestionAvailable: true }) ?? "<null>";
  out["reminder.plan.subagent.noAsk"] =
    buildRuntimeModeReminderBody([], "plan", true, { askUserQuestionAvailable: false }) ?? "<null>";
  out["reminder.plan.exit"] = buildPlanModeExitReminderBody();
  out["reminder.silent"] =
    buildSilentTurnReminderBody(
      [
        userTurn("go", 0),
        entry({
          message: {
            role: "assistant",
            content: [],
            toolCalls: [{ id: createToolCallId("call_s"), name: "Read", input: {} }],
          },
        }),
      ],
      60_000,
    ) ?? "<null>";
  out["reminder.dateChange"] = buildDateChangeReminderBody("2026-12-12");
  out["reminder.todo.empty"] = buildTodoReminderBody([]);
  out["reminder.todo.items"] = buildTodoReminderBody([
    { content: "Write tests", status: "in_progress", activeForm: "Writing tests" },
    { content: "Ship", status: "pending", activeForm: "Shipping" },
  ] as never);
  out["reminder.outputStyle.reset"] = OUTPUT_STYLE_RESET_REMINDER;
  out["reminder.outputStyle.instructions"] =
    buildOutputStyleInstructionsBody({ name: "Explanatory", prompt: "  Explain choices.  " }) ??
    "<null>";
  out["reminder.outputStyle.active"] =
    buildRuntimeOutputStyleReminderBody({ name: "Explanatory", prompt: "Explain choices." }) ??
    "<null>";
  out["reminder.language.cleared"] = LANGUAGE_CLEARED_REMINDER;
  const languageBody = buildLanguageReminderBody("Español <b>");
  out["reminder.language.body"] = languageBody;
  out["reminder.language.reverse"] = languageOfReminderBody(languageBody) ?? "<undefined>";

  // Incoming messages
  const presentations: RuntimeInputPresentation[] = [
    "user_steer",
    "coordinator_steer",
    "coordinator_input",
    "subagent_reply_steer",
    "subagent_reply",
    "task_notification_steer",
    "task_notification",
  ];
  for (const framing of [true, false]) {
    setProtectionState({ promptInjectionFraming: framing });
    for (const presentation of presentations) {
      out[`incoming.${framing ? "framed" : "plain"}.${presentation}`] = formatIncomingMessage(
        "BODY",
        presentation,
      );
    }
    out[`incoming.${framing ? "framed" : "plain"}.task_notification_steer.humanTurn`] =
      formatIncomingMessage("BODY", "task_notification_steer", { inHumanTurn: true });
  }
  setProtectionState({});

  // Prompt attachments
  const attachmentCases = {
    "file.truncated": {
      content: "a\nb",
      kind: "file" as const,
      label: "/workspace/a.txt",
      truncated: true,
    },
    "inline.truncated": {
      content: "pasted text",
      kind: "inline_text" as const,
      label: "notes",
      truncated: true,
    },
    "attachment.noContent": { kind: "attachment" as const, label: "report.pdf" },
    "attachment.noLabel": { kind: "attachment" as const },
  };
  for (const [name, input] of Object.entries(attachmentCases)) {
    out[`attachment.${name}`] = buildPromptAttachmentReminderBodies(input).join("\n----\n");
  }

  // Long tail
  out["anomaly.repeatedCall"] = buildRepeatedToolCallReminderBody("Read", 4);
  out["anomaly.repeatedResult"] = buildRepeatedToolResultReminderBody("Read");
  out["anomaly.budget"] = buildToolCallBudgetReminderBody(80);
  const toolCall = { id: createToolCallId("call_x"), name: "Bash", input: {} };
  out["streaming.notExecuted"] = String(
    createSyntheticStreamedToolResult(toolCall, "not_executed").modelContent,
  );
  out["streaming.unknown"] = String(
    createSyntheticStreamedToolResult(toolCall, "unknown_execution_state").modelContent,
  );
  out["interrupt.userStopped"] = USER_STOPPED_TOOL_RESULT_CONTENT;
  out["outputToken.continue"] = OUTPUT_TOKEN_CONTINUE_PROMPT;
  out["planFile.reference"] = formatPlanFileReference({
    planContent: "1. Do it",
    planFilePath: "/plans/p.md",
  });
  out["quotes.comment"] = withConversationQuotes("Question", [
    { text: "quoted", comment: "why?" },
  ] as never);
  out["quotes.bot"] = withConversationQuotes("Hi", undefined, {
    botId: "bot_1",
    botIdentity: { name: "Helper", openId: "ou_1" },
    messageId: "m1",
    mentionedBot: true,
    contentParts: [
      { type: "text", text: "hello " },
      { type: "channelMention", name: "Helper", channel: "lark", targetId: "ou_1", refId: "r1" },
    ],
  } as never);
  out["sessionReferences"] =
    buildReferencedSessionContextReminderBody("see #sess_abc and #session_def") ?? "<null>";
  out["rewind.conversation"] = formatConversationRewindNoticeBody({
    keptMessageCount: 3,
    preview: "fix it",
    rewindId: "rw_1",
    targetMessageId: createMessageId("msg_1"),
  });
  out["fork.conversation"] = formatConversationForkNoticeBody({
    parentSessionId: createSessionId("sess_parent"),
    targetMessageId: createMessageId("msg_1"),
  });

  // Workflow notifications
  const workflowBase = {
    taskId: "run_1",
    taskType: "local_workflow" as const,
    summary: "Workflow finished",
    description: "Audit",
    deliveryGuidance: true,
    reports: { count: 3, preview: "- a\n- b", shown: 2 },
  };
  const workflowCases: Record<string, Record<string, unknown>> = {
    completed: { status: "completed", runStatus: "completed" },
    completedArtifacts: {
      status: "completed",
      runStatus: "completed",
      artifacts: { count: 1, preview: "- report", shown: 1 },
    },
    stoppedUser: { status: "stopped", runStatus: "stopped", stopReason: "user" },
    stoppedModel: {
      status: "stopped",
      runStatus: "stopped",
      stopReason: "model",
      scriptPath: "/tmp/run.js",
    },
    stoppedModelNoPath: { status: "stopped", runStatus: "stopped", stopReason: "model" },
    stoppedProvider: {
      status: "stopped",
      runStatus: "stopped",
      stopReason: "provider",
      failure: {
        message: "quota",
        providerStop: {
          kind: "quota",
          providerId: "p",
          providerLabel: "Provider",
          resetAt: Date.UTC(2026, 11, 12),
          providerCode: "429",
          reason: "quota",
        },
      },
    },
    stoppedProviderAuth: {
      status: "stopped",
      runStatus: "stopped",
      stopReason: "provider",
      failure: { message: "auth", providerStop: { kind: "auth", reason: "auth" } },
    },
    stoppedInterrupted: { status: "stopped", runStatus: "stopped", stopReason: "interrupted" },
    stoppedSuperseded: { status: "stopped", runStatus: "stopped", stopReason: "superseded" },
    stoppedUnknown: { status: "stopped", runStatus: "stopped" },
    errored: { status: "errored", runStatus: "errored", scriptPath: "/tmp/run.js" },
    erroredNoPath: { status: "errored", runStatus: "errored" },
    failed: { status: "failed" },
  };
  for (const [name, extra] of Object.entries(workflowCases)) {
    out[`workflow.notification.${name}`] = formatTaskNotification({
      ...workflowBase,
      ...extra,
    } as never);
  }
  for (const kind of [
    "auth",
    "not_configured",
    "model_unavailable",
    "invalid_request",
    "quota",
    "other",
  ]) {
    out[`workflow.providerStop.${kind}`] = formatWorkflowProviderStopError(
      {
        message: "stop",
        providerStop: {
          kind,
          providerId: "p",
          providerLabel: "Provider",
          subagent: "s1",
          subagentName: "Reviewer",
          phase: "review",
          modelId: "m1",
          providerCode: "E1",
          reason: "r",
          rawMessage: "raw text",
        },
      } as never,
      "run_9",
    );
  }
  out["workflow.stall"] = formatWorkflowStallNotification({
    runLabel: "Audit",
    runId: "run_1",
    sinceMs: 21 * 60_000,
    reason: "429",
    cap: 4,
  });
  out["workflow.stall.plain"] = formatWorkflowStallNotification({
    runLabel: "Audit",
    runId: "run_1",
    sinceMs: 21 * 60_000,
  });
  return out;
}

describe("prompt registry golden: agent runtime texts", () => {
  afterEach(() => {
    setProtectionState({});
  });

  it("keeps every runtime prompt byte-identical", async () => {
    expectPromptGolden(FIXTURE, await collectRuntimePrompts());
  });
});
