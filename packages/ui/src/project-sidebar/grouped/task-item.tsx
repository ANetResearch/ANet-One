import type { ProjectTask as ANetOneTaskMeta } from "@/project-sidebar/contract.js";
import { memo } from "react";
import { useDroppable } from "@dnd-kit/core";
import type { UniqueIdentifier } from "@dnd-kit/core";

import { MessageCirclePlus } from "lucide-react";
import { cn } from "@/components/lib/utils.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { GroupedTaskRow } from "@/project-sidebar/grouped/task-row.js";
import type { TaskGroupMenuItem } from "@/project-sidebar/grouped/shared.js";

export function EmptyGroupDropZone({
  groupId,
  onCreateTask,
}: {
  groupId: string;
  onCreateTask: () => void;
}) {
  const { intl } = useANetOneIntl();
  const droppable = useDroppable({
    id: `group-empty-drop:${groupId}`,
    data: {
      type: "grouped-empty-drop-zone",
      groupId,
    },
  });
  return (
    <button
      ref={droppable.setNodeRef}
      type="button"
      data-grouped-empty-drop-zone-id={groupId}
      className={cn(
        "flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-border px-2 py-2 text-center text-ui-base text-foreground-subtle transition-[background-color,border-color,color] duration-quick ease-smooth-out motion-reduce:transition-none",
        "hover:border-border-hover hover:bg-surface-hover hover:text-foreground",
        "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-input-border-focused",
      )}
      onClick={(event) => {
        event.stopPropagation();
        onCreateTask();
      }}
      onMouseDown={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
      onTouchStart={(event) => event.stopPropagation()}
    >
      <MessageCirclePlus aria-hidden="true" className="size-3.5 shrink-0" />
      <span className="min-w-0">{intl.formatMessage({ id: "taskGroup.emptyDropZoneAction" })}</span>
    </button>
  );
}

function GroupedTaskItemComponent({
  task,
  groupId,
  groups,
  remoteSessionId,
  isActive,
  isMobileActive,
  workspaceLabel,
  onSelectTask,
  onCloseTask,
  onOpenFileTree,
  onMoveTaskToGroup,
  onMoveTaskToTop,
  onStartRenameTask,
  onArchiveTask,
  onMarkTaskAsUnread,
  onTogglePinTask,
  dragId,
  dragging,
  dragOverlay,
  tooltipsDisabled,
}: {
  task: ANetOneTaskMeta;
  groupId?: string;
  groups: TaskGroupMenuItem[];
  remoteSessionId?: string;
  isActive: boolean;
  isMobileActive: boolean;
  workspaceLabel: string;
  onSelectTask: (workspacePath: string, taskId: string, workspaceIdentity?: string) => void;
  onCloseTask: (task: ANetOneTaskMeta) => void;
  onOpenFileTree?: (task: ANetOneTaskMeta) => void;
  onMoveTaskToGroup: (task: ANetOneTaskMeta, groupId: string | null) => void;
  onMoveTaskToTop: (task: ANetOneTaskMeta) => void;
  onStartRenameTask: (task: ANetOneTaskMeta) => void;
  onArchiveTask: (task: ANetOneTaskMeta) => void;
  onMarkTaskAsUnread: (task: ANetOneTaskMeta) => void;
  /** Pin / Unpin of the task menu (ia-spec 2.5.2). */
  onTogglePinTask?: (task: ANetOneTaskMeta) => void;
  dragId?: UniqueIdentifier;
  dragging?: boolean;
  dragOverlay?: boolean;
  tooltipsDisabled?: boolean;
}) {
  return (
    <div className={cn("rounded-lg border border-transparent py-px")}>
      <GroupedTaskRow
        task={task}
        currentGroupId={groupId}
        groups={groups}
        remoteSessionId={remoteSessionId}
        isActive={isActive}
        isMobileActive={isMobileActive}
        workspaceLabel={workspaceLabel}
        onSelectTask={onSelectTask}
        onCloseTask={onCloseTask}
        onOpenFileTree={onOpenFileTree}
        onMoveTaskToGroup={onMoveTaskToGroup}
        onMoveTaskToTop={onMoveTaskToTop}
        onStartRenameTask={onStartRenameTask}
        onArchiveTask={onArchiveTask}
        onMarkTaskAsUnread={onMarkTaskAsUnread}
        onTogglePinTask={onTogglePinTask}
        dragId={dragId}
        dragging={dragging}
        dragOverlay={dragOverlay}
        tooltipsDisabled={tooltipsDisabled}
      />
    </div>
  );
}

export const GroupedTaskItem = memo(GroupedTaskItemComponent);
