/**
 * Agent connections of the components service (contract.ts's IANetComponentsService;
 * specs/anet-components.md, "Agent connections"): the ANet Inbox hooks and MCP server of Claude Code.
 * Nothing is installed automatically. Every change is planned with ANet Inbox's own `--dry-run
 * --json`, shown to the owner in full, and applied with `--yes` only when a fresh plan is the same.
 * Exported only through contract.ts.
 */

/** Hook profiles of ANet Inbox (`anet-inbox hooks install claude --profile`). */
export type ANetHookProfile = "decisions" | "progress" | "messages";
export const ANET_HOOK_PROFILES: readonly ANetHookProfile[] = ["decisions", "progress", "messages"];

export type ANetHookProfileState = "installed" | "partial" | "absent";

/** An entry of ANet Inbox in the Claude Code settings file. */
export interface ANetAgentHookEntry {
  readonly event: string;
  readonly matcher: string | null;
  readonly command: string;
}

/** An entry a change adds, with its profile and limits. */
export interface ANetAgentHookAddition extends ANetAgentHookEntry {
  readonly profile: string;
  readonly timeout: number;
  readonly async: boolean;
}

export type ANetAgentConnectionsAvailability =
  /** The state was read. */
  | "available"
  /** ANet Inbox is not installed in ~/.local/bin. */
  | "inbox-missing"
  /** The installed ANet Inbox has no agent connections (before 0.2.0). */
  | "inbox-too-old"
  /** Components are not offered on this system. */
  | "unsupported"
  /** The state could not be read (see detail). */
  | "failed";

/** `anet-inbox hooks status claude --json`. */
export interface ANetAgentConnections {
  readonly availability: ANetAgentConnectionsAvailability;
  readonly detail: string | null;
  /** Claude Code on this computer, or null when it is not found. */
  readonly claude: { readonly path: string; readonly version: string | null } | null;
  readonly settings: {
    readonly path: string;
    readonly exists: boolean;
    readonly error: string | null;
  } | null;
  readonly profiles: Readonly<Record<ANetHookProfile, ANetHookProfileState>>;
  readonly hooks: readonly ANetAgentHookEntry[];
  /** The installed entries are exactly those this ANet Inbox installs. */
  readonly hooksCurrent: boolean;
  /** The program the hooks call, and whether it exists. */
  readonly binary: string | null;
  readonly binaryFound: boolean;
  readonly mcp: {
    readonly config: string;
    readonly scope: string;
    readonly registered: boolean;
    readonly command: string | null;
    readonly args: readonly string[];
    readonly current: boolean;
    readonly error: string | null;
  } | null;
  readonly inboxRunning: boolean;
}

export type ANetAgentConnectionTarget = "hooks" | "mcp";
export type ANetAgentConnectionAction = "install" | "uninstall";

export interface ANetAgentConnectionRequest {
  readonly target: ANetAgentConnectionTarget;
  readonly action: ANetAgentConnectionAction;
  /** hooks install: the profiles to install (at least one). */
  readonly profiles?: readonly ANetHookProfile[];
}

/** The exact change, as ANet Inbox plans it (`--dry-run --json`). */
export interface ANetAgentConnectionPlan {
  readonly target: ANetAgentConnectionTarget;
  readonly action: ANetAgentConnectionAction;
  readonly profiles: readonly ANetHookProfile[];
  /** The file that changes: the Claude Code settings file, or the MCP configuration. */
  readonly file: string;
  /** A copy of the current file is kept beside it before the change. */
  readonly backup: boolean;
  /** hooks: the entries of ANet Inbox removed from the file. */
  readonly remove: readonly ANetAgentHookEntry[];
  /** hooks: the entries added. */
  readonly add: readonly ANetAgentHookAddition[];
  /** mcp: the scope of the registration. */
  readonly scope: string | null;
  /** mcp, user scope: the commands run, in order. */
  readonly run: readonly (readonly string[])[];
  /** Nothing changes (already so). */
  readonly nothing: boolean;
  /** Identifies the change: applying refuses when a fresh plan differs. */
  readonly fingerprint: string;
}

export interface ANetAgentConnectionPreview {
  readonly outcome: "ready" | "failed" | "unavailable";
  readonly plan: ANetAgentConnectionPlan | null;
  readonly detail: string | null;
}

export interface ANetAgentConnectionResult {
  /**
   * done: applied as previewed; changed: the files changed since the preview, nothing was applied
   * and `plan` is the new plan to confirm; failed / unavailable / busy: nothing was confirmed done.
   */
  readonly outcome: "done" | "changed" | "failed" | "unavailable" | "busy";
  readonly plan: ANetAgentConnectionPlan | null;
  readonly detail: string | null;
  readonly connections: ANetAgentConnections;
}

/** Agent connection operations; available on the desktop Host only. */
export interface IANetAgentConnectionOperations {
  /** Reads the state (`hooks status claude --json`); changes nothing. */
  getAgentConnections(): Promise<ANetAgentConnections>;
  /** Plans a change (`--dry-run --json`); changes nothing. */
  previewAgentConnection(request: ANetAgentConnectionRequest): Promise<ANetAgentConnectionPreview>;
  /** Applies the previewed change (`--yes`) when a fresh plan has the same fingerprint. */
  applyAgentConnection(
    request: ANetAgentConnectionRequest & { readonly fingerprint: string },
  ): Promise<ANetAgentConnectionResult>;
}
