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
  /** 设备类别（卡片与手机）与两类设备通用的改名、撤销路由。 */
  readonly devices: boolean;
  /** 手机的一次性配对码。 */
  readonly pairOffers: boolean;
  /** 0.3.0：变化通知的长轮询（GET /api/changes）与待处理事项。 */
  readonly changes: boolean;
}

/**
 * 核心报告的待处理事项（0.3.0）：pairing_request、local_network_denied、node_not_running、sync_failed、
 * gateway_not_listening、capability_socket_failed、service_not_ready；未知的 code 原样保留。
 */
export interface ANetLocalAttention {
  readonly code: string;
  /** decision：需要本人决定；problem：需要处理。 */
  readonly severity: "decision" | "problem";
  /** service_not_ready 的服务键。 */
  readonly service: string | null;
  /** pairing_request 的配对会话编号。 */
  readonly session: string | null;
}

/** 一次变化通知：计数、是否有变化与当前的待处理事项。 */
export interface ANetLocalChanges {
  readonly seq: number;
  readonly changed: boolean;
  readonly attention: readonly ANetLocalAttention[];
}

export interface ANetLocalCore {
  /** 本机核心的版本（如 "0.3.0"）。 */
  readonly version: string;
  /** 应用包的构建号；无界面运行或较早的核心为 ""。 */
  readonly build: string;
  /** 本机核心接口版本（如 "1.0"）；较早的核心为 null。 */
  readonly api: string | null;
  readonly platform: string | null;
  /**
   * 运行方式：background 为 ANet One 的后台核心，menubar 为独立的菜单栏应用；
   * 较早的核心不报告，为 null。
   */
  readonly mode: "background" | "menubar" | null;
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
  /** 本机核心启动时载入所选模型。 */
  readonly autostart: boolean;
}

/** anet 节点（经本机核心读取）。 */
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

/**
 * 核心的引擎使用的模型服务商（Models 分区）。密钥只写：核心从不返回密钥，ANet One 也不读取、
 * 不记录、不保存；这里只有是否已配置与非机密的设置。核心未给出某个服务商时为 null。
 */
export interface ANetLocalProviders {
  readonly minimax: {
    readonly configured: boolean;
    readonly chatModel: string;
    readonly voice: string;
  } | null;
  readonly openai: {
    /** 接口地址与模型都已设置（密钥可省略，例如本机服务）。 */
    readonly configured: boolean;
    readonly hasKey: boolean;
    readonly baseURL: string;
    readonly model: string;
  } | null;
  readonly apple: {
    readonly voice: string;
    readonly voices: readonly {
      readonly id: string;
      readonly name: string;
      readonly language: string;
    }[];
  } | null;
}

/** 可修改的服务商。 */
export type ANetLocalProviderId = "minimax" | "openai" | "apple";

/** 本机检测到的 OpenAI 兼容服务。 */
export interface ANetLocalDetectedServer {
  readonly name: string;
  readonly baseURL: string;
  readonly models: readonly string[];
}

/** 核心的本机引擎（大模型之外）与检测到的本机服务。核心未给出某项时为 null。 */
export interface ANetLocalEngines {
  readonly servers: readonly ANetLocalDetectedServer[];
  readonly intent: { readonly installed: boolean; readonly loaded: boolean } | null;
  readonly embedding: { readonly loaded: boolean; readonly dimension: number } | null;
  readonly asr: {
    readonly installed: boolean;
    /** 本系统能否安装本机语音识别（macOS 26 起）；核心未给出为 null。 */
    readonly supported: boolean | null;
    readonly locale: string;
  } | null;
  readonly tts: { readonly voices: number } | null;
}

/** 已配对的设备的类别：ANet Card 与以配对码配对的手机；未知类别原样保留。 */
export type ANetLocalDeviceKind = "card" | "phone" | (string & {});

export interface ANetLocalDevice {
  readonly id: string;
  readonly kind: ANetLocalDeviceKind;
  /** 在这台 Mac 上的名称。 */
  readonly name: string;
  /** 卡片自己显示的名称（卡片状态文档）；没有时为 ""。 */
  readonly displayName: string;
  /** 配对时间，Unix 秒；未知为 null。 */
  readonly enrolledAt: number | null;
  /** 最后一次联系，Unix 秒；从未为 null。 */
  readonly lastSeen: number | null;
  readonly online: boolean;
  readonly address: string;
  readonly calls24h: number;
  readonly aid: string;
  /** 卡片上的联系人数。 */
  readonly contacts: number;
  /** 这台 Mac 有卡片尚未取走的修改。 */
  readonly pendingSync: boolean;
}

/** 卡片配对窗口中的一次配对请求：本人核对卡片上的配对码后确认或拒绝。 */
export interface ANetLocalPairingSession {
  readonly id: string;
  readonly card: string;
  readonly code: string;
  /** 这台 Mac 已确认，等待卡片确认。 */
  readonly confirmed: boolean;
  readonly done: boolean;
  readonly rejected: boolean;
  readonly createdAt: number | null;
}

export type ANetLocalPairOfferState = "open" | "used" | "expired" | "withdrawn";

/** 手机配对码（列表中不含口令）。 */
export interface ANetLocalPairOfferItem {
  readonly id: string;
  readonly name: string;
  readonly createdAt: number | null;
  readonly expiresAt: number | null;
  readonly state: ANetLocalPairOfferState;
  readonly usedAt: number | null;
  /** 用这个配对码配对的设备编号。 */
  readonly device: string | null;
}

/**
 * 刚创建的手机配对码：二维码只在创建的应答中出现一次（其中含一次性口令），界面显示期间保留，
 * 关闭即丢弃。二维码是核心给出的 SVG 文档，已在 Host 内检查为不含脚本与外部引用的纯图形。
 */
export interface ANetLocalPairOffer {
  readonly id: string;
  readonly name: string;
  readonly createdAt: number | null;
  readonly expiresAt: number | null;
  readonly qrSvg: string;
}

/** 本地网络权限的状态（卡片的发现与配对需要它）。 */
export type ANetLocalLocalNetwork = "allowed" | "denied" | "unknown";

export interface ANetLocalDevices {
  readonly devices: readonly ANetLocalDevice[];
  /**
   * 卡片的配对窗口与其中的配对请求。手机远程控制读不到（null）：配对只能在电脑上进行。
   */
  readonly pairing: {
    readonly open: boolean;
    readonly until: number | null;
    readonly sessions: readonly ANetLocalPairingSession[];
  } | null;
  readonly offers: readonly ANetLocalPairOfferItem[];
  readonly localNetwork: ANetLocalLocalNetwork | null;
  readonly gateway: {
    readonly url: string;
    readonly addresses: readonly string[];
    readonly port: number | null;
  };
  /** 「局域网唤醒卡片」（inbox.wakeCards）；核心未给出为 null。 */
  readonly wakeCards: boolean | null;
  /** 核心支持手机（设备类别与配对码）。 */
  readonly phones: boolean;
}

/** 卡片设置（卡片状态文档的 settings），取值与核心的校验一致。 */
export interface ANetLocalCardSettingsValues {
  readonly readout: "always" | "screen_off" | "never";
  /** 使用电池时熄屏的秒数；0 为不熄屏。 */
  readonly screenOffBattery: number;
  /** 外接电源时熄屏的秒数；0 为不熄屏。 */
  readonly screenOffPower: number;
  readonly autoLock: number;
  /** 1–10。 */
  readonly volume: number;
  readonly network: "ask" | "allow" | "deny";
}

export interface ANetLocalCardSettings {
  readonly card: string;
  /** 卡片显示的名称（至多 16 个字符）。 */
  readonly name: string;
  readonly settings: ANetLocalCardSettingsValues;
  /** 卡片最近一次取走或送来状态的时间；从未为 null。 */
  readonly syncedAt: number | null;
  /** 这台 Mac 有卡片尚未取走的修改。 */
  readonly pending: boolean;
}

/** 个人记忆的一条。 */
export interface ANetLocalMemoryItem {
  readonly id: number;
  readonly at: number | null;
  readonly text: string;
  readonly kind: string;
  readonly source: string;
}

/** 录音与附件（核心的文件存储）。 */
export interface ANetLocalRecording {
  readonly cid: string;
  readonly at: number | null;
  readonly name: string;
  readonly mime: string;
  readonly size: number;
  readonly source: string;
  readonly kind: string;
}

export interface ANetLocalStorage {
  readonly memory: { readonly count: number; readonly chars: number };
  readonly files: { readonly count: number; readonly bytes: number };
  readonly databaseBytes: number;
  readonly modelsBytes: number;
  /** 数据目录。 */
  readonly path: string;
  /** 最近 50 条记忆。 */
  readonly memories: readonly ANetLocalMemoryItem[];
  /** 最近 50 个文件。 */
  readonly recordings: readonly ANetLocalRecording[];
}

export interface ANetLocalMemoryMatch {
  readonly id: number;
  readonly text: string;
  readonly kind: string;
  readonly at: number | null;
  readonly score: number;
}

/** 系统权限的状态（核心在后台运行，不能自己弹出说明；由 ANet One 显示并说明处理方法）。 */
export interface ANetLocalPermission {
  /** local-network、speech-recognition、keychain；未知标识原样保留。 */
  readonly id: string;
  /** keychain 的「锁定」（核心不在登录后的图形会话中）记为 restricted。 */
  readonly state: "granted" | "denied" | "not-determined" | "restricted" | "unknown";
  /** 核心给出的说明（原文）；没有时为 null。 */
  readonly detail: string | null;
  /** 核心是否需要这项权限（核心说明不需要时为 false，例如 macOS 26 上的语音识别授权）。 */
  readonly needed: boolean;
}

/** 运行状态、访问策略、文件位置与权限（Diagnostics 分区）。 */
export interface ANetLocalDiagnostics {
  /** 核心运行的秒数；未知为 null。 */
  readonly uptime: number | null;
  readonly gateway: {
    readonly listening: boolean;
    readonly port: number | null;
    readonly url: string;
    readonly addresses: readonly string[];
    readonly error: string | null;
  };
  readonly capabilityInterface: { readonly ok: boolean; readonly error: string | null };
  /** 服务设置向节点配置的最近一次同步。 */
  readonly sync: { readonly at: number | null; readonly error: string | null };
  /** 节点的入站策略（只读）。 */
  readonly policy: {
    readonly mode: string;
    readonly allow: readonly string[];
    readonly trust: readonly string[];
    readonly publicCapabilities: readonly {
      readonly id: string;
      /** 只对这些 AID 开放；null 为不限。 */
      readonly allowOnly: readonly string[] | null;
    }[];
    /** 核心加入允许名单的 AID。 */
    readonly managedPeers: readonly string[];
  };
  readonly files: {
    readonly dataDir: string;
    readonly log: string;
    readonly apiSocket: string;
    readonly capabilitySocket: string;
    readonly nodeBinary: string;
    readonly nodeDataDir: string;
  };
  /** 密钥的存放处：keychain（钥匙串）或 file（数据目录中的文件）；未知为 null。 */
  readonly secretsBackend: "keychain" | "file" | null;
  readonly permissions: readonly ANetLocalPermission[];
}

/** 全部用量（Diagnostics 分区）。 */
export interface ANetLocalUsageReport {
  readonly hours: number;
  readonly totals: {
    readonly calls: number;
    readonly failures: number;
    readonly avgMs: number | null;
  };
  readonly byCapability: readonly {
    readonly capability: string;
    readonly calls: number;
    readonly failures: number;
    readonly avgMs: number | null;
    readonly maxMs: number | null;
  }[];
  readonly byCaller: readonly {
    readonly caller: string;
    readonly kind: string;
    readonly calls: number;
    readonly failures: number;
    readonly lastCall: number | null;
  }[];
  readonly recent: readonly {
    readonly at: number | null;
    readonly capability: string;
    readonly caller: string;
    readonly kind: string;
    readonly engine: string;
    readonly ms: number;
    readonly ok: boolean;
    readonly error: string | null;
  }[];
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
