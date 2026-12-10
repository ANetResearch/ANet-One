/**
 * 刻度条（lieflat Basics F5 Tick Rows 与 F11 Tick Gauge 的横向形态）：一刻 = 一个单位（默认 1%），
 * 着墨的刻度按段取灰阶、长而实；余下的刻度短而淡，每第十刻略高，读作刻度尺。
 * 份额按最大余数法分成整数刻，合计不超过总刻数；有值的段至少一刻，读数不会被取整吃掉。
 */

import { useMemo } from "react";
import type { TickBarProps } from "@/lieflat/contract.js";
import { allocateUnits } from "@/lieflat/domain/scale.js";
import { LIEFLAT_COLOR, lieflatColor } from "@/lieflat/domain/tokens.js";
import { cn } from "@/components/lib/utils.js";

export function TickBar({
  segments,
  units = 100,
  height = 12,
  ariaLabel,
  className,
}: TickBarProps) {
  const ticks = useMemo(() => {
    const positive = segments.filter((segment) => segment.share > 0).length;
    const inked = Math.min(
      units,
      Math.max(
        positive,
        Math.round(segments.reduce((sum, segment) => sum + Math.max(0, segment.share), 0) * units),
      ),
    );
    const counts = allocateUnits(
      segments.map((segment) => segment.share),
      inked,
      { atLeastOne: true },
    );
    const colors: string[] = [];
    segments.forEach((segment, index) => {
      const color = lieflatColor(segment.tone);
      for (let k = 0; k < (counts[index] ?? 0); k += 1) colors.push(color);
    });
    return Array.from({ length: units }, (_, index) => colors[index] ?? null);
  }, [segments, units]);

  return (
    <svg
      aria-hidden={ariaLabel ? undefined : "true"}
      aria-label={ariaLabel}
      className={cn("block w-full", className)}
      data-slot="lieflat-tick-bar"
      focusable="false"
      height={height}
      preserveAspectRatio="none"
      role={ariaLabel ? "img" : undefined}
      viewBox={`0 0 ${units} ${height}`}
    >
      {ticks.map((color, index) => {
        const x = index + 0.5;
        if (color) {
          return (
            <line
              key={index}
              stroke={color}
              strokeWidth={1}
              vectorEffect="non-scaling-stroke"
              x1={x}
              x2={x}
              y1={0}
              y2={height}
            />
          );
        }
        const tall = (index + 1) % 10 === 0;
        return (
          <line
            key={index}
            stroke={tall ? LIEFLAT_COLOR.faint : LIEFLAT_COLOR.grid}
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
            x1={x}
            x2={x}
            y1={height * (tall ? 0.35 : 0.6)}
            y2={height}
          />
        );
      })}
    </svg>
  );
}
