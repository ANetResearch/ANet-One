import { useCallback, useState } from "react";
import type {
  ANetLocalGrant,
  ANetLocalScope,
  ANetLocalSectionProps,
  ANetLocalServiceChange,
  ANetLocalServiceEntry,
} from "@/anet-services/contract.js";
import { TitleWithHint } from "@/components/InfoHint.js";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.js";
import { Spinner } from "@/components/ui/spinner.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { StatusDot } from "@/settings/StatusDot.js";
import { useANetLocal, type ANetLocalController } from "@/anet-services/app/useANetLocal.js";
import { useNowSeconds } from "@/anet-services/app/useNowSeconds.js";
import {
  grantNameOf,
  scopeNeedsConfirmation,
  serviceTextIds,
  type ANetLocalConfirmation,
} from "@/anet-services/domain/services.js";
import { ANetLocalConfirmDialog } from "@/anet-services/ui/ANetLocalConfirmDialog.js";
import { ANetLocalInferenceCard } from "@/anet-services/ui/ANetLocalInferenceCard.js";
import { ANetLocalNodeCard } from "@/anet-services/ui/ANetLocalNodeCard.js";
import {
  ANetLocalOfflineNotice,
  ANetLocalOlderNotice,
  ANetLocalReadOnlyNotice,
} from "@/anet-services/ui/ANetLocalNotices.js";
import {
  ANetLocalServiceItem,
  type ANetServiceItemActions,
} from "@/anet-services/ui/ANetLocalServiceItem.js";
import { useOutcomeFeedback } from "@/anet-services/ui/feedback.js";

/** 授权的到期显示每分钟更新。 */
const NOW_TICK_MS = 60_000;

interface PendingConfirmation {
  readonly confirmation: ANetLocalConfirmation;
  readonly change: ANetLocalServiceChange;
}

function ServiceList({
  controller,
  expanded,
  onToggle,
  nowSeconds,
}: {
  controller: ANetLocalController;
  expanded: ReadonlySet<string>;
  onToggle: (key: string) => void;
  nowSeconds: number;
}) {
  const { intl } = useANetOneIntl();
  const feedback = useOutcomeFeedback();
  const [pending, setPending] = useState<PendingConfirmation | null>(null);
  const { state } = controller;
  const titleOf = (service: ANetLocalServiceEntry) => {
    const ids = serviceTextIds(service.key);
    return ids ? intl.formatMessage({ id: ids.title }) : service.title;
  };
  const change = async (next: ANetLocalServiceChange) =>
    feedback(await controller.changeService(next));
  const actions: ANetServiceItemActions = {
    change,
    setScope: (service: ANetLocalServiceEntry, scope: ANetLocalScope) => {
      const next: ANetLocalServiceChange = { kind: "settings", key: service.key, scope };
      if (scopeNeedsConfirmation(service.scope, scope)) {
        setPending({
          confirmation: { kind: "scope-public", service: titleOf(service) },
          change: next,
        });
        return;
      }
      void change(next);
    },
    revoke: (service: ANetLocalServiceEntry, grant: ANetLocalGrant) =>
      setPending({
        confirmation: { kind: "revoke", service: titleOf(service), grant: grantNameOf(grant) },
        change: { kind: "grant-revoke", key: service.key, aid: grant.aid },
      }),
  };
  return (
    <Card data-testid="anet-local-services">
      <CardHeader>
        <CardTitle>
          <TitleWithHint hint={intl.formatMessage({ id: "anetServices.list.description" })}>
            {intl.formatMessage({ id: "anetServices.list.title" })}
          </TitleWithHint>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {state.services === null ? (
          <div className="flex items-center gap-2 text-ui-sm text-foreground-subtle">
            <Spinner className="size-3.5" />
            {intl.formatMessage({ id: "anetServices.loading" })}
          </div>
        ) : state.services.length === 0 ? (
          <p className="text-ui-sm text-foreground-subtle">
            {intl.formatMessage({ id: "anetServices.list.empty" })}
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {state.services.map((service) => (
              <ANetLocalServiceItem
                key={service.key}
                service={service}
                core={state.core}
                usage={state.usage[service.key]}
                expanded={expanded.has(service.key)}
                nowSeconds={nowSeconds}
                controller={controller}
                actions={actions}
                onToggle={() => onToggle(service.key)}
              />
            ))}
          </ul>
        )}
      </CardContent>
      <ANetLocalConfirmDialog
        confirmation={pending?.confirmation ?? null}
        onCancel={() => setPending(null)}
        onConfirm={() => {
          if (!pending) return;
          setPending(null);
          void change(pending.change);
        }}
      />
    </Card>
  );
}

/**
 * 「服务」分区（specs/anet-local-core-link.md「Services section」）：本机推理、在 ANet 上提供、
 * 服务列表。本机核心不可用时只显示说明与「再次检查」。readOnly（手机远控）时只显示核心的值。
 */
export function ANetServicesSection({ service, active, readOnly = false }: ANetLocalSectionProps) {
  const { intl } = useANetOneIntl();
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set());
  const expandedKeys = [...expanded].sort();
  const controller = useANetLocal(service, {
    section: "services",
    active,
    expanded: expandedKeys,
    readOnly,
  });
  const { state } = controller;
  const nowSeconds = useNowSeconds(NOW_TICK_MS, active && state.connection === "connected");
  const toggle = useCallback((key: string) => {
    setExpanded((current) => {
      const next = new Set(current);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  }, []);

  return (
    <div
      className="flex flex-col gap-6"
      data-testid="anet-services-section"
      data-connection={state.connection}
    >
      {state.connection === "checking" ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <StatusDot tone="muted" spinning />
              {intl.formatMessage({ id: "anetServices.checking" })}
            </CardTitle>
          </CardHeader>
        </Card>
      ) : state.offline ? (
        <ANetLocalOfflineNotice
          offline={state.offline}
          onRecheck={controller.recheck}
          showComponents={!readOnly}
        />
      ) : (
        <>
          {readOnly ? <ANetLocalReadOnlyNotice /> : null}
          {state.core ? <ANetLocalOlderNotice core={state.core} /> : null}
          <ANetLocalInferenceCard
            inference={state.inference}
            services={state.services}
            controller={controller}
          />
          <ANetLocalNodeCard
            node={state.node}
            setupSupported={state.core?.features.nodeSetup === true}
            controller={controller}
          />
          <ServiceList
            controller={controller}
            expanded={expanded}
            onToggle={toggle}
            nowSeconds={nowSeconds}
          />
        </>
      )}
    </div>
  );
}
