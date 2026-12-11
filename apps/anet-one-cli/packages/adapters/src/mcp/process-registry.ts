const BUILTIN_NODE_REPL_SERVER_NAME = "node_repl";
const PLUGIN_MCP_NAMESPACE_PREFIX = "plugin:";

export type McpProcessSource = "builtin" | "plugin" | "custom";

/**
 * MCP child process as listed by the Resource Manager: pid and ownership only.
 * Server and plugin names stay between the local host and the agent; the host uses them to
 * attribute a pid in the process tree to a plugin.
 */
export interface McpTrackedProcess {
  pid: number;
  serverName: string;
  mcpSource: McpProcessSource;
  /** Plugin name from the `plugin:<name>:<key>` namespace; the host fills it for builtin servers. */
  pluginName?: string;
}

/**
 * In-memory registry of the MCP server processes owned by the connection pool. It records no
 * events and samples nothing; it only answers which MCP processes are alive.
 */
export interface McpProcessRegistry {
  registerConnection(input: {
    connectionId: string;
    serverName: string;
    source?: McpProcessSource;
  }): void;
  unregisterConnection(input: { connectionId: string }): void;
  acquireOwner(input: { connectionId: string; ownerId: string }): void;
  releaseOwner(input: { connectionId: string; ownerId: string }): void;
  recordProcessStarted(input: { connectionId: string; pid: number }): void;
  /** The process exited unexpectedly; the registration stays for a reused pool entry. */
  recordProcessCrashed(input: { connectionId: string }): void;
  recordProcessClosed(input: { connectionId: string }): void;
  listProcesses(): McpTrackedProcess[];
}

interface RegisteredConnection {
  mcpSource: McpProcessSource;
  serverName: string;
  owners: Set<string>;
  pid?: number;
}

export function createMcpProcessRegistry(): McpProcessRegistry {
  const connections = new Map<string, RegisteredConnection>();

  return {
    registerConnection(input) {
      connections.set(input.connectionId, {
        mcpSource: input.source ?? resolveMcpSource(input.serverName),
        serverName: input.serverName,
        owners: new Set(),
      });
    },
    unregisterConnection(input) {
      const connection = connections.get(input.connectionId);
      if (!connection) return;
      // The pool entry is terminal, so remaining leases no longer own it. When reclaiming the
      // process tree failed, the pid stays listed until the process is reported closed.
      connection.owners.clear();
      if (connection.pid === undefined) connections.delete(input.connectionId);
    },
    acquireOwner(input) {
      connections.get(input.connectionId)?.owners.add(input.ownerId);
    },
    releaseOwner(input) {
      // The registration ends only through unregisterConnection: an entry whose process crashed
      // can be reused by the pool during its idle grace period.
      connections.get(input.connectionId)?.owners.delete(input.ownerId);
    },
    recordProcessStarted(input) {
      const connection = connections.get(input.connectionId);
      if (!connection || !Number.isInteger(input.pid) || input.pid <= 0) return;
      connection.pid = input.pid;
    },
    recordProcessCrashed(input) {
      const connection = connections.get(input.connectionId);
      if (connection) connection.pid = undefined;
    },
    recordProcessClosed(input) {
      const connection = connections.get(input.connectionId);
      if (!connection) return;
      connection.pid = undefined;
      if (connection.owners.size === 0) connections.delete(input.connectionId);
    },
    listProcesses() {
      const processes: McpTrackedProcess[] = [];
      for (const connection of connections.values()) {
        if (connection.pid === undefined) continue;
        const pluginName = resolvePluginName(connection.serverName);
        processes.push({
          pid: connection.pid,
          serverName: connection.serverName,
          mcpSource: connection.mcpSource,
          ...(pluginName ? { pluginName } : {}),
        });
      }
      return processes;
    },
  };
}

/** `plugin:<name>:<key>` → `<name>`; undefined outside the plugin namespace. */
export function resolvePluginName(serverName: string): string | undefined {
  if (!serverName.startsWith(PLUGIN_MCP_NAMESPACE_PREFIX)) return undefined;
  const name = serverName.slice(PLUGIN_MCP_NAMESPACE_PREFIX.length).split(":")[0]?.trim();
  return name ? name : undefined;
}

function resolveMcpSource(serverName: string): McpProcessSource {
  if (serverName === BUILTIN_NODE_REPL_SERVER_NAME) return "builtin";
  return serverName.startsWith(PLUGIN_MCP_NAMESPACE_PREFIX) ? "plugin" : "custom";
}
