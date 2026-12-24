import { useSourceServerDisplayNames } from "@/hooks/useSourceServerDisplayNames.js";
import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { ProjectTaskRef, TaskRevealRequest } from "@/project-sidebar/contract.js";
import { useTabStoreApi } from "@/store/TabStoreProvider.js";
import { isWorkspaceTab } from "@/store/tabStore.js";
import { useANetOneSessionStore } from "@/store/anetOneSessionStore.js";
import { matchesRevealTask } from "@/project-sidebar/task-reveal.js";
import { useProjectTree } from "@/project-sidebar/useProjectTree.js";
import { useProjectSidebarPreferences } from "@/project-sidebar/useProjectSidebarPreferences.js";
import { useTaskGroups } from "@/project-sidebar/useTaskGroups.js";
import { selectSortedProjects } from "@/project-sidebar/view.js";
import { useProjectDisplayOrderSync } from "@/project-sidebar/useProjectDisplayOrderSync.js";

function useDirectoryState(isDesktop: boolean) {
  const result = useProjectTree(isDesktop);
  // 手机有项目目录不代表拥有 Source 管理权限；名称注册表仅在桌面订阅，手机沿用 Host 目录标签。
  const deviceNames = useSourceServerDisplayNames(isDesktop);
  const groups = useTaskGroups(result.factTree);
  const sortedProjects = useMemo(
    () => selectSortedProjects(result.factTree),
    [result.factTree.projects],
  );
  const preferences = useProjectSidebarPreferences(
    sortedProjects,
    result.loading,
    result.availability,
  );
  const [revealRequest, setRevealRequest] = useState<TaskRevealRequest | null>(null);
  const tabs = useTabStoreApi();
  const viewRef = useRef(preferences.view);
  useLayoutEffect(() => {
    viewRef.current = preferences.view;
  }, [preferences.view]);
  const isActiveRevealTarget = useCallback(
    (target: ProjectTaskRef) => {
      const { activeTabId, tabs: openTabs } = tabs.getState();
      const tab = openTabs.find((item) => item.id === activeTabId);
      if (!tab || !isWorkspaceTab(tab)) return false;
      const activeTaskId = useANetOneSessionStore
        .getState()
        .getWorkspaceState(tab.workspacePath, tab.workspaceIdentity).activeTaskId;
      return Boolean(
        activeTaskId &&
        matchesRevealTask(
          {
            taskId: activeTaskId,
            workspacePath: tab.workspacePath,
            workspaceIdentity: tab.workspaceIdentity,
          },
          target,
        ),
      );
    },
    [tabs],
  );
  const finishReveal = useCallback((request: TaskRevealRequest) => {
    setRevealRequest((current) => (current === request ? null : current));
  }, []);
  const revealTask = useCallback(
    (target: ProjectTaskRef, expectedGroupId?: string | null) => {
      // 分屏后台首发或被拒绝的导航不能覆盖当前会话的定位意图。
      if (!isActiveRevealTarget(target)) return;
      const request = { target, view: viewRef.current, expectedGroupId };
      setRevealRequest(request);
      // 仅等待分组归属的定位需要组织失败取消；不干扰其他视图已可用的定位。
      if (request.view === "grouped" && expectedGroupId) return () => finishReveal(request);
    },
    [isActiveRevealTarget, finishReveal],
  );
  useLayoutEffect(() => {
    if (!revealRequest) return;
    // 设置页或手机详情可能卸载侧栏；取消资格仍由常驻目录 owner 判断。
    const check = () => {
      if (!isActiveRevealTarget(revealRequest.target) || viewRef.current !== revealRequest.view)
        finishReveal(revealRequest);
    };
    const unsubscribeTabs = tabs.subscribe(check);
    const unsubscribeSessions = useANetOneSessionStore.subscribe(check);
    check();
    return () => {
      unsubscribeTabs();
      unsubscribeSessions();
    };
  }, [revealRequest, preferences.view, tabs, isActiveRevealTarget, finishReveal]);
  const projects = useMemo(() => {
    const sorted = preferences.sort(sortedProjects);
    return [...sorted.filter((p) => p.pinned), ...sorted.filter((p) => !p.pinned)];
  }, [sortedProjects, preferences.order]);
  // 首次读取完成前 projects 只是空目录，上报会让手机短暂退回 position 顺序。
  useProjectDisplayOrderSync(projects, isDesktop && !result.loading);
  // Context 不受消费方 memo 保护；父级更新 children 时，等价目录不能再次广播。
  return useMemo(
    () => ({
      ...result,
      preferences,
      projects,
      groups,
      deviceNames,
      revealRequest,
      revealTask,
      finishReveal,
    }),
    [result, preferences, projects, groups, deviceNames, revealRequest, revealTask, finishReveal],
  );
}
type DirectoryState = ReturnType<typeof useDirectoryState>;
const Context = createContext<DirectoryState | null>(null);
type DirectoryActions = {
  commitCreatedTask: DirectoryState["commitCreatedTask"];
  refreshTaskGroups: DirectoryState["groups"]["refresh"];
  revealTask: DirectoryState["revealTask"];
};
const ActionsContext = createContext<DirectoryActions | null>(null);
type ProjectSelection = Pick<
  DirectoryState,
  | "projects"
  | "availability"
  | "directory"
  | "deviceNames"
  | "error"
  | "service"
  | "remoteService"
  | "refresh"
> & { allProjects: DirectoryState["tree"]["projects"] };
const ProjectSelectionContext = createContext<ProjectSelection | null>(null);
/** 侧栏和 composer 共享读取与偏好，避免各自订阅后出现两份项目目录。 */
export function ProjectDirectoryProvider({
  children,
  isDesktop = false,
}: {
  children: ReactNode;
  isDesktop?: boolean;
}) {
  const existing = useContext(Context);
  return existing ? children : <DirectoryOwner isDesktop={isDesktop}>{children}</DirectoryOwner>;
}
function DirectoryOwner({ children, isDesktop }: { children: ReactNode; isDesktop: boolean }) {
  const directory = useDirectoryState(isDesktop);
  // 全量目录 Context 会让任务活动穿透 memo；在同一 owner 上按消费职责拆分广播。
  const {
    commitCreatedTask,
    revealTask,
    groups,
    projects,
    availability,
    directory: remoteDirectory,
    deviceNames,
    error,
    service,
    remoteService,
    refresh,
    tree,
  } = directory;
  const actions = useMemo(
    () => ({ commitCreatedTask, refreshTaskGroups: groups.refresh, revealTask }),
    [commitCreatedTask, groups.refresh, revealTask],
  );
  const projectSelection = useMemo(
    () => ({
      projects,
      allProjects: tree.projects,
      availability,
      directory: remoteDirectory,
      deviceNames,
      error,
      service,
      remoteService,
      refresh,
    }),
    [
      projects,
      tree.projects,
      availability,
      remoteDirectory,
      deviceNames,
      error,
      service,
      remoteService,
      refresh,
    ],
  );
  // The Dock, taskbar and tray badge counts Needs you (2.4.3, U8); task-list's NeedsYouProvider
  // sends it. Unread tasks no longer feed the badge.
  return (
    <Context.Provider value={directory}>
      <ActionsContext.Provider value={actions}>
        <ProjectSelectionContext.Provider value={projectSelection}>
          {children}
        </ProjectSelectionContext.Provider>
      </ActionsContext.Provider>
    </Context.Provider>
  );
}
export function useProjectDirectory() {
  const directory = useContext(Context);
  if (!directory) throw new Error("project.directory-provider-required");
  return directory;
}

/** 嵌入式 pane 可无侧栏；完整 Shell 必须使用同一目录 owner。 */
export function useOptionalProjectDirectory() {
  return useContext(Context);
}

/** 只发送目录命令，不订阅任务活动。嵌入 pane 允许没有目录 owner。 */
export function useOptionalProjectDirectoryActions() {
  return useContext(ActionsContext);
}
/** 工作区选择器只读取项目与设备信息，任务状态不属于它的展示输入。 */
export function useProjectSelectionDirectory() {
  const selection = useOptionalProjectSelectionDirectory();
  if (!selection) throw new Error("project.directory-provider-required");
  return selection;
}

/** 标题只读项目/设备信息；全量目录的展开偏好曾让无关 session 标题重渲染。 */
export function useOptionalProjectSelectionDirectory() {
  return useContext(ProjectSelectionContext);
}
