// Byte-identity golden test for the fixed notices that tools write into the model context
// (tool-search announcements, MCP status paragraphs, Skill deferral notices, subagent hand-back
// framing, session-control reconciliation, persisted-output envelopes).
//
// The fixture was written once from the code before the migration (PROMPT_GOLDEN_UPDATE=1) and is
// never regenerated.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { DYNAMIC_WORKFLOW_SKILL_NAME, withAgentFailureHandback } from "@anet-one/contracts";
import { renderToolSearchAnnouncement } from "../src/tool/search/description.js";
import { renderMcpSearchMiss, renderMcpStatus } from "../src/tool/search/mcp-diagnostics.js";
import { skillToolEntry } from "../src/tool/handlers/skill.js";
import { agentToolEntry } from "../src/tool/handlers/agent.js";
import { sessionControlToolsByKind } from "../src/tool/session-control/index.js";
import {
  formatCompactPersistedOutputContent,
  formatGenericPersistedOutputContent,
} from "../src/tool/result-persistence-format.js";
import type { ToolExecutionContext } from "../src/tool/types.js";

const FIXTURE_PATH = join(
  dirname(fileURLToPath(import.meta.url)),
  "fixtures",
  "prompt-registry",
  "tool-notices.json",
);

const many = (prefix: string, count: number) =>
  Array.from({ length: count }, (_, index) => `${prefix}${String(index).padStart(2, "0")}`);

function collectAnnouncements(out: Record<string, string>) {
  const added = ["TaskStop", "mcp__docs__search", "CronCreate"];
  for (const mode of ["native", "local"] as const) {
    out[`announcement.${mode}.added`] = renderToolSearchAnnouncement(
      { addedNames: added, removedNames: [], readdedNames: [] },
      mode,
    );
    out[`announcement.${mode}.readded`] = renderToolSearchAnnouncement(
      {
        addedNames: [...added, "mcp__docs__fetch", "TodoRead"],
        removedNames: [],
        readdedNames: ["mcp__docs__search", "mcp__docs__fetch", "TodoRead"],
      },
      mode,
    );
    out[`announcement.${mode}.readded-single`] = renderToolSearchAnnouncement(
      {
        addedNames: ["TodoRead", "mcp__a__b"],
        removedNames: [],
        readdedNames: ["TodoRead", "mcp__a__b"],
      },
      mode,
    );
    out[`announcement.${mode}.removed`] = renderToolSearchAnnouncement(
      {
        addedNames: [],
        removedNames: ["mcp__docs__search", "mcp__gone__tool", "CronList", "TodoWrite"],
        readdedNames: [],
      },
      mode,
      ["TodoWrite"],
      {
        retractedTools: [
          { name: "mcp__gone__tool", cause: "policy_blocked" },
          { name: "mcp__org__a", cause: "org_blocked" },
          { name: "mcp__deny__a", cause: "denied" },
          { name: "mcp__off__a", cause: "disabled" },
          { name: "mcp__switch__a", cause: "switched_off" },
          { name: "mcp__cfg__a", cause: "not_configured" },
        ],
        restoredNames: ["mcp__back__a", "mcp__back__b"],
      },
    );
    out[`announcement.${mode}.removed-many`] = renderToolSearchAnnouncement(
      {
        addedNames: [],
        removedNames: [...many("mcp__big__t", 31), ...many("Hidden", 31)],
        readdedNames: [],
      },
      mode,
      many("Hidden", 31),
      { retractedTools: many("mcp__ret__t", 31).map((name) => ({ name, cause: "denied" })) },
    );
    out[`announcement.${mode}.mcp`] = renderToolSearchAnnouncement(
      { addedNames: [], removedNames: [], readdedNames: [] },
      mode,
      [],
      {
        mcp: {
          pending: ["slack", "calendar"],
          needsAuth: ["drive"],
          failed: [
            { name: "jira", errorCode: "ECONNREFUSED", error: "connect refused" },
            { name: "wiki" },
          ],
        },
      },
    );
  }
}

function collectMcpDiagnostics(out: Record<string, string>) {
  const failed = [
    { name: "jira", errorCode: "E1", error: "boom" },
    { name: "wiki", error: "timeout" },
  ];
  out["mcp.status.default"] = renderMcpStatus({
    pending: ["slack"],
    needsAuth: ["drive", "mail"],
    failed,
  }).join("\n\n");
  out["mcp.status.local"] = renderMcpStatus(
    {
      pending: many("srv", 31),
      needsAuth: many("auth", 31),
      failed: many("f", 31).map((name) => ({ name })),
    },
    "LocalToolSearch",
  ).join("\n\n");
  out["mcp.miss.none"] = renderMcpSearchMiss({ pending: [], failed: [] });
  out["mcp.miss.pending"] = renderMcpSearchMiss({ pending: ["slack", "calendar"], failed: [] });
  out["mcp.miss.failed"] = renderMcpSearchMiss({ pending: [], failed });
  out["mcp.miss.both"] = renderMcpSearchMiss({
    pending: ["slack"],
    failed: many("f", 31).map((name) => ({ name })),
  });
}

async function collectSkillNotices(out: Record<string, string>) {
  for (const deferral of ["none", "session", "subagent"] as const) {
    const context = {
      toolCallId: "skill-call",
      traceId: "trace",
      sessionId: "session",
      turnId: "turn",
      workingDirectory: "/work",
      abortSignal: new AbortController().signal,
      getDynamicWorkflowToolSurfaceDeferral: () => deferral,
      skillPort: {
        loadSkill: async ({ name }: { name: string }) => ({
          metadata: { name },
          content: "Skill body.",
          baseDirectory: "/skills/dwf",
          truncated: false,
        }),
        discoverSkills: async () => ({ skills: [] }),
      },
    } as unknown as ToolExecutionContext;
    out[`skill.deferral.${deferral}`] = String(
      await skillToolEntry.handler({ skill: DYNAMIC_WORKFLOW_SKILL_NAME }, context),
    );
  }
}

function collectAgentResults(out: Record<string, string>) {
  const format = agentToolEntry.formatModelContent!;
  out["agent.result.completed"] = String(
    format({
      status: "completed",
      agentId: "agent-1",
      agentType: "general-purpose",
      description: "Survey",
      prompt: "Survey the repository",
      content: [{ type: "text", text: "First line\nSecond line" }],
      totalToolUseCount: 3,
      totalDurationMs: 1200,
      totalTokens: 456,
    }),
  );
  out["agent.result.completed-empty"] = String(
    format({
      status: "completed",
      agentId: "agent-2",
      agentType: "general-purpose",
      description: "Survey",
      prompt: "Survey the repository",
      content: [],
      totalToolUseCount: 0,
      totalDurationMs: 10,
    }),
  );
  const formatError = agentToolEntry.formatErrorModelContent!;
  out["agent.failure.partial"] = String(
    formatError(
      withAgentFailureHandback(new Error("rate limited"), {
        agentId: "agent-3",
        report: "Partial finding",
        totalToolUseCount: 7,
        totalDurationMs: 9000,
      }),
    ),
  );
  out["agent.failure.empty"] = String(
    formatError(
      withAgentFailureHandback(new Error("rate limited"), {
        agentId: "agent-4",
        totalToolUseCount: 1,
        totalDurationMs: 100,
        totalTokens: 12,
      }),
    ),
  );
}

function collectSessionControl(out: Record<string, string>) {
  for (const kind of ["cli", "app"] as const) {
    for (const entry of sessionControlToolsByKind[kind]) {
      const unsettled = entry.describeUnsettledCall;
      if (!unsettled) continue;
      out[`sessionControl.${kind}.${entry.metadata.name}.unsettled`] =
        unsettled({}, "call-1") ?? "<undefined>";
      out[`sessionControl.${kind}.${entry.metadata.name}.unsettled-retry`] =
        unsettled({ retryOf: "call-0" }, "call-1") ?? "<undefined>";
    }
  }
}

function collectPersistedOutput(out: Record<string, string>) {
  const content = `${"x".repeat(1500)}\n${"y".repeat(1500)}`;
  out["persisted.generic"] = formatGenericPersistedOutputContent({
    content,
    originalBytes: 3_001,
    persistedPath: "/tmp/out.txt",
  });
  out["persisted.compact"] = formatCompactPersistedOutputContent({
    content: "short",
    originalBytes: 12_000,
    persistedPath: "/tmp/out2.txt",
  });
}

export async function collectToolNoticeOutputs(): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  collectAnnouncements(out);
  collectMcpDiagnostics(out);
  await collectSkillNotices(out);
  collectAgentResults(out);
  collectSessionControl(out);
  collectPersistedOutput(out);
  return out;
}

describe("prompt registry golden: tool notices", () => {
  it("keeps the fixed notices that tools write into the model context byte-identical", async () => {
    const actual = await collectToolNoticeOutputs();
    if (process.env.PROMPT_GOLDEN_UPDATE === "1") {
      mkdirSync(dirname(FIXTURE_PATH), { recursive: true });
      writeFileSync(FIXTURE_PATH, `${JSON.stringify(actual, null, 2)}\n`);
    }
    expect(existsSync(FIXTURE_PATH)).toBe(true);
    const expected = JSON.parse(readFileSync(FIXTURE_PATH, "utf8")) as Record<string, string>;
    expect(actual).toEqual(expected);
  });
});
