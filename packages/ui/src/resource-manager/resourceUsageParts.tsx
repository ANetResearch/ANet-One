/**
 * 资源管理器 CPU / 内存 tab 的展示零件：读数条（lieflat 刻度条）、分组列表、进程账本表。
 * 只做格式化与布局，不持有任何指标状态。
 */
import { ChevronRight } from "lucide-react";
import type { ResourceUsageProcess } from "@anet-one/shared";
import { cn } from "@/components/lib/utils.js";
import {
  LedgerBody,
  LedgerCell,
  LedgerHead,
  LedgerHeader,
  LedgerRow,
  LedgerTable,
  SeriesSwatch,
  TickBar,
} from "@/lieflat/index.js";
import { formatBytes, formatPercent, type ResourceUsageGroupView } from "./resourceUsageView.js";

export const UNSAMPLED_PLACEHOLDER = "—";

export type UsageMetric = "cpu" | "memory";

interface UsageMeterProps {
  testId: string;
  label: string;
  appValue: string;
  systemValue: string;
  appPercent: number;
  systemPercent: number;
  appLabel: string;
  systemLabel: string;
}

/** 应用自身的刻度用最重的灰阶，整机其余占用用中灰，空闲为短而淡的刻度（lieflat 刻度条）。 */
const APP_TONE = 0;
const SYSTEM_TONE = 3;

function clampShare(percent: number): number {
  return Number.isFinite(percent) ? Math.min(1, Math.max(0, percent / 100)) : 0;
}

/**
 * 读数条：lieflat 刻度条，一刻 = 1%；重灰 = ANet One 自身占用，中灰 = 整机其余占用，
 * 图例文字做灰阶之外的第二编码。
 */
export function UsageMeter({
  testId,
  label,
  appValue,
  systemValue,
  appPercent,
  systemPercent,
  appLabel,
  systemLabel,
}: UsageMeterProps) {
  return (
    <div className="rounded-xl border border-card-border bg-card p-4" data-testid={testId}>
      <div className="text-ui-sm font-medium text-foreground-subtle">{label}</div>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="font-mono text-ui-xl font-medium" data-testid={`${testId}-app`}>
          {appValue}
        </span>
        <span className="text-ui-xs text-foreground-subtlest">{appLabel}</span>
      </div>
      <TickBar
        ariaLabel={`${appLabel} ${appValue}, ${systemLabel} ${systemValue}`}
        className="mt-3"
        segments={[
          { key: "app", share: clampShare(appPercent), tone: APP_TONE },
          {
            key: "system",
            share: Math.max(0, clampShare(systemPercent) - clampShare(appPercent)),
            tone: SYSTEM_TONE,
          },
        ]}
      />
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-ui-xs text-foreground-subtle">
        <span className="inline-flex items-center gap-1">
          <SeriesSwatch tone={APP_TONE} variant="block" />
          {appLabel}
        </span>
        <span className="inline-flex items-center gap-1">
          <SeriesSwatch tone={SYSTEM_TONE} variant="block" />
          {systemLabel}
          <span className="font-mono text-foreground" data-testid={`${testId}-system`}>
            {systemValue}
          </span>
        </span>
      </div>
    </div>
  );
}

interface UsageGroupProps {
  group: ResourceUsageGroupView;
  metric: UsageMetric;
  title: string;
  expanded: boolean;
  onToggle: () => void;
  emptyText: string;
  samplingText: string;
  columns: { process: string; pid: string; cpu: string; memory: string };
}

export function UsageGroup({
  group,
  metric,
  title,
  expanded,
  onToggle,
  emptyText,
  samplingText,
  columns,
}: UsageGroupProps) {
  return (
    <div
      className="overflow-hidden rounded-xl border border-card-border bg-card"
      data-testid={`resource-manager-group-${group.category}`}
    >
      <button
        type="button"
        className="flex h-9 w-full items-center gap-2 px-3 text-left hover:bg-hover"
        aria-expanded={expanded}
        onClick={onToggle}
      >
        <ChevronRight
          className={cn(
            "size-4 shrink-0 text-foreground-subtle transition-transform",
            expanded && "rotate-90",
          )}
          aria-hidden="true"
        />
        <span className="min-w-0 flex-1 truncate text-ui-base font-medium">{title}</span>
        <span className="rounded-sm bg-tag px-1.5 text-ui-xs text-foreground-subtle">
          {group.processCount}
        </span>
        <span className="w-24 text-right font-mono text-ui-sm text-foreground-subtle">
          {metric === "cpu" ? formatPercent(group.cpuPercent) : formatBytes(group.memoryBytes)}
        </span>
      </button>
      {expanded ? (
        group.processes.length === 0 ? (
          <div className="border-t border-border px-3 py-2 text-ui-sm text-foreground-subtlest">
            {emptyText}
          </div>
        ) : (
          <div className="border-t border-border px-3 pb-1">
            {/* 进程明细是一张账本表（lieflat）：表头实线、行间点线、数字列右对齐。 */}
            <LedgerTable className="table-fixed">
              <colgroup>
                <col />
                <col className="w-[72px]" />
                <col className="w-[104px]" />
              </colgroup>
              <LedgerHeader>
                <tr className="h-7 text-ui-xs">
                  <LedgerHead>{columns.process}</LedgerHead>
                  <LedgerHead numeric>{columns.pid}</LedgerHead>
                  <LedgerHead className="pl-2" numeric>
                    {metric === "cpu" ? columns.cpu : columns.memory}
                  </LedgerHead>
                </tr>
              </LedgerHeader>
              <LedgerBody>
                {group.processes.map((process) => (
                  <ProcessRow
                    key={process.pid}
                    process={process}
                    metric={metric}
                    samplingText={samplingText}
                  />
                ))}
              </LedgerBody>
            </LedgerTable>
          </div>
        )
      ) : null}
    </div>
  );
}

function ProcessRow({
  process,
  metric,
  samplingText,
}: {
  process: ResourceUsageProcess;
  metric: UsageMetric;
  samplingText: string;
}) {
  return (
    <LedgerRow
      className="h-8 text-ui-sm"
      data-testid="resource-manager-process-row"
      data-process-name={process.name}
    >
      <LedgerCell className="py-1">
        <div className="truncate font-medium text-foreground" title={process.name}>
          {process.name}
        </div>
        {process.category === "builtin-plugin" || process.category === "third-party-plugin" ? (
          <div className="truncate text-ui-xs text-foreground-subtlest" title={process.groupLabel}>
            {process.groupLabel}
          </div>
        ) : null}
      </LedgerCell>
      <LedgerCell className="font-mono text-foreground-subtle" numeric>
        {process.pid}
      </LedgerCell>
      <LedgerCell
        className="pl-2 font-mono text-foreground-subtle"
        numeric
        title={process.sampled ? undefined : samplingText}
      >
        {!process.sampled
          ? UNSAMPLED_PLACEHOLDER
          : metric === "cpu"
            ? formatPercent(process.cpuPercent)
            : formatBytes(process.memoryBytes)}
      </LedgerCell>
    </LedgerRow>
  );
}
