import { createHash } from "node:crypto";
import { join } from "node:path";
import type { ServiceLogger } from "../logger/serviceLogger.js";
import {
  ANET_HOOK_PROFILES,
  type ANetAgentConnectionPlan,
  type ANetAgentConnectionRequest,
  type ANetAgentConnections,
  type ANetAgentHookAddition,
  type ANetAgentHookEntry,
  type ANetHookProfile,
  type ANetHookProfileState,
  type IANetAgentConnectionOperations,
} from "./agentConnectionContract.js";
import { componentSupportedOn, componentTarget, type ANetComponentsLayout } from "./layout.js";
import type { ANetComponentsCommandResult, ANetComponentsSystem } from "./system.js";

/**
 * Agent connections (specs/anet-components.md, "Agent connections"): the components service runs
 * ANet Inbox's own commands for Claude Code and never edits a settings file itself.
 *
 * - state: `anet-inbox hooks status claude --json`;
 * - preview: `anet-inbox hooks install|uninstall claude [--profile …] --dry-run --json`, or
 *   `anet-inbox mcp install|uninstall claude --scope user --dry-run --json`;
 * - apply: the same command again with `--dry-run`; when its plan has the previewed fingerprint,
 *   the command with `--yes --json`. A plan that differs is returned for a new confirmation.
 *
 * Every plan starts with the state: an ANet Inbox that does not report it (before 0.2.0) runs no
 * other command.
 *
 * The commands run without a shell, with the components' command environment plus
 * CLAUDE_CONFIG_DIR when the Host has it, so that they read the same files as Claude Code.
 */

const STATUS_TIMEOUT_MS = 20_000;
const PLAN_TIMEOUT_MS = 20_000;
const APPLY_TIMEOUT_MS = 90_000;
const MAX_DETAIL_CHARACTERS = 400;

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}
const text = (value: unknown): string => (typeof value === "string" ? value : "");
const textOrNull = (value: unknown): string | null =>
  typeof value === "string" && value !== "" ? value : null;
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

function invalidRequest(field: string): Error {
  return new Error(`anet-components.invalid-request: ${field}`);
}

function hookEntryOf(value: unknown): ANetAgentHookEntry {
  const entry = record(value);
  return {
    event: text(entry.event),
    matcher: textOrNull(entry.matcher),
    command: text(entry.command),
  };
}

function profileStateOf(value: unknown): ANetHookProfileState {
  return value === "installed" || value === "partial" ? value : "absent";
}

function detailOf(result: ANetComponentsCommandResult): string {
  const raw = (result.stderr || result.stdout || result.error || "").trim();
  const line = raw.split("\n").filter(Boolean).slice(-1)[0] ?? "";
  return line.length > MAX_DETAIL_CHARACTERS
    ? `${line.slice(0, MAX_DETAIL_CHARACTERS - 1)}…`
    : line;
}

/** A command an older ANet Inbox does not know prints its usage or an unknown-command error. */
function isUnknownCommand(result: ANetComponentsCommandResult): boolean {
  const output = `${result.stderr}\n${result.stdout}`.toLowerCase();
  return (
    result.code !== 0 &&
    (output.includes("unknown command") ||
      output.includes("flag provided but not defined") ||
      /usage: anet-inbox (?!hooks|mcp)/.test(output))
  );
}

function parseJson(stdout: string): unknown {
  // The JSON document is the printed output; anything before the first brace is ignored.
  const start = stdout.indexOf("{");
  if (start < 0) return null;
  try {
    return JSON.parse(stdout.slice(start));
  } catch {
    return null;
  }
}

export function agentConnectionsOf(raw: unknown): ANetAgentConnections {
  const status = record(raw);
  const profiles = record(status.profiles);
  const settings = text(status.settings);
  const mcp = record(status.mcp);
  const claude = status.claude === null ? null : record(status.claude);
  return {
    availability: "available",
    detail: null,
    claude:
      claude && text(claude.path)
        ? { path: text(claude.path), version: textOrNull(claude.version) }
        : null,
    settings: settings
      ? { path: settings, exists: status.exists === true, error: textOrNull(status.error) }
      : null,
    profiles: Object.fromEntries(
      ANET_HOOK_PROFILES.map((profile) => [profile, profileStateOf(profiles[profile])]),
    ) as Record<ANetHookProfile, ANetHookProfileState>,
    hooks: list(status.hooks).map(hookEntryOf),
    hooksCurrent: status.current === true,
    binary: textOrNull(status.binary),
    binaryFound: status.binary_found === true,
    mcp: text(mcp.config)
      ? {
          config: text(mcp.config),
          scope: text(mcp.scope) || "user",
          registered: mcp.registered === true,
          command: textOrNull(mcp.command),
          args: list(mcp.args).map(text),
          current: mcp.current === true,
          error: textOrNull(mcp.error),
        }
      : null,
    inboxRunning: status.inbox_running === true,
  };
}

function unavailableConnections(
  availability: ANetAgentConnections["availability"],
  detail: string | null,
): ANetAgentConnections {
  return {
    availability,
    detail,
    claude: null,
    settings: null,
    profiles: { decisions: "absent", progress: "absent", messages: "absent" },
    hooks: [],
    hooksCurrent: false,
    binary: null,
    binaryFound: false,
    mcp: null,
    inboxRunning: false,
  };
}

/** The fingerprint of a plan: every field that the change consists of, not the backup's time. */
function fingerprintOf(plan: Omit<ANetAgentConnectionPlan, "fingerprint">): string {
  const material = JSON.stringify([
    plan.target,
    plan.action,
    plan.profiles,
    plan.file,
    plan.backup,
    plan.remove,
    plan.add,
    plan.scope,
    plan.run,
    plan.nothing,
  ]);
  return createHash("sha256").update(material).digest("hex").slice(0, 32);
}

/** The JSON printed by `hooks … --json` or `mcp … --json` to a plan. */
export function agentConnectionPlanOf(
  request: Required<Pick<ANetAgentConnectionRequest, "target" | "action">> & {
    readonly profiles: readonly ANetHookProfile[];
  },
  raw: unknown,
): ANetAgentConnectionPlan | null {
  const change = record(raw);
  let plan: Omit<ANetAgentConnectionPlan, "fingerprint">;
  if (request.target === "hooks") {
    if (typeof change.settings !== "string") return null;
    const commands = list(change.commands).map(text);
    const add: ANetAgentHookAddition[] = list(change.add).map((value, index) => {
      const entry = record(value);
      return {
        event: text(entry.event),
        matcher: textOrNull(entry.matcher),
        command: commands[index] ?? text(entry.sub),
        profile: text(entry.profile),
        timeout: typeof entry.timeout === "number" ? entry.timeout : 0,
        async: entry.async === true,
      };
    });
    const remove = list(change.remove).map(hookEntryOf);
    plan = {
      target: "hooks",
      action: request.action,
      profiles: request.action === "install" ? request.profiles : [],
      file: change.settings,
      backup: text(change.backup) !== "",
      remove,
      add,
      scope: null,
      run: [],
      nothing: add.length === 0 && remove.length === 0,
    };
  } else {
    if (typeof change.config !== "string") return null;
    plan = {
      target: "mcp",
      action: request.action,
      profiles: [],
      file: change.config,
      backup: text(change.backup) !== "",
      remove: [],
      add: [],
      scope: text(change.scope) || "user",
      run: list(change.run).map((command) => list(command).map(text)),
      nothing: change.nothing === true,
    };
  }
  return { ...plan, fingerprint: fingerprintOf(plan) };
}

function checkRequest(request: ANetAgentConnectionRequest): {
  target: ANetAgentConnectionRequest["target"];
  action: ANetAgentConnectionRequest["action"];
  profiles: readonly ANetHookProfile[];
} {
  const target = request?.target;
  const action = request?.action;
  if (target !== "hooks" && target !== "mcp") throw invalidRequest("target");
  if (action !== "install" && action !== "uninstall") throw invalidRequest("action");
  let profiles: ANetHookProfile[] = [];
  if (target === "hooks" && action === "install") {
    if (!Array.isArray(request.profiles) || request.profiles.length === 0) {
      throw invalidRequest("profiles");
    }
    profiles = ANET_HOOK_PROFILES.filter((profile) => request.profiles!.includes(profile));
    if (profiles.length !== new Set(request.profiles).size) throw invalidRequest("profiles");
  }
  return { target, action, profiles };
}

function commandArgs(
  request: ReturnType<typeof checkRequest>,
  mode: "--dry-run" | "--yes",
): string[] {
  if (request.target === "hooks") {
    return [
      "hooks",
      request.action,
      "claude",
      ...(request.action === "install" ? ["--profile", request.profiles.join(",")] : []),
      mode,
      "--json",
    ];
  }
  return ["mcp", request.action, "claude", "--scope", "user", mode, "--json"];
}

export function createAgentConnections(options: {
  readonly layout: ANetComponentsLayout;
  readonly system: ANetComponentsSystem;
  readonly env: NodeJS.ProcessEnv;
  readonly inheritedEnv: NodeJS.ProcessEnv;
  readonly logger: ServiceLogger;
}): IANetAgentConnectionOperations {
  const { layout, system, logger } = options;
  const binary = componentTarget(layout, "anet-inbox");
  // Claude Code's own local installation directory is searched as well (`claude mcp` runs it).
  const env: NodeJS.ProcessEnv = {
    ...options.env,
    PATH: [options.env.PATH, join(layout.homeDir, ".claude", "local")].filter(Boolean).join(":"),
    ...(options.inheritedEnv.CLAUDE_CONFIG_DIR
      ? { CLAUDE_CONFIG_DIR: options.inheritedEnv.CLAUDE_CONFIG_DIR }
      : {}),
  };
  let busy = false;

  const run = (args: readonly string[], timeoutMs: number) =>
    system.run(binary, args, { timeoutMs, env });

  async function read(): Promise<ANetAgentConnections> {
    if (!componentSupportedOn("anet-inbox", layout.platform))
      return unavailableConnections("unsupported", null);
    const result = await run(["hooks", "status", "claude", "--json"], STATUS_TIMEOUT_MS);
    if (result.error === "ENOENT") return unavailableConnections("inbox-missing", null);
    if (isUnknownCommand(result)) return unavailableConnections("inbox-too-old", null);
    const parsed = result.code === 0 ? parseJson(result.stdout) : null;
    if (!parsed) return unavailableConnections("failed", detailOf(result) || null);
    return agentConnectionsOf(parsed);
  }

  async function plan(
    request: ReturnType<typeof checkRequest>,
  ): Promise<
    | { readonly kind: "plan"; readonly plan: ANetAgentConnectionPlan }
    | { readonly kind: "unavailable" | "failed"; readonly detail: string | null }
  > {
    if (!componentSupportedOn("anet-inbox", layout.platform))
      return { kind: "unavailable", detail: null };
    // An ANet Inbox without these commands may ignore their flags (0.1.0 serves MCP for any
    // `mcp …`), so a change is planned only when the state reads as available.
    const state = await read();
    if (state.availability !== "available") {
      return { kind: "unavailable", detail: state.detail };
    }
    const result = await run(commandArgs(request, "--dry-run"), PLAN_TIMEOUT_MS);
    if (result.error === "ENOENT" || isUnknownCommand(result)) {
      return { kind: "unavailable", detail: detailOf(result) || null };
    }
    const parsed =
      result.code === 0 ? agentConnectionPlanOf(request, parseJson(result.stdout)) : null;
    return parsed
      ? { kind: "plan", plan: parsed }
      : { kind: "failed", detail: detailOf(result) || null };
  }

  return {
    getAgentConnections: read,
    previewAgentConnection: async (raw) => {
      const request = checkRequest(raw);
      const planned = await plan(request);
      return planned.kind === "plan"
        ? { outcome: "ready", plan: planned.plan, detail: null }
        : { outcome: planned.kind, plan: null, detail: planned.detail };
    },
    applyAgentConnection: async (raw) => {
      const request = checkRequest(raw);
      const fingerprint = raw?.fingerprint;
      if (typeof fingerprint !== "string" || fingerprint === "")
        throw invalidRequest("fingerprint");
      if (busy) return { outcome: "busy", plan: null, detail: null, connections: await read() };
      busy = true;
      try {
        const fresh = await plan(request);
        if (fresh.kind !== "plan") {
          return {
            outcome: fresh.kind,
            plan: null,
            detail: fresh.detail,
            connections: await read(),
          };
        }
        if (fresh.plan.fingerprint !== fingerprint) {
          return { outcome: "changed", plan: fresh.plan, detail: null, connections: await read() };
        }
        if (fresh.plan.nothing) {
          return { outcome: "done", plan: fresh.plan, detail: null, connections: await read() };
        }
        const result = await run(commandArgs(request, "--yes"), APPLY_TIMEOUT_MS);
        const applied =
          result.code === 0 ? agentConnectionPlanOf(request, parseJson(result.stdout)) : null;
        const connections = await read();
        if (!applied) {
          logger.warn(undefined, `Agent connection not changed: ${detailOf(result)}`);
          return {
            outcome: "failed",
            plan: fresh.plan,
            detail: detailOf(result) || null,
            connections,
          };
        }
        logger.info(
          undefined,
          `Agent connection ${request.target} ${request.action} applied (${applied.fingerprint === fingerprint ? "as previewed" : "plan differed"})`,
        );
        return { outcome: "done", plan: applied, detail: null, connections };
      } finally {
        busy = false;
      }
    },
  };
}
