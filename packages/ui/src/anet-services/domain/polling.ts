/**
 * 服务与模型分区的读取节奏（specs/anet-local-core-link.md「Reading」）。纯函数：只决定间隔，
 * 不持有计时器。只读可见分区需要的数据；不可见即不读。
 */

export type ANetLocalConnection =
  | "checking"
  | "connected"
  | "not-installed"
  | "unsupported"
  | "unavailable";

export type ANetLocalReadKind = "core" | "services" | "inference" | "node" | "providers";

export type ANetLocalSectionId = "services" | "models";

/** 每个分区读取的数据。 */
export const ANET_LOCAL_SECTION_READS: Readonly<
  Record<ANetLocalSectionId, readonly ANetLocalReadKind[]>
> = {
  services: ["core", "services", "inference", "node"],
  models: ["core", "inference", "providers"],
};

export const ANET_LOCAL_CORE_POLL_MS = 60_000;
export const ANET_LOCAL_SERVICES_POLL_MS = 10_000;
/** 节点状态由核心调用 anet 命令读取（核心缓存 10 秒），读得稍慢一些。 */
export const ANET_LOCAL_NODE_POLL_MS = 15_000;
export const ANET_LOCAL_INFERENCE_POLL_MS = 10_000;
/** 安装或载入模型期间读得更勤，进度条才连贯。 */
export const ANET_LOCAL_INFERENCE_BUSY_POLL_MS = 2_000;
export const ANET_LOCAL_PROVIDERS_POLL_MS = 60_000;
/** 展开的服务的用量。 */
export const ANET_LOCAL_USAGE_POLL_MS = 30_000;
/** 核心不可用时只低频检查核心。 */
export const ANET_LOCAL_OFFLINE_RECHECK_MS = 10_000;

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
};

export function pollingPlanOf(input: {
  pollingClass: ANetLocalPollingClass;
  section: ANetLocalSectionId;
  /** 本机大模型正在安装或载入。 */
  inferenceBusy: boolean;
}): ANetLocalPollingPlan {
  if (input.pollingClass === "none") return NONE;
  if (input.pollingClass === "offline") return { ...NONE, core: ANET_LOCAL_OFFLINE_RECHECK_MS };
  const reads = new Set(ANET_LOCAL_SECTION_READS[input.section]);
  const when = (kind: ANetLocalReadKind, interval: number) => (reads.has(kind) ? interval : null);
  return {
    core: when("core", ANET_LOCAL_CORE_POLL_MS),
    services: when("services", ANET_LOCAL_SERVICES_POLL_MS),
    inference: when(
      "inference",
      input.inferenceBusy ? ANET_LOCAL_INFERENCE_BUSY_POLL_MS : ANET_LOCAL_INFERENCE_POLL_MS,
    ),
    node: when("node", ANET_LOCAL_NODE_POLL_MS),
    providers: when("providers", ANET_LOCAL_PROVIDERS_POLL_MS),
  };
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
