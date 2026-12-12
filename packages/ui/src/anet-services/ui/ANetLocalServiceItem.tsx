import { ChevronDown, Lock } from "lucide-react";
import type { ReactNode } from "react";
import type {
  ANetLocalCore,
  ANetLocalGrant,
  ANetLocalScope,
  ANetLocalServiceChange,
  ANetLocalServiceEntry,
  ANetLocalServiceUsage,
} from "@/anet-services/contract.js";
import { InfoHint, TitleWithHint } from "@/components/InfoHint.js";
import { Button } from "@/components/ui/button.js";
import { Label } from "@/components/ui/label.js";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { Switch } from "@/components/ui/switch.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import type { ANetLocalController } from "@/anet-services/app/useANetLocal.js";
import {
  engineTextId,
  scopeOptionsOf,
  serviceTextIds,
  tryCapabilityOf,
} from "@/anet-services/domain/services.js";
import { ANetLocalGrants } from "@/anet-services/ui/ANetLocalGrants.js";
import { ANetLocalLimitsEditor } from "@/anet-services/ui/ANetLocalLimits.js";
import { ANetLocalStatus } from "@/anet-services/ui/ANetLocalStatus.js";
import { ANetLocalTryOut } from "@/anet-services/ui/ANetLocalTryOut.js";
import { ANetLocalUsage } from "@/anet-services/ui/ANetLocalUsage.js";

/** 服务名称与说明：有译文时用译文，否则用核心的原文。 */
export function useServiceText(service: ANetLocalServiceEntry): { title: string; summary: string } {
  const { intl } = useANetOneIntl();
  const ids = serviceTextIds(service.key);
  return ids
    ? {
        title: intl.formatMessage({ id: ids.title }),
        summary: intl.formatMessage({ id: ids.summary }),
      }
    : { title: service.title, summary: service.summary };
}

function useEngineName(): (id: string, fallback: string) => string {
  const { intl } = useANetOneIntl();
  return (id, fallback) => {
    const textId = engineTextId(id);
    return textId ? intl.formatMessage({ id: textId }) : fallback;
  };
}

/** 展开后的一部分：小标题，说明（如有）放在小标题旁的 (i) 中。 */
function Part({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h4 className="text-ui-sm font-semibold text-foreground">
        <TitleWithHint hint={hint}>{title}</TitleWithHint>
      </h4>
      {children}
    </section>
  );
}

export interface ANetServiceItemActions {
  /** 发送修改；返回是否已应用。 */
  change(change: ANetLocalServiceChange): Promise<boolean>;
  /** 改范围：扩大到所有人时先确认。 */
  setScope(service: ANetLocalServiceEntry, scope: ANetLocalScope): void;
  /** 撤销授权：先确认。 */
  revoke(service: ANetLocalServiceEntry, grant: ANetLocalGrant): void;
}

/**
 * 服务列表的一项：名称（服务说明在名称旁的 (i) 中）、开关与状态；展开后为引擎、共享范围、指定对象、限频、
 * 最近 24 小时用量与本机试用。核心没有某项 1.0 功能时，该部分换成一句说明。只读（手机远控）时控件停用，
 * 添加、撤销、保存与试用不显示。
 */
export function ANetLocalServiceItem({
  service,
  core,
  usage,
  expanded,
  nowSeconds,
  controller,
  actions,
  onToggle,
}: {
  service: ANetLocalServiceEntry;
  core: ANetLocalCore | null;
  usage: ANetLocalServiceUsage | null | undefined;
  expanded: boolean;
  nowSeconds: number;
  controller: Pick<ANetLocalController, "tryService" | "pending" | "readOnly">;
  actions: ANetServiceItemActions;
  onToggle: () => void;
}) {
  const { intl } = useANetOneIntl();
  const text = useServiceText(service);
  const engineName = useEngineName();
  const { readOnly } = controller;
  const busy = controller.pending.has(`service:${service.key}`) || readOnly;
  const features = core?.features;
  const tryCapability = tryCapabilityOf(service);
  const currentEngine = service.engines.find((engine) => engine.id === service.engine);
  const testId = `anet-local-service-${service.key}`;
  const detailsId = `${testId}-details`;
  return (
    <li className="flex flex-col gap-3 py-3" data-testid={testId} data-scope={service.scope}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="text-ui-base font-semibold text-foreground">
            <TitleWithHint hint={text.summary || undefined}>{text.title}</TitleWithHint>
          </span>
          <span className="text-ui-sm text-foreground-subtle">
            <ANetLocalStatus
              shape={!service.enabled ? "hollow" : service.ready ? "solid" : "secondary"}
            >
              {[
                intl.formatMessage({
                  id: !service.enabled
                    ? "anetServices.service.off"
                    : service.ready
                      ? "anetServices.service.ready"
                      : "anetServices.service.notReady",
                }),
                engineName(service.engine, currentEngine?.title ?? service.engine),
                intl.formatMessage({ id: `anetServices.scope.${service.scope}` }),
              ].join(" · ")}
            </ANetLocalStatus>
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Switch
            checked={service.enabled}
            disabled={busy}
            aria-label={intl.formatMessage(
              { id: "anetServices.service.enable" },
              { service: text.title },
            )}
            data-testid={`${testId}-enabled`}
            onCheckedChange={(enabled) =>
              void actions.change({ kind: "settings", key: service.key, enabled })
            }
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-md"
            aria-expanded={expanded}
            aria-controls={detailsId}
            aria-label={intl.formatMessage(
              { id: expanded ? "anetServices.service.collapse" : "anetServices.service.expand" },
              { service: text.title },
            )}
            data-testid={`${testId}-toggle`}
            onClick={onToggle}
          >
            <ChevronDown
              className={`size-4 transition-transform motion-reduce:transition-none ${expanded ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
          </Button>
        </div>
      </div>
      {expanded ? (
        <div
          id={detailsId}
          className="flex flex-col gap-4 rounded-lg border border-border p-3 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-top-2 motion-safe:duration-quick motion-safe:ease-smooth-out"
        >
          {!service.ready && service.note ? (
            <p className="text-ui-sm break-words text-foreground-subtle">
              {intl.formatMessage({ id: "anetServices.service.note" }, { note: service.note })}
            </p>
          ) : null}
          <Part title={intl.formatMessage({ id: "anetServices.service.engine" })}>
            <Select
              value={service.engine}
              disabled={busy || service.engines.length < 2}
              onValueChange={(engine) =>
                void actions.change({ kind: "settings", key: service.key, engine })
              }
            >
              <SelectTrigger
                className="w-full sm:w-80"
                aria-label={intl.formatMessage({ id: "anetServices.service.engine" })}
                data-testid={`${testId}-engine`}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {service.engines.map((engine) => (
                  <SelectItem key={engine.id} value={engine.id}>
                    {engine.ready
                      ? engineName(engine.id, engine.title)
                      : intl.formatMessage(
                          { id: "anetServices.service.engineNotReady" },
                          { engine: engineName(engine.id, engine.title) },
                        )}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Part>
          <Part title={intl.formatMessage({ id: "anetServices.service.scope" })}>
            <RadioGroup
              value={service.scope}
              disabled={busy}
              onValueChange={(scope) => actions.setScope(service, scope as ANetLocalScope)}
            >
              {scopeOptionsOf(service).map((option) => {
                const id = `${testId}-scope-${option.scope}`;
                return (
                  <div key={option.scope} className="flex items-center gap-2">
                    <RadioGroupItem
                      id={id}
                      value={option.scope}
                      disabled={option.disabled}
                      data-testid={id}
                    />
                    {/* (i) 在 Label 之外：点它只显示说明，不选中该项。 */}
                    <span className="inline-flex min-w-0 items-center gap-1.5">
                      <Label htmlFor={id} className="text-ui-base text-foreground">
                        {intl.formatMessage({ id: option.labelId })}
                      </Label>
                      <InfoHint>{intl.formatMessage({ id: option.descriptionId })}</InfoHint>
                    </span>
                  </div>
                );
              })}
            </RadioGroup>
            {!service.publicAllowed ? (
              <p
                className="flex items-start gap-1.5 text-ui-sm text-foreground-subtle"
                data-testid={`${testId}-personal`}
              >
                <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                {intl.formatMessage({ id: "anetServices.scope.personalData" })}
              </p>
            ) : null}
          </Part>
          <Part title={intl.formatMessage({ id: "anetServices.grants.title" })}>
            {features?.grants && service.grants ? (
              <ANetLocalGrants
                serviceKey={service.key}
                grants={service.grants}
                peerLimits={features.limits ? (service.limits?.peer ?? null) : null}
                scopeIsPeople={service.scope === "people"}
                nowSeconds={nowSeconds}
                busy={busy}
                readOnly={readOnly}
                onChange={actions.change}
                onRevoke={(grant) => actions.revoke(service, grant)}
              />
            ) : (
              <p className="text-ui-sm text-foreground-subtle">
                {intl.formatMessage({ id: "anetServices.grants.older" })}
              </p>
            )}
          </Part>
          <Part
            title={intl.formatMessage({ id: "anetServices.limits.title" })}
            hint={
              features?.limits && service.limits
                ? intl.formatMessage({ id: "anetServices.limits.hint" })
                : undefined
            }
          >
            {features?.limits && service.limits ? (
              <div className="flex flex-col gap-3">
                {(["card", "peer"] as const).map((callerClass) => (
                  <div key={callerClass} className="flex flex-col gap-1.5">
                    <span className="text-ui-sm text-foreground">
                      {intl.formatMessage({ id: `anetServices.limits.class.${callerClass}` })}
                    </span>
                    <ANetLocalLimitsEditor
                      key={JSON.stringify(service.limits![callerClass])}
                      idPrefix={`${testId}-limits-${callerClass}`}
                      limits={service.limits![callerClass]}
                      busy={busy}
                      readOnly={readOnly}
                      onSave={(limits) =>
                        void actions.change({
                          kind: "limits",
                          key: service.key,
                          callerClass,
                          limits,
                        })
                      }
                      defaults={service.limitDefaults?.[callerClass] ?? null}
                      onReset={() =>
                        void actions.change({
                          kind: "limits",
                          key: service.key,
                          callerClass,
                          limits: null,
                        })
                      }
                    />
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-ui-sm text-foreground-subtle">
                {intl.formatMessage({ id: "anetServices.limits.older" })}
              </p>
            )}
          </Part>
          <Part title={intl.formatMessage({ id: "anetServices.usage.title" })}>
            <ANetLocalUsage usage={features?.usage ? usage : null} calls24h={service.calls24h} />
          </Part>
          {tryCapability && service.enabled && !readOnly ? (
            <Part
              title={intl.formatMessage({ id: "anetServices.try.title" })}
              hint={intl.formatMessage({ id: "anetServices.try.hint" })}
            >
              <ANetLocalTryOut capability={tryCapability} controller={controller} />
            </Part>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}
