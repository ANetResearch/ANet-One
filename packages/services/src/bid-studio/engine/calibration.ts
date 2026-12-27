/**
 * 校准：从少量样本学出「哪个指标能预测真实结果」，并给出诚实的误差。
 *
 * 样本通常只有十来份，所以每次只用一个指标做带收缩的一元回归；指标在一张固定的短名单里选。
 * 选择本身也会过拟合，因此误差用嵌套留一法：留出的样本不参与指标选择，也不参与回归。
 */

export type Features = Readonly<Record<string, number>>;

export interface CalibrationSample {
  readonly features: Features;
  readonly actual: number;
}

export interface Calibration {
  /** 选中的指标；样本不足时为 null，表示不能预测。 */
  readonly feature: string | null;
  readonly slope: number;
  readonly intercept: number;
  readonly samples: number;
  /** 样本中该指标的范围；预测不向外推。 */
  readonly range: readonly [number, number];
  /** 嵌套留一法平均绝对误差。 */
  readonly error: number | null;
  /** 只猜样本平均值的留一误差，作为对照。 */
  readonly baselineError: number | null;
  /** 选中指标与真实结果的秩相关。 */
  readonly rankCorrelation: number | null;
  /** 每个候选指标的秩相关，供查看。 */
  readonly candidates: Readonly<Record<string, number>>;
  /** 逐份样本的嵌套留一预测，与输入同序。 */
  readonly heldOut: readonly number[];
}

export const MIN_SAMPLES = 6;

const mean = (values: readonly number[]) => values.reduce((a, b) => a + b, 0) / values.length;

interface Point {
  readonly x: number;
  readonly y: number;
}

/** 带收缩的一元回归：相当于追加一份「斜率为 0」的虚拟样本。指标只允许正向作用。 */
export function fitLine(points: readonly Point[]): { slope: number; intercept: number } {
  const mx = mean(points.map((p) => p.x));
  const my = mean(points.map((p) => p.y));
  const sxx = points.reduce((s, p) => s + (p.x - mx) ** 2, 0);
  const sxy = points.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0);
  const slope = sxx === 0 ? 0 : Math.max(0, sxy / (sxx * (1 + 1 / points.length)));
  return { slope, intercept: my - slope * mx };
}

function ranks(values: readonly number[]): number[] {
  const order = values.map((value, index) => ({ value, index })).sort((a, b) => a.value - b.value);
  const result = Array.from({ length: values.length }, () => 0);
  for (let i = 0; i < order.length; ) {
    let j = i;
    while (j + 1 < order.length && order[j + 1]!.value === order[i]!.value) j += 1;
    for (let k = i; k <= j; k += 1) result[order[k]!.index] = (i + j) / 2 + 1;
    i = j + 1;
  }
  return result;
}

export function spearman(a: readonly number[], b: readonly number[]): number {
  const [ra, rb] = [ranks(a), ranks(b)];
  const [ma, mb] = [mean(ra), mean(rb)];
  const cov = ra.reduce((s, x, i) => s + (x - ma) * (rb[i]! - mb), 0);
  const va = ra.reduce((s, x) => s + (x - ma) ** 2, 0);
  const vb = rb.reduce((s, x) => s + (x - mb) ** 2, 0);
  return va === 0 || vb === 0 ? 0 : cov / Math.sqrt(va * vb);
}

const pointsOf = (samples: readonly CalibrationSample[], feature: string): Point[] =>
  samples.map((s) => ({ x: s.features[feature]!, y: s.actual }));

function leaveOneOut(points: readonly Point[]): number[] {
  return points.map((point, index) => {
    const line = fitLine(points.filter((_, i) => i !== index));
    return line.intercept + line.slope * point.x;
  });
}

const absoluteError = (predicted: readonly number[], points: readonly Point[]) =>
  mean(predicted.map((p, i) => Math.abs(p - points[i]!.y)));

function chooseFeature(samples: readonly CalibrationSample[], names: readonly string[]): string {
  const scored = names.map((name) => {
    const points = pointsOf(samples, name);
    return { name, error: absoluteError(leaveOneOut(points), points) };
  });
  return scored.reduce((best, item) => (item.error < best.error ? item : best)).name;
}

export function calibrate(samples: readonly CalibrationSample[]): Calibration {
  const names = Object.keys(samples[0]?.features ?? {}).filter((name) =>
    samples.every((s) => Number.isFinite(s.features[name])),
  );
  const actual = samples.map((s) => s.actual);
  const candidates = Object.fromEntries(
    names.map((name) => [
      name,
      samples.length < 3
        ? 0
        : spearman(
            samples.map((s) => s.features[name]!),
            actual,
          ),
    ]),
  );
  if (samples.length < MIN_SAMPLES || names.length === 0)
    return {
      feature: null,
      slope: 0,
      intercept: actual.length ? mean(actual) : 0,
      samples: samples.length,
      range: [0, 0],
      error: null,
      baselineError: null,
      rankCorrelation: null,
      candidates,
      heldOut: [],
    };
  const heldOut = samples.map((sample, index) => {
    const rest = samples.filter((_, i) => i !== index);
    const feature = chooseFeature(rest, names);
    const line = fitLine(pointsOf(rest, feature));
    return line.intercept + line.slope * sample.features[feature]!;
  });
  const feature = chooseFeature(samples, names);
  const values = samples.map((s) => s.features[feature]!);
  return {
    feature,
    ...fitLine(pointsOf(samples, feature)),
    samples: samples.length,
    range: [Math.min(...values), Math.max(...values)],
    error: mean(heldOut.map((p, i) => Math.abs(p - actual[i]!))),
    baselineError: mean(actual.map((a, i) => Math.abs(a - mean(actual.filter((_, k) => k !== i))))),
    rankCorrelation: candidates[feature]!,
    candidates,
    heldOut,
  };
}

/** 校准是否有预测价值：误差要明显小于瞎猜。 */
export const isUseful = (calibration: Calibration): boolean =>
  calibration.error !== null &&
  calibration.baselineError !== null &&
  calibration.error < calibration.baselineError * 0.9;

/** 预测值；指标超出样本范围时按边界取值，不外推。 */
export function applyCalibration(calibration: Calibration, features: Features): number | null {
  if (calibration.feature === null) return null;
  const x = features[calibration.feature];
  if (x === undefined || !Number.isFinite(x)) return null;
  const [low, high] = calibration.range;
  return calibration.intercept + calibration.slope * Math.min(high, Math.max(low, x));
}
