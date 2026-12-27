import { CalendarClock, LayoutGrid, Network, Search } from "lucide-react";
import { memo } from "react";
import { TID_AUTOMATIONS_OPEN } from "@anet-one/shared/test-ids";
import type { ProjectSidebarProps } from "@/project-sidebar/contract.js";
import { Button } from "@/components/ui/button.js";
import { cn } from "@/components/lib/utils.js";
import { ControlHintTooltip } from "@/ControlHintTooltip.js";
import { NewTaskButtonGroup } from "@/NewTaskButtonGroup.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { formatCommandShortcutLabel } from "@/lib/keyboardShortcuts.js";
import { WebRemoteControlDeviceHeader } from "@/web-remote-control/WebRemoteControlDeviceHeader.js";
import { NavPrimarySlot } from "@/extension-slots/index.js";
import {
  SIDEBAR_MUTED_CLASS,
  SidebarNeedsYou,
  useANetTaskSources,
  useNeedsYou,
  type ANetInboxReach,
} from "@/task-list/index.js";

/**
 * The muted text after the ANet entry (2.2, item 5): "Not set up" without an Inbox on this
 * computer, "Unavailable" where ANet is not offered (Windows), "Not responding" when the Inbox does
 * not answer; nothing while it works.
 */
export function anetEntryStatusOf(input: {
  readonly reach: ANetInboxReach;
  readonly windows: boolean;
}): "tasks.anet.notSetUp" | "tasks.anet.unavailable" | "tasks.anet.notResponding" | null {
  switch (input.reach) {
    case "absent":
      return input.windows ? "tasks.anet.unavailable" : "tasks.anet.notSetUp";
    case "not-installed":
      return "tasks.anet.notSetUp";
    case "unsupported":
      return "tasks.anet.unavailable";
    case "unavailable":
      return "tasks.anet.notResponding";
    case "checking":
    case "connected":
      return null;
  }
}

/**
 * The top of the sidebar (2.2, items 2 and 3): New task and Search on one row, then Needs you with
 * its rows. The Shell keeps the routes; this only shows which view is selected.
 */
// 展开偏好会更新侧栏父组件；导航按原 props 和稳定命令隔离，避免无关菜单跟随渲染。
export const ProjectSidebarNavigation = memo(function ProjectSidebarNavigation({
  props,
  onCreate,
}: {
  props: Pick<
    ProjectSidebarProps,
    | "isWebRemoteControl"
    | "onOpenCommandCenter"
    | "onOpenNeedsYou"
    | "needsYouActive"
    | "onOpenNeedsYouRow"
    | "webRemoteControlWorkspaceSwitcher"
  >;
  onCreate(): void;
}) {
  const { intl } = useANetOneIntl();
  const needsYou = useNeedsYou();
  const deviceNavigation = props.webRemoteControlWorkspaceSwitcher?.deviceNavigation;
  const shortcut = formatCommandShortcutLabel("k");
  return (
    <div
      data-testid="sidebar-primary-navigation"
      className={`flex flex-col gap-1 px-2 py-3 ${props.isWebRemoteControl && !deviceNavigation ? "max-md:pt-11" : ""}`}
    >
      {/* Relay V2 远控：当前电脑是项目与任务的上一级，放在导航首行；手机端占用原顶部留白。 */}
      {deviceNavigation ? <WebRemoteControlDeviceHeader navigation={deviceNavigation} /> : null}
      <div className="flex min-w-0 items-center gap-1">
        <div className="min-w-0 flex-1">
          <NewTaskButtonGroup onCreateTask={onCreate} />
        </div>
        <ControlHintTooltip title={intl.formatMessage({ id: "tasks.search" })} shortcut={shortcut}>
          <Button
            variant="ghost"
            size="icon-lg"
            className="shrink-0 text-foreground-subtle hover:text-foreground"
            data-testid="sidebar-search-open"
            aria-label={intl.formatMessage({ id: "tasks.searchAria" }, { shortcut })}
            onClick={props.onOpenCommandCenter}
          >
            <Search className="size-4" />
          </Button>
        </ControlHintTooltip>
      </div>
      {props.onOpenNeedsYou ? (
        <SidebarNeedsYou
          count={needsYou.count}
          rows={needsYou.rows}
          active={props.needsYouActive ?? false}
          onOpenView={props.onOpenNeedsYou}
          onOpenRow={(row) => props.onOpenNeedsYouRow?.(row)}
        />
      ) : null}
    </div>
  );
});

/**
 * The destinations below the task list (2.2, items 5 and 6): Automations, ANet (always present,
 * with its state when it does not work here) and the extension slot.
 */
export const ProjectSidebarDestinations = memo(function ProjectSidebarDestinations({
  props,
}: {
  props: Pick<
    ProjectSidebarProps,
    | "isWebRemoteControl"
    | "isWindowsDesktop"
    | "onOpenAutomations"
    | "automationsActive"
    | "onOpenANet"
    | "anetActive"
    | "onOpenServices"
    | "servicesActive"
    | "navPrimarySlot"
    | "workspacePath"
    | "workspaceIdentity"
    | "workspaceRemoteSessionId"
  >;
}) {
  const { intl } = useANetOneIntl();
  const sources = useANetTaskSources();
  const status = anetEntryStatusOf({
    reach: sources?.reach ?? "absent",
    windows: props.isWindowsDesktop === true,
  });
  return (
    <div
      data-testid="sidebar-destinations"
      className="flex shrink-0 flex-col gap-1 border-t border-border/50 px-2 pt-2"
    >
      {/* 远控主视图会把自动化重置为聊天；入口必须一同隐藏，避免点击无效。 */}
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
          {intl.formatMessage({ id: "tasks.automations" })}
        </Button>
      ) : null}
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
          <span className="min-w-0 flex-1 truncate text-left">
            {intl.formatMessage({ id: "tasks.anet" })}
          </span>
          {status ? (
            <span
              className={cn("shrink-0 text-ui-sm", SIDEBAR_MUTED_CLASS)}
              data-testid="anet-sidebar-status"
            >
              {intl.formatMessage({ id: status })}
            </span>
          ) : null}
        </Button>
      ) : null}
      {/* 全部专业服务共用这一个入口，新增服务进目录页，不再增加侧栏条目（service-hub）。 */}
      {!props.isWebRemoteControl && props.onOpenServices ? (
        <Button
          variant="ghost"
          size="lg"
          className={`w-full justify-start gap-2 ${props.servicesActive ? "bg-selected text-foreground" : ""}`}
          aria-pressed={props.servicesActive ?? false}
          data-testid="services-sidebar-open"
          onClick={() => props.onOpenServices?.()}
        >
          <LayoutGrid className="size-4" />
          {intl.formatMessage({ id: "serviceHub.title" })}
        </Button>
      ) : null}
      {/* 扩展导航条目（nav.primary）：手机远控隐藏；逻辑都在 extension-slots。 */}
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
