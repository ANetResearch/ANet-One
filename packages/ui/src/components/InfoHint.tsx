import { InfoIcon } from "lucide-react";
import { useId, type ReactNode } from "react";

import { cn } from "@/components/lib/utils.js";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";

/**
 * 说明文字的统一呈现：标题旁的 (i) 按钮，悬停或键盘聚焦时显示说明。界面上只留标题、状态、数值与操作，
 * 解释性文字一律放在这里。说明以隐藏元素留在页面中，作为按钮的 aria-describedby，不依赖提示框是否打开；
 * 隐藏元素不计入所在标题的无障碍名称，标题读出时不带说明。
 */
export function InfoHint({
  children,
  label,
  side = "top",
  className,
}: {
  readonly children: ReactNode;
  /** 按钮的无障碍名称；缺省为「说明」。 */
  readonly label?: string;
  readonly side?: "top" | "right" | "bottom" | "left";
  readonly className?: string;
}) {
  const { intl } = useANetOneIntl();
  const id = useId();
  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            data-slot="info-hint"
            aria-label={label ?? intl.formatMessage({ id: "common.moreInfo" })}
            aria-describedby={id}
            className={cn(
              "inline-flex size-4 shrink-0 cursor-help items-center justify-center rounded-full align-[-3px] text-foreground-subtle opacity-70 transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused",
              className,
            )}
          >
            <InfoIcon className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </TooltipTrigger>
        <TooltipContent
          side={side}
          sideOffset={6}
          aria-hidden="true"
          className="block max-w-[320px] text-left leading-5 whitespace-normal"
        >
          {children}
        </TooltipContent>
      </Tooltip>
      <span id={id} hidden>
        {children}
      </span>
    </>
  );
}

/** 标题与它的说明：标题文字之后紧跟 (i)。没有说明时只有标题。 */
export function TitleWithHint({
  children,
  hint,
  className,
}: {
  readonly children: ReactNode;
  readonly hint?: ReactNode;
  readonly className?: string;
}) {
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-1.5", className)}>
      <span className="min-w-0">{children}</span>
      {hint ? <InfoHint>{hint}</InfoHint> : null}
    </span>
  );
}
