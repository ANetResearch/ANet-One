import { isDesktopMenuCommand, type IPlatformService } from "@anet-one/shared";
import {
  requestANetPageOpen,
  requestANetRequestOpen,
  requestANetTasksOpen,
} from "@/anet-link/index.js";
import { dispatchAppMenuCommand } from "@/hooks/useAppKeyboard.js";
import {
  setPendingSettingsSectionIntent,
  type SettingsSectionId,
} from "@/lib/settingsNavigation.js";
import { ANET_ONE_PRODUCT_DOCS_URL } from "@/lib/productDocs.js";
import { logger } from "@/logger.js";
import {
  localTaskLocationOf,
  localTaskOfRequest,
  notifiedRequestOf,
  requestLocalRequestFocus,
  routeNavigationUrl,
  type LocalTaskLocation,
} from "@/native-surfaces/index.js";
import { useANetOneSessionStore } from "@/store/anetOneSessionStore.js";
import { useTaskQueryCacheStore } from "@/store/taskQueryCacheStore.js";

/**
 * Root 层执行系统界面的跳转（ia-spec 2.12、2.14）：通知点击、导航深链与菜单命令。
 * 路由是 ui:native-surfaces 的纯函数；这里只调用已有的打开入口，从不发送、回答或改设置。
 */

type ActivateTabByPath = (
  workspacePath: string,
  options?: { workspaceIdentity?: string },
) => boolean;

interface LocatedTask {
  readonly workspacePath: string;
  readonly workspaceIdentity?: string;
}

function located(
  location: LocalTaskLocation | { workspacePath: string; workspaceIdentity?: string },
): LocatedTask {
  const workspaceIdentity = location.workspaceIdentity?.trim();
  return {
    workspacePath: location.workspacePath,
    ...(workspaceIdentity ? { workspaceIdentity } : {}),
  };
}

/**
 * Where a local task lives, from what this window knows, most reliable first: a project whose
 * open task it is, the task query cache (the task lists), the optimistic rows of new tasks, the
 * legacy per-project list, and the sessions-index rows the notification hooks have seen.
 */
export function findLocalTask(taskId: string): LocatedTask | null {
  if (!taskId) return null;
  const workspaces = useANetOneSessionStore.getState().workspaces;
  const cached = Object.values(useTaskQueryCacheStore.getState().taskMetaByEntityKey).find(
    (meta) => meta.taskId === taskId && Boolean(meta.workspacePath),
  );
  for (const [workspacePath, workspaceState] of Object.entries(workspaces)) {
    if (workspaceState.activeTaskId !== taskId) continue;
    const meta =
      workspaceState.taskListCache?.find((task) => task.taskId === taskId) ??
      workspaceState.optimisticTaskListByTaskId?.[taskId] ??
      cached;
    return located(meta ?? { workspacePath });
  }
  if (cached) return located(cached);
  for (const [workspacePath, workspaceState] of Object.entries(workspaces)) {
    const meta =
      workspaceState.optimisticTaskListByTaskId?.[taskId] ??
      workspaceState.taskListCache?.find((task) => task.taskId === taskId);
    if (meta) return located({ ...meta, workspacePath: meta.workspacePath || workspacePath });
  }
  const seen = localTaskLocationOf(taskId);
  return seen ? located(seen) : null;
}

/**
 * Opens a local task by id: finds the project that holds it, activates that tab and selects the
 * task. With `requestId` (or `focusNotifiedRequest`, for a notification click: the request the
 * clicked notice named, while it is still open) the task screen is asked to bring the request into
 * view. Returns false when this window does not know the task.
 */
export function openLocalTaskById(
  taskId: string,
  activateTabByPath: ActivateTabByPath,
  options: { requestId?: string; focusNotifiedRequest?: boolean } = {},
): boolean {
  const task = findLocalTask(taskId);
  if (!task) return false;
  // 远端任务必须用 task meta 自带的 workspaceIdentity 激活和选中，否则会落到 path-only 桶。
  activateTabByPath(
    task.workspacePath,
    task.workspaceIdentity ? { workspaceIdentity: task.workspaceIdentity } : undefined,
  );
  useANetOneSessionStore
    .getState()
    .setActiveTaskId(task.workspacePath, taskId, task.workspaceIdentity);
  const requestId =
    options.requestId ?? (options.focusNotifiedRequest ? notifiedRequestOf(taskId) : null);
  if (requestId) requestLocalRequestFocus(taskId, requestId);
  return true;
}

export interface RootNavigationDeps {
  readonly activateTabByPath: ActivateTabByPath;
  readonly startNewTask: () => void;
  readonly openSettingsTab: () => void;
}

/** Runs a navigation link (anet-one://…); unknown links are ignored. Returns whether it was handled. */
export function routeRootNavigationLink(url: string, deps: RootNavigationDeps): boolean {
  const route = routeNavigationUrl(url, { localTaskOfRequest });
  if (!route) {
    logger.warn("[Root] 未识别的导航链接，已忽略");
    return false;
  }
  logger.info("[Root] 导航链接", { open: route.open });
  switch (route.open) {
    case "needs-you":
      // 不带目标的任务目的地由 Shell 切到 needs-you 视图（ia-o1）。
      requestANetTasksOpen();
      return true;
    case "local-task":
      if (
        openLocalTaskById(
          route.taskId,
          deps.activateTabByPath,
          route.requestId ? { requestId: route.requestId } : {},
        )
      ) {
        return true;
      }
      // The window does not list the task (another project not loaded): Needs you shows its request.
      if (route.requestId) {
        requestANetRequestOpen({ id: route.requestId, inbox: "", taskId: null });
      }
      return false;
    case "remote-task":
      requestANetTasksOpen({
        computer: route.computer,
        ...(route.session ? { session: route.session } : {}),
        ...(route.task ? { task: route.task } : {}),
      });
      return true;
    case "inbox-request":
      requestANetRequestOpen({ id: route.requestId, inbox: route.inbox, taskId: null });
      return true;
    case "anet":
      requestANetPageOpen(route.section ?? undefined);
      return true;
    case "settings":
      // 不认识或被高级功能隐藏的页由设置页按 ia-spec 2.9.2 处理（隐藏页打开「高级功能」）。
      setPendingSettingsSectionIntent(route.pageId as SettingsSectionId);
      deps.openSettingsTab();
      return true;
    case "automations":
      dispatchAppMenuCommand("openAutomations");
      return true;
    case "new-task":
      deps.startNewTask();
      return true;
  }
}

export interface RootMenuCommandDeps {
  readonly platform: Pick<IPlatformService, "openExternal">;
  readonly openSettingsTab: () => void;
  readonly openIntroduction: () => void;
  readonly toggleCodingTools: () => void;
}

/**
 * Runs a command of the native menus, the tray or the Dock. Window-level commands (Search, Needs
 * you, ANet, Automations, task and history navigation, panels, Settings) go to the workspace's
 * keyboard table, so they behave exactly like their keys; the rest are handled here.
 */
export function routeNativeMenuCommand(command: string, deps: RootMenuCommandDeps): void {
  if (!isDesktopMenuCommand(command)) return;
  switch (command) {
    case "openGuide":
      deps.platform.openExternal(ANET_ONE_PRODUCT_DOCS_URL);
      return;
    case "openKeyboardShortcuts":
      setPendingSettingsSectionIntent("shortcuts");
      deps.openSettingsTab();
      return;
    case "openOnboarding":
      deps.openIntroduction();
      return;
    case "toggleInterfaceMode":
      deps.toggleCodingTools();
      return;
    default:
      dispatchAppMenuCommand(command);
  }
}
