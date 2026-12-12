import { Blocks, CalendarClock, ListChecks, Network } from "lucide-react";
import { memo } from "react";
import { TID_AUTOMATIONS_OPEN } from "@anet-one/shared/test-ids";
import type { ProjectSidebarProps } from "@/project-sidebar/contract.js";
import { Badge } from "@/components/ui/badge.js";
import { Button } from "@/components/ui/button.js";
import { NewTaskButtonGroup } from "@/NewTaskButtonGroup.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { WebRemoteControlDeviceHeader } from "@/web-remote-control/WebRemoteControlDeviceHeader.js";
import { NavPrimarySlot } from "@/extension-slots/index.js";

/**
 * 导航中的「任务」项（specs/anet-inbox-link.md「Tasks destination」）：徽标为等待本人的请求数，
 * 超过 99 显示 99+；0 不显示。
 */
export function ANetTasksNavButton({
  active,
  waiting,
  onOpen,
}: {
  active: boolean;
  waiting: number;
  onOpen: () => void;
}) {
  const { intl } = useANetOneIntl();
  return (
    <Button
      variant="ghost"
      size="lg"
      className={`w-full justify-start gap-2 ${active ? "bg-selected text-foreground" : ""}`}
      aria-pressed={active}
      data-testid="anet-tasks-sidebar-open"
      onClick={() => onOpen()}
    >
      <ListChecks className="size-4" />
      <span className="min-w-0 flex-1 truncate text-left">
        {intl.formatMessage({ id: "anetLink.tasks.nav" })}
      </span>
      {waiting > 0 ? (
        <Badge
          variant="secondary"
          className="tabular-nums"
          aria-label={intl.formatMessage(
            { id: "anetLink.tasksPage.waitingBadge" },
            { count: waiting },
          )}
          data-testid="anet-tasks-sidebar-badge"
        >
          {waiting > 99 ? "99+" : waiting}
        </Badge>
      ) : null}
    </Button>
  );
}

/** 顶部导航只展示 Shell 的选中状态，路由仍由 Shell 唯一持有。 */
// 展开偏好会更新侧栏父组件；导航按原 props 和稳定命令隔离，避免无关菜单跟随渲染。
export const ProjectSidebarNavigation = memo(function ProjectSidebarNavigation({
  props,
  onCreate,
}: {
  props: Pick<
    ProjectSidebarProps,
    | "isWebRemoteControl"
    | "onOpenAutomations"
    | "automationsActive"
    | "onOpenPluginStore"
    | "pluginStoreActive"
    | "onOpenANet"
    | "anetActive"
    | "onOpenANetTasks"
    | "anetTasksActive"
    | "anetTasksWaiting"
    | "webRemoteControlWorkspaceSwitcher"
    | "navPrimarySlot"
    | "workspacePath"
    | "workspaceIdentity"
    | "workspaceRemoteSessionId"
  >;
  onCreate(): void;
}) {
  const { intl } = useANetOneIntl();
  const deviceNavigation = props.webRemoteControlWorkspaceSwitcher?.deviceNavigation;
  return (
    <div
      data-testid="sidebar-primary-navigation"
      className={`flex flex-col gap-1 px-2 py-3 ${props.isWebRemoteControl && !deviceNavigation ? "max-md:pt-11" : ""}`}
    >
      {/* Relay V2 远控：当前电脑是项目与任务的上一级，放在导航首行；手机端占用原顶部留白。 */}
      {deviceNavigation ? <WebRemoteControlDeviceHeader navigation={deviceNavigation} /> : null}
      <NewTaskButtonGroup onCreateTask={onCreate} />
      {/* 远控主视图会把自动化和插件市场重置为聊天；入口必须一同隐藏，避免点击无效。 */}
      {!props.isWebRemoteControl && props.onOpenAutomations ? (
        <Button
          variant="ghost"
          size="lg"
          className={`w-full justify-start gap-2 ${props.automationsActive ? "bg-selected text-foreground" : ""}`}
          aria-pressed={props.automationsActive ?? false}
          data-testid={TID_AUTOMATIONS_OPEN}
          // 点击事件不能进入业务导航的可选 automationId 参数。
          onClick={() => props.onOpenAutomations?.()}
        >
          <CalendarClock className="size-4" />
          {intl.formatMessage({ id: "workspace.openScheduledSettings" })}
        </Button>
      ) : null}
      {!props.isWebRemoteControl ? (
        <Button
          variant="ghost"
          size="lg"
          className={`w-full justify-start gap-2 ${props.pluginStoreActive ? "bg-selected text-foreground" : ""}`}
          aria-pressed={props.pluginStoreActive ?? false}
          data-testid="plugin-store-sidebar-open"
          onClick={() => props.onOpenPluginStore?.()}
        >
          <Blocks className="size-4" />
          {intl.formatMessage({ id: "workspace.openPluginsSettings" })}
        </Button>
      ) : null}
      {/* 任务（specs/anet-inbox-link.md「Tasks destination」）与 ANet 页同级，一次点击即到；
          徽标为等待本人的请求数。与 ANet 页一样，没有 ANet Inbox 服务的连接隐藏入口。 */}
      {props.onOpenANetTasks ? (
        <ANetTasksNavButton
          active={props.anetTasksActive ?? false}
          waiting={props.anetTasksWaiting ?? 0}
          onOpen={props.onOpenANetTasks}
        />
      ) : null}
      {/* ANet 页只读写电脑的 ANet Inbox；没有该服务的连接隐藏入口。手机远控显示入口，
          高风险请求在手机上只能拒绝（specs/anet-inbox-link.md「Mobile remote control」）。 */}
      {props.onOpenANet ? (
        <Button
          variant="ghost"
          size="lg"
          className={`w-full justify-start gap-2 ${props.anetActive ? "bg-selected text-foreground" : ""}`}
          aria-pressed={props.anetActive ?? false}
          data-testid="anet-sidebar-open"
          onClick={() => props.onOpenANet?.()}
        >
          <Network className="size-4" />
          {intl.formatMessage({ id: "anetLink.nav" })}
        </Button>
      ) : null}
      {/* 扩展导航条目（nav.primary）：手机远控与「插件市场」一同隐藏；逻辑都在 extension-slots。 */}
      {!props.isWebRemoteControl && props.navPrimarySlot ? (
        <NavPrimarySlot
          workspacePath={props.workspacePath}
          {...(props.workspaceIdentity ? { workspaceIdentity: props.workspaceIdentity } : {})}
          {...(props.workspaceRemoteSessionId
            ? { workspaceRemoteSessionId: props.workspaceRemoteSessionId }
            : {})}
          {...props.navPrimarySlot}
        />
      ) : null}
    </div>
  );
});
