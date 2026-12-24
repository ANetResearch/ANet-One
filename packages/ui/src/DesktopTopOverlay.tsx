import { SidebarTooltipProvider } from "@/ControlHintTooltip.js";
import type { IPlatformService, UpdateStatePayload } from "@anet-one/shared";
import { cn } from "@/components/lib/utils.js";
import { ArrowLeftIcon, ArrowRightIcon, Inbox, Search, SquarePen } from "lucide-react";
import { formatCommandShortcutLabel } from "@/lib/keyboardShortcuts.js";
import { requestANetTasksOpen } from "@/anet-link/index.js";
import { NeedsYouBadge, useNeedsYou } from "@/task-list/index.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { UpdateStatusButton } from "@/UpdateStatusButton.js";
import { DesktopTopOverlayActionButton } from "@/DesktopTopOverlayActionButton.js";
import { ANetOneStartupLogoBadge } from "@/root/RootStartupLoading.js";
import { MorphIcon } from "@/components/ui/morph-icon.js";
import {
  createWindowsCaptionControlsStyle,
  WINDOWS_CAPTION_CONTROLS_RIGHT_INSET_VAR,
} from "@/windowCaptionControls.js";

interface DesktopTopOverlayProps {
  workspaceAbsPath: string;
  isMacDesktop?: boolean;
  isMacFullscreen?: boolean;
  isWindowsDesktop?: boolean;
  isDesktop?: boolean;
  macWindowControlsLeftPaddingPx?: number;
  windowsWindowControlsRightPaddingPx?: number;
  isSidebarVisible: boolean;
  updateReadyVersion: string | null;
  updateState: UpdateStatePayload | null;
  toggleSidebarShortcutLabel: string;
  newTaskShortcutLabel: string;
  goBackShortcutLabel: string;
  goForwardShortcutLabel: string;
  canTaskNavBack: boolean;
  canTaskNavForward: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
  showNewTaskButton?: boolean;
  appLogoUrl: string;
  platform: IPlatformService;
  onToggleSidebar: () => void;
  onCreateTask: () => void;
  onGoBack: () => void;
  onGoForward: () => void;
  hideTaskNavigationButtons?: boolean;
  newTaskDisabledReason?: string;
  /** Opens Search; the overlay shows the button beside New task when it is given (2.15). */
  onOpenSearch?: () => void;
}

export function DesktopTopOverlay({
  workspaceAbsPath: _workspaceAbsPath,
  isMacDesktop,
  isMacFullscreen,
  isWindowsDesktop,
  isDesktop,
  macWindowControlsLeftPaddingPx,
  windowsWindowControlsRightPaddingPx,
  isSidebarVisible,
  updateReadyVersion,
  updateState,
  toggleSidebarShortcutLabel,
  newTaskShortcutLabel,
  goBackShortcutLabel,
  goForwardShortcutLabel,
  canTaskNavBack,
  canTaskNavForward,
  canGoBack: _canGoBack,
  canGoForward: _canGoForward,
  showNewTaskButton,
  appLogoUrl: _appLogoUrl,
  platform,
  onToggleSidebar,
  onCreateTask,
  onGoBack,
  onGoForward,
  hideTaskNavigationButtons = false,
  newTaskDisabledReason,
  onOpenSearch,
}: DesktopTopOverlayProps) {
  const { intl } = useANetOneIntl();
  const needsYou = useNeedsYou();
  const needsYouTitle = intl.formatMessage({ id: "needsYou.title" });
  const searchTitle = intl.formatMessage({ id: "tasks.search" });
  const isLinuxDesktop = Boolean(isDesktop && !isMacDesktop && !isWindowsDesktop);
  const usesCustomCaptionArea = isWindowsDesktop || isLinuxDesktop;
  const toggleSidebarTitle = intl.formatMessage({
    id: "workspaceSidebar.toggleSidebar",
  });
  const newTaskTitle = intl.formatMessage({ id: "tasks.newTask" });
  const taskBackTitle = intl.formatMessage({ id: "taskNav.back" });
  const taskForwardTitle = intl.formatMessage({ id: "taskNav.forward" });
  const isNewTaskButtonVisible = showNewTaskButton ?? !isSidebarVisible;
  const macTopOverlayPaddingStyle =
    isMacDesktop && !isMacFullscreen && Number.isFinite(macWindowControlsLeftPaddingPx)
      ? { paddingLeft: `${Math.round(macWindowControlsLeftPaddingPx ?? 96)}px` }
      : undefined;
  const windowsTopOverlayPaddingStyle = isWindowsDesktop
    ? {
        ...createWindowsCaptionControlsStyle(windowsWindowControlsRightPaddingPx),
        paddingRight: WINDOWS_CAPTION_CONTROLS_RIGHT_INSET_VAR,
      }
    : undefined;
  const topOverlayWidthStyle = isSidebarVisible
    ? { width: "var(--workspace-sidebar-panel-width)" }
    : undefined;

  return (
    <SidebarTooltipProvider>
      <div
        style={topOverlayWidthStyle}
        className={cn(
          "@container/topoverlayer pointer-events-none absolute h-14 flex left-0 top-0 z-20 w-fit",
          // 工具组计入各平台顶部留白和 1px 边框，与 Header 中心线对齐。
          usesCustomCaptionArea && "mt-px",
          isWindowsDesktop ? "top-1.5" : isLinuxDesktop && "top-1",
        )}
      >
        <div
          style={{
            ...macTopOverlayPaddingStyle,
            ...windowsTopOverlayPaddingStyle,
          }}
          className={cn(
            "flex items-center",
            isMacDesktop && "h-14",
            usesCustomCaptionArea && "h-12",
            // Windows/Linux 工具组计入 4px 外沿留白和 1px 边框，较 8px 左边距右移 5px。
            usesCustomCaptionArea && "pl-3 ml-px",
            isMacDesktop &&
              (isMacFullscreen ? (!isSidebarVisible ? "pl-5 pt-1" : "pl-3 pt-1") : "pt-1"),
          )}
        >
          <div
            className={cn(
              // 顶部浮层按钮虽然单个按钮打了 no-drag，但外层容器本身仍悬在窗口标题区上方。
              // Electron 在这类覆盖层上会优先按父级命中拖拽区域，导致点击被窗口拖动吞掉。
              // 这里把整块交互容器一起标成 no-drag，确保展开/收起和新建 task 都能稳定点击。
              "pointer-events-auto flex items-center gap-1 shrink-0 [app-region:no-drag]",
            )}
          >
            {usesCustomCaptionArea && (
              <DesktopTopOverlayActionButton
                title={toggleSidebarTitle}
                shortcut={toggleSidebarShortcutLabel}
                ariaLabel={toggleSidebarTitle}
                testId="desktop-top-logo-sidebar-toggle"
                buttonClassName="group relative overflow-hidden rounded-lg"
                onClick={onToggleSidebar}
              >
                <span
                  aria-hidden="true"
                  data-desktop-logo-visual
                  className="flex size-5 items-center justify-center transition-opacity duration-quick group-hover:opacity-0 group-focus-visible:opacity-0"
                >
                  <ANetOneStartupLogoBadge size="titlebar" animated={false} />
                </span>
                <MorphIcon
                  icon={isSidebarVisible ? "panelLeftExpanded" : "panelLeftCollapsed"}
                  className="absolute inset-0 m-auto size-4 opacity-0 transition-opacity duration-quick group-hover:opacity-100 group-focus-visible:opacity-100"
                />
              </DesktopTopOverlayActionButton>
            )}

            {isMacDesktop && (
              <DesktopTopOverlayActionButton
                title={toggleSidebarTitle}
                shortcut={toggleSidebarShortcutLabel}
                ariaLabel={toggleSidebarTitle}
                onClick={onToggleSidebar}
              >
                <MorphIcon
                  icon={isSidebarVisible ? "panelLeftExpanded" : "panelLeftCollapsed"}
                  className="size-4"
                />
              </DesktopTopOverlayActionButton>
            )}

            {/* 远程控制移动端左上角空间有限，任务前进/后退在这里会与主操作拥挤重叠。*/}
            {hideTaskNavigationButtons ? null : (
              <>
                <DesktopTopOverlayActionButton
                  title={taskBackTitle}
                  shortcut={goBackShortcutLabel}
                  ariaLabel={taskBackTitle}
                  testId="desktop-top-nav-back"
                  disabled={!canTaskNavBack}
                  onClick={onGoBack}
                >
                  <ArrowLeftIcon className="size-4" />
                </DesktopTopOverlayActionButton>
                <DesktopTopOverlayActionButton
                  title={taskForwardTitle}
                  shortcut={goForwardShortcutLabel}
                  ariaLabel={taskForwardTitle}
                  disabled={!canTaskNavForward}
                  onClick={onGoForward}
                >
                  <ArrowRightIcon className="size-4" />
                </DesktopTopOverlayActionButton>
              </>
            )}

            <div
              aria-hidden={!isNewTaskButtonVisible}
              className={cn(
                // 宽度动画会在侧栏已收敛后继续触发布局，完整视图也受影响；这里只淡入淡出。
                "inline-flex overflow-hidden transition-opacity duration-fast ease-smooth-out",
                isNewTaskButtonVisible ? "w-7 opacity-100" : "pointer-events-none w-0 opacity-0",
              )}
            >
              <DesktopTopOverlayActionButton
                title={newTaskDisabledReason ?? newTaskTitle}
                shortcut={newTaskShortcutLabel}
                ariaLabel={newTaskTitle}
                disabled={Boolean(newTaskDisabledReason)}
                onClick={onCreateTask}
              >
                <SquarePen className="size-4" />
              </DesktopTopOverlayActionButton>
            </div>
            {/* With the sidebar collapsed (narrow windows), Search and Needs you sit beside New task
                (2.15); the Needs you count is the one of the sidebar. */}
            {isNewTaskButtonVisible && onOpenSearch ? (
              <DesktopTopOverlayActionButton
                title={searchTitle}
                shortcut={formatCommandShortcutLabel("k")}
                ariaLabel={searchTitle}
                onClick={onOpenSearch}
              >
                <Search className="size-4" />
              </DesktopTopOverlayActionButton>
            ) : null}
            {isNewTaskButtonVisible ? (
              <button
                type="button"
                data-testid="top-overlay-needs-you"
                className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md px-1.5 text-ui-sm text-foreground hover:bg-surface-hover [app-region:no-drag]"
                title={needsYouTitle}
                onClick={() => requestANetTasksOpen()}
              >
                {/* "Needs you {n}" (2.15): the label is visible, the badge adds the count. */}
                <Inbox className="size-4" aria-hidden="true" />
                <span>{needsYouTitle}</span>
                <NeedsYouBadge count={needsYou.count} />
              </button>
            ) : null}

            {/* <div className="flex items-center [app-region:no-drag]"> */}
            {/* 侧栏收起后，更新按钮之前会跟着“展开态的容器宽度阈值”一起被隐藏。
                  但收起态本身已经改成把操作集中到顶部浮层里，如果这里还继续依赖侧栏宽度判断，
                  用户就会在最需要全局入口的时候反而看不到更新按钮。
                  所以展开态继续走容器查询，收起态则强制显示。 */}
            <UpdateStatusButton
              platform={platform}
              version={updateReadyVersion}
              updateState={updateState}
              isMacDesktop={isMacDesktop}
              isWindowsDesktop={isWindowsDesktop}
            />
            {/* </div> */}
          </div>
        </div>
      </div>
    </SidebarTooltipProvider>
  );
}
