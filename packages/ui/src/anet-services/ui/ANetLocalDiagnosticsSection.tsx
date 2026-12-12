import { useState } from "react";
import { Play, RefreshCw, RotateCw, Square } from "lucide-react";
import type {
  ANetLocalDiagnostics,
  ANetLocalNodeAction,
  ANetLocalSectionProps,
  ANetLocalUsageReport,
} from "@/anet-services/contract.js";
import { TitleWithHint } from "@/components/InfoHint.js";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { useANetOneIntl, useRelativeTime } from "@/i18n/IntlProvider.js";
import { useANetLocal, type ANetLocalController } from "@/anet-services/app/useANetLocal.js";
import {
  attentionMessagesOf,
  permissionRowOf,
  runStateOf,
  uptimeOf,
} from "@/anet-services/domain/diagnostics.js";
import { callerKindTextId, type ANetLocalConfirmation } from "@/anet-services/domain/services.js";
import { ANetLocalConfirmDialog } from "@/anet-services/ui/ANetLocalConfirmDialog.js";
import {
  ANetLocalLoading,
  ANetLocalSectionFrame,
} from "@/anet-services/ui/ANetLocalSectionFrame.js";
import { ANetLocalField, ANetLocalStatus } from "@/anet-services/ui/ANetLocalStatus.js";
import { useOutcomeFeedback } from "@/anet-services/ui/feedback.js";

const USAGE_HOURS = [24, 168] as const;

function Path({ value }: { value: string }) {
  return value ? (
    <code className="min-w-0 truncate font-mono text-ui-xs" title={value}>
      {value}
    </code>
  ) : (
    <span className="text-foreground-subtle">—</span>
  );
}

function RunStateCard({
  diagnostics,
  controller,
  onStop,
}: {
  diagnostics: ANetLocalDiagnostics | null;
  controller: ANetLocalController;
  onStop: () => void;
}) {
  const { intl } = useANetOneIntl();
  const feedback = useOutcomeFeedback();
  const relativeTime = useRelativeTime();
  const node = controller.state.node;
  const busy = controller.pending.has("node-action");
  const run = async (action: ANetLocalNodeAction) => feedback(await controller.changeNode(action));
  const attention = attentionMessagesOf(controller.state.attention);
  return (
    <Card data-testid="anet-local-run-state">
      <CardHeader>
        <CardTitle>
          <TitleWithHint
            hint={intl.formatMessage({ id: "anetServices.diagnostics.run.description" })}
          >
            {intl.formatMessage({ id: "anetServices.diagnostics.run.title" })}
          </TitleWithHint>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {attention.length > 0 ? (
          <ul
            className="flex flex-col gap-1 rounded-lg border border-border px-3 py-2"
            data-testid="anet-local-attention"
          >
            {attention.map((item) => (
              <li
                key={`${item.code}-${item.values?.service ?? ""}`}
                className="text-ui-sm text-foreground"
              >
                {intl.formatMessage({ id: item.id }, item.values)}
              </li>
            ))}
          </ul>
        ) : null}
        {diagnostics === null ? (
          <ANetLocalLoading />
        ) : (
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <ANetLocalField label={intl.formatMessage({ id: "anetServices.node.state" })}>
              {node ? (
                <ANetLocalStatus shape={node.running ? "solid" : "hollow"}>
                  {intl.formatMessage({
                    id: node.running
                      ? "anetServices.diagnostics.node.running"
                      : "anetServices.node.state.stopped",
                  })}
                </ANetLocalStatus>
              ) : (
                <ANetLocalLoading />
              )}
            </ANetLocalField>
            <ANetLocalField label={intl.formatMessage({ id: "anetServices.node.aid" })}>
              {node?.aid ? (
                <Path value={node.aid} />
              ) : (
                intl.formatMessage({ id: "anetServices.node.noAid" })
              )}
            </ANetLocalField>
            {runStateOf(diagnostics).map((item) => (
              <ANetLocalField
                key={item.id}
                label={intl.formatMessage({ id: `anetServices.diagnostics.${item.id}` })}
              >
                <span className="flex min-w-0 flex-col">
                  <ANetLocalStatus shape={item.shape}>
                    {intl.formatMessage(
                      { id: item.stateId },
                      {
                        port: diagnostics.gateway.port ?? "",
                        time:
                          diagnostics.sync.at !== null
                            ? relativeTime(diagnostics.sync.at * 1000)
                            : "",
                      },
                    )}
                  </ANetLocalStatus>
                  {item.error ? (
                    <span className="text-ui-xs break-words text-foreground-subtle">
                      {item.error}
                    </span>
                  ) : null}
                </span>
              </ANetLocalField>
            ))}
            {diagnostics.uptime !== null ? (
              <ANetLocalField label={intl.formatMessage({ id: "anetServices.diagnostics.uptime" })}>
                {(() => {
                  const uptime = uptimeOf(diagnostics.uptime);
                  return intl.formatMessage({ id: uptime.id }, uptime.values);
                })()}
              </ANetLocalField>
            ) : null}
            {diagnostics.gateway.addresses.length > 0 ? (
              <ANetLocalField
                label={intl.formatMessage({ id: "anetServices.diagnostics.addresses" })}
              >
                <span className="font-mono text-ui-xs">
                  {diagnostics.gateway.addresses.join(", ")}
                </span>
              </ANetLocalField>
            ) : null}
          </dl>
        )}
        {controller.readOnly || !node ? null : (
          <div className="flex flex-wrap items-center gap-1.5">
            {node.running ? (
              <>
                <Button type="button" size="sm" variant="outline" disabled={busy} onClick={onStop}>
                  <Square className="size-3.5" aria-hidden="true" />
                  {intl.formatMessage({ id: "anetServices.diagnostics.node.stop" })}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => void run("restart")}
                >
                  <RotateCw className="size-3.5" aria-hidden="true" />
                  {intl.formatMessage({ id: "anetServices.diagnostics.node.restart" })}
                </Button>
              </>
            ) : (
              <Button
                type="button"
                size="sm"
                disabled={busy}
                data-testid="anet-local-node-start"
                onClick={() => void run("start")}
              >
                <Play className="size-3.5" aria-hidden="true" />
                {intl.formatMessage({ id: "anetServices.diagnostics.node.start" })}
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={busy}
              onClick={() => void run("sync")}
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              {intl.formatMessage({ id: "anetServices.diagnostics.node.sync" })}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function UsageCard({
  usage,
  hours,
  onHours,
}: {
  usage: ANetLocalUsageReport | null;
  hours: number;
  onHours: (hours: number) => void;
}) {
  const { intl } = useANetOneIntl();
  const relativeTime = useRelativeTime();
  return (
    <Card data-testid="anet-local-usage-report">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
        <CardTitle className="min-w-0">
          <TitleWithHint
            hint={intl.formatMessage({ id: "anetServices.diagnostics.usage.description" })}
          >
            {intl.formatMessage({ id: "anetServices.diagnostics.usage.title" })}
          </TitleWithHint>
        </CardTitle>
        <Select value={String(hours)} onValueChange={(value) => onHours(Number(value))}>
          <SelectTrigger
            className="w-40"
            aria-label={intl.formatMessage({ id: "anetServices.diagnostics.usage.period" })}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {USAGE_HOURS.map((value) => (
              <SelectItem key={value} value={String(value)}>
                {intl.formatMessage({ id: `anetServices.diagnostics.usage.hours.${value}` })}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {usage === null ? (
          <ANetLocalLoading />
        ) : usage.totals.calls === 0 ? (
          <p className="text-ui-sm text-foreground-subtle">
            {intl.formatMessage({ id: "anetServices.diagnostics.usage.empty" })}
          </p>
        ) : (
          <>
            <p className="text-ui-sm text-foreground">
              {intl.formatMessage(
                { id: "anetServices.diagnostics.usage.totals" },
                {
                  calls: usage.totals.calls,
                  failures: usage.totals.failures,
                  avg: usage.totals.avgMs === null ? "—" : Math.round(usage.totals.avgMs),
                },
              )}
            </p>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <table className="w-full text-left text-ui-sm">
                <thead className="text-foreground-subtle">
                  <tr>
                    <th className="py-1 font-normal">
                      {intl.formatMessage({ id: "anetServices.diagnostics.usage.capability" })}
                    </th>
                    <th className="py-1 text-right font-normal">
                      {intl.formatMessage({ id: "anetServices.usage.calls" })}
                    </th>
                    <th className="py-1 text-right font-normal">
                      {intl.formatMessage({ id: "anetServices.usage.failures" })}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {usage.byCapability.map((row) => (
                    <tr key={row.capability} className="border-t border-border">
                      <td className="py-1 font-mono text-ui-xs">{row.capability}</td>
                      <td className="py-1 text-right tabular-nums">{row.calls}</td>
                      <td className="py-1 text-right tabular-nums">{row.failures}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <table className="w-full text-left text-ui-sm">
                <thead className="text-foreground-subtle">
                  <tr>
                    <th className="py-1 font-normal">
                      {intl.formatMessage({ id: "anetServices.usage.caller" })}
                    </th>
                    <th className="py-1 text-right font-normal">
                      {intl.formatMessage({ id: "anetServices.usage.calls" })}
                    </th>
                    <th className="py-1 text-right font-normal">
                      {intl.formatMessage({ id: "anetServices.diagnostics.usage.last" })}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {usage.byCaller.map((row) => {
                    const kindId = callerKindTextId(row.kind);
                    return (
                      <tr key={`${row.kind}:${row.caller}`} className="border-t border-border">
                        <td className="max-w-0 truncate py-1" title={row.caller}>
                          {kindId ? intl.formatMessage({ id: kindId }) : row.kind}{" "}
                          <span className="font-mono text-ui-xs text-foreground-subtle">
                            {row.caller}
                          </span>
                        </td>
                        <td className="py-1 text-right tabular-nums">{row.calls}</td>
                        <td className="py-1 text-right text-foreground-subtle">
                          {row.lastCall !== null ? relativeTime(row.lastCall * 1000) : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {usage.recent.length > 0 ? (
              <ul
                className="flex flex-col gap-0.5 text-ui-xs text-foreground-subtle"
                data-testid="anet-local-recent-calls"
              >
                {usage.recent.slice(0, 20).map((call, index) => (
                  <li key={`${call.at}-${index}`} className="flex flex-wrap gap-x-3">
                    <span>{call.at !== null ? relativeTime(call.at * 1000) : "—"}</span>
                    <span className="font-mono">{call.capability}</span>
                    <span>{call.ok ? `${call.ms} ms` : (call.error ?? "")}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </>
        )}
      </CardContent>
    </Card>
  );
}

function PolicyCard({ diagnostics }: { diagnostics: ANetLocalDiagnostics }) {
  const { intl } = useANetOneIntl();
  const { policy } = diagnostics;
  const list = (items: readonly string[]) =>
    items.length === 0 ? (
      <span className="text-foreground-subtle">
        {intl.formatMessage({ id: "anetServices.diagnostics.policy.none" })}
      </span>
    ) : (
      <span className="flex min-w-0 flex-col font-mono text-ui-xs">
        {items.map((item) => (
          <span key={item} className="truncate" title={item}>
            {item}
          </span>
        ))}
      </span>
    );
  return (
    <Card data-testid="anet-local-policy">
      <CardHeader>
        <CardTitle>
          <TitleWithHint
            hint={intl.formatMessage({ id: "anetServices.diagnostics.policy.description" })}
          >
            {intl.formatMessage({ id: "anetServices.diagnostics.policy.title" })}
          </TitleWithHint>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <ANetLocalField
            label={intl.formatMessage({ id: "anetServices.diagnostics.policy.mode" })}
          >
            <span className="font-mono text-ui-xs">{policy.mode || "—"}</span>
          </ANetLocalField>
          <ANetLocalField
            label={intl.formatMessage({ id: "anetServices.diagnostics.policy.public" })}
          >
            {list(
              policy.publicCapabilities.map((item) =>
                item.allowOnly
                  ? intl.formatMessage(
                      { id: "anetServices.diagnostics.policy.allowOnly" },
                      { id: item.id, count: item.allowOnly.length },
                    )
                  : item.id,
              ),
            )}
          </ANetLocalField>
          <ANetLocalField
            label={intl.formatMessage({ id: "anetServices.diagnostics.policy.allow" })}
          >
            {list(policy.allow)}
          </ANetLocalField>
          <ANetLocalField
            label={intl.formatMessage({ id: "anetServices.diagnostics.policy.managed" })}
          >
            {list(policy.managedPeers)}
          </ANetLocalField>
        </dl>
      </CardContent>
    </Card>
  );
}

function FilesCard({ diagnostics }: { diagnostics: ANetLocalDiagnostics }) {
  const { intl } = useANetOneIntl();
  const { files } = diagnostics;
  const rows: readonly [string, string][] = [
    ["dataDir", files.dataDir],
    ["log", files.log],
    ["apiSocket", files.apiSocket],
    ["capabilitySocket", files.capabilitySocket],
    ["nodeBinary", files.nodeBinary],
    ["nodeDataDir", files.nodeDataDir],
  ];
  return (
    <Card data-testid="anet-local-files">
      <CardHeader>
        <CardTitle>{intl.formatMessage({ id: "anetServices.diagnostics.files.title" })}</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-1 gap-3">
          {rows.map(([key, value]) => (
            <ANetLocalField
              key={key}
              label={intl.formatMessage({ id: `anetServices.diagnostics.files.${key}` })}
            >
              <Path value={value} />
            </ANetLocalField>
          ))}
          {diagnostics.secretsBackend ? (
            <ANetLocalField
              label={intl.formatMessage({ id: "anetServices.diagnostics.files.secrets" })}
            >
              {intl.formatMessage({
                id: `anetServices.diagnostics.files.secrets.${diagnostics.secretsBackend}`,
              })}
            </ANetLocalField>
          ) : null}
        </dl>
      </CardContent>
    </Card>
  );
}

function PermissionsCard({ diagnostics }: { diagnostics: ANetLocalDiagnostics }) {
  const { intl } = useANetOneIntl();
  return (
    <Card data-testid="anet-local-permissions">
      <CardHeader>
        <CardTitle>
          <TitleWithHint
            hint={intl.formatMessage({ id: "anetServices.diagnostics.permissions.description" })}
          >
            {intl.formatMessage({ id: "anetServices.diagnostics.permissions.title" })}
          </TitleWithHint>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {diagnostics.permissions.length === 0 ? (
          <p className="text-ui-sm text-foreground-subtle">
            {intl.formatMessage({ id: "anetServices.diagnostics.permissions.unknown" })}
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {diagnostics.permissions.map((permission) => {
              const row = permissionRowOf(permission);
              return (
                <li
                  key={row.id}
                  className="flex flex-col gap-1 py-2"
                  data-permission={row.id}
                  data-state={permission.state}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-ui-base text-foreground">
                      {row.labelId ? intl.formatMessage({ id: row.labelId }) : row.id}
                    </span>
                    <span className="text-ui-sm text-foreground-subtle">
                      <ANetLocalStatus shape={row.shape}>
                        {intl.formatMessage({ id: row.stateId })}
                      </ANetLocalStatus>
                    </span>
                  </div>
                  {row.actionId ? (
                    <p className="text-ui-sm text-foreground-subtle">
                      {intl.formatMessage({ id: row.actionId })}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * 「诊断」分区（specs/anet-local-core-link.md「Diagnostics section」）：运行状态（节点的启动与停止、身份、
 * 网关、配置同步、能力接口）、待处理事项、全部用量、访问策略（只读）、文件位置与系统权限。手机远控只读。
 */
export function ANetLocalDiagnosticsSection({
  service,
  active,
  readOnly = false,
}: ANetLocalSectionProps) {
  const [hours, setHours] = useState<number>(24);
  const controller = useANetLocal(service, {
    section: "diagnostics",
    active,
    readOnly,
    usageHours: hours,
  });
  const feedback = useOutcomeFeedback();
  const [confirmation, setConfirmation] = useState<ANetLocalConfirmation | null>(null);
  const diagnostics = controller.state.diagnostics;
  return (
    <ANetLocalSectionFrame testId="anet-diagnostics-section" controller={controller}>
      <RunStateCard
        diagnostics={diagnostics}
        controller={controller}
        onStop={() => setConfirmation({ kind: "stop-node" })}
      />
      <UsageCard usage={controller.state.usageReport} hours={hours} onHours={setHours} />
      {diagnostics ? (
        <>
          <PermissionsCard diagnostics={diagnostics} />
          <PolicyCard diagnostics={diagnostics} />
          <FilesCard diagnostics={diagnostics} />
        </>
      ) : null}
      <ANetLocalConfirmDialog
        confirmation={confirmation}
        onCancel={() => setConfirmation(null)}
        onConfirm={() => {
          setConfirmation(null);
          void controller.changeNode("stop").then(feedback);
        }}
      />
    </ANetLocalSectionFrame>
  );
}
