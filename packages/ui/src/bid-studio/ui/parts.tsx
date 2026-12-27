import type { ReactNode } from "react";
import { FileText } from "lucide-react";
import { cn } from "@/components/lib/utils.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1">
      <span className="text-ui-sm text-foreground">{label}</span>
      {children}
      {hint ? <span className="text-ui-xs text-foreground-subtle">{hint}</span> : null}
    </label>
  );
}

export function FilePick({
  label,
  hint,
  file,
  onPick,
  testId,
}: {
  label: string;
  hint?: string;
  file: File | null;
  onPick: (file: File | null) => void;
  testId: string;
}) {
  const { intl } = useANetOneIntl();
  return (
    <Field label={label} hint={hint}>
      <span className="flex h-8 min-w-0 cursor-pointer items-center gap-2 rounded-md border border-border bg-input px-2 text-ui-base hover:border-border-hover focus-within:border-ring">
        <FileText className="size-4 shrink-0 text-foreground-subtle" aria-hidden="true" />
        <span
          className={cn(
            "min-w-0 flex-1 truncate",
            file ? "text-foreground" : "text-foreground-subtle",
          )}
        >
          {file?.name ?? intl.formatMessage({ id: "bidStudio.file.choose" })}
        </span>
        <input
          type="file"
          accept=".pdf,.docx,.txt,.md"
          className="sr-only"
          data-testid={testId}
          onChange={(event) => onPick(event.target.files?.[0] ?? null)}
        />
      </span>
    </Field>
  );
}

export function Panel({
  title,
  action,
  children,
  testId,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  testId?: string;
}) {
  return (
    <section className="flex min-w-0 flex-col gap-2" data-testid={testId}>
      <div className="flex min-h-8 items-center justify-between gap-3">
        <h3 className="text-ui-base font-semibold text-foreground">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-ui-sm text-foreground-subtle">
      {children}
    </p>
  );
}

export function Stat({
  label,
  value,
  note,
}: {
  label: string;
  value: ReactNode;
  note?: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 rounded-lg border border-border px-3 py-2">
      <span className="text-ui-xs text-foreground-subtle">{label}</span>
      <span className="truncate text-ui-lg font-semibold text-foreground tabular-nums">
        {value}
      </span>
      {note ? <span className="text-ui-xs text-foreground-subtle">{note}</span> : null}
    </div>
  );
}

const CELL = "px-3 py-1.5 text-left align-top";

export function DataTable({
  head,
  rows,
  numeric = [],
}: {
  head: readonly string[];
  rows: readonly { readonly key: string; readonly cells: readonly ReactNode[] }[];
  /** 右对齐的列。 */
  numeric?: readonly number[];
}) {
  const align = (index: number) => (numeric.includes(index) ? "text-right tabular-nums" : "");
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full border-collapse text-ui-sm">
        <thead>
          <tr className="border-b border-border text-foreground-subtle">
            {head.map((title, index) => (
              <th
                key={title || index}
                scope="col"
                className={cn(CELL, "font-medium", align(index))}
              >
                {title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row) => (
            <tr key={row.key}>
              {row.cells.map((cell, index) => (
                <td
                  key={head[index] || "actions"}
                  className={cn(CELL, "text-foreground", align(index))}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
