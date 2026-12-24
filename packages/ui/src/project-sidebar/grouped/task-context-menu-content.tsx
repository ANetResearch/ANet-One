import { SidebarNativeTooltip } from "@/ControlHintTooltip.js";
import type { ProjectTask as ANetOneTaskMeta } from "@/project-sidebar/contract.js";

import {
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
} from "@/components/ui/context-menu.js";
import { TaskActionMenuContent, rowStopHandlerOf } from "@/TaskActionMenuContent.js";
import type { TaskState } from "@/task-list/index.js";
import { TaskGroupColorDot } from "@/project-sidebar/grouped/colors.js";
import type { TaskGroupMenuItem } from "@/project-sidebar/grouped/types.js";

/**
 * The row menu of the Task group view: the task menu of ia-spec 2.5.2 (`TaskActionMenuContent`,
 * built from `taskMenuOf`, the same items in the same order as the header menu and the other
 * rows), then the view's own organization items (move to a group, move to the top).
 */
export function GroupedTaskContextMenuContent({
  task,
  state,
  running,
  currentGroupId,
  groups,
  intl,
  fileManagerLabel,
  taskSessionFile,
  taskNativeSessionLogFile,
  providerConfigFile,
  onMoveTaskToGroup,
  onMoveTaskToTop,
  onTogglePinTask,
  onStartRenameTask,
  onArchiveTask,
  onMarkTaskAsUnread,
  onOpenTaskPathInFileManager,
  onCopyText,
  onOpenProviderConfig,
  disabledReason,
  archiveDisabledReason,
  onShareTask,
}: {
  task: ANetOneTaskMeta;
  /** The row's own state and running fact (the same derivation as the row's icon). */
  state: TaskState;
  running: boolean;
  currentGroupId?: string;
  groups: TaskGroupMenuItem[];
  intl: {
    formatMessage: (desc: { id: string }, values?: Record<string, string>) => string;
  };
  fileManagerLabel: string;
  taskSessionFile: { loading: boolean; path: string | null; exists?: boolean };
  taskNativeSessionLogFile: { loading: boolean; path: string | null; exists?: boolean };
  providerConfigFile: { loading: boolean; path: string | null; exists?: boolean };
  onMoveTaskToGroup: (task: ANetOneTaskMeta, groupId: string | null) => void;
  onMoveTaskToTop: (task: ANetOneTaskMeta) => void;
  onTogglePinTask?: (task: ANetOneTaskMeta) => void;
  onStartRenameTask: (task: ANetOneTaskMeta) => void;
  onArchiveTask: (task: ANetOneTaskMeta) => void;
  onMarkTaskAsUnread: (task: ANetOneTaskMeta) => void;
  onOpenTaskPathInFileManager: () => void;
  onCopyText: (label: string, text: string | null) => void;
  onOpenProviderConfig: () => void;
  disabledReason?: string;
  /** 归档专属的禁用原因（运行中任务）；其余操作不受影响。 */
  archiveDisabledReason?: string;
  /** Share…; given only when a share service is set up. */
  onShareTask?: (task: ANetOneTaskMeta) => void;
}) {
  const withExists = (file: { loading: boolean; path: string | null; exists?: boolean }) => ({
    loading: file.loading,
    path: file.path,
    exists: file.exists ?? file.path !== null,
  });
  return (
    <ContextMenuContent className="w-56">
      <TaskActionMenuContent
        intl={intl}
        isPinned={task.pinned === true}
        isArchived={task.archived === true}
        state={state}
        running={running}
        fileManagerLabel={fileManagerLabel}
        taskSessionFile={withExists(taskSessionFile)}
        activeSessionId={task.taskId}
        taskNativeSessionLogFile={withExists(taskNativeSessionLogFile)}
        providerConfigFile={withExists(providerConfigFile)}
        disableTaskActions={Boolean(disabledReason)}
        disablePinTaskAction={!onTogglePinTask}
        disabledReason={disabledReason}
        archiveDisabledReason={archiveDisabledReason}
        Item={ContextMenuItem}
        Separator={ContextMenuSeparator}
        onTogglePinTask={() => onTogglePinTask?.(task)}
        onStartRenameTask={() => onStartRenameTask(task)}
        onArchiveTask={() => onArchiveTask(task)}
        onMarkTaskAsUnread={() => onMarkTaskAsUnread(task)}
        onShareTask={onShareTask ? () => onShareTask(task) : undefined}
        onStopTask={rowStopHandlerOf(task.taskId, running)}
        onOpenTaskPathInFileManager={onOpenTaskPathInFileManager}
        onCopyWorkspacePath={() =>
          onCopyText(intl.formatMessage({ id: "appHeader.copyPath" }), task.workspacePath)
        }
        onCopyTaskPath={() =>
          onCopyText(intl.formatMessage({ id: "appHeader.copyTaskPath" }), taskSessionFile.path)
        }
        onCopyTaskLogPath={() =>
          onCopyText(
            intl.formatMessage({ id: "appHeader.copyLogPath" }),
            taskNativeSessionLogFile.path,
          )
        }
        onCopySessionId={() =>
          onCopyText(intl.formatMessage({ id: "taskMenu.copyTaskId" }), task.taskId)
        }
        onOpenProviderConfig={onOpenProviderConfig}
      />
      <ContextMenuSeparator />
      <ContextMenuSub>
        <SidebarNativeTooltip>
          <ContextMenuSubTrigger
            data-testid="task-group-move-menu"
            disabled={Boolean(disabledReason)}
            title={disabledReason}
          >
            {intl.formatMessage({ id: "taskGroup.moveToGroup" })}
          </ContextMenuSubTrigger>
        </SidebarNativeTooltip>
        <ContextMenuSubContent className="w-52">
          <SidebarNativeTooltip>
            <ContextMenuItem
              data-testid="task-group-remove"
              disabled={Boolean(disabledReason) || !currentGroupId}
              title={disabledReason}
              onSelect={() => {
                if (!disabledReason) {
                  onMoveTaskToGroup(task, null);
                }
              }}
            >
              {intl.formatMessage({ id: "taskGroup.removeFromGroup" })}
            </ContextMenuItem>
          </SidebarNativeTooltip>
          <ContextMenuSeparator />
          {groups.map((group) => (
            <SidebarNativeTooltip key={group.id}>
              <ContextMenuItem
                data-task-group-target={group.id}
                disabled={Boolean(disabledReason) || group.id === currentGroupId}
                title={disabledReason}
                onSelect={() => {
                  if (!disabledReason) {
                    onMoveTaskToGroup(task, group.id);
                  }
                }}
              >
                <TaskGroupColorDot color={group.color} />
                <span className="truncate">{group.title}</span>
              </ContextMenuItem>
            </SidebarNativeTooltip>
          ))}
        </ContextMenuSubContent>
      </ContextMenuSub>
      <SidebarNativeTooltip>
        <ContextMenuItem
          disabled={Boolean(disabledReason)}
          title={disabledReason}
          onSelect={() => {
            if (!disabledReason) {
              onMoveTaskToTop(task);
            }
          }}
        >
          {intl.formatMessage({ id: "taskGroup.moveToTop" })}
        </ContextMenuItem>
      </SidebarNativeTooltip>
    </ContextMenuContent>
  );
}
