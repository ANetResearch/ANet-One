"use client";

import { useEffect, useRef, useState, type ComponentPropsWithoutRef } from "react";
import { useReducedMotion } from "motion/react";
import { cn } from "@/components/lib/utils.js";
import { formatRunningWorkDuration } from "@/lib/workDuration.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";

export interface ChatLoadingProps extends ComponentPropsWithoutRef<"div"> {
  loading: boolean;
  initialElapsedMs?: number;
  size?: "default" | "sm";
}

// 3×3 方形节点，取 ANet 标志里方形节点的造型；标志本身不重绘（DESIGN.md）。
// 节点沿对角线依次点亮：相邻对角线相差 150 ms，单个节点 250 ms 亮起、250 ms 回落，用品牌缓动曲线。
const NODE_SIZE = 4;
const NODE_POSITIONS = [1, 6, 11] as const;
export const CHAT_LOADING_NODES = NODE_POSITIONS.flatMap((y, row) =>
  NODE_POSITIONS.map((x, column) => ({ x, y, diagonal: row + column })),
);
const NODE_STEP_MS = 150;
const NODE_CYCLE_MS = 1000;
const NODE_REST_OPACITY = 0.25;
const NODE_STATIC_OPACITY = 0.6;
const BRAND_EASE_SPLINE = "0.22 1 0.36 1";

/** “工作中”指示：中性 3×3 节点网格；减少动态效果时静止显示。 */
export function ChatLoadingIndicator() {
  const reducedMotion = useReducedMotion() === true;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      data-chat-loading-indicator="node-grid"
      className="size-4 shrink-0 text-brand"
    >
      {CHAT_LOADING_NODES.map(({ x, y, diagonal }) => (
        <rect
          key={`${x}:${y}`}
          x={x}
          y={y}
          width={NODE_SIZE}
          height={NODE_SIZE}
          rx={1}
          fill="currentColor"
          opacity={reducedMotion ? NODE_STATIC_OPACITY : NODE_REST_OPACITY}
        >
          {reducedMotion ? null : (
            <animate
              attributeName="opacity"
              values={`${NODE_REST_OPACITY};1;${NODE_REST_OPACITY};${NODE_REST_OPACITY}`}
              keyTimes="0;0.25;0.5;1"
              calcMode="spline"
              keySplines={`${BRAND_EASE_SPLINE};${BRAND_EASE_SPLINE};0 0 1 1`}
              dur={`${NODE_CYCLE_MS}ms`}
              begin={`${diagonal * NODE_STEP_MS}ms`}
              repeatCount="indefinite"
            />
          )}
        </rect>
      ))}
    </svg>
  );
}

export function ChatLoading({
  loading,
  initialElapsedMs = 0,
  className,
  size: _size,
  ...props
}: ChatLoadingProps) {
  const { intl, locale } = useANetOneIntl();
  const [elapsedMs, setElapsedMs] = useState(initialElapsedMs);
  const baselineRef = useRef<{ elapsedMs: number; startedAt: number } | null>(null);
  useEffect(() => {
    if (!loading) {
      baselineRef.current = null;
      return;
    }
    const now = performance.now();
    const previous = baselineRef.current;
    baselineRef.current = {
      elapsedMs: Math.max(
        initialElapsedMs,
        previous ? previous.elapsedMs + now - previous.startedAt : 0,
      ),
      startedAt: now,
    };
  }, [loading, initialElapsedMs]);
  useEffect(() => {
    if (!loading) return;
    // 上游耗时频繁变化曾反复取消计时器，导致回调饿死；校准基准与刷新生命周期分离。
    const tick = () => {
      const baseline = baselineRef.current;
      if (baseline) setElapsedMs(baseline.elapsedMs + performance.now() - baseline.startedAt);
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [loading]);
  if (!loading) return null;
  return (
    <div
      role="status"
      aria-label={intl.formatMessage({ id: "common.loading" })}
      data-anet-one-chat-loading-animate="true"
      {...props}
      className={cn("inline-flex w-fit items-center gap-2", className)}
    >
      {/* 与摘要保持相同的 16px 图标槽，替换动效时不改变文字对齐。 */}
      <span data-chat-loading-icon className="flex size-4 shrink-0 items-center justify-center">
        <ChatLoadingIndicator />
      </span>
      <span className="animated-gradient-text animated-gradient-text-foreground text-ui-base font-normal motion-reduce:animate-none!">
        {intl.formatMessage({ id: "chat.loading.working" })}
      </span>
      <span
        aria-hidden="true"
        className="font-mono text-ui-caption tabular-nums text-foreground-subtle"
      >
        {formatRunningWorkDuration(
          elapsedMs,
          (descriptor) => intl.formatMessage(descriptor),
          locale,
        )}
      </span>
    </div>
  );
}
