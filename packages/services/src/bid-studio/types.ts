/** 标书评审的公共数据类型：浏览器安全，Host 与界面共用。 */
import type { Calibration } from "./engine/calibration.js";
import type { InducedCriteria } from "./engine/criteria.js";
import type { GuardFinding } from "./engine/guards.js";
import type { JudgeReport } from "./engine/judge.js";
import type { Votes } from "./engine/compare.js";
import type { BidStep } from "./engine/optimizer.js";
import type { TenderProfile } from "./engine/tender.js";

export type { BidStep, Calibration, GuardFinding, InducedCriteria, JudgeReport, TenderProfile };

/** judge：评委组，参与循环；holdout：旁证，只在结束时盲比原稿与终稿；driver：解析、归纳与改写。 */
export type BidSeatRole = "judge" | "holdout" | "driver";

export interface BidSeat {
  readonly id: string;
  readonly role: BidSeatRole;
  readonly providerId: string;
  readonly model: string;
}

/** 一个 OpenAI 兼容的模型服务。密钥只写：读取只给出是否已配置。 */
export interface BidProvider {
  readonly id: string;
  readonly label: string;
  readonly baseUrl: string;
  readonly hasKey: boolean;
}

export interface BidStudioSettings {
  readonly providers: readonly BidProvider[];
  readonly seats: readonly BidSeat[];
}

export interface BidSettingsChange {
  readonly providers: readonly {
    readonly id: string;
    readonly label: string;
    readonly baseUrl: string;
    /** 省略时保留已存的密钥；空字符串清除。 */
    readonly apiKey?: string;
  }[];
  readonly seats: readonly BidSeat[];
}

/** 由界面提取好文字的文件。 */
export interface BidDocument {
  readonly fileName: string;
  readonly text: string;
  readonly pages: number | null;
}

export interface BidSampleInput {
  readonly name: string;
  readonly tender: BidDocument;
  readonly bid: BidDocument;
  readonly score: number;
  /** 该评分项的满分；5 分制项目填 5。 */
  readonly fullScore: number;
  /** 本项目入围线：最后一名进入报价评审者的得分，见评标情况一览表。 */
  readonly lineScore: number;
}

export interface BidSampleSummary {
  readonly id: string;
  readonly name: string;
  readonly score: number;
  readonly fullScore: number;
  readonly lineScore: number;
  /** 距入围线的分差，折算为百分制。各项目尺度不同，只有它能跨项目比较。 */
  readonly gap: number;
  readonly characters: number;
}

export interface BidCalibrationView {
  readonly at: string;
  readonly seats: readonly string[];
  readonly result: Calibration;
  /** 误差明显小于瞎猜时才为真；为假时界面不显示预测分差。 */
  readonly useful: boolean;
  readonly criteria: InducedCriteria;
  readonly points: readonly {
    readonly sampleId: string;
    readonly name: string;
    readonly gap: number;
    /** 剔除该样本自身后得到的预测（嵌套留一法）。 */
    readonly predicted: number;
  }[];
  /** 样本或评委席位在校准之后有变化。 */
  readonly stale: boolean;
}

export interface BidProjectInput {
  readonly name: string;
  readonly company: string;
  readonly tender: BidDocument;
  readonly bid: BidDocument;
}

export interface BidPrediction {
  /** 评委指数（0–100）：充实度、覆盖度与针对性的均值，只用于比较同一份标书的前后版本。 */
  readonly index: number;
  /** 预测的距入围线分差；没有可用的校准时为 null。 */
  readonly gap: number | null;
  /** 预测误差（±），来自嵌套留一法。 */
  readonly margin: number | null;
  readonly characters: number;
  /** 按建议版式估算的页数。 */
  readonly pages: number;
}

export interface BidReviewView {
  readonly at: string;
  readonly prediction: BidPrediction;
  readonly reports: Readonly<Record<string, JudgeReport>>;
  readonly findings: readonly GuardFinding[];
}

export interface BidSectionChangeView {
  readonly sectionId: string;
  readonly title: string;
  readonly round: number;
  readonly before: string;
  readonly after: string;
  readonly reasons: readonly string[];
  readonly needs: readonly string[];
  /** 采纳时评委组的盲比票数。 */
  readonly votes: Votes;
  /** 与原稿不一致、需要人工核对的数据。 */
  readonly check?: { readonly missing: readonly string[]; readonly periods: readonly string[] };
}

export interface BidOptimizationView {
  readonly at: string;
  readonly before: BidPrediction;
  readonly after: BidPrediction;
  readonly rounds: readonly {
    readonly round: number;
    readonly proposed: number;
    readonly accepted: number;
    readonly pages: number;
  }[];
  readonly holdout: Votes | null;
  readonly changes: readonly BidSectionChangeView[];
  readonly rejected: readonly {
    readonly whole?: true;
    readonly round: number;
    readonly title: string;
    readonly reason: string;
  }[];
  readonly findings: readonly GuardFinding[];
}

export interface BidProjectSummary {
  readonly id: string;
  readonly name: string;
  readonly updatedAt: string;
  readonly before: BidPrediction | null;
  readonly after: BidPrediction | null;
}

export interface BidProjectView extends BidProjectSummary {
  readonly company: string;
  readonly tenderFile: string;
  readonly bidFile: string;
  readonly pages: number | null;
  readonly profile: TenderProfile | null;
  readonly review: BidReviewView | null;
  readonly optimization: BidOptimizationView | null;
}

export type BidJobKind = "calibrate" | "review" | "optimize";

export type BidJobRequest =
  | { readonly kind: "calibrate" }
  | { readonly kind: "review"; readonly projectId: string }
  | { readonly kind: "optimize"; readonly projectId: string; readonly rounds: number };

export interface BidJob {
  readonly id: string;
  readonly kind: BidJobKind;
  readonly projectId: string | null;
  readonly state: "running" | "done" | "failed" | "cancelled";
  readonly step: BidStep | null;
  /** 0–1 */
  readonly fraction: number;
  readonly startedAt: string;
  readonly error: BidErrorCode | null;
  readonly errorDetail: string | null;
}

export type BidErrorCode =
  | "missing-key"
  | "missing-seat"
  | "too-few-samples"
  | "auth"
  | "quota"
  | "model"
  | "network"
  | "bad-output"
  | "busy"
  | "failed";

export interface BidStudioOverview {
  readonly settings: BidStudioSettings;
  readonly samples: readonly BidSampleSummary[];
  readonly calibration: BidCalibrationView | null;
  readonly projects: readonly BidProjectSummary[];
  readonly job: BidJob | null;
}
