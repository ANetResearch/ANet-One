/**
 * 发丝坐标图的各层 SVG：账本横线与刻度、日历地板、折线、横档柱、铅垂散点、参考线、峰值与落点。
 * 画法取自 lieflat-charts Basics（F1 Rung Bars、F2 Hairline Line、F8 Plumb Scatter）。
 */

import type { HairlinePoint, HairlineSeries } from "@/lieflat/contract.js";
import { type HairlineLayout, seriesValue } from "@/lieflat/domain/hairlineLayout.js";
import { markerPath } from "@/lieflat/domain/markers.js";
import { estimateTextWidth } from "@/lieflat/domain/scale.js";
import {
  LIEFLAT_COLOR,
  LIEFLAT_REVEAL_CLASS,
  lieflatJitter,
  lieflatToneColor,
  lieflatToneDash,
  lieflatToneMarker,
} from "@/lieflat/domain/tokens.js";

/** 日历地板（一点一刻）最多画这么多刻；再多就只剩一条地板线。 */
const MAX_FLOOR_TICKS = 120;
/** 横档间距（像素）：柱身是一格格横档，远看是柱，近看是梯。 */
const RUNG_PITCH = 3;
/** 每档宽度低于这个值时退化为一根发丝棒（lieflat L3 Barcode Lollipop）。 */
const MIN_RUNG_WIDTH = 5;
/** 铅垂线只在点不多时画：成百上千根垂线只是噪声。 */
const MAX_PLUMB_POINTS = 60;
/** 峰值标注的字号（text-ui-xs）：只用于把标注收进画布。 */
const PEAK_FONT_PX = 11;

const HALO_STYLE = {
  paintOrder: "stroke",
  stroke: LIEFLAT_COLOR.paper,
  strokeWidth: 3,
  strokeLinejoin: "round",
} as const;

export function LedgerGrid({
  layout,
  showYAxis,
  compact,
}: {
  layout: HairlineLayout;
  showYAxis: boolean;
  compact: boolean;
}) {
  if (compact) return null;
  const { plot } = layout;
  return (
    <g>
      {layout.yTicks.map((tick) =>
        Math.abs(tick.y - plot.bottom) < 0.5 ? null : (
          <line
            key={`grid-${tick.value}`}
            stroke={LIEFLAT_COLOR.grid}
            strokeDasharray="1 3"
            strokeWidth={1}
            x1={plot.left}
            x2={plot.right}
            y1={tick.y}
            y2={tick.y}
          />
        ),
      )}
      {showYAxis
        ? layout.yTicks.map((tick) => (
            <text
              className="text-ui-sm tabular-nums"
              dominantBaseline="middle"
              fill={LIEFLAT_COLOR.muted}
              key={`ytick-${tick.value}`}
              textAnchor="end"
              x={plot.left - 6}
              y={tick.y}
            >
              {tick.label}
            </text>
          ))
        : null}
      <line
        stroke={LIEFLAT_COLOR.grid}
        strokeWidth={1}
        x1={plot.left}
        x2={plot.right}
        y1={plot.bottom + 0.5}
        y2={plot.bottom + 0.5}
      />
    </g>
  );
}

/** 日历地板：每个读数在地板上一根短刻，有数没数都在场（lieflat「日历诚实」）。 */
export function CalendarFloor({ layout }: { layout: HairlineLayout }) {
  if (layout.xs.length > MAX_FLOOR_TICKS) return null;
  const y = layout.plot.bottom;
  const d = layout.xs.map((x) => `M${x.toFixed(2)} ${y}v-5`).join("");
  return <path d={d} stroke={LIEFLAT_COLOR.grid} strokeWidth={1} />;
}

export function XAxisLabels({ layout, height }: { layout: HairlineLayout; height: number }) {
  return (
    <g>
      {layout.xLabels.map((label, index) => (
        <text
          className="text-ui-sm"
          fill={LIEFLAT_COLOR.muted}
          key={`x-${index}-${label.label}`}
          textAnchor="middle"
          x={label.x}
          y={height - 5}
        >
          {label.label}
        </text>
      ))}
    </g>
  );
}

function Marker({
  tone,
  x,
  y,
  r,
  color,
  className,
}: {
  tone: number;
  x: number;
  y: number;
  r: number;
  color: string;
  className?: string;
}) {
  const shape = lieflatToneMarker(tone);
  return (
    <path
      className={className}
      d={markerPath(shape, x, y, r)}
      fill={shape === "cross" ? "none" : color}
      stroke={shape === "cross" ? color : "none"}
      strokeWidth={shape === "cross" ? 1.3 : 0}
    />
  );
}

export function LineMarks({
  layout,
  series,
  points,
  dots,
  compact,
}: {
  layout: HairlineLayout;
  series: readonly HairlineSeries[];
  points: readonly HairlinePoint[];
  dots: boolean;
  compact: boolean;
}) {
  return (
    <g>
      {series.map((entry) => {
        const color = lieflatToneColor(entry.tone);
        const segments: string[] = [];
        const lonely: { id: string | number; x: number; y: number }[] = [];
        // 空值断开折线（不跨空连线）；只有一个点的段画成单点，否则它在图上不可见。
        let d = "";
        let first: { id: string | number; x: number; y: number } | null = null;
        let count = 0;
        const close = () => {
          if (count === 1 && first) lonely.push(first);
          else if (count > 1) segments.push(d);
          d = "";
          first = null;
          count = 0;
        };
        for (let index = 0; index < points.length; index += 1) {
          const point = points[index]!;
          const value = seriesValue(point, entry.key);
          if (value === null) {
            close();
            continue;
          }
          const x = layout.xs[index]!;
          const y = layout.y(value);
          const command = `${x.toFixed(2)} ${y.toFixed(2)}`;
          if (count === 0) first = { id: point.id, x, y };
          d = count === 0 ? `M${command}` : `${d}L${command}`;
          count += 1;
        }
        close();
        return (
          <g key={entry.key}>
            {segments.map((d, index) => (
              <path
                d={d}
                fill="none"
                key={`seg-${index}`}
                stroke={color}
                strokeDasharray={lieflatToneDash(entry.tone)}
                strokeLinejoin="round"
                strokeWidth={compact ? 1.5 : 1.25}
              />
            ))}
            {(dots ? points : []).map((point, index) => {
              const value = seriesValue(point, entry.key);
              if (value === null) return null;
              return (
                <Marker
                  className={LIEFLAT_REVEAL_CLASS}
                  color={color}
                  key={`dot-${point.id}`}
                  r={compact ? 1.8 : 2.2}
                  tone={entry.tone}
                  x={layout.xs[index]!}
                  y={layout.y(value)}
                />
              );
            })}
            {dots
              ? null
              : lonely.map((dot) => (
                  <Marker
                    color={color}
                    key={`lonely-${dot.id}`}
                    r={1.8}
                    tone={entry.tone}
                    x={dot.x}
                    y={dot.y}
                  />
                ))}
          </g>
        );
      })}
    </g>
  );
}

export function RungMarks({
  layout,
  series,
  points,
}: {
  layout: HairlineLayout;
  series: readonly HairlineSeries[];
  points: readonly HairlinePoint[];
}) {
  const count = Math.max(1, series.length);
  const inner = layout.band * 0.72;
  const barWidth = Math.min(28, inner / count);
  const zeroY = layout.floorY;
  return (
    <g>
      {points.map((point, pointIndex) => {
        const center = layout.xs[pointIndex]!;
        const start = center - (barWidth * count) / 2;
        return (
          <g className={LIEFLAT_REVEAL_CLASS} key={`bar-${point.id}`}>
            {series.map((entry, seriesIndex) => {
              const value = seriesValue(point, entry.key);
              if (value === null) return null;
              const color = lieflatToneColor(entry.tone);
              const x = start + barWidth * (seriesIndex + 0.5);
              const top = layout.y(value);
              if (barWidth < MIN_RUNG_WIDTH) {
                return (
                  <line
                    key={entry.key}
                    stroke={color}
                    strokeWidth={Math.max(0.8, Math.min(1.2, barWidth - 0.4))}
                    x1={x}
                    x2={x}
                    y1={zeroY}
                    y2={top}
                  />
                );
              }
              const half = barWidth / 2 - 0.75;
              const direction = top <= zeroY ? -1 : 1;
              const span = Math.abs(zeroY - top);
              const rungCount = Math.floor(span / RUNG_PITCH);
              let d = "";
              for (let k = 1; k <= rungCount; k += 1) {
                const y = zeroY + direction * k * RUNG_PITCH;
                const length =
                  half * (0.8 + lieflatJitter(k + 1, pointIndex * 7 + seriesIndex + 2) * 0.2);
                d += `M${(x - length).toFixed(2)} ${y.toFixed(2)}h${(length * 2).toFixed(2)}`;
              }
              return (
                <g key={entry.key}>
                  {d ? (
                    <path
                      d={d}
                      opacity={0.75}
                      stroke={color}
                      strokeDasharray={lieflatToneDash(entry.tone)}
                      strokeWidth={1}
                    />
                  ) : null}
                  {/* 顶档：长度契约的终点，画在精确数值处，满宽、略粗。 */}
                  <line
                    stroke={color}
                    strokeWidth={1.5}
                    x1={x - half}
                    x2={x + half}
                    y1={top}
                    y2={top}
                  />
                </g>
              );
            })}
          </g>
        );
      })}
    </g>
  );
}

export function PlumbMarks({
  layout,
  series,
  points,
  compact,
}: {
  layout: HairlineLayout;
  series: readonly HairlineSeries[];
  points: readonly HairlinePoint[];
  compact: boolean;
}) {
  const plumb = !compact && points.length * series.length <= MAX_PLUMB_POINTS;
  return (
    <g>
      {series.map((entry) => {
        const color = lieflatToneColor(entry.tone);
        return (
          <g key={entry.key}>
            {points.map((point, index) => {
              const value = seriesValue(point, entry.key);
              if (value === null) return null;
              const x = layout.xs[index]!;
              const y = layout.y(value);
              return (
                <g className={LIEFLAT_REVEAL_CLASS} key={`pt-${point.id}`}>
                  {plumb ? (
                    <line
                      opacity={0.6}
                      stroke={LIEFLAT_COLOR.faint}
                      strokeWidth={0.6}
                      x1={x}
                      x2={x}
                      y1={layout.plot.bottom}
                      y2={y}
                    />
                  ) : null}
                  <Marker color={color} r={compact ? 2 : 2.8} tone={entry.tone} x={x} y={y} />
                </g>
              );
            })}
          </g>
        );
      })}
    </g>
  );
}

export function BaselineMark({
  layout,
  value,
  label,
}: {
  layout: HairlineLayout;
  value: number;
  label: string;
}) {
  const y = layout.y(value);
  if (!Number.isFinite(y) || y < layout.plot.top - 0.5 || y > layout.plot.bottom + 0.5) return null;
  return (
    <g>
      <line
        stroke={LIEFLAT_COLOR.faint}
        strokeDasharray="4 4"
        strokeWidth={1}
        x1={layout.plot.left}
        x2={layout.plot.right}
        y1={y}
        y2={y}
      />
      <text
        className="text-ui-xs"
        fill={LIEFLAT_COLOR.muted}
        style={HALO_STYLE}
        textAnchor="end"
        x={layout.plot.right - 2}
        y={y - 4}
      >
        {label}
      </text>
    </g>
  );
}

/** 峰值：放大的点与一行数值。整张图只有这一个主角。 */
export function PeakMark({
  layout,
  series,
  label,
  emphasis,
  width,
}: {
  layout: HairlineLayout;
  series: HairlineSeries;
  label: string;
  emphasis: boolean;
  width: number;
}) {
  const peak = layout.peak;
  if (!peak) return null;
  const x = layout.xs[peak.pointIndex]!;
  const y = layout.y(peak.value);
  const color = emphasis ? LIEFLAT_COLOR.emphasis : LIEFLAT_COLOR.ink;
  const halfLabel = Math.min(width / 2, estimateTextWidth(label, PEAK_FONT_PX) / 2 + 2);
  const labelX = Math.min(Math.max(x, halfLabel), width - halfLabel);
  return (
    <g data-testid="lieflat-peak">
      <circle cx={x} cy={y} fill={color} r={4} />
      <text
        className="text-ui-xs font-semibold tabular-nums"
        fill={color}
        style={HALO_STYLE}
        textAnchor="middle"
        x={labelX}
        y={Math.max(10, y - 9)}
      >
        {label}
      </text>
      <title>{`${series.label} ${label}`}</title>
    </g>
  );
}

/** 落点：一根竖向发丝与每条序列上的空心圈。 */
export function ActiveMark({
  layout,
  series,
  point,
  index,
}: {
  layout: HairlineLayout;
  series: readonly HairlineSeries[];
  point: HairlinePoint;
  index: number;
}) {
  const x = layout.xs[index]!;
  return (
    <g pointerEvents="none">
      <line
        stroke={LIEFLAT_COLOR.faint}
        strokeDasharray="2 3"
        strokeWidth={1}
        x1={x}
        x2={x}
        y1={layout.plot.top}
        y2={layout.plot.bottom}
      />
      {series.map((entry) => {
        const value = seriesValue(point, entry.key);
        if (value === null) return null;
        return (
          <circle
            cx={x}
            cy={layout.y(value)}
            fill="none"
            key={entry.key}
            r={5}
            stroke={LIEFLAT_COLOR.ink}
            strokeWidth={1}
          />
        );
      })}
    </g>
  );
}
