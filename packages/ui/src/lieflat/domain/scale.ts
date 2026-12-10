/**
 * 坐标、刻度与单位分配的纯函数。不含 React、DOM 或计时器：同一份输入永远得到同一张图。
 */

/** 1、2、5 × 10^n 的「好看」步长，与常见图表库的刻度一致。 */
export function niceStep(rawStep: number): number {
  if (!Number.isFinite(rawStep) || rawStep <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(rawStep));
  const fraction = rawStep / power;
  // 取最接近的好看步长（阈值为相邻两档的几何中点），刻度数因此贴近所求。
  const nice =
    fraction >= Math.sqrt(50) ? 10 : fraction >= Math.sqrt(10) ? 5 : fraction >= Math.SQRT2 ? 2 : 1;
  return nice * power;
}

/** 步长的小数位数：刻度值按它取整，避免 0.30000000000000004 这类浮点尾巴。 */
function stepDecimals(step: number): number {
  if (step >= 1) return 0;
  return Math.min(12, Math.ceil(-Math.log10(step) - 1e-9));
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export type LinearAxis = { domain: [number, number]; ticks: number[] };

/**
 * 线性轴：把 [min, max] 扩到整步长，刻度约 `count` 个。
 * `includeZero` 对应柱的契约（长度 ∝ 数值，柱不断轴）与常见库的默认定义域 [0, auto]。
 */
export function linearAxis(
  min: number,
  max: number,
  { count = 5, includeZero = true }: { count?: number; includeZero?: boolean } = {},
): LinearAxis {
  let lo = includeZero ? Math.min(0, min) : min;
  let hi = includeZero ? Math.max(0, max) : max;
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) {
    lo = 0;
    hi = 1;
  }
  if (lo === hi) {
    const pad = lo === 0 ? 1 : Math.abs(lo) * 0.5;
    lo = includeZero && lo >= 0 ? 0 : lo - pad;
    hi = hi + pad;
  }
  const step = niceStep((hi - lo) / Math.max(1, count - 1));
  const decimals = stepDecimals(step);
  const start = roundTo(Math.floor(lo / step + 1e-9) * step, decimals);
  const end = roundTo(Math.ceil(hi / step - 1e-9) * step, decimals);
  const ticks: number[] = [];
  for (let value = start, guard = 0; value <= end + step / 2 && guard < 100; guard += 1) {
    ticks.push(roundTo(value, decimals));
    value = start + (guard + 1) * step;
  }
  return { domain: [start, end], ticks };
}

/** 固定定义域的线性刻度（不扩展定义域）：用于调用方已经给出上下限的图。 */
export function linearTicksWithin(min: number, max: number, count = 5): number[] {
  if (!(max > min)) return [min];
  const step = niceStep((max - min) / Math.max(1, count - 1));
  const decimals = stepDecimals(step);
  const ticks: number[] = [];
  const first = Math.ceil(min / step - 1e-9) * step;
  for (let index = 0; index < 100; index += 1) {
    const value = roundTo(first + index * step, decimals);
    if (value > max + step * 1e-6) break;
    ticks.push(value);
  }
  return ticks;
}

/** 对数轴：10 的整数次幂作刻度；一个都落不进定义域时退回两端。 */
export function logAxis(min: number, max: number): LinearAxis {
  let lo = min > 0 && Number.isFinite(min) ? min : 1;
  let hi = max > 0 && Number.isFinite(max) ? max : lo * 10;
  if (hi < lo) [lo, hi] = [hi, lo];
  if (lo === hi) {
    lo /= Math.SQRT2 * 2;
    hi *= Math.SQRT2 * 2;
  }
  const ticks: number[] = [];
  for (let power = Math.ceil(Math.log10(lo) - 1e-9); 10 ** power <= hi * (1 + 1e-9); power += 1) {
    ticks.push(Number((10 ** power).toPrecision(12)));
    if (ticks.length > 30) break;
  }
  return { domain: [lo, hi], ticks: ticks.length > 0 ? ticks : [lo, hi] };
}

/** 把定义域映射到像素区间；对数轴按 log10 映射。退化定义域落在区间中点。 */
export function scaleValue(
  value: number,
  domain: readonly [number, number],
  range: readonly [number, number],
  type: "linear" | "log" = "linear",
): number {
  const [d0, d1] = type === "log" ? [Math.log10(domain[0]), Math.log10(domain[1])] : domain;
  const v = type === "log" ? Math.log10(value) : value;
  if (!Number.isFinite(v) || d1 === d0) return (range[0] + range[1]) / 2;
  return range[0] + ((v - d0) / (d1 - d0)) * (range[1] - range[0]);
}

/** 文本宽度估算：CJK 与全角字符按 1 em，其余按 0.6 em。只用于刻度避让，不用于排版。 */
export function estimateTextWidth(text: string, fontPx: number): number {
  let width = 0;
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    width += code >= 0x2e80 ? fontPx : fontPx * 0.6;
  }
  return width;
}

/**
 * 刻度避让：按位置从左到右选出互不重叠（且留出 `minGap`）的标签序号。
 * `preserveEnds` 时首尾必在，中间的让位——与常见库的 preserveStartEnd 一致。
 */
export function pickVisibleLabels(
  positions: readonly number[],
  widths: readonly number[],
  minGap: number,
  preserveEnds: boolean,
): number[] {
  const count = positions.length;
  if (count === 0) return [];
  const fits = (left: number, right: number) => {
    const a = positions[left]! + widths[left]! / 2;
    const b = positions[right]! - widths[right]! / 2;
    return b - a >= minGap;
  };
  const chosen: number[] = [0];
  const last = count - 1;
  for (let index = 1; index < count; index += 1) {
    if (!fits(chosen.at(-1)!, index)) continue;
    if (preserveEnds && index !== last && last > index && !fits(index, last)) continue;
    chosen.push(index);
  }
  if (preserveEnds && last > 0 && chosen.at(-1) !== last) {
    // 末项不在时让出最后一个中间项，保证首尾都可读。
    while (chosen.length > 1 && !fits(chosen.at(-1)!, last)) chosen.pop();
    if (chosen.length === 0 || fits(chosen.at(-1)!, last)) chosen.push(last);
  }
  return chosen;
}

/**
 * 单位分解（lieflat「只摊诚实单位」）：把份额按最大余数法分成 `total` 个单位，
 * 合计恰好等于 `total`；份额为 0 的项不得单位，极小的正份额可能落到 0 个单位（图例仍列出原值），
 * `atLeastOne` 时改为至少一个单位。
 */
export function allocateUnits(
  shares: readonly number[],
  total: number,
  { atLeastOne = false }: { atLeastOne?: boolean } = {},
): number[] {
  const safe = shares.map((share) => (Number.isFinite(share) && share > 0 ? share : 0));
  const sum = safe.reduce((acc, share) => acc + share, 0);
  if (sum <= 0 || total <= 0) return safe.map(() => 0);
  const exact = safe.map((share) => (share / sum) * total);
  const units = exact.map(Math.floor);
  let rest = total - units.reduce((acc, value) => acc + value, 0);
  const order = exact
    .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
    .filter((entry) => safe[entry.index]! > 0)
    .sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  for (const entry of order) {
    if (rest <= 0) break;
    units[entry.index]! += 1;
    rest -= 1;
  }
  if (atLeastOne) {
    // 读数条（如 CPU 0.3%）：有值的段至少一刻，从当前最多的段借，合计不变。
    for (let index = 0; index < units.length; index += 1) {
      if (safe[index]! <= 0 || units[index]! > 0) continue;
      const donor = units.reduce((best, value, at) => (value > units[best]! ? at : best), 0);
      if (units[donor]! <= 1) break;
      units[donor]! -= 1;
      units[index] = 1;
    }
  }
  return units;
}
