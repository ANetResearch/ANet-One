import { randomUUID } from "node:crypto";
import type {
  CommandAck,
  CommandEnvelope,
  ConversationRow,
  ConversationSnapshot,
  SessionsIndexReconcileResult,
} from "@anet-one/shared/anet-one-protocol-v4";
import { createHostCommandEnvelope } from "../anet-one-agent/anetOneV4HostCommand.js";
import type { ANetInboxOneLinkOptions } from "./oneLink.js";
import type { ANetOneLocalProject } from "./oneProjects.js";
import type { ANetInboxWorkFact } from "./oneWorkRunner.js";
import { sessionKeyOf, workspaceKeyOf, type ANetInboxSessionTarget } from "./routerSupport.js";

/**
 * The Host's side of the contract 1.3 link: projects, new sessions and conversation reads, built
 * from structural ports so that this module depends on no other service module. The Host
 * assembly (node.ts) passes the project service, the agent service and the conversation snapshot
 * reader.
 */

/** The parts of a project the link reads (project-storage VirtualProject). */
export interface ANetInboxHostProject {
  readonly id: string;
  readonly hostId: string;
  readonly name: string;
  readonly deleted: boolean;
  readonly updatedAt: number;
  readonly roots: readonly {
    readonly rootPath: string;
    readonly isPrimary: boolean;
  }[];
}

/** The parts of a task the link reads (project-storage ProjectTask). */
export interface ANetInboxHostTask {
  readonly taskId: string;
  readonly projectId: string | null;
  readonly workspacePath: string;
  readonly workspaceIdentity?: string;
  readonly updatedAt: number;
  /** The persisted result of the last prompt (running, completed, error). */
  readonly status?: string;
}

export interface ANetInboxOneHostDeps {
  /** Project tree of this Host (readTree); with the deleted tasks when asked. */
  readTree(params?: { readonly includeDeletedTasks?: boolean }): Promise<{
    readonly projects: readonly ANetInboxHostProject[];
    readonly tasks: readonly ANetInboxHostTask[];
    readonly deletedTasks?: readonly {
      readonly workspacePath: string;
      readonly workspaceIdentity?: string;
      readonly taskId: string;
    }[];
  }>;
  /**
   * Opens a folder as a project (saveProject with reuseExistingRoot); a new project gets the
   * name, an existing one keeps its own.
   */
  openFolderProject(folderPath: string, name: string): Promise<{ readonly id: string }>;
  /**
   * The persisted facts of sessions by id (sessions reconcile with an existing runtime only);
   * throws when the workspace has no runtime.
   */
  reconcileSessions?(
    workspace: { readonly workspacePath: string; readonly workspaceIdentity?: string },
    sessionIds: readonly string[],
  ): Promise<SessionsIndexReconcileResult>;
  /** Fixes the directories of a new session of a project (prepareSession). */
  prepareSession(projectId: string): Promise<{
    readonly workspacePath: string;
    readonly workspaceIdentity?: string;
    readonly projectId: string | null;
  }>;
  /** Sends a v4 conversation command (agent service sendConversationCommandV4). */
  sendCommand(params: {
    readonly workspacePath: string;
    readonly workspaceIdentity?: string;
    readonly projectId?: string | null;
    readonly envelope: CommandEnvelope;
  }): Promise<CommandAck>;
  /** A snapshot of the conversation topic (subscribe in the background, read, release). */
  readSnapshot(target: ANetInboxSessionTarget): Promise<ConversationSnapshot>;
  /** Rows before a row id (rows/range). */
  readRowsRange(
    target: ANetInboxSessionTarget & {
      readonly beforeRowId: number;
      readonly limit: number;
    },
  ): Promise<{ readonly rows: readonly ConversationRow[] }>;
  /** The identity of this Host in project rows (default "local"). */
  readonly hostId?: string;
}

export type ANetInboxOneHostPorts = Pick<
  ANetInboxOneLinkOptions,
  | "readProjects"
  | "ensureTasksProject"
  | "startSession"
  | "readTail"
  | "readRowsBefore"
  | "readFinalReply"
  | "labelOf"
  | "confirmGone"
  | "readWorkFacts"
>;

function primaryRootOf(project: ANetInboxHostProject): string | null {
  return (
    project.roots.find((root) => root.isPrimary)?.rootPath ?? project.roots[0]?.rootPath ?? null
  );
}

export function createANetInboxOneHostPorts(deps: ANetInboxOneHostDeps): ANetInboxOneHostPorts {
  const hostId = deps.hostId ?? "local";
  // The project name of each workspace, from the last read of the tree.
  let labels = new Map<string, string>();

  return {
    async readProjects() {
      const tree = await deps.readTree();
      const opened = new Map<string, number>();
      const nextLabels = new Map<string, string>();
      const byId = new Map(tree.projects.map((project) => [project.id, project]));
      for (const task of tree.tasks) {
        if (!task.projectId) continue;
        opened.set(task.projectId, Math.max(opened.get(task.projectId) ?? 0, task.updatedAt));
        const project = byId.get(task.projectId);
        if (project) nextLabels.set(workspaceKeyOf(task), project.name);
      }
      const projects: ANetOneLocalProject[] = [];
      for (const project of tree.projects) {
        if (project.deleted || project.hostId !== hostId) continue;
        const rootPath = primaryRootOf(project);
        if (rootPath) nextLabels.set(rootPath, project.name);
        projects.push({
          id: project.id,
          name: project.name,
          openedAt: Math.max(project.updatedAt, opened.get(project.id) ?? 0),
          rootPath,
        });
      }
      labels = nextLabels;
      return projects;
    },
    async ensureTasksProject(folderPath, displayName) {
      return (await deps.openFolderProject(folderPath, displayName)).id;
    },
    async startSession(request) {
      const directories = await deps.prepareSession(request.projectId);
      const target = {
        workspacePath: directories.workspacePath,
        ...(directories.workspaceIdentity
          ? { workspaceIdentity: directories.workspaceIdentity }
          : {}),
      };
      // The Host reserves the session id (createSession.sessionId), so that the origin of the
      // work is recorded before the first turn starts.
      const reserved = `sess_${randomUUID()}`;
      request.onReserved?.({ ...target, sessionId: reserved });
      const ack = await deps.sendCommand({
        ...target,
        projectId: directories.projectId,
        envelope: createHostCommandEnvelope({
          type: "createSession",
          sessionId: null,
          payload: {
            sessionId: reserved,
            workspaceId: directories.workspaceIdentity?.trim() || directories.workspacePath,
            firstInput: { text: request.text },
          },
        }),
      });
      const sessionId = ack.result?.type === "createSession" ? ack.result.sessionId : undefined;
      if (!sessionId) {
        throw new Error(
          `createSession not accepted (${ack.status}${ack.reasonCode ? `, ${ack.reasonCode}` : ""})`,
        );
      }
      return { ...target, sessionId };
    },
    async readTail(target) {
      const snapshot = await deps.readSnapshot(target);
      return {
        logEpoch: snapshot.logEpoch,
        rows: snapshot.rows.window,
        firstRowId: snapshot.rows.firstRowId,
      };
    },
    async readRowsBefore(target, beforeRowId, limit) {
      return (await deps.readRowsRange({ ...target, beforeRowId, limit })).rows;
    },
    async readFinalReply(target) {
      const snapshot = await deps.readSnapshot(target);
      for (let index = snapshot.rows.window.length - 1; index >= 0; index -= 1) {
        const row = snapshot.rows.window[index]!;
        if (row.kind === "assistantText" && row.text.trim()) return row.text;
        if (row.kind === "userInput" && row.origin === "realUser") break;
      }
      return null;
    },
    labelOf(target) {
      return labels.get(workspaceKeyOf(target)) ?? labels.get(target.workspacePath) ?? null;
    },
    ...(deps.reconcileSessions
      ? {
          async confirmGone(workspace, sessionIds) {
            const result = await deps.reconcileSessions!(workspace, sessionIds);
            return new Set(
              result.sessions
                .filter((session) => !session.exists || session.deleted)
                .map((session) => session.sessionId),
            );
          },
        }
      : {}),
    async readWorkFacts(targets) {
      const facts = new Map<string, ANetInboxWorkFact>();
      const byWorkspace = new Map<string, ANetInboxSessionTarget[]>();
      for (const target of targets) {
        const key = workspaceKeyOf(target);
        byWorkspace.set(key, [...(byWorkspace.get(key) ?? []), target]);
      }
      const offline: ANetInboxSessionTarget[] = [];
      for (const group of byWorkspace.values()) {
        if (deps.reconcileSessions) {
          try {
            const result = await deps.reconcileSessions(
              group[0]!,
              group.map((target) => target.sessionId),
            );
            const byId = new Map(result.sessions.map((session) => [session.sessionId, session]));
            for (const target of group) {
              const session = byId.get(target.sessionId);
              // A runtime holds the workspace: its sessions index shows the end of the run.
              facts.set(
                sessionKeyOf(target),
                !session || !session.exists || session.deleted ? "gone" : "live",
              );
            }
            continue;
          } catch {
            // No runtime for the workspace: the project store decides.
          }
        }
        offline.push(...group);
      }
      if (offline.length === 0) return facts;
      const tree = await deps.readTree({ includeDeletedTasks: true });
      const keyOfTask = (task: {
        workspacePath: string;
        workspaceIdentity?: string;
        taskId: string;
      }) =>
        sessionKeyOf({
          workspacePath: task.workspacePath,
          ...(task.workspaceIdentity ? { workspaceIdentity: task.workspaceIdentity } : {}),
          sessionId: task.taskId,
        });
      const tasks = new Map(tree.tasks.map((task) => [keyOfTask(task), task]));
      const deleted = new Set((tree.deletedTasks ?? []).map(keyOfTask));
      for (const target of offline) {
        const key = sessionKeyOf(target);
        const task = tasks.get(key);
        if (!task || deleted.has(key)) facts.set(key, "gone");
        else if (task.status === "completed") facts.set(key, "done");
        else if (task.status === "error") facts.set(key, "failed");
        // Running without a runtime: the run stopped with the previous start of ANet One.
        else facts.set(key, "stopped");
      }
      return facts;
    },
  };
}
