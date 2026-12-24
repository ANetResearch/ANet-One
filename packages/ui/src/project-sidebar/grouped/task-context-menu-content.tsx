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
import { useAdvancedFeatures } from "@/advanced-features/index.js";
import { TaskGroupColorDot } from "@/project-sidebar/grouped/colors.js";
import type { TaskGroupMenuItem } from "@/project-sidebar/grouped/types.js";
import { localTaskStateInputOf, localTaskStateOf } from "@/v4/localTaskState.js";

export function GroupedTaskContextMenuContent({
  task,
  currentGroupId,
  groups,
  intl,
  fileManagerLabel,
  taskSessionFile,
  taskNativeSessionLogFile,
  providerConfigFile,
  onMoveTaskToGroup,
  onMoveTaskToTop,
  onStartRenameTask,
  onArchiveTask,
  onMarkTaskAsUnread,
  onOpenTaskPathInFileManager,
  onCopyText,
  onOpenProviderConfig,
  disabledReason,
  archiveDisabledReason,
  onStopTask,
  onShareTask,
}: {
  task: ANetOneTaskMeta;
  currentGroupId?: string;
  groups: TaskGroupMenuItem[];
  intl: {
    formatMessage: (desc: { id: string }) => string;
  };
  fileManagerLabel: string;
  taskSessionFile: { loading: boolean; path: string | null };
  taskNativeSessionLogFile: { loading: boolean; path: string | null };
  providerConfigFile: { loading: boolean; path: string | null };
  onMoveTaskToGroup: (task: ANetOneTaskMeta, groupId: string | null) => void;
  onMoveTaskToTop: (task: ANetOneTaskMeta) => void;
  onStartRenameTask: (task: ANetOneTaskMeta) => void;
  onArchiveTask: (task: ANetOneTaskMeta) => void;
  onMarkTaskAsUnread: (task: ANetOneTaskMeta) => void;
  onOpenTaskPathInFileManager: () => void;
  onCopyText: (label: string, text: string | null) => void;
  onOpenProviderConfig: () => void;
  disabledReason?: string;
  /** 归档专属的禁用原因（运行中任务）；其余操作不受影响。 */
  archiveDisabledReason?: string;
  /** Stop; offered while the task's turn runs, when the caller can stop it. */
  onStopTask?: (task: ANetOneTaskMeta) => void;
  /** Share…; given only when a share service is set up. */
  onShareTask?: (task: ANetOneTaskMeta) => void;
}) {
  const advanced = useAdvancedFeatures();
  // ia-spec 2.5.2: Mark as unread only for Done or Failed, Stop while the turn runs (also when it
  // needs the owner), from the row's own facts (sessions-index phase and request summary).
  const taskState = localTaskStateOf(task).state;
  const turnRunning = localTaskStateInputOf(task).running;
  const ended = taskState === "done" || taskState === "failed";
  return (
    <ContextMenuContent className="w-56">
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
      <ContextMenuSeparator />
      {/* The task menu of ia-spec 2.5.2 in its order: rename and mark as unread, then archive,
          then the items of Agent details and Coding tools; items an advanced switch hides are
          absent. */}
      <SidebarNativeTooltip>
        <ContextMenuItem
          disabled={Boolean(disabledReason)}
          title={disabledReason}
          data-testid="task-menu-rename"
          onSelect={() => {
            if (!disabledReason) {
              onStartRenameTask(task);
            }
          }}
        >
          {intl.formatMessage({ id: "taskMenu.rename" })}
        </ContextMenuItem>
      </SidebarNativeTooltip>
      {ended ? (
        <SidebarNativeTooltip>
          <ContextMenuItem
            disabled={Boolean(disabledReason)}
            title={disabledReason}
            data-testid="task-menu-mark-unread"
            onSelect={() => {
              if (!disabledReason) {
                onMarkTaskAsUnread(task);
              }
            }}
          >
            {intl.formatMessage({ id: "taskMenu.markUnread" })}
          </ContextMenuItem>
        </SidebarNativeTooltip>
      ) : null}
      {onShareTask ? (
        <ContextMenuItem data-testid="task-menu-share" onSelect={() => onShareTask(task)}>
          {intl.formatMessage({ id: "taskMenu.share" })}
        </ContextMenuItem>
      ) : null}
      <ContextMenuSeparator />
      {turnRunning && onStopTask ? (
        <ContextMenuItem
          disabled={Boolean(disabledReason)}
          title={disabledReason}
          data-testid="task-menu-stop"
          onSelect={() => onStopTask(task)}
        >
          {intl.formatMessage({ id: "taskMenu.stop" })}
        </ContextMenuItem>
      ) : null}
      <SidebarNativeTooltip>
        <ContextMenuItem
          disabled={Boolean(disabledReason) || Boolean(archiveDisabledReason)}
          title={disabledReason ?? archiveDisabledReason}
          data-testid="task-menu-archive"
          onSelect={() => {
            if (!disabledReason && !archiveDisabledReason) {
              onArchiveTask(task);
            }
          }}
        >
          {intl.formatMessage({ id: "taskMenu.archive" })}
        </ContextMenuItem>
      </SidebarNativeTooltip>
      {advanced.agentDetails || advanced.codingTools ? <ContextMenuSeparator /> : null}
      {advanced.agentDetails ? (
        <>
          <ContextMenuItem
            data-testid="task-menu-copy-id"
            onSelect={() =>
              onCopyText(intl.formatMessage({ id: "taskMenu.copyTaskId" }), task.taskId)
            }
          >
            {intl.formatMessage({ id: "taskMenu.copyTaskId" })}
          </ContextMenuItem>
          <ContextMenuItem
            data-testid="task-menu-model-settings"
            disabled={providerConfigFile.loading || !providerConfigFile.path}
            onSelect={onOpenProviderConfig}
          >
            <span className="truncate">
              {intl.formatMessage({ id: "taskMenu.openModelSettings" })}
            </span>
          </ContextMenuItem>
        </>
      ) : null}
      {advanced.codingTools ? (
        <>
          <SidebarNativeTooltip>
            <ContextMenuItem
              disabled={Boolean(disabledReason)}
              title={disabledReason}
              onSelect={() => {
                if (!disabledReason) {
                  onOpenTaskPathInFileManager();
                }
              }}
            >
              {fileManagerLabel}
            </ContextMenuItem>
          </SidebarNativeTooltip>
          <ContextMenuItem
            onSelect={() =>
              onCopyText(intl.formatMessage({ id: "appHeader.copyPath" }), task.workspacePath)
            }
          >
            {intl.formatMessage({ id: "appHeader.copyPath" })}
          </ContextMenuItem>
          <ContextMenuItem
            disabled={taskSessionFile.loading || !taskSessionFile.path}
            onSelect={() =>
              onCopyText(intl.formatMessage({ id: "appHeader.copyTaskPath" }), taskSessionFile.path)
            }
          >
            {intl.formatMessage({ id: "appHeader.copyTaskPath" })}
          </ContextMenuItem>
          <ContextMenuItem
            disabled={taskNativeSessionLogFile.loading || !taskNativeSessionLogFile.path}
            onSelect={() =>
              onCopyText(
                intl.formatMessage({ id: "appHeader.copyLogPath" }),
                taskNativeSessionLogFile.path,
              )
            }
          >
            {intl.formatMessage({ id: "appHeader.copyLogPath" })}
          </ContextMenuItem>
        </>
      ) : null}
    </ContextMenuContent>
  );
}
