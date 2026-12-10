/**
 * 账本表（lieflat-charts 报告模板里的 `table.log`）：表头一条实线，行间点线，数字右对齐且等宽，
 * 合计行上方再一条实线。只给规则与排版，行高、字号与滚动容器由各表自己决定，
 * 因此现有的窄布局、吸顶表头与虚拟滚动不受影响。
 *
 * 规则写在单元格上（而不是行上），`border-collapse` 与 `border-separate` 两种表都适用。
 */

import type { ComponentProps } from "react";
import { cn } from "@/components/lib/utils.js";

export const LEDGER_CLASS = {
  table: "w-full border-collapse text-left",
  /** 表头：次级文字、半粗、轻字距，下方一条实线。 */
  head: "border-b border-solid border-foreground-subtle font-semibold tracking-[0.02em] text-foreground-subtle",
  /** 正文单元格：下方一条点线。 */
  cell: "border-b border-dotted border-border",
  /** 最后一行不画分隔线（外框或留白已经收边）。 */
  body: "[&>tr:last-child>td]:border-b-0",
  /** 数字列：右对齐、等宽数字。 */
  numeric: "text-right tabular-nums",
  /** 合计行：上方一条实线、半粗。 */
  total:
    "[&>td]:border-t [&>td]:border-solid [&>td]:border-t-foreground-subtle [&>td]:font-semibold",
} as const;

export function LedgerTable({ className, ...props }: ComponentProps<"table">) {
  return (
    <table className={cn(LEDGER_CLASS.table, className)} data-slot="ledger-table" {...props} />
  );
}

export function LedgerHeader({ className, ...props }: ComponentProps<"thead">) {
  return <thead className={className} data-slot="ledger-header" {...props} />;
}

export function LedgerBody({ className, ...props }: ComponentProps<"tbody">) {
  return <tbody className={cn(LEDGER_CLASS.body, className)} data-slot="ledger-body" {...props} />;
}

export function LedgerRow({
  total = false,
  className,
  ...props
}: ComponentProps<"tr"> & { total?: boolean }) {
  return (
    <tr className={cn(total && LEDGER_CLASS.total, className)} data-slot="ledger-row" {...props} />
  );
}

export function LedgerHead({
  numeric = false,
  className,
  scope = "col",
  ...props
}: ComponentProps<"th"> & { numeric?: boolean }) {
  return (
    <th
      className={cn(LEDGER_CLASS.head, numeric && LEDGER_CLASS.numeric, className)}
      data-slot="ledger-head"
      scope={scope}
      {...props}
    />
  );
}

export function LedgerCell({
  numeric = false,
  className,
  ...props
}: ComponentProps<"td"> & { numeric?: boolean }) {
  return (
    <td
      className={cn(LEDGER_CLASS.cell, numeric && LEDGER_CLASS.numeric, className)}
      data-slot="ledger-cell"
      {...props}
    />
  );
}
