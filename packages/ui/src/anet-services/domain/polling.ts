/**
 * 本机核心分区的读取节奏（specs/anet-local-core-link.md「Reading」）。纯函数：只决定间隔，
 * 不持有计时器。只读可见分区需要的数据；不可见即不读。核心提供变化通知（0.3.0 的
 * GET /api/changes）时，变化立即触发重读，固定间隔放慢为兜底。
 */

export type ANetLocalConnection =
  | "checking"
  | "connected"
  | "not-installed"
  | "unsupported"
  | "unavailable";

export type ANetLocalReadKind =
  | "core"
  | "services"
  | "inference"
  | "node"
  | "providers"
  | "engines"
  | "devices"
  | "storage"
  | "diagnostics"
  | "usageReport";

export const ANET_LOCAL_READ_KINDS: readonly ANetLocalReadKind[] = [
  "core",
  "services",
  "inference",
  "node",
  "providers",
  "engines",
  "devices",
  "storage",
  "diagnostics",
  "usageReport",
];

export type ANetLocalSectionId = "devices" | "services" | "models" | "data" | "diagnostics";

/** 每个分区读取的数据。 */
export const ANET_LOCAL_SECTION_READS: Readonly<
  Record<ANetLocalSectionId, readonly ANetLocalReadKind[]>
> = {
  devices: ["core", "devices"],
  services: ["core", "services", "inference", "node"],
  models: ["core", "inference", "providers", "engines"],
  data: ["core", "storage"],
  diagnostics: ["core", "diagnostics", "node", "usageReport"],
};

export const ANET_LOCAL_CORE_POLL_MS = 60_000;
export const ANET_LOCAL_SERVICES_POLL_MS = 10_000;
/** 节点状态由核心调用 anet 命令读取（核心缓存 10 秒），读得稍慢一些。 */
export const ANET_LOCAL_NODE_POLL_MS = 15_000;
export const ANET_LOCAL_INFERENCE_POLL_MS = 10_000;
/** 安装或载入模型期间读得更勤，进度条才连贯。 */
export const ANET_LOCAL_INFERENCE_BUSY_POLL_MS = 2_000;
export const ANET_LOCAL_PROVIDERS_POLL_MS = 60_000;
export const ANET_LOCAL_ENGINES_POLL_MS = 30_000;
export const ANET_LOCAL_DEVICES_POLL_MS = 15_000;
/** 配对窗口开放或有未用的手机配对码时读得更勤：卡片的配对请求与手机的使用及时出现。 */
export const ANET_LOCAL_DEVICES_PAIRING_POLL_MS = 3_000;
export const ANET_LOCAL_STORAGE_POLL_MS = 30_000;
export const ANET_LOCAL_DIAGNOSTICS_POLL_MS = 15_000;
export const ANET_LOCAL_USAGE_REPORT_POLL_MS = 60_000;
/** 展开的服务的用量。 */
export const ANET_LOCAL_USAGE_POLL_MS = 30_000;
/** 核心不可用时只低频检查核心。 */
export const ANET_LOCAL_OFFLINE_RECHECK_MS = 10_000;
/** 有变化通知时，固定间隔放慢的倍数（只作兜底）。 */
export const ANET_LOCAL_CHANGES_SLOWDOWN = 4;

export type ANetLocalPollingPlan = Readonly<Record<ANetLocalReadKind, number | null>>;

/** online：读本分区的全部数据；offline：只低频检查核心；none：不读。 */
export type ANetLocalPollingClass = "online" | "offline" | "none";

export function pollingClassOf(input: {
  visible: boolean;
  connection: ANetLocalConnection;
}): ANetLocalPollingClass {
  if (!input.visible || input.connection === "unsupported") return "none";
  if (input.connection === "connected" || input.connection === "checking") return "online";
  return "offline";
}

const NONE: ANetLocalPollingPlan = {
  core: null,
  services: null,
  inference: null,
  node: null,
  providers: null,
  engines: null,
  devices: null,
  storage: null,
  diagnostics: null,
  usageReport: null,
};

const BASE_INTERVALS: Readonly<Record<ANetLocalReadKind, number>> = {
  core: ANET_LOCAL_CORE_POLL_MS,
  services: ANET_LOCAL_SERVICES_POLL_MS,
  inference: ANET_LOCAL_INFERENCE_POLL_MS,
  node: ANET_LOCAL_NODE_POLL_MS,
  providers: ANET_LOCAL_PROVIDERS_POLL_MS,
  engines: ANET_LOCAL_ENGINES_POLL_MS,
  devices: ANET_LOCAL_DEVICES_POLL_MS,
  storage: ANET_LOCAL_STORAGE_POLL_MS,
  diagnostics: ANET_LOCAL_DIAGNOSTICS_POLL_MS,
  usageReport: ANET_LOCAL_USAGE_REPORT_POLL_MS,
};

export function pollingPlanOf(input: {
  pollingClass: ANetLocalPollingClass;
  section: ANetLocalSectionId;
  /** 本机大模型正在安装或载入。 */
  inferenceBusy: boolean;
  /** 卡片配对窗口开放或有未用的手机配对码。 */
  pairingActive?: boolean;
  /** 核心提供变化通知：变化触发重读，固定间隔只作兜底。 */
  changes?: boolean;
}): ANetLocalPollingPlan {
  if (input.pollingClass === "none") return NONE;
  if (input.pollingClass === "offline") return { ...NONE, core: ANET_LOCAL_OFFLINE_RECHECK_MS };
  const reads = new Set(ANET_LOCAL_SECTION_READS[input.section]);
  const slow = input.changes === true ? ANET_LOCAL_CHANGES_SLOWDOWN : 1;
  const plan: Record<ANetLocalReadKind, number | null> = { ...NONE };
  for (const kind of reads) {
    let interval = BASE_INTERVALS[kind] * slow;
    // 进度与配对的读取不放慢：核心的变化通知不包括下载进度，配对码的到期也由界面显示。
    if (kind === "inference" && input.inferenceBusy) interval = ANET_LOCAL_INFERENCE_BUSY_POLL_MS;
    if (kind === "devices" && input.pairingActive) interval = ANET_LOCAL_DEVICES_PAIRING_POLL_MS;
    plan[kind] = interval;
  }
  return plan;
}

/** 分区再次可见或计划切换时：距上次读取已超过间隔的立即读取，否则等剩余时间。 */
export function firstPollDelay(input: {
  intervalMs: number;
  lastSettledAt: number | null;
  now: number;
}): number {
  if (input.lastSettledAt === null) return 0;
  return Math.max(
    0,
    Math.min(input.intervalMs, input.intervalMs - (input.now - input.lastSettledAt)),
  );
}

/** 变化通知出错（核心重启、离线）后，再次等待之前的间隔。 */
export const ANET_LOCAL_CHANGES_RETRY_MS = 5_000;

/**
 * 变化通知的下一步：核心的计数比上次小（核心重新启动）或有变化时重读本分区的全部数据。
 */
export function changesActionOf(input: {
  previousSeq: number | null;
  seq: number;
  changed: boolean;
}): "reload" | "wait" {
  if (input.previousSeq === null) return "wait";
  if (input.seq < input.previousSeq) return "reload";
  return input.changed && input.seq !== input.previousSeq ? "reload" : "wait";
}
