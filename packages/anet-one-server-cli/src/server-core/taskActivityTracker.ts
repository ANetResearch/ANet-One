import type { SourceServerRunningTask } from "@anet-one/shared";
import { Emitter, type Event, type IDisposable } from "@anet-one/rpc";
import type {
  IANetOneAgentService,
  ANetOneAgentRuntimeLifecycleEvent,
  ANetOneAgentWorkspaceTarget,
} from "@anet-one/services";
import type { SessionActivity } from "@anet-one/shared/anet-one-protocol-v4";

export interface TaskActivityTracker extends IDisposable {
  readonly onDidChangeRunningTaskCount: Event<number>;
  readRunningTasks(): SourceServerRunningTask[];
}

type AgentActivitySource = Pick<
  IANetOneAgentService,
  "onAgentRuntimeLifecycle" | "onDynamicSessionActivity"
>;

interface WorkspaceActivity {
  target: ANetOneAgentWorkspaceTarget;
  activeSessionIds: Set<string>;
  runtimeIdentity: string;
  activity: IDisposable;
}

function workspaceKey(target: ANetOneAgentWorkspaceTarget): string {
  return target.workspaceIdentity?.trim() || target.workspacePath;
}

export function createTaskActivityTracker(
  source: AgentActivitySource | undefined,
): TaskActivityTracker {
  const changed = new Emitter<number>();
  const workspaces = new Map<string, WorkspaceActivity>();
  let runningTaskCount = 0;
  let disposed = false;

  const publishCount = (): void => {
    const next = [...workspaces.values()].reduce(
      (total, workspace) => total + workspace.activeSessionIds.size,
      0,
    );
    if (next === runningTaskCount) return;
    runningTaskCount = next;
    changed.fire(next);
  };

  const removeWorkspace = (key: string, runtimeIdentity?: string): void => {
    const current = workspaces.get(key);
    if (!current || (runtimeIdentity && current.runtimeIdentity !== runtimeIdentity)) return;
    current.activity.dispose();
    workspaces.delete(key);
    publishCount();
  };

  const acceptActivity = (key: string, activity: SessionActivity): void => {
    const workspace = workspaces.get(key);
    if (!workspace) return;
    if (activity.kind === "turn.started") {
      workspace.activeSessionIds.add(activity.sessionId);
    } else if (activity.kind === "turn.ended") {
      workspace.activeSessionIds.delete(activity.sessionId);
    } else {
      return;
    }
    publishCount();
  };

  const acceptLifecycle = (event: ANetOneAgentRuntimeLifecycleEvent): void => {
    if (disposed) return;
    const key = event.workspaceKey || workspaceKey(event);
    if (event.state === "unavailable") {
      removeWorkspace(key, event.runtimeIdentity.identity);
      return;
    }
    removeWorkspace(key);
    const activeSessionIds = new Set<string>();
    const activity = source?.onDynamicSessionActivity(event)((value) => acceptActivity(key, value));
    if (!activity) return;
    workspaces.set(key, {
      activeSessionIds,
      target: {
        workspacePath: event.workspacePath,
        ...(event.workspaceIdentity ? { workspaceIdentity: event.workspaceIdentity } : {}),
      },
      runtimeIdentity: event.runtimeIdentity.identity,
      activity,
    });
  };

  const lifecycle = source?.onAgentRuntimeLifecycle?.(acceptLifecycle);
  return {
    onDidChangeRunningTaskCount: changed.event,
    readRunningTasks: () =>
      [...workspaces.values()].flatMap((workspace) =>
        [...workspace.activeSessionIds].map((sessionId) => ({ ...workspace.target, sessionId })),
      ),
    dispose: () => {
      if (disposed) return;
      disposed = true;
      lifecycle?.dispose();
      for (const workspace of workspaces.values()) workspace.activity.dispose();
      workspaces.clear();
      runningTaskCount = 0;
      changed.dispose();
    },
  };
}
