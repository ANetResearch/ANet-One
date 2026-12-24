import { Fragment } from "react";
import type { TaskState } from "@/task-list/index.js";
import { useAdvancedFeatures } from "@/advanced-features/index.js";
import { localTaskStateInputOf, localTaskStateOf } from "@/v4/localTaskState.js";
import {
  NO_TASK_SCREEN_CAPABILITIES,
  canRequestTaskStop,
  requestTaskStop,
  taskMenuItemMessageId,
  taskMenuOf,
  useTaskLiveFacts,
  type TaskMenuItemId,
  type TaskScreenCapabilities,
} from "@/task-screen/index.js";

interface TaskActionMenuItemProps {
  children: React.ReactNode;
  "data-testid"?: string;
  disabled?: boolean;
  onSelect?: () => void;
  title?: string;
}

interface TaskActionMenuSeparatorProps {
  key?: string;
}

/**
 * Stop from a row menu (ia-spec 2.5.2): offered while the row's turn runs and the task's screen is
 * open in this window, which stops the turn.
 */
export function rowStopHandlerOf(taskId: string, running: boolean): (() => void) | undefined {
  return running && canRequestTaskStop(taskId)
    ? () => {
        requestTaskStop(taskId);
      }
    : undefined;
}

/**
 * The task menu (ia-spec 2.5.2) of a task of this computer, shared by the header menu and the row
 * menu: the items and their order come from `taskMenuOf`. An item the task cannot support is
 * absent, never disabled; a temporary reason (a read-only workspace, a task not yet saved) still
 * disables an item with its explanation. Items of Agent details and Coding tools follow the
 * switches of Settings > Advanced features.
 */
export function TaskActionMenuContent({
  intl,
  isPinned,
  isArchived = false,
  state: givenState,
  running: givenRunning,
  fileManagerLabel,
  taskSessionFile,
  activeSessionId,
  taskNativeSessionLogFile,
  providerConfigFile,
  disableTaskActions = false,
  disableTaskTargetActions = false,
  disablePinTaskAction = false,
  disabledReason,
  archiveDisabledReason,
  hideMobileUnsupportedActions = false,
  capabilities = NO_TASK_SCREEN_CAPABILITIES,
  Item,
  Separator,
  onTogglePinTask,
  onStartRenameTask,
  onArchiveTask,
  onMarkTaskAsUnread,
  onShareTask,
  onStopTask: givenOnStopTask,
  onMoveTaskToComputer,
  onRestartTask,
  restartPending = false,
  onOpenTaskPathInFileManager,
  onCopyWorkspacePath,
  onCopyTaskPath,
  onCopyTaskLogPath,
  onCopySessionId,
  onViewModelTrajectory,
  onOpenProviderConfig,
}: {
  intl: {
    formatMessage: (desc: { id: string }, values?: Record<string, string>) => string;
  };
  isPinned: boolean;
  isArchived?: boolean;
  /**
   * The task's state (task-list). Mark as unread needs Done or Failed and Stop needs Working; without
   * a state the menu reads the task as ended (Mark as unread shown, Stop absent).
   */
  state?: TaskState;
  /** The task's turn is running (also while it needs the owner); Stop is offered then. */
  running?: boolean;
  fileManagerLabel: string;
  taskSessionFile: { loading: boolean; path: string | null; exists: boolean };
  activeSessionId?: string | null;
  taskNativeSessionLogFile: {
    loading: boolean;
    path: string | null;
    exists: boolean;
  };
  providerConfigFile: { loading: boolean; path: string | null; exists: boolean };
  disableTaskActions?: boolean;
  disableTaskTargetActions?: boolean;
  disablePinTaskAction?: boolean;
  disabledReason?: string;
  /** 归档专属的禁用原因（运行中任务）；其余操作不受影响。 */
  archiveDisabledReason?: string;
  hideMobileUnsupportedActions?: boolean;
  /** Services of ia-spec 0.2 (delegation for Move to another computer…). */
  capabilities?: TaskScreenCapabilities;
  Item: React.ComponentType<TaskActionMenuItemProps>;
  Separator: React.ComponentType<TaskActionMenuSeparatorProps>;
  onTogglePinTask: () => void;
  onStartRenameTask: () => void;
  /** 不传则不展示归档项。 */
  onArchiveTask?: () => void;
  onMarkTaskAsUnread: () => void;
  /** Share…; given only when a share service is set up. */
  onShareTask?: () => void;
  /** Stop; shown while the task works. */
  onStopTask?: () => void;
  /** Move to another computer…; shown with the delegation service. */
  onMoveTaskToComputer?: () => void;
  onRestartTask?: () => void;
  restartPending?: boolean;
  onOpenTaskPathInFileManager: () => void;
  onCopyWorkspacePath: () => void;
  onCopyTaskPath: () => void;
  onCopyTaskLogPath: () => void;
  onCopySessionId?: () => void;
  onViewModelTrajectory?: () => void;
  onOpenProviderConfig: () => void;
}) {
  const advanced = useAdvancedFeatures();
  // Without a given state (a row whose caller does not know it), the live facts of the task when
  // its pane is open in this window; then Stop reaches that pane. Otherwise the task reads as ended.
  const liveFacts = useTaskLiveFacts(givenState === undefined ? (activeSessionId ?? null) : null);
  const state = givenState ?? (liveFacts ? localTaskStateOf(null, liveFacts).state : undefined);
  const running =
    givenRunning ?? (liveFacts ? localTaskStateInputOf(null, liveFacts).running : false);
  const onStopTask =
    givenOnStopTask ??
    (givenState === undefined && running && activeSessionId
      ? () => {
          requestTaskStop(activeSessionId);
        }
      : undefined);
  const taskTargetActionsDisabled = disableTaskActions || disableTaskTargetActions;
  const entries = taskMenuOf({
    place: "local",
    pinned: isPinned,
    archived: isArchived,
    state: state ?? "done",
    running,
    shareAvailable: Boolean(onShareTask),
    agentDetails: advanced.agentDetails,
    codingTools: advanced.codingTools,
    restartOffered: Boolean(onRestartTask),
    trajectoryOffered: Boolean(onViewModelTrajectory),
    capabilities: onMoveTaskToComputer ? capabilities : { ...capabilities, delegation: false },
  }).filter(
    (entry) =>
      entry.kind === "divider" ||
      // The remote phone shell cannot open the desktop's provider configuration.
      (!(hideMobileUnsupportedActions && entry.id === "openModelSettings") &&
        !(entry.id === "stop" && !onStopTask) &&
        !((entry.id === "archive" || entry.id === "unarchive") && !onArchiveTask) &&
        !(entry.id === "copyTaskId" && !onCopySessionId) &&
        !(hideMobileUnsupportedActions && entry.id === "revealInFileManager")),
  );

  const label = (id: TaskMenuItemId) => intl.formatMessage({ id: taskMenuItemMessageId(id) });

  const render = (id: TaskMenuItemId) => {
    switch (id) {
      case "pin":
      case "unpin":
        return (
          <Item
            disabled={taskTargetActionsDisabled || disablePinTaskAction}
            title={taskTargetActionsDisabled ? disabledReason : undefined}
            data-testid="task-menu-pin"
            onSelect={() => {
              if (!taskTargetActionsDisabled && !disablePinTaskAction) onTogglePinTask();
            }}
          >
            {label(id)}
          </Item>
        );
      case "rename":
        return (
          <Item
            disabled={taskTargetActionsDisabled}
            title={disabledReason}
            data-testid="task-menu-rename"
            onSelect={() => {
              if (!taskTargetActionsDisabled) onStartRenameTask();
            }}
          >
            {label(id)}
          </Item>
        );
      case "markUnread":
        return (
          <Item
            disabled={taskTargetActionsDisabled}
            title={disabledReason}
            data-testid="task-menu-mark-unread"
            onSelect={() => {
              if (!taskTargetActionsDisabled) onMarkTaskAsUnread();
            }}
          >
            {label(id)}
          </Item>
        );
      case "share":
        return (
          <Item
            disabled={taskTargetActionsDisabled}
            data-testid="task-menu-share"
            onSelect={() => onShareTask?.()}
          >
            {label(id)}
          </Item>
        );
      case "stop":
        return (
          <Item
            disabled={disableTaskActions}
            title={disableTaskActions ? disabledReason : undefined}
            data-testid="task-menu-stop"
            onSelect={() => onStopTask?.()}
          >
            {label(id)}
          </Item>
        );
      case "archive":
      case "unarchive":
        return (
          <Item
            disabled={taskTargetActionsDisabled || Boolean(archiveDisabledReason)}
            title={disabledReason ?? archiveDisabledReason}
            data-testid="task-menu-archive"
            onSelect={() => {
              if (!taskTargetActionsDisabled && !archiveDisabledReason) onArchiveTask?.();
            }}
          >
            {label(id)}
          </Item>
        );
      case "moveToComputer":
        return (
          <Item
            disabled={taskTargetActionsDisabled}
            data-testid="task-menu-move"
            onSelect={() => onMoveTaskToComputer?.()}
          >
            {label(id)}
          </Item>
        );
      case "continueOnPhone":
      case "secondOpinion":
        // No service exists for these yet (ia-spec 0.2); taskMenuOf never lists them today.
        return null;
      case "copyTaskId":
        return (
          <Item
            disabled={taskTargetActionsDisabled || !activeSessionId}
            title={taskTargetActionsDisabled ? disabledReason : undefined}
            data-testid="task-menu-copy-id"
            onSelect={onCopySessionId}
          >
            {label(id)}
          </Item>
        );
      case "openModelSettings":
        return (
          <Item
            disabled={disableTaskActions || providerConfigFile.loading || !providerConfigFile.path}
            title={disableTaskActions ? disabledReason : undefined}
            data-testid="task-menu-model-settings"
            onSelect={() => {
              if (!disableTaskActions) onOpenProviderConfig();
            }}
          >
            <span className="truncate">{label(id)}</span>
          </Item>
        );
      case "restart":
        return (
          <Item
            data-testid="task-restart"
            disabled={taskTargetActionsDisabled || restartPending}
            onSelect={onRestartTask}
          >
            {intl.formatMessage({
              id: restartPending ? "taskList.restarting" : "taskList.restart",
            })}
          </Item>
        );
      case "revealInFileManager":
        return (
          <Item
            disabled={disableTaskActions}
            title={disableTaskActions ? disabledReason : undefined}
            onSelect={() => {
              if (!disableTaskActions) onOpenTaskPathInFileManager();
            }}
          >
            {fileManagerLabel}
          </Item>
        );
      case "copyPath":
        return (
          <Item
            disabled={disableTaskActions}
            title={disableTaskActions ? disabledReason : undefined}
            onSelect={onCopyWorkspacePath}
          >
            {label(id)}
          </Item>
        );
      case "copyTaskPath":
        return (
          <Item
            disabled={taskTargetActionsDisabled || taskSessionFile.loading || !taskSessionFile.path}
            title={taskTargetActionsDisabled ? disabledReason : undefined}
            onSelect={onCopyTaskPath}
          >
            {label(id)}
          </Item>
        );
      case "copyLogPath":
        return (
          // Bugfix: ANet One Agent 的日志路径可能先按运行时约定得出，当前日期文件尚未落盘。
          // 复制动作只依赖路径字符串，不能把 exists=false 当成不可复制。
          <Item
            disabled={
              taskTargetActionsDisabled ||
              taskNativeSessionLogFile.loading ||
              !taskNativeSessionLogFile.path
            }
            title={taskTargetActionsDisabled ? disabledReason : undefined}
            onSelect={onCopyTaskLogPath}
          >
            {label(id)}
          </Item>
        );
      case "viewModelTrajectory":
        return (
          <Item
            disabled={taskTargetActionsDisabled || !activeSessionId}
            title={taskTargetActionsDisabled ? disabledReason : undefined}
            onSelect={onViewModelTrajectory}
          >
            {label(id)}
          </Item>
        );
    }
  };

  // A divider is drawn only between two groups that both have items.
  const visible = entries.filter(
    (entry, index) =>
      entry.kind === "item" ||
      (index > 0 &&
        entries[index - 1]!.kind === "item" &&
        entries.slice(index + 1).some((next) => next.kind === "item")),
  );
  return (
    <>
      {visible.map((entry, index) =>
        entry.kind === "divider" ? (
          <Separator key={`divider-${index}`} />
        ) : (
          <Fragment key={entry.id}>{render(entry.id)}</Fragment>
        ),
      )}
    </>
  );
}
