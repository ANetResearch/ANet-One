import type { Locale, RemoteTarget } from "@anet-one/shared";
import type { LucideIcon } from "lucide-react";
import type {
  AppProps,
  CreateTaskRequest,
  RemoteWorkspaceRecoveryStatus,
} from "@/app-shell/types.js";
import type { Theme } from "@/useTheme.js";
export {
  LEGACY_SINGLE_ROOT_PROJECT_PREFIX,
  isArchivedTaskDeletionBatchUnsupported,
} from "@anet-one/services";
export type { WebRemoteControlMobileTaskView, WebRemoteControlStatus } from "@anet-one/shared";
export interface ProjectDevice {
  id: string;
  label: string;
  status: string;
  sourceServerId?: string;
}

export interface ProjectRowAction {
  id: string;
  label: string;
  icon?: LucideIcon;
  run(): void;
  disabled?: boolean;
  destructive?: boolean;
  /** 与上一组操作之间画分隔线；首项忽略。 */
  separatorBefore?: boolean;
}
export {
  buildRemoteHostWorkspaceIdentity,
  parseRemoteWorkspaceIdentity,
  buildRemoteWorkspaceIdentity,
  buildServerRemoteWorkspaceIdentity,
  remoteHostIdFromWorkspaceIdentity,
} from "@anet-one/shared";
export type {
  WindowHostTaskAddress,
  WindowHostControllerTaskActivity,
} from "@anet-one/shared/anet-one-protocol-v4";
export type {
  TaskGroup,
  TaskGroupColor,
  TaskGroupStructure,
  GroupTaskRef,
  GroupNode,
  MoveGroupNode,
  ProjectTree,
  ProjectTask,
  ProjectTaskRef,
  VirtualProject,
  SaveProjectInput,
  IProjectService,
  IWindowControllerService,
  IANetOneTaskService,
  WindowHostControllerMutation,
  WindowHostControllerFrame,
  WindowHostTaskUnreadSignal,
  IRemoteProjectService,
  RemoteProjectDirectory,
  RemoteProjectEntry,
  RemoteProjectHost,
} from "@anet-one/services";
export interface ProjectAvailability {
  entryId?: string;
  /** 仅首次升级入口用于替换旧排序键，不改变项目身份。 */
  upgradeEntryId?: string;
  online: boolean;
  unresolved?: boolean;
}
export type { Locale, Theme };
/**
 * How the task list is grouped (2.3.1): State (Working and Recent), Project, or Task group. Older
 * stored values are migrated on first read (view-preference.ts, 5.1).
 */
export type ProjectSidebarView = "state" | "projects" | "grouped";
/** 一次性展示意图，不是导航命令或任务事实。 */
export interface TaskRevealRequest {
  target: import("@anet-one/services").ProjectTaskRef;
  view: ProjectSidebarView;
  expectedGroupId?: string | null;
}
/** 定位只需要路由身份和显示归属，不订阅会话活动或标题。 */
export type TaskRevealTarget = import("@anet-one/services").ProjectTaskRef &
  Pick<import("@anet-one/services").ProjectTask, "hostId" | "projectId" | "pinned">;
export interface SidebarFileTreeTarget {
  workspacePath: string;
  workspaceName: string;
  workspaceIdentity?: string;
  workspaceRemoteSessionId?: string;
  revealPath?: string;
  temporaryExternalDirectory?: boolean;
}
export interface SidebarFileTreeOpenRequest {
  id: number;
  target: SidebarFileTreeTarget;
}
export type { AppNavigationTarget, AppNavigationHandler } from "@anet-one/shared";

export type ProjectTaskNavigationResult =
  | { status: "opened" }
  | { status: "unavailable"; reason: string };
export type ProjectTaskNavigation = (
  targetWorkspacePath: string,
  taskId: string,
  targetWorkspaceIdentity?: string,
  targetRemoteSessionId?: string,
  expectedUnreadAt?: number,
  options?: { signal?: AbortSignal },
) => Promise<ProjectTaskNavigationResult>;

/** 项目、时间线共用同一 Host 行集合；回调只负责现有导航，不维护组织状态。 */
export interface ProjectSidebarProps {
  workspacePath: string;
  workspaceIdentity?: string;
  workspaceRemoteSessionId?: string;
  activePreviewPath?: string | null;
  onOpenFileManager?: (target: SidebarFileTreeTarget) => void;
  onSelectTask: (
    targetWorkspacePath: string,
    taskId: string,
    targetWorkspaceIdentity?: string,
    targetRemoteSessionId?: string,
    expectedUnreadAt?: number,
  ) => void | Promise<void>;
  onStartDraftInWorkspace: (targetWorkspacePath: string, targetWorkspaceIdentity?: string) => void;
  onOpenBrowserUrl?: (url: string) => void;
  fileTreeOpenRequest?: SidebarFileTreeOpenRequest | null;
  onCreateTask: (request?: CreateTaskRequest) => void;
  onCreateConversationTask: () => void;
  onCreateConversationTaskOnSource?: (sourceServerId: string) => void;
  onOpenFolderFromWorkspaceMenu: () => void;
  onOpenRemoteWorkspace?: AppProps["onOpenRemoteWorkspace"];
  webRemoteControlWorkspaceSwitcher?: import("@/root/types.js").WebRemoteControlWorkspaceSwitcherApi;
  theme: Theme;
  onConnectRemote: (
    options: RemoteTarget,
    requestId?: string,
    context?: { confirmSourceServerInstall?: boolean },
    feedback?: import("@/app-shell/types.js").RemoteConnectionFeedbackOptions,
  ) => Promise<string>;
  onSelectRemoteProject: (
    sessionId: string,
    path: string,
    localWorkspacePath?: string,
    preparedWorkspaceIdentity?: string,
    isCurrent?: () => boolean | Promise<boolean>,
  ) => Promise<void>;
  onCancelRemoteProject: (sessionId: string) => Promise<void>;
  onReconnectRemoteWorkspace: (workspaceKey: string) => Promise<void>;
  reconnectingRemoteWorkspaceKeys: string[];
  remoteWorkspaceRecoveryByWorkspaceKey?: Record<string, RemoteWorkspaceRecoveryStatus>;
  remoteWorkspaceErrorByWorkspaceKey: Record<string, string>;
  isDesktop?: boolean;
  isWebRemoteControl?: boolean;
  isMacDesktop?: boolean;
  isWindowsDesktop?: boolean;
  isSidebarVisible?: boolean;
  onToggleSidebar?: () => void;
  toggleSidebarShortcutLabel?: string;
  canGoBack?: boolean;
  canGoForward?: boolean;
  onGoBack?: () => void;
  onGoForward?: () => void;
  goBackShortcutLabel?: string;
  goForwardShortcutLabel?: string;
  onOpenCommandCenter: () => void;
  onOpenRepoWiki?: () => void;
  repoWikiActive?: boolean;
  onOpenAutomations?: () => void;
  onOpenPluginStore?: () => void;
  automationsActive?: boolean;
  pluginStoreActive?: boolean;
  /**
   * Opens the ANet page. Always given: the entry is always present and names its state ("Not set
   * up", "Unavailable", "Not responding") when ANet does not work here.
   */
  onOpenANet?: () => void;
  anetActive?: boolean;
  /** Opens the professional services (service-hub). Absent when this computer offers none. */
  onOpenServices?: () => void;
  servicesActive?: boolean;
  /** Opens the Needs you view (2.4). */
  onOpenNeedsYou?: () => void;
  needsYouActive?: boolean;
  /** Opens what a Needs you row names: the local task, or the task of another computer. */
  onOpenNeedsYouRow?: (row: import("@/task-list/index.js").NeedsYouRow) => void;
  /** Opens a task of another computer (view anet-tasks with that task selected). */
  onOpenRemoteTask?: (entry: import("@/task-list/index.js").RemoteTaskEntry) => void;
  /**
   * "Show its tasks" of the ANet page (ia-spec 2.8.2): the sidebar subscribes and sets its Computer
   * filter to the computer's agent id. Returns the unsubscribe.
   */
  subscribeShowComputerTasks?: (show: (computer: string) => void) => () => void;
  /** The key of the task of another computer shown in the main area, if any. */
  activeRemoteTaskKey?: string | null;
  /** 「插件市场」之后的扩展导航条目（docs/plugins/extension-host.md §16.4）；Shell 提供打开入口。 */
  navPrimarySlot?: import("@/extension-slots/contract.js").NavPrimarySlotHost;
  onFileTreeOpenChange?: (open: boolean) => void;
  onWebRemoteTaskOpen?: (options: { crossWorkspace: boolean }) => void;
  onWebRemoteTaskSwitchingChange?: (switching: boolean) => void;
}
