import { chmod, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createANetComponentsHost } from "../src/anet-components/anetComponentsService.js";
import type { IANetComponentsService } from "../src/anet-components/contract.js";
import type { ServiceLogger } from "../src/logger/serviceLogger.js";

/* Agent connections of the components service (specs/anet-components.md, "Agent connections"):
   ANet Inbox's own hooks and MCP commands for Claude Code. Everything runs in a temporary home
   with a fake anet-inbox script that prints the JSON of ANet Inbox 0.2.0 (internal/hooks: Status,
   Change, MCPChange) and records its arguments. CLAUDE_CONFIG_DIR points into the temporary
   directory; no test reads or writes ~/.claude, ~/.claude.json or the real ANet Inbox. */

const isWindows = process.platform === "win32";

const SILENT: ServiceLogger = {
  debug: () => undefined,
  info: () => undefined,
  warn: () => undefined,
  error: () => undefined,
};

/**
 * The fake anet-inbox: `hooks status` prints fake/status.json; a change prints
 * fake/<command>-<action>.json (or …-drift.json when fake/drift exists), with @STAMP@ replaced by
 * the process id so that every run names another backup, as ANet Inbox's timestamped backups do.
 * `--yes` leaves fake/applied-<command>-<action>.
 */
const FAKE_INBOX = [
  "#!/bin/sh",
  'echo "$* CLAUDE_CONFIG_DIR=$CLAUDE_CONFIG_DIR" >> "$HOME/fake/calls.log"',
  'if [ "$1 $2" = "hooks status" ]; then cat "$HOME/fake/status.json"; exit 0; fi',
  'name="$1-$2"',
  'file="$HOME/fake/$name.json"',
  'if [ -f "$HOME/fake/drift" ]; then file="$HOME/fake/$name-drift.json"; fi',
  'if [ ! -f "$file" ]; then echo "anet-inbox: cannot read the settings file" >&2; exit 1; fi',
  'sed "s/@STAMP@/$$/g" "$file"',
  'for arg in "$@"; do',
  '  if [ "$arg" = "--yes" ]; then touch "$HOME/fake/applied-$name"; fi',
  "done",
  "exit 0",
  "",
].join("\n");

const roots: string[] = [];
let home: string;
let claudeDir: string;
let service: IANetComponentsService;

async function fake(name: string, value: unknown): Promise<void> {
  await writeFile(join(home, "fake", name), JSON.stringify(value, null, 2));
}

async function calls(): Promise<string[]> {
  const log = await readFile(join(home, "fake", "calls.log"), "utf8").catch(() => "");
  return log.split("\n").filter(Boolean);
}

function hooksChange(settings: string, extra: { add?: unknown[]; commands?: string[] } = {}) {
  const binary = join(home, ".local", "bin", "anet-inbox");
  return {
    settings,
    backup: `${settings}.anet-inbox-@STAMP@.bak`,
    remove: [
      {
        event: "PermissionRequest",
        matcher: "*",
        command: `'${binary}' hook permission`,
        sub: "permission",
        timeout: 600,
      },
    ],
    add: [
      {
        profile: "decisions",
        event: "PermissionRequest",
        matcher: "*",
        sub: "permission",
        timeout: 600,
      },
      {
        profile: "decisions",
        event: "PreToolUse",
        matcher: "AskUserQuestion|ExitPlanMode",
        sub: "ask",
        timeout: 600,
      },
      ...(extra.add ?? []),
    ],
    commands: [`'${binary}' hook permission`, `'${binary}' hook ask`, ...(extra.commands ?? [])],
  };
}

beforeEach(async () => {
  const root = await mkdtemp(join(tmpdir(), "anet-agent-connections-"));
  roots.push(root);
  home = join(root, "home");
  claudeDir = join(root, "claude-config");
  await mkdir(join(home, ".local", "bin"), { recursive: true });
  await mkdir(join(home, "fake"), { recursive: true });
  await mkdir(claudeDir, { recursive: true });
  service = createANetComponentsHost({
    platform: "linux",
    homeDir: home,
    stateDir: join(root, "state"),
    bundleDir: null,
    inheritedEnv: { CLAUDE_CONFIG_DIR: claudeDir, LANG: "C" },
    logger: SILENT,
  }).service;
});

afterEach(async () => {
  for (const root of roots.splice(0)) await rm(root, { recursive: true, force: true });
});

async function installFake(): Promise<void> {
  const target = join(home, ".local", "bin", "anet-inbox");
  await writeFile(target, FAKE_INBOX);
  await chmod(target, 0o755);
}

describe.skipIf(isWindows)("agent connections", () => {
  it("reports a missing ANet Inbox without running anything else", async () => {
    expect(await service.getAgentConnections()).toMatchObject({
      availability: "inbox-missing",
      claude: null,
      settings: null,
    });
  });

  it("runs nothing but the state with an ANet Inbox that has no agent connections", async () => {
    // ANet Inbox 0.1.0: `hooks` knows install and uninstall only and stops at an unknown flag;
    // `mcp` serves MCP whatever follows, so it must never be run.
    const target = join(home, ".local", "bin", "anet-inbox");
    await writeFile(
      target,
      [
        "#!/bin/sh",
        'echo "$*" >> "$HOME/fake/calls.log"',
        'if [ "$1" = "hooks" ]; then echo "flag provided but not defined: -json" >&2; exit 2; fi',
        "exit 0",
        "",
      ].join("\n"),
    );
    await chmod(target, 0o755);
    expect((await service.getAgentConnections()).availability).toBe("inbox-too-old");
    expect(await service.previewAgentConnection({ target: "mcp", action: "install" })).toEqual({
      outcome: "unavailable",
      plan: null,
      detail: null,
    });
    expect(
      (await service.applyAgentConnection({ target: "mcp", action: "install", fingerprint: "f" }))
        .outcome,
    ).toBe("unavailable");
    expect((await calls()).every((line) => line.startsWith("hooks status claude --json"))).toBe(
      true,
    );
  });

  it("reads the state from hooks status", async () => {
    await installFake();
    const settings = join(claudeDir, "settings.json");
    await fake("status.json", {
      agent: "claude",
      settings,
      exists: true,
      profiles: { decisions: "installed", progress: "partial", messages: "absent" },
      hooks: [
        {
          event: "PermissionRequest",
          matcher: "*",
          command: "anet-inbox hook permission",
          sub: "permission",
        },
      ],
      binary: join(home, ".local", "bin", "anet-inbox"),
      binary_found: true,
      current: false,
      mcp: {
        config: join(claudeDir, ".claude.json"),
        scope: "user",
        registered: false,
        current: false,
      },
      claude: { path: "/usr/local/bin/claude", version: "2.1.0" },
      inbox_running: true,
    });
    expect(await service.getAgentConnections()).toEqual({
      availability: "available",
      detail: null,
      claude: { path: "/usr/local/bin/claude", version: "2.1.0" },
      settings: { path: settings, exists: true, error: null },
      profiles: { decisions: "installed", progress: "partial", messages: "absent" },
      hooks: [{ event: "PermissionRequest", matcher: "*", command: "anet-inbox hook permission" }],
      hooksCurrent: false,
      binary: join(home, ".local", "bin", "anet-inbox"),
      binaryFound: true,
      mcp: {
        config: join(claudeDir, ".claude.json"),
        scope: "user",
        registered: false,
        command: null,
        args: [],
        current: false,
        error: null,
      },
      inboxRunning: true,
    });
    // ANet Inbox reads the same files as Claude Code.
    expect(await calls()).toEqual([`hooks status claude --json CLAUDE_CONFIG_DIR=${claudeDir}`]);
  });

  it("previews exactly the dry-run change and applies it with --yes", async () => {
    await installFake();
    const settings = join(claudeDir, "settings.json");
    await fake("hooks-install.json", hooksChange(settings));
    await fake("status.json", {
      settings,
      exists: true,
      profiles: {},
      hooks: [],
      mcp: {},
      claude: null,
    });
    const preview = await service.previewAgentConnection({
      target: "hooks",
      action: "install",
      profiles: ["decisions"],
    });
    expect(preview.outcome).toBe("ready");
    const plan = preview.plan!;
    const binary = join(home, ".local", "bin", "anet-inbox");
    expect(plan).toMatchObject({
      target: "hooks",
      action: "install",
      profiles: ["decisions"],
      file: settings,
      backup: true,
      remove: [
        { event: "PermissionRequest", matcher: "*", command: `'${binary}' hook permission` },
      ],
      add: [
        {
          event: "PermissionRequest",
          matcher: "*",
          command: `'${binary}' hook permission`,
          profile: "decisions",
          timeout: 600,
          async: false,
        },
        {
          event: "PreToolUse",
          matcher: "AskUserQuestion|ExitPlanMode",
          command: `'${binary}' hook ask`,
          profile: "decisions",
          timeout: 600,
          async: false,
        },
      ],
      run: [],
      nothing: false,
    });
    expect(await calls()).toEqual([
      `hooks status claude --json CLAUDE_CONFIG_DIR=${claudeDir}`,
      `hooks install claude --profile decisions --dry-run --json CLAUDE_CONFIG_DIR=${claudeDir}`,
    ]);
    const applied = await service.applyAgentConnection({
      target: "hooks",
      action: "install",
      profiles: ["decisions"],
      fingerprint: plan.fingerprint,
    });
    expect(applied.outcome).toBe("done");
    // The backup's name differs on every run; the change itself is the one previewed.
    expect(applied.plan?.fingerprint).toBe(plan.fingerprint);
    expect((await calls()).slice(2)).toEqual([
      `hooks status claude --json CLAUDE_CONFIG_DIR=${claudeDir}`,
      `hooks install claude --profile decisions --dry-run --json CLAUDE_CONFIG_DIR=${claudeDir}`,
      `hooks install claude --profile decisions --yes --json CLAUDE_CONFIG_DIR=${claudeDir}`,
      `hooks status claude --json CLAUDE_CONFIG_DIR=${claudeDir}`,
    ]);
  });

  it("applies nothing when the change differs from the preview", async () => {
    await installFake();
    const settings = join(claudeDir, "settings.json");
    await fake("hooks-install.json", hooksChange(settings));
    await fake(
      "hooks-install-drift.json",
      hooksChange(settings, {
        add: [{ profile: "progress", event: "Stop", sub: "stop", timeout: 10, async: true }],
        commands: ["'anet-inbox' hook stop"],
      }),
    );
    await fake("status.json", {
      settings,
      exists: true,
      profiles: {},
      hooks: [],
      mcp: {},
      claude: null,
    });
    const preview = await service.previewAgentConnection({
      target: "hooks",
      action: "install",
      profiles: ["decisions"],
    });
    await writeFile(join(home, "fake", "drift"), "");
    const applied = await service.applyAgentConnection({
      target: "hooks",
      action: "install",
      profiles: ["decisions"],
      fingerprint: preview.plan!.fingerprint,
    });
    expect(applied.outcome).toBe("changed");
    expect(applied.plan?.add).toHaveLength(3);
    expect((await calls()).some((line) => line.includes("--yes"))).toBe(false);
  });

  it("registers the MCP server for the user with the commands ANet Inbox plans", async () => {
    await installFake();
    const config = join(claudeDir, ".claude.json");
    const binary = join(home, ".local", "bin", "anet-inbox");
    await fake("mcp-install.json", {
      scope: "user",
      config,
      run: [
        [
          "/usr/local/bin/claude",
          "mcp",
          "add",
          "--scope",
          "user",
          "anet-inbox",
          "--",
          binary,
          "mcp",
        ],
      ],
    });
    await fake("status.json", {
      settings: "",
      profiles: {},
      hooks: [],
      mcp: { config, registered: true },
      claude: null,
    });
    const preview = await service.previewAgentConnection({ target: "mcp", action: "install" });
    expect(preview.plan).toMatchObject({
      target: "mcp",
      file: config,
      scope: "user",
      backup: false,
      run: [
        [
          "/usr/local/bin/claude",
          "mcp",
          "add",
          "--scope",
          "user",
          "anet-inbox",
          "--",
          binary,
          "mcp",
        ],
      ],
      nothing: false,
    });
    const applied = await service.applyAgentConnection({
      target: "mcp",
      action: "install",
      fingerprint: preview.plan!.fingerprint,
    });
    expect(applied.outcome).toBe("done");
    expect(applied.connections.mcp?.registered).toBe(true);
    expect(await calls()).toContain(
      `mcp install claude --scope user --yes --json CLAUDE_CONFIG_DIR=${claudeDir}`,
    );
  });

  it("runs nothing more when there is nothing to change", async () => {
    await installFake();
    const config = join(claudeDir, ".claude.json");
    await fake("mcp-uninstall.json", { scope: "user", config, remove: true, nothing: true });
    await fake("status.json", { settings: "", profiles: {}, hooks: [], mcp: {}, claude: null });
    const preview = await service.previewAgentConnection({ target: "mcp", action: "uninstall" });
    expect(preview.plan?.nothing).toBe(true);
    const applied = await service.applyAgentConnection({
      target: "mcp",
      action: "uninstall",
      fingerprint: preview.plan!.fingerprint,
    });
    expect(applied.outcome).toBe("done");
    expect((await calls()).some((line) => line.includes("--yes"))).toBe(false);
  });

  it("reports a failed plan and rejects malformed requests", async () => {
    await installFake();
    await fake("status.json", { settings: "", profiles: {}, hooks: [], mcp: {}, claude: null });
    expect(await service.previewAgentConnection({ target: "hooks", action: "uninstall" })).toEqual({
      outcome: "failed",
      plan: null,
      detail: "anet-inbox: cannot read the settings file",
    });
    await expect(
      service.previewAgentConnection({ target: "hooks", action: "install", profiles: [] }),
    ).rejects.toThrow("invalid-request");
    await expect(
      service.previewAgentConnection({
        target: "hooks",
        action: "install",
        profiles: ["decisions", "everything" as never],
      }),
    ).rejects.toThrow("invalid-request");
    await expect(
      service.applyAgentConnection({ target: "mcp", action: "install", fingerprint: "" }),
    ).rejects.toThrow("invalid-request");
  });
});
