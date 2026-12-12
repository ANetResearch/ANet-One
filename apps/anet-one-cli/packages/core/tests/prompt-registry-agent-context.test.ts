import { afterEach, describe, it } from "vitest";
import { setProtectionState } from "@anet-one/shared";
import type { SkillMetadata } from "@anet-one/contracts";
import { createContextBuilder, type ContextBuilderConfig } from "../src/context/index.js";
import type { ContextBuildResult, EnvInfo } from "../src/context/types.js";
import { buildMemorySection } from "../src/context/sections/memory.js";
import {
  buildEnvironmentAnnouncement,
  type EnvironmentSnapshot,
} from "../src/context/sections/env-info.js";
import { buildDesktopContextContent } from "../src/context/sections/desktop.js";
import {
  createInstructionFile,
  INSTRUCTION_TYPE_PROJECT,
  renderInstructionDelta,
} from "../src/context/sections/instruction-files.js";
import { buildSkillsContent } from "../src/context/sections/skills.js";
import { formatTotalTokensReminder } from "../src/context/total-tokens.js";
import { createSubagentContextBuilder } from "../src/subagent/context-builder.js";
import { createTestRuntimeModel } from "./test-runtime-model.js";
import { expectPromptGolden } from "./prompt-registry-agent-golden.js";

const FIXTURE = "agent-context";

const model = createTestRuntimeModel({
  providerId: "openai",
  modelId: "gpt-5",
  generateText: async () => {
    throw new Error("context rendering must not execute the model");
  },
});

const envInfo: EnvInfo = {
  cwd: "/workspace/project",
  platform: "linux",
  shell: "bash",
  osVersion: "Linux 6.8.0",
  nodeVersion: "v24.14.0",
};

const gitEnvInfo: EnvInfo = {
  ...envInfo,
  isGitRepository: true,
  gitBranch: "feature/registry",
  gitMainBranch: "main",
  gitUser: "Example User",
  gitStatus: "dirty",
  gitStatusLines: [" M src/index.ts", "?? notes.txt"],
  recentCommits: ["abc1234 First change", "def5678 Second change"],
};

const skill: SkillMetadata = {
  name: "search",
  qualifiedName: "tools:search",
  description: "Search things in the workspace",
  whenToUse: "when a lookup is needed",
  path: "/workspace/project/.agents/skills/search/SKILL.md",
  directory: "/workspace/project/.agents/skills/search",
  rootPath: "/workspace/project/.agents/skills",
  scope: "project",
  source: "agents",
  safeToAutoLoad: true,
  frontmatterKeys: [],
};

const longSkill: SkillMetadata = {
  ...skill,
  name: "long",
  qualifiedName: undefined,
  description: "A very long description ".repeat(20),
  whenToUse: undefined,
  path: "/workspace/project/.agents/skills/long/SKILL.md",
};

const userInstructions: ContextBuilderConfig["userInstructions"] = {
  filePath: "/workspace/project/AGENTS.md",
  fileName: "AGENTS.md",
  content: "Project rule one.",
  bytesRead: 17,
  sizeBytes: 17,
  truncated: false,
  sources: [
    {
      scope: "user",
      filePath: "/home/user/.anet-one/AGENTS.md",
      fileName: "AGENTS.md",
      content: "User rule.",
      bytesRead: 10,
      sizeBytes: 10,
      truncated: false,
    },
    {
      scope: "workspace",
      filePath: "/workspace/project/AGENTS.md",
      fileName: "AGENTS.md",
      content: "Project rule one.",
      bytesRead: 17,
      sizeBytes: 40,
      truncated: true,
    },
  ],
};

function baseConfig(overrides: Partial<ContextBuilderConfig> = {}): ContextBuilderConfig {
  return {
    workingDirectory: envInfo.cwd,
    envInfo,
    model,
    currentDate: "2026-12-11",
    guidanceToolNames: ["Read", "Skill"],
    skills: { skills: [skill], diagnostics: [], totalDiscovered: 1 },
    ...overrides,
  };
}

function capture(out: Record<string, string>, prefix: string, result: ContextBuildResult): void {
  result.systemMessages.forEach((message, index) => {
    out[`${prefix}.system[${index}]`] = String(message.content);
  });
  for (const section of result.sections) {
    if (section.injectionTarget === "meta_user") {
      out[`${prefix}.section.${section.source}`] = section.content;
    }
  }
  for (const attachment of result.metaUserAttachments) {
    out[`${prefix}.attachment.${attachment.source}`] = attachment.content;
  }
}

function build(overrides: Partial<ContextBuilderConfig> = {}): ContextBuildResult {
  return createContextBuilder(baseConfig(overrides)).build();
}

const snapshot = (overrides: Partial<EnvironmentSnapshot> = {}): EnvironmentSnapshot => ({
  cwd: "/workspace/a",
  platform: "linux",
  shell: "bash",
  osVersion: "Linux 6.8.0",
  isGitRepository: false,
  additionalWorkingDirectories: ["/extra/x"],
  ...overrides,
});

export function collectContextPrompts(): Record<string, string> {
  const out: Record<string, string> = {};
  capture(out, "main.default", build());
  capture(
    out,
    "main.outputStyle",
    build({ outputStyle: { name: "Explanatory", prompt: "Explain your choices." } }),
  );
  capture(out, "main.noMcs", build({ midConversationSystem: false }));
  capture(
    out,
    "main.outputStyle.noMcs",
    build({
      outputStyle: { name: "Explanatory", prompt: "Explain your choices." },
      midConversationSystem: false,
    }),
  );
  capture(out, "main.noSkills", build({ skills: undefined, guidanceToolNames: [] }));
  capture(out, "custom", build({ customSystemPrompt: "Custom body.\nSecond line." }));
  capture(
    out,
    "workflow.named",
    build({ workflowActor: { name: "reviewer", persona: "You review code carefully." } }),
  );
  capture(
    out,
    "workflow.anonymous.noMcs",
    build({ workflowActor: {}, midConversationSystem: false }),
  );
  setProtectionState({});
  capture(
    out,
    "desktop.genUi.framing",
    build({ presentationSurface: "anet_one_desktop", genUiOutputDirectory: "/tmp/gen-ui" }),
  );
  setProtectionState({ promptInjectionFraming: false });
  capture(
    out,
    "desktop.genUi.noFraming",
    build({ presentationSurface: "anet_one_desktop", genUiOutputDirectory: "/tmp/gen-ui" }),
  );
  out["desktop.content.genUi.noFraming"] = buildDesktopContextContent(true);
  setProtectionState({});
  out["desktop.content.genUi.framing"] = buildDesktopContextContent(true);
  out["desktop.content.plain"] = buildDesktopContextContent(false);
  capture(out, "desktop.plain", build({ presentationSurface: "anet_one_desktop" }));
  capture(
    out,
    "memory",
    build({
      memoryRoot: "/home/user/.anet-one/memory/project",
      memoryIndexContent: "- [Alpha](alpha.md) — first hook\n",
      userInstructions,
    }),
  );
  out["memory.section.default-index"] =
    buildMemorySection("/memory/root", "default-index")?.content ?? "";
  out["memory.section.semantic-recall"] =
    buildMemorySection("/memory/root", "semantic-recall")?.content ?? "";
  capture(out, "git.full", build({ envInfo: gitEnvInfo }));
  capture(
    out,
    "git.dirty",
    build({ envInfo: { ...envInfo, isGitRepository: true, gitStatus: "dirty" } }),
  );
  capture(
    out,
    "git.clean",
    build({ envInfo: { ...envInfo, gitStatus: "clean", gitBranch: "main" } }),
  );
  capture(out, "git.unknown", build({ envInfo: { ...envInfo, isGitRepository: true } }));
  capture(out, "totalTokens", build({ totalTokensReminder: true }));
  capture(
    out,
    "windows.cmd",
    build({
      envInfo: { ...envInfo, platform: "win32", shell: "cmd.exe", osVersion: "Windows 11" },
    }),
  );
  capture(out, "additionalDirectories", build({ additionalDirectories: ["/extra/a", "/extra/b"] }));
  out["totalTokens.reminder"] = formatTotalTokensReminder(1234);

  const announce = (
    name: string,
    next: EnvironmentSnapshot,
    previous: EnvironmentSnapshot | undefined,
    hasFullBlock = true,
  ) => {
    out[`environment.${name}`] =
      buildEnvironmentAnnouncement(next, previous, hasFullBlock)?.content ?? "<null>";
  };
  announce("full", snapshot(), undefined);
  announce("noFullBlock", snapshot(), snapshot(), false);
  announce(
    "update.all",
    snapshot({
      cwd: "/workspace/b",
      isGitRepository: true,
      additionalWorkingDirectories: ["/extra/y"],
      visualizationDirectory: "/viz/one",
      shell: "zsh",
    }),
    snapshot(),
  );
  announce(
    "update.visualizationRemoved",
    snapshot(),
    snapshot({ visualizationDirectory: "/viz/one" }),
  );
  announce("update.toCmd", snapshot({ shell: "cmd.exe" }), snapshot());
  announce("update.fromEmptyShell", snapshot({ shell: "bash" }), snapshot({ shell: "" }));
  announce(
    "update.enterDesktop",
    snapshot({ desktopContext: true, visualizationDirectory: "/viz/one" }),
    snapshot(),
  );
  announce("update.leaveDesktop", snapshot(), snapshot({ desktopContext: true }));
  announce("update.none", snapshot(), snapshot());
  announce(
    "full.leftCmd",
    snapshot({ osVersion: "Windows 11 24H2", shell: "PowerShell" }),
    snapshot({ osVersion: "Windows 11", shell: "cmd.exe" }),
  );
  announce(
    "full.cmdDesktop",
    snapshot({
      shell: "cmd.exe",
      desktopContext: true,
      visualizationDirectory: "/viz/one",
      additionalWorkingDirectories: [],
    }),
    undefined,
  );

  const changed = createInstructionFile(
    "/workspace/project/AGENTS.md",
    INSTRUCTION_TYPE_PROJECT,
    "Changed rule.",
  );
  out["instructions.delta.changed"] = renderInstructionDelta(
    [changed],
    ["/workspace/project/old/AGENTS.md"],
    "session_start",
  );
  out["instructions.delta.removedOnly"] = renderInstructionDelta(
    [],
    ["/workspace/project/old/AGENTS.md"],
    "compaction",
  );

  out["skills.full"] = buildSkillsContent([skill, longSkill], 20_000);
  out["skills.namesOnly"] = buildSkillsContent([skill, longSkill], 10);

  capture(
    out,
    "subagent.totalTokens",
    createSubagentContextBuilder({
      agentPrompt: "  You are a focused helper.  ",
      currentDate: "2026-12-11",
      envInfo: gitEnvInfo,
      model,
      userInstructions,
      totalTokensReminder: true,
    }).build(),
  );
  capture(
    out,
    "subagent.plain",
    createSubagentContextBuilder({ agentPrompt: "", envInfo, totalTokensReminder: false }).build(),
  );
  return out;
}

describe("prompt registry golden: agent context", () => {
  afterEach(() => {
    setProtectionState({});
  });

  it("keeps every context prompt byte-identical", () => {
    expectPromptGolden(FIXTURE, collectContextPrompts());
  });
});
