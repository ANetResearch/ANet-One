import { afterEach, describe, it } from "vitest";
import { setProtectionState } from "@anet-one/shared";
import { createSessionId } from "@anet-one/contracts";
import {
  formatWorkflowBlockedNotification,
  formatWorkflowEscalationNotification,
  formatWorkflowHoleNotification,
} from "../src/runtime-task/workflow-notification-copy.js";
import { formatBrowserAmbientUserInput } from "../src/runtime/helpers/conversation.js";
import { resolvedPathReferenceAttachment } from "../src/runtime/helpers/attachment-path-reference.js";
import { officialCuaRasterUnavailableBlock } from "../src/runtime/helpers/official-cua-media.js";
import { buildSelectionSideChatBoundary } from "../src/runtime/session-fork-commit/builders.js";
import { buildPluginReferenceReminderBody } from "../src/plugin-reference/reminder.js";
import { mcpUnavailableReason } from "../src/mcp/runtime/session.js";
import { attachGenUiContext } from "../src/agent/message-history.js";
import { buildPhasePrompt, buildScheduledNodePrompt } from "../src/workflow/expert/prompts.js";
import {
  buildDefaultNodePrompt,
  buildDefaultPlannerPrompt,
} from "../src/workflow/scheduler/prompts.js";
import { PROVIDER_TOOL_INTERRUPTED_RESULT } from "../src/runtime/provider-tool-rounds/cards.js";
import { expectPromptGolden } from "./prompt-registry-agent-golden.js";

const FIXTURE = "agent-longtail";
const NOW = Date.UTC(2026, 11, 11, 12, 0, 0);

function question(index: number) {
  return {
    qid: `q${index}`,
    actor: `actor-${index}`,
    actorName: index % 2 === 0 ? `Reviewer ${index}` : undefined,
    question: `Which branch should run ${index}?`,
    context: index === 0 ? "Both look valid." : undefined,
    askedAt: NOW - (index + 3) * 60_000,
  };
}

function hole(index: number) {
  return {
    siteId: `h${index}`,
    name: `step${index}`,
    type: "string[]",
    line: index === 0 ? 12 : undefined,
    since: NOW - (index + 2) * 60_000,
  };
}

export function collectLongTailPrompts(): Record<string, string> {
  const out: Record<string, string> = {};

  // Workflow run notifications
  const escalation = {
    runLabel: "Audit",
    runId: "run_1",
    qid: "q1",
    actor: "Reviewer",
    question: "Which file?",
  };
  out["workflow.escalation"] = formatWorkflowEscalationNotification({
    ...escalation,
    context: "Two candidates.",
  });
  out["workflow.escalation.noContext"] = formatWorkflowEscalationNotification(escalation);
  const holeBase = {
    runLabel: "Audit",
    runId: "run_1",
    holeId: "h1",
    name: "pick",
    type: "string",
  };
  out["workflow.hole.full"] = formatWorkflowHoleNotification({
    ...holeBase,
    prompt: "Choose the files.",
    draftPath: "/tmp/draft.js",
    line: 7,
    before: "scan",
    after: "review",
  });
  out["workflow.hole.draftNoLine"] = formatWorkflowHoleNotification({
    ...holeBase,
    draftPath: "/tmp/draft.js",
    before: "scan",
  });
  out["workflow.hole.after"] = formatWorkflowHoleNotification({ ...holeBase, after: "review" });
  out["workflow.hole.plain"] = formatWorkflowHoleNotification(holeBase);
  const blockedBase = { runLabel: "Audit", runId: "run_1", now: NOW };
  out["workflow.blocked.oneQuestion"] = formatWorkflowBlockedNotification({
    ...blockedBase,
    ordinal: 1,
    total: 2,
    questions: [question(0)] as never,
    holes: [],
  });
  out["workflow.blocked.mixedDraft"] = formatWorkflowBlockedNotification({
    ...blockedBase,
    ordinal: 2,
    total: 2,
    questions: [question(0), question(1)] as never,
    holes: [hole(0)] as never,
    draftPath: "/tmp/draft.js",
  });
  out["workflow.blocked.holesOnly"] = formatWorkflowBlockedNotification({
    ...blockedBase,
    ordinal: 1,
    total: 2,
    questions: [],
    holes: [hole(0), hole(1)] as never,
  });
  out["workflow.blocked.many"] = formatWorkflowBlockedNotification({
    ...blockedBase,
    ordinal: 1,
    total: 2,
    questions: Array.from({ length: 10 }, (_, index) => question(index)) as never,
    holes: [],
  });

  // In-app browser ambient state
  out["browser.desktop"] = formatBrowserAmbientUserInput(
    "Fix the header",
    { tabCount: 2, currentUrl: "http://127.0.0.1:3000/" },
    "desktop",
  );
  out["browser.mobile"] = formatBrowserAmbientUserInput("Fix it", { tabCount: 1 }, "mobile");

  // Path reference attachments
  for (const reason of [
    "deferred_topic_history",
    "deferred_clipboard_text",
    "image_too_large",
    "pdf_too_large",
    "text_too_large",
    "video_too_large",
    "unknown_kind",
  ]) {
    const resolved = resolvedPathReferenceAttachment(
      { type: "file", path: "/tmp/a.bin" } as never,
      "/tmp/a.bin",
      { reason: reason as never, mime: "application/pdf" },
    );
    out[`pathReference.${reason}`] = String(
      (resolved.contentBlock as { text?: string }).text ?? "",
    );
  }

  out["cua.rasterUnavailable"] = String(
    (officialCuaRasterUnavailableBlock() as { text?: string }).text ?? "",
  );

  const boundary = buildSelectionSideChatBoundary(
    { config: {} } as never,
    createSessionId("sess_child"),
    undefined,
  );
  out["sideChat.boundary"] = String((boundary.parts[0] as { text?: string }).text ?? "");

  out["pluginReference"] =
    buildPluginReferenceReminderBody({
      references: ["demo@mkt-a"],
      catalog: {
        plugins: [
          {
            pluginId: "demo@mkt-a",
            name: "demo",
            marketplace: "mkt-a",
            enabled: true,
            conflictingPluginIds: [],
            skillQualifiedNames: ["demo:search"],
            mcpServerNames: ["plugin:demo:main"],
            subagentNames: [],
            rootPath: "/plugins/demo",
          },
        ],
      } as never,
      liveSkills: [
        {
          qualifiedName: "demo:search",
          pluginName: "demo",
          rootPath: "/plugins/demo/skills",
          source: "plugin",
        },
      ],
      liveMcpServers: [
        { serverName: "plugin:demo:main", connected: true, providerVisibleToolCount: 2 },
      ],
    }).body ?? "<null>";

  for (const serverClass of [
    "not_configured",
    "disabled",
    "needs_auth",
    "pending",
    "connected",
    "absent",
    "failed",
  ] as const) {
    out[`mcp.unavailable.${serverClass}`] = mcpUnavailableReason(serverClass, "docs");
  }

  const genUiEntry = {
    message: { role: "user" as const, content: "hello" },
  };
  for (const framing of [true, false]) {
    setProtectionState({ promptInjectionFraming: framing });
    const attached = attachGenUiContext(
      genUiEntry as never,
      [{ path: "/project/view.html", state: { count: 1 } }] as never,
    );
    out[`genUi.${framing ? "framed" : "plain"}`] = String(
      (attached.metadata as { genUiState?: string } | undefined)?.genUiState ?? "",
    );
  }
  setProtectionState({});

  // Expert workflow prompts
  const snapshot = {
    runId: "run_x",
    cwd: "/workspace",
    task: "Add login",
    strategy: {
      clarify: { maxRounds: 3, minRounds: 1, confidenceThreshold: 0.8 },
      executor: { frontierTarget: 2, maxConcurrentLoops: 3, maxPlannerRuns: 4 },
      reactLoop: { maxRounds: 5 },
      finalCritic: { maxIterations: 2 },
    },
    artifacts: [{ label: "clarify", path: "/tmp/clarify.md" }],
    graph: { nodes: [], edges: [], collections: [] },
  };
  const phase = {
    phase: "architect",
    title: "Architect",
    description: "Map the task.",
    seedGraphFromArtifact: { targetPhase: "execute" },
  };
  out["expert.phase.graph"] = buildPhasePrompt(snapshot as never, phase as never);
  out["expert.phase.plain"] = buildPhasePrompt(
    { ...snapshot, artifacts: [] } as never,
    { ...phase, seedGraphFromArtifact: undefined } as never,
  );
  out["expert.node"] = buildScheduledNodePrompt(
    snapshot as never,
    phase as never,
    {
      id: "n1",
      title: "Implement auth",
      phase: "execute",
      kind: "task",
      description: "Write the auth module.",
      prompt: "Use the existing session store.",
    } as never,
  );
  out["scheduler.node"] = buildDefaultNodePrompt(
    snapshot as never,
    { id: "n2", title: "Tests", kind: "task" } as never,
    "execute",
  );
  out["scheduler.planner"] = buildDefaultPlannerPrompt(
    snapshot as never,
    { collectionId: "impl", title: "Implementation", goal: "Ship", metric: "Tests pass" } as never,
    "execute",
  );

  out["providerTool.interrupted"] = PROVIDER_TOOL_INTERRUPTED_RESULT;
  return out;
}

describe("prompt registry golden: agent long tail", () => {
  afterEach(() => {
    setProtectionState({});
  });

  it("keeps the long-tail prompts byte-identical", () => {
    expectPromptGolden(FIXTURE, collectLongTailPrompts());
  });
});
