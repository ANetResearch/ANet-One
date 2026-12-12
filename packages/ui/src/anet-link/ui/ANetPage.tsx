import { ListChecks } from "lucide-react";
import { useMemo } from "react";
import { TitleWithHint } from "@/components/InfoHint.js";
import { Badge } from "@/components/ui/badge.js";
import { Button } from "@/components/ui/button.js";
import { Card, CardHeader, CardTitle } from "@/components/ui/card.js";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { useProtectionEnabled } from "@/hooks/useProtectionEnabled.js";
import { StatusDot } from "@/settings/StatusDot.js";
import type { ANetPageProps } from "@/anet-link/contract.js";
import { ANET_OVERVIEW_SECTION, currentANetPageSection } from "@/anet-link/domain/sections.js";
import { canSurfaceAllowHighRisk } from "@/anet-link/domain/asks.js";
import { requestANetTasksOpen, useANetPageSection } from "@/anet-link/app/anetPageNavigation.js";
import { useANetInbox } from "@/anet-link/app/useANetInbox.js";
import { useDocumentVisible } from "@/anet-link/app/useDocumentVisible.js";
import { useNowSeconds } from "@/anet-link/app/useNowSeconds.js";
import { ANetApprovalsSection } from "@/anet-link/ui/ANetApprovalsSection.js";
import { ANetCollaboratorsSection } from "@/anet-link/ui/ANetCollaboratorsSection.js";
import { ANetComputersSection } from "@/anet-link/ui/ANetComputersSection.js";
import { ANetConnectionSection } from "@/anet-link/ui/ANetConnectionSection.js";
import { ANetConversationsSection } from "@/anet-link/ui/ANetConversationsSection.js";
import { ANetDevicesSection } from "@/anet-link/ui/ANetDevicesSection.js";
import { ANetOfflineNotice } from "@/anet-link/ui/ANetOfflineNotice.js";
import { ANetRoutingSection } from "@/anet-link/ui/ANetRoutingSection.js";
import { waitingRequestCount } from "@/anet-link/domain/taskList.js";

/** The Routing, Computers and Collaborators tabs follow the overview; other sections come after. */
const ANET_ROUTING_SECTION = "routing";
const ANET_COMPUTERS_SECTION = "computers";
const ANET_COLLABORATORS_SECTION = "collaborators";

/** 有待决请求时每秒更新到期时间，否则每 15 秒更新「最近联系」。 */
const NOW_TICK_WITH_ASKS_MS = 1_000;
const NOW_TICK_MS = 15_000;

/**
 * 任务已是导航中独立的目的地（「Tasks destination」）：概览只留一张卡片，说明有几个请求等待本人，
 * 并打开任务。
 */
function TasksLinkCard({ waiting }: { waiting: number }) {
  const { intl } = useANetOneIntl();
  return (
    <Card data-testid="anet-tasks-link">
      <CardHeader className="flex flex-row flex-wrap items-center gap-3">
        <CardTitle className="flex min-w-0 flex-1 items-center gap-2">
          <TitleWithHint hint={intl.formatMessage({ id: "anetLink.tasksPage.linkDescription" })}>
            {intl.formatMessage({ id: "anetLink.tasks.title" })}
          </TitleWithHint>
          {waiting > 0 ? (
            <Badge variant="secondary" className="tabular-nums">
              {waiting}
            </Badge>
          ) : null}
        </CardTitle>
        <Button
          type="button"
          variant="outline"
          onClick={() => requestANetTasksOpen()}
          data-testid="anet-tasks-link-open"
        >
          <ListChecks className="size-4" aria-hidden="true" />
          {intl.formatMessage({ id: "anetLink.tasksPage.open" })}
        </Button>
      </CardHeader>
    </Card>
  );
}

/**
 * 主导航「ANet」页（specs/anet-inbox-link.md）：概览为连接状态、本人设备、待决请求、任务入口、会话；
 * 「路由」分区为本人的路由开关；「电脑」分区为本机加入的其他电脑与「添加电脑」；「协作者」分区为协作授权；sections 给出其后的分区（specs/anet-local-core-link.md）。Inbox 不可用时概览只显示说明与可用的操作。
 * 只有可见的分区读取数据：切到其他分区时概览停止轮询。所选分区由本窗口的分区导航保存，离开本页再回来
 * 时保持；深链与提示可打开指定分区。手机远控同样显示本页，窄屏下各区块纵向排列。
 */
export function ANetPage({ service, active, remoteControl = false, sections = [] }: ANetPageProps) {
  const { intl } = useANetOneIntl();
  const documentVisible = useDocumentVisible();
  const [chosen, choose] = useANetPageSection();
  const current = currentANetPageSection(chosen, [
    ANET_ROUTING_SECTION,
    ANET_COMPUTERS_SECTION,
    ANET_COLLABORATORS_SECTION,
    ...sections.map((section) => section.id),
  ]);
  const overviewActive = active && current === ANET_OVERVIEW_SECTION;
  const controller = useANetInbox(service, overviewActive);
  const { state } = controller;
  const hasOpenAsks = (state.panel?.asks.length ?? 0) > 0;
  const nowSeconds = useNowSeconds(
    hasOpenAsks ? NOW_TICK_WITH_ASKS_MS : NOW_TICK_MS,
    overviewActive && state.connection === "connected",
  );

  // Security and control「Phone approval of high-risk requests」关闭时，手机也可确认允许高风险请求；
  // Host 按同一开关决定是否转交（scopeANetInboxServiceForRemoteControl）。
  const remoteHighRiskRestricted = useProtectionEnabled("remoteHighRiskApproval");
  const canAllowHighRisk = canSurfaceAllowHighRisk({
    remoteControl,
    remoteHighRiskApprovalRestricted: remoteHighRiskRestricted,
  });
  const upstreams = state.panel?.upstreams;
  const peerInboxes = useMemo(
    () =>
      new Set(
        (upstreams ?? []).filter((upstream) => upstream.peer).map((upstream) => upstream.aid),
      ),
    [upstreams],
  );
  const overview =
    state.connection === "checking" ? (
      <Card data-testid="anet-checking">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <StatusDot tone="muted" spinning />
            {intl.formatMessage({ id: "anetLink.connection.checking" })}
          </CardTitle>
        </CardHeader>
      </Card>
    ) : state.offline ? (
      <ANetOfflineNotice offline={state.offline} onRecheck={controller.recheck} />
    ) : (
      <>
        <ANetConnectionSection identity={state.identity} />
        <ANetDevicesSection devices={state.devices} nowSeconds={nowSeconds} />
        <ANetApprovalsSection
          asks={state.panel?.asks ?? null}
          nowSeconds={nowSeconds}
          controller={controller}
          canAllowHighRisk={canAllowHighRisk}
          remoteControl={remoteControl}
          peerInboxes={peerInboxes}
        />
        <TasksLinkCard waiting={waitingRequestCount(state.panel?.asks ?? [], nowSeconds)} />
        <ANetConversationsSection
          panel={state.panel}
          devices={state.devices}
          selfAid={state.identity?.aid ?? null}
          nowSeconds={nowSeconds}
          send={controller.send}
        />
      </>
    );

  return (
    <div className="flex flex-col gap-6" data-testid="anet-page" data-connection={state.connection}>
      <h2 className="text-ui-settings-title font-semibold tracking-tight text-foreground lg:text-ui-settings-title-lg">
        <TitleWithHint hint={intl.formatMessage({ id: "anetLink.description" })}>
          {intl.formatMessage({ id: "anetLink.title" })}
        </TitleWithHint>
      </h2>
      <Tabs value={current} onValueChange={choose} className="gap-6">
        <TabsList className="max-w-full overflow-x-auto" data-testid="anet-sections">
          <TabsTrigger value={ANET_OVERVIEW_SECTION} data-testid="anet-section-overview">
            {intl.formatMessage({ id: "anetLink.section.overview" })}
          </TabsTrigger>
          <TabsTrigger value={ANET_ROUTING_SECTION} data-testid="anet-section-routing">
            {intl.formatMessage({ id: "anetLink.section.routing" })}
          </TabsTrigger>
          <TabsTrigger value={ANET_COMPUTERS_SECTION} data-testid="anet-section-computers">
            {intl.formatMessage({ id: "anetLink.section.computers" })}
          </TabsTrigger>
          <TabsTrigger value={ANET_COLLABORATORS_SECTION} data-testid="anet-section-collaborators">
            {intl.formatMessage({ id: "anetLink.section.collaborators" })}
          </TabsTrigger>
          {sections.map((section) => (
            <TabsTrigger
              key={section.id}
              value={section.id}
              data-testid={`anet-section-${section.id}`}
            >
              {section.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value={ANET_OVERVIEW_SECTION} className="flex flex-col gap-6">
          {overview}
        </TabsContent>
        <TabsContent value={ANET_ROUTING_SECTION}>
          <ANetRoutingSection
            service={service}
            active={active && documentVisible && current === ANET_ROUTING_SECTION}
            remoteControl={remoteControl}
          />
        </TabsContent>
        <TabsContent value={ANET_COMPUTERS_SECTION}>
          <ANetComputersSection
            service={service}
            active={active && documentVisible && current === ANET_COMPUTERS_SECTION}
            remoteControl={remoteControl}
          />
        </TabsContent>
        <TabsContent value={ANET_COLLABORATORS_SECTION}>
          <ANetCollaboratorsSection
            service={service}
            active={active && documentVisible && current === ANET_COLLABORATORS_SECTION}
            remoteControl={remoteControl}
          />
        </TabsContent>
        {sections.map((section) => (
          <TabsContent key={section.id} value={section.id}>
            {section.render(active && documentVisible && current === section.id)}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
