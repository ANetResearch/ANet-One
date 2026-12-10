/**
 * 刻度环（lieflat Basics F4 Tick Donut）：百个刻度绕成一圈，一刻 = 1%，十二点钟为零、顺时针读；
 * 各段按灰阶 ladder 着墨，唯一主角用品牌红；每第十刻在内圈留一粒点作刻度尺。
 * 份额按最大余数法分成恰好 100 刻，极小份额可能不得刻（图例仍列出原值）。
 */

import { useCallback, useMemo, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { TickDonutProps, TickDonutSlice } from "@/lieflat/contract.js";
import { polar, sectorPath } from "@/lieflat/domain/markers.js";
import { allocateUnits } from "@/lieflat/domain/scale.js";
import { LIEFLAT_COLOR, lieflatJitter, lieflatToneColor } from "@/lieflat/domain/tokens.js";
import { ChartLiveText, ChartReadout, readoutSpeech } from "@/lieflat/ui/ChartReadout.js";
import { SeriesSwatch } from "@/lieflat/ui/SeriesSwatch.js";
import { useMeasuredWidth } from "@/lieflat/ui/useMeasuredWidth.js";
import { cn } from "@/components/lib/utils.js";

const UNITS = 100;
const SIZE = 200;
const CENTER = SIZE / 2;
const INNER = 62;
const DEGREES_PER_UNIT = 360 / UNITS;

type SliceGeometry = { slice: TickDonutSlice; start: number; units: number };

export function TickDonut({ slices, ariaLabel, formatShare, children, className }: TickDonutProps) {
  const [containerRef, width] = useMeasuredWidth<HTMLDivElement>(SIZE);
  const [active, setActive] = useState<{ index: number; x: number } | null>(null);

  const geometry = useMemo<SliceGeometry[]>(() => {
    const units = allocateUnits(
      slices.map((slice) => slice.share),
      UNITS,
    );
    let start = 0;
    return slices.map((slice, index) => {
      const entry = { slice, start, units: units[index] ?? 0 };
      start += entry.units;
      return entry;
    });
  }, [slices]);

  const ticks = useMemo(
    () =>
      geometry.flatMap(({ slice, start, units }, sliceIndex) =>
        Array.from({ length: units }, (_, offset) => {
          const unit = start + offset;
          const angle = unit * DEGREES_PER_UNIT - 90;
          const length = 16 + lieflatJitter(unit + 1, sliceIndex + 2) * 8;
          const [x1, y1] = polar(CENTER, CENTER, INNER, angle);
          const [x2, y2] = polar(CENTER, CENTER, INNER + length, angle);
          return { unit, sliceIndex, x1, y1, x2, y2, slice };
        }),
      ),
    [geometry],
  );

  const activeSlice = active === null ? undefined : slices[active.index];
  const rows = activeSlice
    ? [
        {
          key: activeSlice.key,
          swatch: (
            <SeriesSwatch
              tone={activeSlice.tone}
              variant="block"
              {...(activeSlice.emphasis ? { emphasis: true } : {})}
            />
          ),
          label: activeSlice.label,
          value: formatShare(activeSlice.share),
          ...(activeSlice.detail ? { detail: activeSlice.detail } : {}),
        },
      ]
    : [];

  const onPointerMove = useCallback((event: PointerEvent<SVGPathElement>, index: number) => {
    const rect = (
      event.currentTarget.ownerSVGElement ?? event.currentTarget
    ).getBoundingClientRect();
    setActive({ index, x: event.clientX - rect.left });
  }, []);

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      const count = slices.length;
      if (count === 0) return;
      const current = active?.index;
      let next: number | null;
      switch (event.key) {
        case "ArrowRight":
        case "ArrowDown":
          next = current === undefined ? 0 : (current + 1) % count;
          break;
        case "ArrowLeft":
        case "ArrowUp":
          next = current === undefined ? count - 1 : (current - 1 + count) % count;
          break;
        case "Home":
          next = 0;
          break;
        case "End":
          next = count - 1;
          break;
        case "Escape":
          next = null;
          break;
        default:
          return;
      }
      event.preventDefault();
      setActive(next === null ? null : { index: next, x: width / 2 });
    },
    [active, slices.length, width],
  );

  return (
    <div
      aria-label={ariaLabel}
      className={cn(
        "relative rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
        className,
      )}
      data-slot="lieflat-tick-donut"
      onBlur={() => setActive(null)}
      onKeyDown={onKeyDown}
      ref={containerRef}
      role="group"
      tabIndex={0}
    >
      <svg
        aria-hidden="true"
        className="relative z-20 size-full"
        focusable="false"
        onPointerLeave={() => setActive(null)}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
      >
        {ticks.map((tick) => (
          <line
            className="transition-opacity duration-quick ease-smooth-out motion-reduce:transition-none"
            key={tick.unit}
            opacity={active === null || active.index === tick.sliceIndex ? 1 : 0.3}
            stroke={
              tick.slice.emphasis ? LIEFLAT_COLOR.emphasis : lieflatToneColor(tick.slice.tone)
            }
            strokeWidth={1.6}
            x1={tick.x1}
            x2={tick.x2}
            y1={tick.y1}
            y2={tick.y2}
          />
        ))}
        {Array.from({ length: UNITS / 10 }, (_, index) => {
          const [x, y] = polar(CENTER, CENTER, INNER - 6, index * 10 * DEGREES_PER_UNIT - 90);
          return <circle cx={x} cy={y} fill={LIEFLAT_COLOR.faint} key={`rule-${index}`} r={0.9} />;
        })}
        {geometry.map(({ slice, start, units }, index) =>
          units > 0 ? (
            <path
              d={sectorPath(
                CENTER,
                CENTER,
                INNER - 10,
                SIZE / 2 - 2,
                start * DEGREES_PER_UNIT - 90 - DEGREES_PER_UNIT / 2,
                (start + units) * DEGREES_PER_UNIT - 90 - DEGREES_PER_UNIT / 2,
              )}
              data-slice={slice.key}
              fill="transparent"
              key={`hit-${slice.key}`}
              onPointerMove={(event) => onPointerMove(event, index)}
            />
          ) : null,
        )}
      </svg>
      {children ? (
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-8 text-center">
          {children}
        </div>
      ) : null}
      {activeSlice && active ? (
        <ChartReadout anchorX={active.x} containerWidth={width} rows={rows} />
      ) : null}
      <ChartLiveText text={activeSlice ? readoutSpeech(undefined, rows) : ""} />
    </div>
  );
}
