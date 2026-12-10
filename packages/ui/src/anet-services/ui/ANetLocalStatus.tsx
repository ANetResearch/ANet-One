import type { ReactNode } from "react";
import { StatusDot } from "@/settings/StatusDot.js";
import type { ANetStatusShape } from "@/anet-services/domain/inference.js";

const TONE = { solid: "green", secondary: "amber", hollow: "red" } as const;

/** 状态的形状：实心点、次要色实心点、空心圈或转圈；旁边的文字说明含义，不只靠颜色。 */
export function ANetLocalStatus({
  shape,
  children,
  testId,
}: {
  shape: ANetStatusShape;
  children: ReactNode;
  testId?: string;
}) {
  return (
    <span
      className="inline-flex min-w-0 items-center gap-2"
      data-testid={testId}
      data-shape={shape}
    >
      {shape === "spinner" ? <StatusDot tone="muted" spinning /> : <StatusDot tone={TONE[shape]} />}
      <span className="min-w-0 truncate">{children}</span>
    </span>
  );
}

/** 标签与值（dl 中的一项）。 */
export function ANetLocalField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-ui-sm text-foreground-subtle">{label}</dt>
      <dd className="flex min-w-0 items-center gap-1.5 text-ui-base text-foreground">{children}</dd>
    </div>
  );
}
