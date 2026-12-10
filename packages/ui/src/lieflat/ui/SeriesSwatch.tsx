import type { SeriesSwatchProps } from "@/lieflat/contract.js";
import { markerPath } from "@/lieflat/domain/markers.js";
import {
  LIEFLAT_COLOR,
  lieflatColor,
  lieflatToneDash,
  lieflatToneMarker,
} from "@/lieflat/domain/tokens.js";
import { cn } from "@/components/lib/utils.js";

/**
 * 图例色标：与图里的画法一致。line = 该级的线型与点形；block = 三根刻度（环与条的单位）。
 * 纯装饰（aria-hidden），身份由旁边的文字给出。
 */
export function SeriesSwatch({ tone, variant = "line", emphasis, className }: SeriesSwatchProps) {
  const color = lieflatColor(emphasis ? "emphasis" : tone);
  if (variant === "block") {
    return (
      <svg
        aria-hidden="true"
        className={cn("shrink-0", className)}
        height={10}
        viewBox="0 0 8 10"
        width={8}
      >
        {[1, 4, 7].map((x) => (
          <line key={x} stroke={color} strokeWidth={1.4} x1={x} x2={x} y1={0.5} y2={9.5} />
        ))}
      </svg>
    );
  }
  const shapeTone = typeof tone === "number" ? tone : 0;
  const marker = lieflatToneMarker(shapeTone);
  return (
    <svg
      aria-hidden="true"
      className={cn("shrink-0", className)}
      height={10}
      viewBox="0 0 18 10"
      width={18}
    >
      <line
        stroke={color}
        strokeDasharray={lieflatToneDash(shapeTone)}
        strokeWidth={1.5}
        x1={0}
        x2={18}
        y1={5}
        y2={5}
      />
      <path
        d={markerPath(marker, 9, 5, 2.6)}
        fill={marker === "cross" ? "none" : color}
        stroke={marker === "cross" ? color : LIEFLAT_COLOR.paper}
        strokeWidth={marker === "cross" ? 1.3 : 0.8}
      />
    </svg>
  );
}
