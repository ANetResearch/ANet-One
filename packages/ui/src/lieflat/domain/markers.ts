import type { LieflatMarker } from "@/lieflat/domain/tokens.js";

/** 点形路径（以 cx, cy 为中心、半径约 r）。cross 只有描边，其余实心。 */
export function markerPath(shape: LieflatMarker, cx: number, cy: number, r: number): string {
  const f = (value: number) => Number(value.toFixed(2));
  switch (shape) {
    case "circle":
      return `M${f(cx - r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;
    case "cross":
      return `M${f(cx - r)} ${f(cy - r)}L${f(cx + r)} ${f(cy + r)}M${f(cx + r)} ${f(cy - r)}L${f(cx - r)} ${f(cy + r)}`;
    case "diamond": {
      const d = r * 1.25;
      return `M${f(cx)} ${f(cy - d)}L${f(cx + d)} ${f(cy)}L${f(cx)} ${f(cy + d)}L${f(cx - d)} ${f(cy)}Z`;
    }
    case "square": {
      const d = r * 0.9;
      return `M${f(cx - d)} ${f(cy - d)}H${f(cx + d)}V${f(cy + d)}H${f(cx - d)}Z`;
    }
    case "triangle": {
      const d = r * 1.2;
      return `M${f(cx)} ${f(cy - d)}L${f(cx + d)} ${f(cy + d * 0.8)}H${f(cx - d)}Z`;
    }
    case "star": {
      const points: string[] = [];
      for (let index = 0; index < 10; index += 1) {
        const radius = index % 2 === 0 ? r * 1.3 : r * 0.55;
        const angle = -Math.PI / 2 + (index * Math.PI) / 5;
        points.push(`${f(cx + radius * Math.cos(angle))} ${f(cy + radius * Math.sin(angle))}`);
      }
      return `M${points.join("L")}Z`;
    }
  }
}

/** 环形刻度的端点（lieflat `pol`）：角度以度计，0° 指向三点钟，顺时针。 */
export function polar(cx: number, cy: number, radius: number, degrees: number): [number, number] {
  const radians = (degrees * Math.PI) / 180;
  return [cx + radius * Math.cos(radians), cy + radius * Math.sin(radians)];
}

/** 扇形热区（lieflat `sect`）：只用作指针命中，不可见。 */
export function sectorPath(
  cx: number,
  cy: number,
  inner: number,
  outer: number,
  startDeg: number,
  endDeg: number,
): string {
  if (endDeg - startDeg >= 359.99) {
    // 整圈：拆成两个半环，否则起止点重合，弧线退化为零长度。
    const middle = startDeg + 180;
    return `${sectorPath(cx, cy, inner, outer, startDeg, middle)}${sectorPath(cx, cy, inner, outer, middle, startDeg + 359.98)}`;
  }
  const large = endDeg - startDeg > 180 ? 1 : 0;
  const [xa, ya] = polar(cx, cy, outer, startDeg);
  const [xb, yb] = polar(cx, cy, outer, endDeg);
  const [xc, yc] = polar(cx, cy, inner, endDeg);
  const [xd, yd] = polar(cx, cy, inner, startDeg);
  return `M${xa} ${ya}A${outer} ${outer} 0 ${large} 1 ${xb} ${yb}L${xc} ${yc}A${inner} ${inner} 0 ${large} 0 ${xd} ${yd}Z`;
}
