/**
 * ANet Local 服务合同的数据类型（specs/anet-local-core-link.md）。线上的字段名与结构只在
 * coreWire.ts 中出现；这里是 ANet One 自己的稳定形状，核心的版本差异在映射时消化。
 */

/** 核心不可用的原因。 */
export type ANetLocalFailure = "connection-failed" | "timeout" | "bad-response" | "core-error";

/**
 * 核心不可用的情形。not-installed：macOS 上套接字不存在；unsupported：没有本机核心的平台
 * （套接字不存在的非 macOS 系统与 Windows）；unavailable：套接字存在但没有正常应答。
 */
export type ANetLocalOffline =
  | { readonly state: "not-installed" }
  | { readonly state: "unsupported" }
  | {
      readonly state: "unavailable";
      readonly reason: ANetLocalFailure;
      /** 给界面显示的简短说明（错误码或系统错误），不含凭据。 */
      readonly detail: string;
    };

/** 每个方法的返回：连接成功时带数据，否则为离线情形。 */
export type ANetLocalReply<T extends object> =
  | ({ readonly state: "connected" } & T)
  | ANetLocalOffline;

/** 核心声明的可选功能。较早的核心没有 GET /api/core，全部为 false。 */
export interface ANetLocalFeatures {
  /** 服务的按调用方类别限频。 */
  readonly limits: boolean;
  /** 服务的按对象授权（取代 peers 名单）。 */
  readonly grants: boolean;
  /** 按服务、按调用方的用量。 */
  readonly usage: boolean;
  /** 节点自助初始化与注册。 */
  readonly nodeSetup: boolean;
}

export interface ANetLocalCore {
  /** ANet Local 的版本（如 "0.2.0"）。 */
  readonly version: string;
  /** 应用包的构建号；无界面运行或较早的核心为 ""。 */
  readonly build: string;
  /** 本机核心接口版本（如 "1.0"）；较早的核心为 null。 */
  readonly api: string | null;
  readonly platform: string | null;
  readonly features: ANetLocalFeatures;
}

/** 共享范围：仅本人卡片、指定对象、所有人。 */
export type ANetLocalScope = "mine" | "people" | "public";

/** 限频所针对的调用方类别：本人卡片与其他 ANet 用户。 */
export type ANetLocalCallerClass = "card" | "peer";

/** 一类调用方的限频；每项为非负整数，0 表示不限。 */
export interface ANetLocalLimits {
  readonly perCallerPerMinute: number;
  readonly perCallerPerDay: number;
  readonly totalPerMinute: number;
  readonly concurrent: number;
}

export type ANetLocalClassLimits = Readonly<Record<ANetLocalCallerClass, ANetLocalLimits>>;

/** 授权的状态（核心给出）：有效、已停用、已到期。 */
export type ANetLocalGrantState = "active" | "disabled" | "expired";

/** 一个授权对象。 */
export interface ANetLocalGrant {
  readonly aid: string;
  readonly label: string;
  /** 加入时间，Unix 秒；核心未给出为 null。 */
  readonly addedAt: number | null;
  /** 到期时间，Unix 秒；不过期为 null。 */
  readonly expiresAt: number | null;
  readonly enabled: boolean;
  /**
   * 该对象生效的单独限频：核心保存的部分字段取代其他 ANet 用户的限频，未给出的沿用；
   * 不单独限频时为 null。
   */
  readonly limits: ANetLocalLimits | null;
  readonly state: ANetLocalGrantState;
}

export interface ANetLocalEngine {
  readonly id: string;
  /** 核心给出的名称（原文）。 */
  readonly title: string;
  readonly ready: boolean;
  /** 核心给出的说明（未就绪的原因等，原文），没有为 ""。 */
  readonly note: string;
}

/** 一项服务（核心的一个或多个能力，共用引擎与共享范围）。 */
export interface ANetLocalServiceEntry {
  readonly key: string;
  /** 核心给出的名称与说明（原文）；界面优先使用自己的译文。 */
  readonly title: string;
  readonly summary: string;
  readonly capabilities: readonly string[];
  readonly engines: readonly ANetLocalEngine[];
  readonly engine: string;
  readonly enabled: boolean;
  readonly scope: ANetLocalScope;
  /** 涉及个人数据的服务为 false：核心不允许把它设为所有人。 */
  readonly publicAllowed: boolean;
  readonly ready: boolean;
  readonly note: string;
  /** 最近 24 小时的调用数。 */
  readonly calls24h: number;
  /** 核心支持按对象授权时为列表，否则为 null。 */
  readonly grants: readonly ANetLocalGrant[] | null;
  /** 核心支持限频时为两类调用方生效的限频（已填入缺省值），否则为 null。 */
  readonly limits: ANetLocalClassLimits | null;
  /** 两类调用方的缺省限频；核心未给出时为 null。 */
  readonly limitDefaults: ANetLocalClassLimits | null;
}

/** 用量的计数：执行、出错、未获准、超出限频。 */
export interface ANetLocalUsageCounts {
  /** 执行了的调用（含引擎出错的）。 */
  readonly calls: number;
  /** 其中出错的调用。 */
  readonly failures: number;
  /** 未获准（未授权、授权到期）的次数。 */
  readonly refused: number;
  /** 超出限频的次数。 */
  readonly limited: number;
  /** 执行了的调用的平均耗时（毫秒）；没有时为 null。 */
  readonly avgMs: number | null;
  readonly units: number | null;
}

/** 一个调用方在统计时段内对某项服务的用量。 */
export interface ANetLocalCallerUsage extends ANetLocalUsageCounts {
  /** 卡片编号、对方 AID 或本机来源（app、node）。 */
  readonly caller: string;
  /** card、peer、local；未知类别原样保留。 */
  readonly kind: string;
  /** 卡片在这台 Mac 上的名称或授权的备注；没有时为 ""。 */
  readonly name: string;
  /** 仅 peer：该 AID 在本服务的授权状态；没有授权或不是 peer 时为 null。 */
  readonly grant: ANetLocalGrantState | null;
  /** 最后一次调用（含被拒绝与超限的），Unix 秒；未知时为 null。 */
  readonly lastCall: number | null;
}

export interface ANetLocalServiceUsage {
  readonly key: string;
  readonly hours: number;
  /** 统计起点，Unix 秒；核心未给出时为 null。 */
  readonly since: number | null;
  readonly callers: readonly ANetLocalCallerUsage[];
  /** 全部调用方的合计（核心给出；调用方至多列出 200 个）。 */
  readonly totals: ANetLocalUsageCounts;
}

/** 本机大模型的状态。 */
export type ANetLocalModelState =
  | "absent"
  | "installing"
  | "installed"
  | "starting"
  | "running"
  | "failed";

export interface ANetLocalModel {
  readonly id: string;
  readonly title: string;
  /** 模型仓库（来源中的名称）。 */
  readonly repo: string;
  /** 核心给出的下载大小文字，如 "2.3 GB"。 */
  readonly size: string;
  /** 运行时约需的内存，GB。 */
  readonly memoryGB: number;
  readonly installed: boolean;
}

/** 模型的下载来源：ModelScope，或经镜像的 Hugging Face。 */
export type ANetLocalModelSource = "modelscope" | "huggingface";

export interface ANetLocalInference {
  readonly state: ANetLocalModelState;
  /** 核心给出的进度或失败说明（原文）。 */
  readonly detail: string;
  /** 安装进度，0–1。 */
  readonly progress: number;
  /** 当前选择的模型。 */
  readonly selected: ANetLocalModel | null;
  readonly catalog: readonly ANetLocalModel[];
  readonly runtimeInstalled: boolean;
  /** 开始运行的时间，Unix 秒；未运行为 null。 */
  readonly startedAt: number | null;
  readonly source: ANetLocalModelSource | null;
  /** ANet Local 启动时载入所选模型。 */
  readonly autostart: boolean;
  /** ANet Local 登录时打开；无界面运行的核心没有该项，为 null。 */
  readonly launchAtLogin: boolean | null;
}

/** anet 节点（经 ANet Local 读取）。 */
export interface ANetLocalNode {
  readonly running: boolean;
  readonly aid: string;
  readonly name: string;
  readonly hub: string;
  /** 守护进程报告的 hub 状态（registered、registering、retrying、none 等），原样保留。 */
  readonly hubState: string;
  /** 已向 hub 注册。 */
  readonly registered: boolean;
  readonly version: string;
  readonly message: string;
  /** 对外提供的能力 id（入站策略的公开能力）。 */
  readonly offered: readonly string[];
}

/**
 * 一步的结果：ok 已就绪（未做任何事）、done 本次完成、needs_action 需要用户或 hub 运营方处理
 * （不是故障）、failed 尝试后失败、skipped 前一步未就绪。
 */
export type ANetLocalSetupOutcome = "ok" | "done" | "needs_action" | "failed" | "skipped";

/** 节点初始化的一步：installed、identity、hub、running、capabilities（未知步骤原样保留）。 */
export interface ANetLocalSetupStep {
  readonly id: string;
  readonly outcome: ANetLocalSetupOutcome;
  /** 原因代码（如 hub_required、hub_admission_pending）；没有时为 null。 */
  readonly reason: string | null;
  /** 核心的说明（原文）；没有时为 null。 */
  readonly detail: string | null;
  /** 须由用户或 hub 运营方执行的命令（原文）；没有时为 null。 */
  readonly command: string | null;
  /** 附带的建议（如设置恢复口令）：说明与命令均为原文。 */
  readonly advice: { readonly detail: string; readonly command: string } | null;
  /** hub 一步：核心建议的 hub 地址；没有时为 null。 */
  readonly suggestedHub: string | null;
  /** hub 一步：已加入或本次加入的 hub 地址；没有时为 null。 */
  readonly hub: string | null;
}

/** 节点初始化的输入：hub 地址与节点名称（仅在尚未加入 hub 时需要）。 */
export interface ANetLocalSetupRequest {
  /** https 地址（回环地址可用 http）。 */
  readonly hub?: string;
  /** 1–64 个字符，不含控制字符。 */
  readonly name?: string;
}

/** 核心知道的模型服务商：只有是否已配置。ANet One 不读取、不显示、不发送其密钥。 */
export interface ANetLocalProvider {
  readonly id: string;
  readonly configured: boolean;
}

/** 核心拒绝一次修改（HTTP 4xx 与 {error, detail}）。 */
export interface ANetLocalRefusal {
  readonly code: string;
  readonly detail: string | null;
  /** rate_limited：可再次调用前须等待的秒数；其他为 null。 */
  readonly retryAfter: number | null;
}

/** 一次修改的结果。unsupported：已安装的 ANet Local 较早，没有这项功能，未发送。 */
export type ANetLocalOutcome =
  | { readonly outcome: "applied" }
  | { readonly outcome: "refused"; readonly refusal: ANetLocalRefusal }
  | { readonly outcome: "unsupported" };

/** 本机试用的输出，按能力区分。 */
export type ANetLocalTryOutput =
  | { readonly kind: "reply"; readonly text: string }
  | {
      readonly kind: "summary";
      readonly title: string | null;
      readonly summary: string;
      readonly todos: readonly string[];
    }
  | { readonly kind: "intent"; readonly mode: string; readonly confidence: number | null }
  | { readonly kind: "embedding"; readonly dimension: number; readonly count: number };

export type ANetLocalTryResult =
  | {
      readonly outcome: "done";
      readonly output: ANetLocalTryOutput;
      readonly ms: number;
      readonly model: string | null;
    }
  | { readonly outcome: "refused"; readonly refusal: ANetLocalRefusal };
