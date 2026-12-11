export interface RuntimeProcessSpawnEvent {
  /** 进程泳道（如 mcp-status）；缺省为 chat 主泳道。同 cwd、同 command 的多 lane 进程靠它归因。 */
  lane?: string;
  pid: number;
  provider: string;
  workspacePath: string;
  startedAt: number;
}

export interface RuntimeProcessExitEvent {
  /** 进程泳道（如 mcp-status）；缺省为 chat 主泳道。同 cwd、同 command 的多 lane 进程靠它归因。 */
  lane?: string;
  pid: number;
  provider: string;
  workspacePath: string;
}

/** Agent 子进程登记：供资源管理器列出运行中的 Agent 进程。 */
export interface RuntimeProcessLifecycleReporter {
  onSpawn(event: RuntimeProcessSpawnEvent): void;
  onExit(event: RuntimeProcessExitEvent): void;
}

export interface RuntimeTaskCountChangedEvent {
  runningTaskCount: number;
}

export interface RuntimeTaskReporter {
  /** 兼容旧 task service / RPC 生命周期计数。 */
  onRunningTaskCountChanged(event: RuntimeTaskCountChangedEvent): void;
  /** 由 CLI v4 sessions-index 派生的唯一活动 session 数。 */
  onActiveSessionCountChanged?(event: RuntimeTaskCountChangedEvent): void;
}
