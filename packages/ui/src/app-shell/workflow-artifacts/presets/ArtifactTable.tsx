/**
 * `table` 预置渲染器：一行一条（或按 `key` upsert 的一行一实体）。
 *
 * 两种形态：
 * - `compact`：run 侧板卡片里的行数 + 前 3 行；
 * - 全尺寸：`workflow-artifact` tab 里的完整表格，表头吸顶、自带纵横滚动。
 *
 * 画法是 lieflat-charts 的账本表（`@/lieflat` 的 LedgerTable）：表头实线、行间点线、数字列右对齐。
 *
 * 刻意**不复用** `MarkdownTable`：那是一份 1400 行、带排序 / 选区 / 复制 / 虚拟化的富组件，
 * 为一张只读投影表把它整棵拖进来不划算（spec 允许「或轻量表格，实现期定」）。行数用一个
 * 固定上限兜住 DOM 规模，超出的部分在表头的计数里如实呈现——这比装一个虚拟器便宜得多，
 * 而条目本身在投影侧已经是有界的。
 */

import { memo, useMemo } from "react";
import {
  applyArtifactItems,
  type ArtifactItem,
} from "@/app-shell/workflow-artifacts/presets/apply.js";
import {
  fieldHeading,
  PresetEmpty,
  PresetHeading,
  REVEAL_ANIMATION_CLASS,
  type PresetLabels,
} from "@/app-shell/workflow-artifacts/presets/parts.js";
import type { TableSpec } from "@/app-shell/workflow-artifacts/presets/spec.js";
import { cn } from "@/components/lib/utils.js";
import {
  LedgerBody,
  LedgerCell,
  LedgerHead,
  LedgerHeader,
  LedgerRow,
  LedgerTable,
} from "@/lieflat/index.js";

/** 小卡片里只露前几行——它是一个「有东西了」的信号，不是阅读面。 */
const COMPACT_ROWS = 3;
/** 全尺寸下真正挂进 DOM 的行数上限；再多也读不过来，且 DOM 规模必须有界。 */
const ARTIFACT_TABLE_MAX_ROWS = 200;

/** 纯数字的单元格（作者报上来的数值原样显示，只决定对齐）。 */
const NUMERIC_CELL = /^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?$/u;

/**
 * 账本表的数字列：一列里每个非空单元格都是数字时右对齐、等宽（lieflat `table.log`）。
 * 只看已挂进 DOM 的行，判定随数据到达而稳定下来；文字本身不改。
 */
export function numericColumnFlags(
  columnCount: number,
  rows: readonly { cells: readonly string[] }[],
): boolean[] {
  return Array.from({ length: columnCount }, (_, index) => {
    let seen = false;
    for (const row of rows) {
      const cell = row.cells[index]?.trim() ?? "";
      if (cell.length === 0) continue;
      if (!NUMERIC_CELL.test(cell)) return false;
      seen = true;
    }
    return seen;
  });
}

export const ArtifactTable = memo(function ArtifactTable({
  spec,
  items,
  compact = false,
  labels,
  className,
}: {
  spec: TableSpec;
  items: readonly ArtifactItem[];
  compact?: boolean;
  labels: PresetLabels;
  className?: string;
}) {
  const model = useMemo(() => applyArtifactItems("table", spec, items), [spec, items]);
  const total = model.rows.length;
  const visible = compact
    ? model.rows.slice(0, COMPACT_ROWS)
    : model.rows.slice(0, ARTIFACT_TABLE_MAX_ROWS);
  const numericColumns = numericColumnFlags(model.columns.length, visible);

  if (total === 0) {
    return (
      <div className={className}>
        {compact ? null : (
          <PresetHeading className="mb-3" description={spec.description} title={spec.title} />
        )}
        <PresetEmpty compact={compact} label={labels.empty} />
      </div>
    );
  }

  const count = (
    <span
      className="shrink-0 font-mono text-ui-xs text-foreground-subtlest tabular-nums"
      data-testid="artifact-table-count"
    >
      {labels.itemsCount(total)}
    </span>
  );

  return (
    <div className={cn("min-w-0", className)} data-testid="artifact-table">
      {compact ? (
        <div className="mb-1.5 flex justify-end">{count}</div>
      ) : (
        <PresetHeading
          className="mb-3"
          description={spec.description}
          title={spec.title}
          trailing={count}
        />
      )}
      {/* 宽内容在自己的容器里横向滚动，绝不把面板本身撑出横向滚动条（DESIGN.md 响应式）。 */}
      <div
        className={cn(
          "min-w-0 overflow-auto rounded-lg border border-border",
          compact ? "" : "max-h-128",
        )}
      >
        <LedgerTable>
          <LedgerHeader className="sticky top-0 z-10 bg-surface">
            <tr>
              {model.columns.map((column, index) => (
                <LedgerHead
                  className="whitespace-nowrap px-2 py-1.5 text-ui-xs"
                  key={column.field}
                  numeric={numericColumns[index]}
                >
                  {fieldHeading(column.label, column.unit)}
                </LedgerHead>
              ))}
            </tr>
          </LedgerHeader>
          <LedgerBody>
            {visible.map((row) => (
              // 身份是行 id（spec 的 key 值，或 journal 的 siteId@ordinal）——它稳定，
              // 于是只有**新行**会播揭示动画，既有行原地更新不闪。
              <LedgerRow
                className={cn("hover:bg-hover", REVEAL_ANIMATION_CLASS)}
                data-testid="artifact-table-row"
                key={row.id}
              >
                {row.cells.map((cell, index) => (
                  <LedgerCell
                    className="max-w-56 truncate px-2 py-1 font-mono text-ui-xs text-foreground"
                    key={model.columns[index]?.field ?? index}
                    numeric={numericColumns[index]}
                    title={cell}
                  >
                    {cell}
                  </LedgerCell>
                ))}
              </LedgerRow>
            ))}
          </LedgerBody>
        </LedgerTable>
      </div>
    </div>
  );
});
