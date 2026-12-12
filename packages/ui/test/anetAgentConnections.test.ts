import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ANetAgentConnectionPlan, ANetAgentConnections } from "@/anet-components/contract.js";
import {
  connectionChangeRowsOf,
  connectionChangeTitleOf,
  connectionRequestOf,
  connectionSwitchStateOf,
  connectionUpdatesOf,
} from "@/anet-components/domain/agentConnections.js";
import { AgentConnectionChanges } from "@/anet-components/ui/ANetAgentConnectionsCard.js";
import { ANetOneIntlProvider } from "@/i18n/IntlProvider.js";

/* The Agent connections card (specs/anet-components.md, "Agent connections"): switches stand for
   ANet Inbox's hook profiles and MCP server, and the confirmation lists exactly the change that
   ANet Inbox planned with --dry-run --json, nothing more and nothing less. */

function connections(overrides: Partial<ANetAgentConnections> = {}): ANetAgentConnections {
  return {
    availability: "available",
    detail: null,
    claude: { path: "/usr/local/bin/claude", version: "2.1.0" },
    settings: { path: "/home/o/.claude/settings.json", exists: true, error: null },
    profiles: { decisions: "absent", progress: "absent", messages: "absent" },
    hooks: [],
    hooksCurrent: false,
    binary: null,
    binaryFound: false,
    mcp: {
      config: "/home/o/.claude.json",
      scope: "user",
      registered: false,
      command: null,
      args: [],
      current: false,
      error: null,
    },
    inboxRunning: true,
    ...overrides,
  };
}

const BIN = "/home/o/.local/bin/anet-inbox";

/** A plan as the components service builds it from `hooks install … --dry-run --json`. */
const HOOKS_PLAN: ANetAgentConnectionPlan = {
  target: "hooks",
  action: "install",
  profiles: ["decisions", "progress", "messages"],
  file: "/home/o/.claude/settings.json",
  backup: true,
  remove: [{ event: "PermissionRequest", matcher: "*", command: `'${BIN}' hook permission` }],
  add: [
    {
      event: "PermissionRequest",
      matcher: "*",
      command: `'${BIN}' hook permission`,
      profile: "decisions",
      timeout: 600,
      async: false,
    },
    {
      event: "UserPromptSubmit",
      matcher: null,
      command: `'${BIN}' hook prompt`,
      profile: "progress",
      timeout: 10,
      async: false,
    },
    {
      event: "PostToolUse",
      matcher: "TodoWrite|TaskUpdate",
      command: `'${BIN}' hook milestone`,
      profile: "progress",
      timeout: 10,
      async: true,
    },
  ],
  scope: null,
  run: [],
  nothing: false,
  fingerprint: "f1",
};

const MCP_PLAN: ANetAgentConnectionPlan = {
  target: "mcp",
  action: "install",
  profiles: [],
  file: "/home/o/.claude.json",
  backup: false,
  remove: [],
  add: [],
  scope: "user",
  run: [
    ["/usr/local/bin/claude", "mcp", "remove", "--scope", "user", "anet-inbox"],
    ["/usr/local/bin/claude", "mcp", "add", "--scope", "user", "anet-inbox", "--", BIN, "mcp"],
  ],
  nothing: false,
  fingerprint: "f2",
};

function render(element: ReactElement): string {
  return renderToStaticMarkup(
    createElement(ANetOneIntlProvider, { initialLocale: "en-US" }, element),
  );
}

function decode(html: string): string {
  return html
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

describe("agent connection switches", () => {
  it("reads each switch from ANet Inbox's own report", () => {
    const state = connections({
      profiles: { decisions: "installed", progress: "installed", messages: "absent" },
      mcp: { ...connections().mcp!, registered: true },
    });
    expect(connectionSwitchStateOf(state, "decisions")).toBe("on");
    expect(connectionSwitchStateOf(state, "progress")).toBe("partial");
    expect(connectionSwitchStateOf(state, "tools")).toBe("on");
    expect(connectionSwitchStateOf(connections(), "decisions")).toBe("off");
  });

  it("changes one switch and keeps the others", () => {
    const decisionsOnly = connections({
      profiles: { decisions: "installed", progress: "absent", messages: "absent" },
    });
    expect(connectionRequestOf(decisionsOnly, "progress", true)).toEqual({
      target: "hooks",
      action: "install",
      profiles: ["decisions", "progress", "messages"],
    });
    expect(connectionRequestOf(decisionsOnly, "decisions", false)).toEqual({
      target: "hooks",
      action: "uninstall",
    });
    expect(connectionRequestOf(decisionsOnly, "tools", true)).toEqual({
      target: "mcp",
      action: "install",
    });
  });

  it("offers an update only for installed connections that are not current", () => {
    expect(connectionUpdatesOf(connections())).toEqual([]);
    const stale = connections({
      profiles: { decisions: "installed", progress: "absent", messages: "absent" },
      hooks: [{ event: "PermissionRequest", matcher: "*", command: "anet-inbox hook permission" }],
      hooksCurrent: false,
      mcp: { ...connections().mcp!, registered: true, current: false },
    });
    expect(connectionUpdatesOf(stale)).toEqual([
      { target: "hooks", action: "install", profiles: ["decisions"] },
      { target: "mcp", action: "install" },
    ]);
    expect(connectionChangeTitleOf({ target: "hooks", action: "install" }, true)).toBe(
      "anetComponents.agents.confirm.title.hooksUpdate",
    );
  });
});

describe("the confirmation of a change", () => {
  it("lists every entry removed and added, in the plan's order", () => {
    expect(connectionChangeRowsOf(HOOKS_PLAN).map((row) => [row.kind, row.command])).toEqual([
      ["remove", `'${BIN}' hook permission`],
      ["add", `'${BIN}' hook permission`],
      ["add", `'${BIN}' hook prompt`],
      ["add", `'${BIN}' hook milestone`],
    ]);
  });

  it("shows exactly the dry-run change of the hooks", () => {
    const html = render(createElement(AgentConnectionChanges, { plan: HOOKS_PLAN }));
    const text = decode(html);
    expect(text).toContain(HOOKS_PLAN.file);
    expect(text).toContain("decisions, progress, messages");
    expect(text).toContain("A copy of the current file is kept beside it.");
    expect(text).toContain("Entries to remove: 1");
    expect(text).toContain("Entries to add: 3");
    // One row per change, and every command exactly as planned.
    expect(html.match(/data-change="remove"/g)).toHaveLength(1);
    expect(html.match(/data-change="add"/g)).toHaveLength(3);
    expect(html.match(/data-change="run"/g)).toBeNull();
    const commands = [...text.matchAll(/<code[^>]*>([^<]*)<\/code>/g)].map((match) => match[1]);
    expect(commands).toEqual([
      ...HOOKS_PLAN.remove.map((entry) => entry.command),
      ...HOOKS_PLAN.add.map((entry) => entry.command),
    ]);
    expect(text).toContain(
      "PostToolUse (TodoWrite|TaskUpdate) · profile progress, time limit 10 s",
    );
    expect(text).toContain("runs in the background");
  });

  it("shows exactly the commands of an MCP registration", () => {
    const text = decode(render(createElement(AgentConnectionChanges, { plan: MCP_PLAN })));
    const commands = [...text.matchAll(/<code[^>]*>([^<]*)<\/code>/g)].map((match) => match[1]);
    expect(commands).toEqual([
      "/usr/local/bin/claude mcp remove --scope user anet-inbox",
      `/usr/local/bin/claude mcp add --scope user anet-inbox -- ${BIN} mcp`,
    ]);
    expect(text).toContain("Commands to run: 2");
    expect(text).not.toContain("A copy of the current file");
  });

  it("says that nothing changes when the plan is empty", () => {
    const text = decode(
      render(
        createElement(AgentConnectionChanges, { plan: { ...MCP_PLAN, run: [], nothing: true } }),
      ),
    );
    expect(text).toContain("Nothing changes: the configuration is already as requested.");
    expect(text).not.toContain("<code");
  });

  it("quotes words of a command that a shell would split", () => {
    const rows = connectionChangeRowsOf({
      ...MCP_PLAN,
      run: [["/Applications/Claude Code/claude", "mcp", "add", "it's"]],
    });
    expect(rows).toEqual([
      { kind: "run", command: `'/Applications/Claude Code/claude' mcp add 'it'\\''s'` },
    ]);
  });
});
