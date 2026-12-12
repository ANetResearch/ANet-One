import type {
  ANetAgentConnectionPlan,
  ANetAgentConnectionRequest,
  ANetAgentConnections,
  ANetHookProfile,
} from "@/anet-components/contract.js";

/**
 * The Agent connections card (pure functions; specs/anet-components.md, "Agent connections").
 * Three switches stand for ANet Inbox's hook profiles and MCP server of Claude Code:
 *
 * - "Decisions on the paired devices": the decisions profile;
 * - "Progress and messages": the progress and messages profiles together;
 * - "Tools for the agent": the MCP server, registered for the user.
 *
 * A switch never changes anything by itself: it asks for a plan, and the owner confirms the exact
 * change before it is applied.
 */

export type ANetConnectionSwitch = "decisions" | "progress" | "tools";

export type ANetConnectionSwitchState = "on" | "partial" | "off";

const PROFILES_OF: Record<Exclude<ANetConnectionSwitch, "tools">, readonly ANetHookProfile[]> = {
  decisions: ["decisions"],
  progress: ["progress", "messages"],
};

export function connectionSwitchStateOf(
  connections: ANetAgentConnections,
  name: ANetConnectionSwitch,
): ANetConnectionSwitchState {
  if (name === "tools") return connections.mcp?.registered ? "on" : "off";
  const states = PROFILES_OF[name].map((profile) => connections.profiles[profile]);
  if (states.every((state) => state === "installed")) return "on";
  if (states.every((state) => state === "absent")) return "off";
  return "partial";
}

/** The request that turns one switch on or off and keeps the others as they are. */
export function connectionRequestOf(
  connections: ANetAgentConnections,
  name: ANetConnectionSwitch,
  on: boolean,
): ANetAgentConnectionRequest {
  if (name === "tools") return { target: "mcp", action: on ? "install" : "uninstall" };
  const included = (key: Exclude<ANetConnectionSwitch, "tools">) =>
    key === name ? on : connectionSwitchStateOf(connections, key) !== "off";
  const profiles = (["decisions", "progress"] as const).flatMap((key) =>
    included(key) ? PROFILES_OF[key] : [],
  );
  return profiles.length === 0
    ? { target: "hooks", action: "uninstall" }
    : { target: "hooks", action: "install", profiles };
}

/** Installed entries that differ from those this ANet Inbox installs: the update to offer. */
export function connectionUpdatesOf(
  connections: ANetAgentConnections,
): ANetAgentConnectionRequest[] {
  const updates: ANetAgentConnectionRequest[] = [];
  if (connections.hooks.length > 0 && !connections.hooksCurrent) {
    const profiles = (["decisions", "progress"] as const).flatMap((key) =>
      connectionSwitchStateOf(connections, key) !== "off" ? PROFILES_OF[key] : [],
    );
    if (profiles.length > 0) updates.push({ target: "hooks", action: "install", profiles });
  }
  if (connections.mcp?.registered && !connections.mcp.current) {
    updates.push({ target: "mcp", action: "install" });
  }
  return updates;
}

export type ANetConnectionChangeRow =
  | {
      readonly kind: "remove";
      readonly event: string;
      readonly matcher: string | null;
      readonly command: string;
    }
  | {
      readonly kind: "add";
      readonly event: string;
      readonly matcher: string | null;
      readonly command: string;
      readonly profile: string;
      readonly timeout: number;
      readonly async: boolean;
    }
  | { readonly kind: "run"; readonly command: string };

/** Quotes one word of a command as a POSIX shell would need it, for display only. */
function shellWord(word: string): string {
  return /^[A-Za-z0-9_./:=@,+-]+$/.test(word) ? word : `'${word.replace(/'/g, `'\\''`)}'`;
}

/**
 * The rows of the confirmation: every entry the plan removes, every entry it adds with its command,
 * and every command it runs, in the plan's order and nothing else.
 */
export function connectionChangeRowsOf(plan: ANetAgentConnectionPlan): ANetConnectionChangeRow[] {
  return [
    ...plan.remove.map(
      (entry): ANetConnectionChangeRow => ({
        kind: "remove",
        event: entry.event,
        matcher: entry.matcher,
        command: entry.command,
      }),
    ),
    ...plan.add.map(
      (entry): ANetConnectionChangeRow => ({
        kind: "add",
        event: entry.event,
        matcher: entry.matcher,
        command: entry.command,
        profile: entry.profile,
        timeout: entry.timeout,
        async: entry.async,
      }),
    ),
    ...plan.run.map(
      (command): ANetConnectionChangeRow => ({
        kind: "run",
        command: command.map(shellWord).join(" "),
      }),
    ),
  ];
}

/** The localized key of the confirmation title for a request. */
export function connectionChangeTitleOf(
  request: Pick<ANetAgentConnectionRequest, "target" | "action">,
  update: boolean,
): string {
  if (update) return `anetComponents.agents.confirm.title.${request.target}Update`;
  return `anetComponents.agents.confirm.title.${request.target}${request.action === "install" ? "Install" : "Uninstall"}`;
}
