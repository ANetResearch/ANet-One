/* oxlint-disable eslint(max-lines) -- 开发者工具面板集中展示 token 表和网络 headers，后续继续扩展时再按区块拆分。 */
import { ActivityIcon, BugIcon, NetworkIcon } from "lucide-react";
import type { SessionDebugNetworkEntry } from "@anet-one/shared";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { useRecordEnabled } from "@/hooks/useRecordEnabled.js";
import { useSessionDebug } from "@/hooks/useSessionDebug.js";
import {
  LedgerBody,
  LedgerCell,
  LedgerHead,
  LedgerHeader,
  LedgerRow,
  LedgerTable,
} from "@/lieflat/index.js";

interface DeveloperToolsPaneProps {
  workspacePath: string;
  workspaceIdentity?: string;
  taskId: string | null;
  enabled?: boolean;
}

function formatNumber(locale: string, value: number | undefined): string {
  if (value === undefined || !Number.isFinite(value)) {
    return "-";
  }
  return new Intl.NumberFormat(locale).format(value);
}

function formatPercent(locale: string, value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "-";
  }
  return new Intl.NumberFormat(locale, {
    maximumFractionDigits: 1,
    style: "percent",
  }).format(Math.max(0, value));
}

function formatMilliseconds(locale: string, value: number | undefined): string {
  if (value === undefined || !Number.isFinite(value)) {
    return "-";
  }
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(value)} ms`;
}

function formatTimestamp(locale: string, value: string | undefined, fallback: number): string {
  const parsedTimestamp = value ? Date.parse(value) : Number.NaN;
  const timestamp = Number.isFinite(parsedTimestamp) ? parsedTimestamp : fallback;
  return new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(timestamp));
}

function networkStatusLabelId(statusType: SessionDebugNetworkEntry["statusType"]): string {
  switch (statusType) {
    case "model_request_started":
      return "developerTools.network.status.started";
    case "model_request_completed":
      return "developerTools.network.status.completed";
    case "model_request_failed":
      return "developerTools.network.status.failed";
    case "model_retry_scheduled":
      return "developerTools.network.status.retry";
    case "model_stream_stalled":
      return "developerTools.network.status.stalled";
  }
}

function HeaderDetails({
  title,
  headers,
  emptyLabel,
}: {
  title: string;
  headers: Record<string, string>;
  emptyLabel: string;
}) {
  const entries = Object.entries(headers).sort(([left], [right]) => left.localeCompare(right));
  return (
    <details className="border-t border-border px-3 py-2">
      <summary className="cursor-default select-none text-ui-xs font-medium text-foreground-subtle">
        {title}
      </summary>
      {entries.length === 0 ? (
        <div className="pt-2 text-ui-xs text-foreground-subtle">{emptyLabel}</div>
      ) : (
        <dl className="grid grid-cols-[minmax(7rem,0.35fr)_minmax(0,1fr)] gap-x-3 gap-y-1 pt-2 text-ui-xs">
          {entries.map(([key, value]) => (
            <div key={key} className="contents">
              <dt className="min-w-0 break-all font-mono text-foreground-subtle">{key}</dt>
              <dd className="min-w-0 break-all font-mono text-foreground">{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </details>
  );
}

export function DeveloperToolsPane({
  workspacePath,
  workspaceIdentity,
  taskId,
  enabled = true,
}: DeveloperToolsPaneProps) {
  const { intl, locale } = useANetOneIntl();
  // Records on this computer（docs/anet/control.rst）：「Session debug snapshots」关闭时 Agent 不保留
  // 快照，这里也不轮询，只说明原因。
  const snapshotsOn = useRecordEnabled("debugSnapshots");
  const debugState = useSessionDebug({
    workspacePath,
    workspaceIdentity,
    taskId,
    enabled: enabled && snapshotsOn,
  });
  const networkEntries = [...debugState.networkEntries].reverse();

  return (
    <div className="flex h-full min-h-0 flex-col bg-background" data-testid="developer-tools-pane">
      <div className="flex shrink-0 items-center gap-2 border-b border-border px-4 py-3">
        <BugIcon className="size-4 text-foreground-subtle" aria-hidden="true" />
        <h2 className="text-ui-base font-semibold text-foreground">
          {intl.formatMessage({ id: "developerTools.title" })}
        </h2>
      </div>
      <div className="min-h-0 flex-1 space-y-5 overflow-auto px-4 py-4">
        {snapshotsOn ? null : (
          <p
            role="status"
            data-testid="developer-tools-snapshots-off"
            className="rounded-md border border-dashed border-border px-3 py-2 text-ui-base text-foreground-subtle"
          >
            {intl.formatMessage({ id: "settings.securityControl.records.debugOff" })}
          </p>
        )}
        {debugState.error ? (
          <div role="alert" className="text-ui-base text-foreground-subtle">
            {intl.formatMessage({ id: "developerTools.loadError" })}
          </div>
        ) : null}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <ActivityIcon className="size-4 text-foreground-subtle" aria-hidden="true" />
            <h3 className="text-ui-base font-semibold text-foreground">
              {intl.formatMessage({ id: "developerTools.tokenSection" })}
            </h3>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-ui-base text-foreground-subtle">
            <span>{intl.formatMessage({ id: "tokenDebug.summary.requests" })}</span>
            <span className="font-mono text-foreground">
              {formatNumber(locale, debugState.cache?.hitRateRequestCount)}
            </span>
            <span>{intl.formatMessage({ id: "tokenDebug.summary.average" })}</span>
            <span className="font-mono text-foreground">
              {formatPercent(locale, debugState.cache?.hitRate)}
            </span>
            <span>{intl.formatMessage({ id: "tokenDebug.summary.input" })}</span>
            <span className="font-mono text-foreground">
              {formatNumber(locale, debugState.cache?.totalInputTokens)}
            </span>
            <span>{intl.formatMessage({ id: "tokenDebug.summary.cacheRead" })}</span>
            <span className="font-mono text-foreground">
              {formatNumber(locale, debugState.cache?.totalCacheReadTokens)}
            </span>
          </div>
          <div className="overflow-auto rounded-md border border-border">
            <LedgerTable className="min-w-[38rem] text-ui-xs">
              <LedgerHeader className="sticky top-0 bg-background">
                <tr>
                  <LedgerHead className="px-2 py-1.5">
                    {intl.formatMessage({ id: "tokenDebug.column.round" })}
                  </LedgerHead>
                  <LedgerHead className="px-2 py-1.5" numeric>
                    {intl.formatMessage({ id: "tokenDebug.column.input" })}
                  </LedgerHead>
                  <LedgerHead className="px-2 py-1.5" numeric>
                    {intl.formatMessage({ id: "tokenDebug.column.output" })}
                  </LedgerHead>
                  <LedgerHead
                    className="px-2 py-1.5"
                    numeric
                    title={intl.formatMessage({ id: "tokenDebug.tpsDescription" })}
                  >
                    {intl.formatMessage({ id: "tokenDebug.column.tps" })}
                  </LedgerHead>
                  <LedgerHead className="px-2 py-1.5" numeric>
                    {intl.formatMessage({ id: "tokenDebug.column.total" })}
                  </LedgerHead>
                  <LedgerHead className="px-2 py-1.5" numeric>
                    {intl.formatMessage({ id: "tokenDebug.column.reasoning" })}
                  </LedgerHead>
                  <LedgerHead className="px-2 py-1.5" numeric>
                    {intl.formatMessage({ id: "tokenDebug.column.cacheRead" })}
                  </LedgerHead>
                  <LedgerHead className="px-2 py-1.5" numeric>
                    {intl.formatMessage({ id: "tokenDebug.column.cacheWrite" })}
                  </LedgerHead>
                  <LedgerHead className="px-2 py-1.5" numeric>
                    {intl.formatMessage({ id: "tokenDebug.column.hitRate" })}
                  </LedgerHead>
                </tr>
              </LedgerHeader>
              <LedgerBody>
                {debugState.rounds.length === 0 ? (
                  <tr>
                    <LedgerCell
                      className="px-2 py-3 text-center text-foreground-subtle"
                      colSpan={9}
                    >
                      {intl.formatMessage({ id: "tokenDebug.empty" })}
                    </LedgerCell>
                  </tr>
                ) : (
                  debugState.rounds.map((round) => (
                    <LedgerRow key={round.eventKey}>
                      <LedgerCell className="px-2 py-1.5 font-mono text-foreground tabular-nums">
                        {formatNumber(locale, round.requestIndex)}
                      </LedgerCell>
                      <LedgerCell className="px-2 py-1.5 font-mono text-foreground" numeric>
                        {formatNumber(locale, round.usage.inputTokens)}
                      </LedgerCell>
                      <LedgerCell className="px-2 py-1.5 font-mono text-foreground" numeric>
                        {formatNumber(locale, round.usage.outputTokens)}
                      </LedgerCell>
                      <LedgerCell
                        className="px-2 py-1.5 font-mono text-foreground"
                        data-testid="token-debug-tps"
                        numeric
                      >
                        {round.tokensPerSecond === null
                          ? "—"
                          : new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(
                              round.tokensPerSecond,
                            )}
                      </LedgerCell>
                      <LedgerCell className="px-2 py-1.5 font-mono text-foreground" numeric>
                        {formatNumber(locale, round.usage.totalTokens)}
                      </LedgerCell>
                      <LedgerCell className="px-2 py-1.5 font-mono text-foreground" numeric>
                        {formatNumber(locale, round.usage.reasoningTokens)}
                      </LedgerCell>
                      <LedgerCell className="px-2 py-1.5 font-mono text-foreground" numeric>
                        {formatNumber(locale, round.usage.cachedInputTokens)}
                      </LedgerCell>
                      <LedgerCell className="px-2 py-1.5 font-mono text-foreground" numeric>
                        {formatNumber(locale, round.usage.cachedWriteInputTokens)}
                      </LedgerCell>
                      <LedgerCell className="px-2 py-1.5 font-mono text-foreground" numeric>
                        {formatPercent(locale, round.hitRate)}
                      </LedgerCell>
                    </LedgerRow>
                  ))
                )}
              </LedgerBody>
            </LedgerTable>
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <NetworkIcon className="size-4 text-foreground-subtle" aria-hidden="true" />
            <h3 className="text-ui-base font-semibold text-foreground">
              {intl.formatMessage({ id: "developerTools.networkSection" })}
            </h3>
          </div>
          {networkEntries.length === 0 ? (
            <div className="rounded-md border border-border px-3 py-4 text-center text-ui-base text-foreground-subtle">
              {intl.formatMessage({ id: "developerTools.network.empty" })}
            </div>
          ) : (
            <div className="space-y-2">
              {networkEntries.map((entry) => (
                <div
                  key={entry.eventKey}
                  className="overflow-hidden rounded-md border border-border"
                >
                  <div className="space-y-2 px-3 py-2">
                    <div className="flex min-w-0 items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="truncate text-ui-base font-semibold text-foreground">
                          {intl.formatMessage({ id: networkStatusLabelId(entry.statusType) })}
                        </div>
                        <div className="truncate font-mono text-ui-xs text-foreground-subtle">
                          {entry.requestId ?? entry.eventKey}
                        </div>
                      </div>
                      <div className="shrink-0 font-mono text-ui-xs text-foreground-subtle">
                        {formatTimestamp(locale, entry.timestamp, entry.recordedAt)}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-ui-xs text-foreground-subtle">
                      <span>{intl.formatMessage({ id: "developerTools.network.model" })}</span>
                      <span className="min-w-0 truncate font-mono text-foreground">
                        {entry.modelId ?? "-"}
                      </span>
                      <span>{intl.formatMessage({ id: "developerTools.network.provider" })}</span>
                      <span className="min-w-0 truncate font-mono text-foreground">
                        {entry.providerId ?? entry.providerKind ?? "-"}
                      </span>
                      <span>{intl.formatMessage({ id: "developerTools.network.attempt" })}</span>
                      <span className="font-mono text-foreground">
                        {entry.attempt !== undefined && entry.maxAttempts !== undefined
                          ? `${entry.attempt}/${entry.maxAttempts === 0 ? "∞" : entry.maxAttempts}`
                          : "-"}
                      </span>
                      <span>{intl.formatMessage({ id: "developerTools.network.http" })}</span>
                      <span className="font-mono text-foreground">
                        {formatNumber(locale, entry.statusCode)}
                      </span>
                      <span>{intl.formatMessage({ id: "developerTools.network.duration" })}</span>
                      <span className="font-mono text-foreground">
                        {formatMilliseconds(locale, entry.durationMs ?? entry.idleMs)}
                      </span>
                      <span>{intl.formatMessage({ id: "developerTools.network.retryDelay" })}</span>
                      <span className="font-mono text-foreground">
                        {formatMilliseconds(locale, entry.delayMs)}
                      </span>
                    </div>
                    {entry.baseURL ? (
                      <div className="min-w-0 truncate font-mono text-ui-xs text-foreground-subtle">
                        {entry.baseURL}
                      </div>
                    ) : null}
                    {entry.message ? (
                      <div className="break-words rounded-md bg-surface px-2 py-1.5 text-ui-xs text-foreground">
                        {entry.message}
                      </div>
                    ) : null}
                  </div>
                  <HeaderDetails
                    title={intl.formatMessage(
                      { id: "developerTools.network.requestHeaders" },
                      { count: formatNumber(locale, entry.requestHeaderCount) },
                    )}
                    headers={entry.requestHeaders}
                    emptyLabel={intl.formatMessage({ id: "developerTools.network.noHeaders" })}
                  />
                  <HeaderDetails
                    title={intl.formatMessage(
                      { id: "developerTools.network.responseHeaders" },
                      { count: formatNumber(locale, entry.responseHeaderCount) },
                    )}
                    headers={entry.responseHeaders}
                    emptyLabel={intl.formatMessage({ id: "developerTools.network.noHeaders" })}
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
