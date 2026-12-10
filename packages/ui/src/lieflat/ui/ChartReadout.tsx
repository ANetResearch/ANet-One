import type { ReactNode } from "react";
import { cn } from "@/components/lib/utils.js";

export type ChartReadoutRow = {
  key: string;
  swatch: ReactNode;
  label: string;
  value: string;
  detail?: string;
};

/**
 * 指针或键盘落点的读数框：沿用原图表提示框的表面（画布底色、细边、圆角），色标在两套主题里都可见；
 * 贴着落点一侧摆放，靠近右缘时翻到左侧。不接收指针事件，不遮挡命中。
 */
export function ChartReadout({
  title,
  rows,
  anchorX,
  containerWidth,
  className,
}: {
  title?: string;
  rows: readonly ChartReadoutRow[];
  anchorX: number;
  containerWidth: number;
  className?: string;
}) {
  if (!title && rows.length === 0) return null;
  const flip = anchorX > containerWidth / 2;
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute top-1 z-20 grid min-w-32 max-w-64 gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-ui-sm/relaxed text-foreground shadow-xl",
        "animate-in fade-in duration-quick ease-smooth-out motion-reduce:animate-none",
        className,
      )}
      data-testid="lieflat-readout"
      style={flip ? { right: containerWidth - anchorX + 12 } : { left: anchorX + 12 }}
    >
      {title ? <div className="truncate font-medium">{title}</div> : null}
      {rows.map((row) => (
        <div className="flex min-w-0 items-center gap-2" key={row.key}>
          {row.swatch}
          <div className="grid min-w-0 flex-1 gap-0.5">
            <div className="flex min-w-0 items-baseline justify-between gap-3">
              <span className="truncate text-foreground-subtle">{row.label}</span>
              <span className="shrink-0 font-mono font-medium tabular-nums">{row.value}</span>
            </div>
            {row.detail ? (
              <span className="font-mono text-foreground-subtle tabular-nums">{row.detail}</span>
            ) : null}
          </div>
        </div>
      ))}
    </div>
  );
}

/** 读数的朗读文本：键盘逐点移动时由屏幕阅读器礼貌播报。 */
export function ChartLiveText({ text }: { text: string }) {
  return (
    <div aria-atomic="true" aria-live="polite" className="sr-only">
      {text}
    </div>
  );
}

export function readoutSpeech(title: string | undefined, rows: readonly ChartReadoutRow[]): string {
  const parts = rows.map((row) =>
    [row.label, row.value, row.detail].filter((part) => part && part.length > 0).join(" "),
  );
  return [title, ...parts].filter((part) => part && part.length > 0).join(", ");
}
