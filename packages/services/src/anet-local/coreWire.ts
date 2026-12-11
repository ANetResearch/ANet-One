import { z } from "zod";
import {
  count,
  listOf,
  nullableText,
  optionalText,
  textOrNull,
  wireNodeStatusSchema,
  wireSettingsSchema,
  type WireSettings,
} from "./coreWireShared.js";
import type {
  ANetLocalCallerClass,
  ANetLocalCallerUsage,
  ANetLocalClassLimits,
  ANetLocalCore,
  ANetLocalFeatures,
  ANetLocalGrant,
  ANetLocalGrantState,
  ANetLocalInference,
  ANetLocalLimits,
  ANetLocalModel,
  ANetLocalModelSource,
  ANetLocalModelState,
  ANetLocalNode,
  ANetLocalScope,
  ANetLocalServiceEntry,
  ANetLocalServiceUsage,
  ANetLocalSetupOutcome,
  ANetLocalSetupStep,
  ANetLocalTryOutput,
  ANetLocalUsageCounts,
} from "./types.js";

export { wireNodeStatusSchema, wireSettingsSchema, type WireSettings } from "./coreWireShared.js";
export * from "./coreWireSections.js";

/**
 * 本机核心本机接口的线上形状：路由、应答结构、请求正文，以及它们与服务合同之间的映射。
 * 与核心核对接口时只需看本文件与 coreWireSections.ts（设备、服务商、引擎、存储、诊断），公共校验在
 * coreWireShared.ts；三者都经本文件导出（specs/anet-local-core-link.md「Interface to the local core」）。
 *
 * 依据本机核心 0.2.1 的源码（ANetLocalCore/API.swift、Services.swift、Limits.swift、Setup.swift、
 * Node.swift、LocalLLM.swift、Pairing.swift、CardState.swift）与其接口文档「本机核心接口 1.0」，以及
 * 0.3.0（后台核心）新增的 mode、登录项与权限。标注「1.0」的部分是该版接口新增的；
 * GET /api/core 未声明对应功能时不调用、不显示。
 *
 * 只声明 ANet One 读取的字段：未知字段被丢弃，列表中格式不对的条目被跳过。
 */

export const CORE_ROUTES = {
  /** 1.0：核心接口版本与功能。较早的核心返回 404 not_found。 */
  core: "/api/core",
  settings: "/api/settings",
  services: "/api/services",
  /** GET（1.0）读取一项服务；POST 修改服务设置。 */
  service: (key: string) => `/api/services/${encodeURIComponent(key)}`,
  /** 1.0：添加一条授权，或修改同一 AID 的授权。 */
  grants: (key: string) => `/api/services/${encodeURIComponent(key)}/grants`,
  /** 1.0：撤销一条授权；没有该授权时为 404 no_such_grant。 */
  revokeGrant: (key: string, aid: string) =>
    `/api/services/${encodeURIComponent(key)}/grants/${encodeURIComponent(aid)}/revoke`,
  /** 1.0：一项服务按调用方的用量。 */
  serviceUsage: (key: string, hours: number) =>
    `/api/services/${encodeURIComponent(key)}/usage?hours=${hours}`,
  engines: "/api/engines",
  localModel: (action: "install" | "select" | "start" | "stop") => `/api/engines/mlx/${action}`,
  providers: "/api/providers",
  node: "/api/node",
  /** 1.0：节点初始化与注册，逐步返回结果。 */
  nodeSetup: "/api/node/setup",
  tryCapability: "/api/try",
  /** 概览：网关、能力接口、同步、运行时长（诊断读取）。 */
  status: "/api/status",
  /**
   * 已配对的设备、卡片的配对窗口与手机配对码。GET /api/cards 与 1.0（0.2.1）的 GET /api/devices 相同，
   * 较早的核心只有前者，因此读取用 /api/cards。
   */
  devices: "/api/cards",
  pairingOpen: "/api/cards/pair",
  pairingClose: "/api/cards/pair/close",
  pairingAnswer: (session: string) => `/api/cards/pair/${encodeURIComponent(session)}`,
  /** 1.0（0.2.1，功能 devices.pair-offer）：手机的一次性配对码。 */
  pairOffer: "/api/devices/pair-offer",
  pairOfferWithdraw: (id: string) => `/api/devices/pair-offer/${encodeURIComponent(id)}/withdraw`,
  /** 1.0（0.2.1，功能 devices）的设备路由两类设备通用；较早的核心用 /api/cards/{id}/…。 */
  deviceAction: (id: string, action: "rename" | "revoke", devices: boolean) =>
    `/api/${devices ? "devices" : "cards"}/${encodeURIComponent(id)}/${action}`,
  cardState: (id: string) => `/api/cards/${encodeURIComponent(id)}/state`,
  provider: (id: string) => `/api/providers/${encodeURIComponent(id)}`,
  providerTest: (id: string) => `/api/providers/${encodeURIComponent(id)}/test`,
  engineAction: (id: string, action: string) =>
    `/api/engines/${encodeURIComponent(id)}/${encodeURIComponent(action)}`,
  storage: "/api/storage",
  memoryAdd: "/api/storage/memory",
  memoryDelete: (id: number) => `/api/storage/memory/${id}/delete`,
  blobDelete: (cid: string) => `/api/storage/blobs/${encodeURIComponent(cid)}/delete`,
  recall: "/api/storage/recall",
  usage: (hours: number) => `/api/usage?hours=${hours}`,
  nodeAction: (action: "start" | "stop" | "restart" | "sync") => `/api/node/${action}`,
  /** 从外部结束核心的正常途径（ANet One 的停止、更新与迁移）。 */
  quit: "/api/app/quit",
  /**
   * 登录项：0.3.0 起 GET 读取、POST `{enabled}` 修改（菜单栏应用；后台核心从不登记自己）。
   * 较早的核心只有 POST，状态在 GET /api/settings 的 launchAtLogin 中。
   */
  loginItem: "/api/app/login-item",
  /**
   * 0.3.0：系统权限的状态（本地网络、语音识别）与须由本人处理的事项。路由为与核心约定的形状；
   * 较早的核心回答 404，此时本地网络的状态取自 GET /api/cards 的 pairing.localNetwork。
   */
  permissions: "/api/permissions",
  attention: "/api/attention",
  changes: (since: number | null, waitSeconds: number) =>
    since === null ? "/api/changes" : `/api/changes?since=${since}&wait=${waitSeconds}`,
} as const;

// ---- 应答 ----

/**
 * 1.0：`{api, app: {name, version, build}, platform, os, features}`（API.swift core）。0.3.0 另有
 * `mode`（background：ANet One 的后台核心；menubar：开发用的菜单栏应用）与 app 的 path、executable、
 * pid、signature 等。较早的核心没有这些项。
 */
export const wireCoreSchema = z.object({
  api: z.string(),
  app: z
    .object({
      name: optionalText,
      version: optionalText,
      build: optionalText,
      // 0.3.0：应用包路径、可执行文件、进程号与签名（team、adhoc、unsigned）。
      path: optionalText,
      executable: optionalText,
      pid: z.number().int().nullish(),
      signature: optionalText,
    })
    .nullish(),
  platform: nullableText,
  os: nullableText,
  mode: nullableText,
  features: z.array(z.unknown()).nullish(),
  permissions: z.unknown().optional(),
});
export type WireCore = z.output<typeof wireCoreSchema>;

/** 1.0：一类调用方的限频（Limits.swift LimitSet），0 表示不限。 */
export const wireLimitsSchema = z.object({
  perCallerPerMinute: count,
  perCallerPerDay: count,
  totalPerMinute: count,
  concurrent: count,
});
/** 1.0：授权的单独限频只保存给出的字段，未给出的沿用 peer 类的值。 */
export const wirePartialLimitsSchema = wireLimitsSchema.partial();
export const wireClassLimitsSchema = z.object({ card: wireLimitsSchema, peer: wireLimitsSchema });

/** 1.0：`{aid, label, addedAt, expiresAt|null, enabled, limits|null, state}`（API.swift grantView）。 */
export const wireGrantSchema = z.object({
  aid: z.string().min(1),
  label: nullableText,
  addedAt: z.number().nullish(),
  expiresAt: z.number().nullish(),
  enabled: z.boolean().nullish(),
  limits: z.unknown().optional(),
  state: optionalText,
});

export const wireEngineSchema = z.object({
  id: z.string(),
  title: optionalText,
  ready: z.boolean().optional(),
  note: optionalText,
});

/**
 * API.swift serviceView()。limits（生效值，已填入缺省值）、limitDefaults 与 grants 为 1.0 新增，
 * 缺省或格式不对时视为没有该功能。peers（全部授权的 AID，为早期界面保留）不读取。
 */
export const wireServiceSchema = z.object({
  key: z.string().min(1),
  title: optionalText,
  summary: optionalText,
  capabilities: z.array(z.string()).nullish(),
  engines: listOf(wireEngineSchema),
  enabled: z.boolean(),
  scope: z.string(),
  engine: z.string(),
  publicAllowed: z.boolean(),
  ready: z.boolean().optional(),
  note: optionalText,
  calls24h: z.number().optional(),
  grants: z.unknown().optional(),
  limits: z.unknown().optional(),
  limitDefaults: z.unknown().optional(),
});
export type WireService = z.output<typeof wireServiceSchema>;
/** GET /api/services；POST /api/services/{key} 另带 `service`，这里只取完整列表。 */
export const wireServicesSchema = z.object({ services: listOf(wireServiceSchema) });
/** 1.0：GET /api/services/{key}、授权的添加与撤销的应答中的 `service`。 */
export const wireOneServiceSchema = z.object({ service: wireServiceSchema });

/** 1.0：用量的计数（Services.swift usageByCaller）。 */
const wireUsageCountsShape = {
  calls: z.number(),
  failures: z.number().optional(),
  refused: z.number().optional(),
  limited: z.number().optional(),
  avgMs: z.number().nullish(),
  units: z.number().nullish(),
};
/** 1.0：`{caller, kind, name, grant|null, calls, failures, refused, limited, avgMs, units, lastCall}`。 */
export const wireCallerUsageSchema = z.object({
  caller: z.string(),
  kind: optionalText,
  name: nullableText,
  grant: nullableText,
  lastCall: z.number().nullish(),
  ...wireUsageCountsShape,
});
/** 1.0：`{key, hours, since, callers, totals}`；调用方至多 200 个，按 calls 从多到少。 */
export const wireServiceUsageSchema = z.object({
  hours: z.number().optional(),
  since: z.number().nullish(),
  callers: listOf(wireCallerUsageSchema),
  totals: z.object(wireUsageCountsShape).nullish(),
});
export type WireServiceUsage = z.output<typeof wireServiceUsageSchema>;

/** LocalLLM.swift json()。 */
export const wireModelSchema = z.object({
  id: z.string(),
  title: optionalText,
  repo: optionalText,
  size: optionalText,
  memoryGB: z.number().optional(),
});
export const wireLocalModelSchema = z.object({
  state: z.string(),
  detail: optionalText,
  progress: z.number().optional(),
  model: wireModelSchema.nullish(),
  installedModels: z.array(z.string()).nullish(),
  catalog: listOf(wireModelSchema),
  runtimeInstalled: z.boolean().optional(),
  startedAt: z.number().optional(),
  source: optionalText,
});
/** API.swift engines()：只读取本机大模型（mlx）。 */
export const wireEnginesSchema = z.object({ mlx: wireLocalModelSchema });
export type WireEngines = z.output<typeof wireEnginesSchema>;

/** API.swift nodeInfo()：节点状态与入站策略的公开能力。 */
export const wireNodeInfoSchema = z.object({
  status: wireNodeStatusSchema,
  publicCapabilities: listOf(z.object({ id: z.string() })),
});
export type WireNodeInfo = z.output<typeof wireNodeInfoSchema>;

/**
 * 1.0：初始化的一步（Setup.swift NodeSetup.run）：`{id, outcome, detail, reason, command?,
 * advice?: {detail, command}, suggestedHub?, hub?, path?}`。path 不读取。
 */
export const wireSetupStepSchema = z.object({
  id: z.string().min(1),
  outcome: z.string(),
  detail: nullableText,
  reason: nullableText,
  command: nullableText,
  advice: z.object({ detail: nullableText, command: nullableText }).nullish(),
  suggestedHub: nullableText,
  hub: nullableText,
});
/** 1.0：`{ok, steps, node}`；node 同 GET /api/node（API.swift 在初始化后刷新读取）。 */
export const wireNodeSetupSchema = z.object({
  ok: z.boolean().optional(),
  steps: listOf(wireSetupStepSchema),
  node: z.unknown().optional(),
});
export type WireNodeSetup = z.output<typeof wireNodeSetupSchema>;

/** API.swift POST /api/try：`{result, ms}`。 */
export const wireTrySchema = z.object({
  result: z.record(z.string(), z.unknown()),
  ms: z.number().optional(),
});
export type WireTry = z.output<typeof wireTrySchema>;

/** 任何应答都接受（只看状态码的请求）。 */
export const wireAnySchema = z.unknown();

/**
 * 核心的拒绝：HTTP 状态非 200 与 `{error, detail, retry_after?, …}`（Base.swift ServiceError.body）。
 * 429 rate_limited 另带 retry_after（秒）与 limit。
 */
export const wireErrorSchema = z.object({
  error: z.string().min(1),
  detail: nullableText,
  retry_after: z.number().nullish(),
});

// ---- 应答到合同 ----

/** 1.0 功能名（API.swift features）。 */
const FEATURE_NAMES: Readonly<Record<keyof ANetLocalFeatures, string>> = {
  limits: "services.limits",
  grants: "services.grants",
  usage: "services.usage",
  nodeSetup: "node.setup",
  devices: "devices",
  pairOffers: "devices.pair-offer",
  changes: "changes",
};

const NO_FEATURES: ANetLocalFeatures = {
  limits: false,
  grants: false,
  usage: false,
  nodeSetup: false,
  devices: false,
  pairOffers: false,
  changes: false,
};

function mapMode(value: string | null | undefined): "background" | "menubar" | null {
  return value === "background" || value === "menubar" ? value : null;
}

/** core 为 null：较早的核心没有 GET /api/core，版本取自 GET /api/settings。 */
export function mapCore(core: WireCore | null, settings: WireSettings | null): ANetLocalCore {
  if (!core) {
    return {
      version: settings?.version ?? "",
      build: "",
      api: null,
      platform: null,
      mode: null,
      features: NO_FEATURES,
    };
  }
  const declared = new Set(
    (core.features ?? []).filter((item): item is string => typeof item === "string"),
  );
  const has = (key: keyof ANetLocalFeatures) => declared.has(FEATURE_NAMES[key]);
  return {
    version: core.app?.version ?? settings?.version ?? "",
    build: core.app?.build ?? "",
    api: core.api,
    platform: textOrNull(core.platform),
    mode: mapMode(core.mode),
    features: {
      limits: has("limits"),
      grants: has("grants"),
      usage: has("usage"),
      nodeSetup: has("nodeSetup"),
      devices: has("devices"),
      pairOffers: has("pairOffers"),
      changes: has("changes"),
    },
  };
}

/** 0.3.0 的核心身份（GET /api/core 的 app）：较早的核心各项为 null。 */
export interface CoreIdentity {
  readonly path: string | null;
  readonly executable: string | null;
  readonly pid: number | null;
  readonly signature: "team" | "adhoc" | "unsigned" | null;
}

export function mapCoreIdentity(core: WireCore | null): CoreIdentity {
  const signature = core?.app?.signature;
  const pid = core?.app?.pid;
  return {
    path: textOrNull(core?.app?.path),
    executable: textOrNull(core?.app?.executable),
    pid: typeof pid === "number" && pid > 0 ? pid : null,
    signature:
      signature === "team" || signature === "adhoc" || signature === "unsigned" ? signature : null,
  };
}

/** GET /api/permissions 的 keychain（0.3.0）：后端、状态与仍在 secrets.json 中的密钥数。 */
export interface CoreKeychain {
  readonly backend: string | null;
  readonly state: string | null;
  readonly fileItems: number | null;
}

export function mapKeychain(raw: unknown): CoreKeychain | null {
  const record = (raw as { keychain?: unknown } | null)?.keychain;
  if (!record || typeof record !== "object") return null;
  const { backend, state, fileItems } = record as Record<string, unknown>;
  return {
    backend: typeof backend === "string" ? backend : null,
    state: typeof state === "string" ? state : null,
    fileItems:
      typeof fileItems === "number" && Number.isInteger(fileItems) && fileItems >= 0
        ? fileItems
        : null,
  };
}

function mapLimits(raw: z.output<typeof wireLimitsSchema>): ANetLocalLimits {
  return {
    perCallerPerMinute: raw.perCallerPerMinute,
    perCallerPerDay: raw.perCallerPerDay,
    totalPerMinute: raw.totalPerMinute,
    concurrent: raw.concurrent,
  };
}

function mapClassLimits(raw: unknown): ANetLocalClassLimits | null {
  const parsed = wireClassLimitsSchema.safeParse(raw);
  if (!parsed.success) return null;
  return { card: mapLimits(parsed.data.card), peer: mapLimits(parsed.data.peer) };
}

const NO_LIMITS: ANetLocalLimits = {
  perCallerPerMinute: 0,
  perCallerPerDay: 0,
  totalPerMinute: 0,
  concurrent: 0,
};

const GRANT_STATES: readonly ANetLocalGrantState[] = ["active", "disabled", "expired"];

/**
 * 授权的单独限频：核心保存部分字段（Grant.limits），给出的字段取代 peer 类的值。合同给出合并后的
 * 生效值；没有单独限频（null 或空对象）时为 null。
 */
function mapGrant(raw: z.output<typeof wireGrantSchema>, peer: ANetLocalLimits): ANetLocalGrant {
  const partial = raw.limits ? wirePartialLimitsSchema.safeParse(raw.limits) : null;
  const own = partial?.success && Object.keys(partial.data).length > 0 ? partial.data : null;
  const enabled = raw.enabled ?? true;
  return {
    aid: raw.aid,
    label: raw.label ?? "",
    addedAt: raw.addedAt && raw.addedAt > 0 ? raw.addedAt : null,
    expiresAt: raw.expiresAt && raw.expiresAt > 0 ? raw.expiresAt : null,
    enabled,
    limits: own ? { ...peer, ...own } : null,
    // 1.0 的核心总是给出 state；缺省时只能按开关判断（到期由核心判定）。
    state: GRANT_STATES.find((state) => state === raw.state) ?? (enabled ? "active" : "disabled"),
  };
}

function mapGrants(raw: unknown, peer: ANetLocalLimits): readonly ANetLocalGrant[] | null {
  if (!Array.isArray(raw)) return null;
  return listOf(wireGrantSchema)
    .parse(raw)
    .map((grant) => mapGrant(grant, peer));
}

const SCOPES: readonly ANetLocalScope[] = ["mine", "people", "public"];

export function mapService(service: WireService): ANetLocalServiceEntry {
  const limits = mapClassLimits(service.limits);
  const limitDefaults = mapClassLimits(service.limitDefaults);
  return {
    key: service.key,
    title: service.title ?? service.key,
    summary: service.summary ?? "",
    capabilities: service.capabilities ?? [],
    engines: service.engines.map((engine) => ({
      id: engine.id,
      title: engine.title ?? engine.id,
      ready: engine.ready ?? false,
      note: engine.note ?? "",
    })),
    engine: service.engine,
    enabled: service.enabled,
    // 核心只保存三档范围；未知值按最窄的「仅本人卡片」显示。
    scope: SCOPES.find((scope) => scope === service.scope) ?? "mine",
    publicAllowed: service.publicAllowed,
    ready: service.ready ?? false,
    note: service.note ?? "",
    calls24h: Math.max(0, Math.trunc(service.calls24h ?? 0)),
    grants: mapGrants(service.grants, limits?.peer ?? limitDefaults?.peer ?? NO_LIMITS),
    limits,
    limitDefaults,
  };
}

const wholeCount = (value: number | undefined): number => Math.max(0, Math.trunc(value ?? 0));

function mapUsageCounts(
  raw: z.output<z.ZodObject<typeof wireUsageCountsShape>>,
): ANetLocalUsageCounts {
  return {
    calls: wholeCount(raw.calls),
    failures: wholeCount(raw.failures),
    refused: wholeCount(raw.refused),
    limited: wholeCount(raw.limited),
    avgMs: raw.avgMs ?? null,
    units: raw.units ?? null,
  };
}

function mapCallerUsage(raw: z.output<typeof wireCallerUsageSchema>): ANetLocalCallerUsage {
  const kind = raw.kind ?? "";
  return {
    ...mapUsageCounts(raw),
    caller: raw.caller,
    kind,
    name: raw.name ?? "",
    grant: kind === "peer" ? (GRANT_STATES.find((state) => state === raw.grant) ?? null) : null,
    lastCall: raw.lastCall && raw.lastCall > 0 ? raw.lastCall : null,
  };
}

export function mapServiceUsage(
  key: string,
  hours: number,
  usage: WireServiceUsage,
): ANetLocalServiceUsage {
  const callers = usage.callers.map(mapCallerUsage).sort((a, b) => b.calls - a.calls);
  // 核心总是给出合计；缺省时由列出的调用方相加（平均耗时按调用数加权）。
  const totals: ANetLocalUsageCounts = usage.totals
    ? mapUsageCounts(usage.totals)
    : {
        calls: callers.reduce((sum, caller) => sum + caller.calls, 0),
        failures: callers.reduce((sum, caller) => sum + caller.failures, 0),
        refused: callers.reduce((sum, caller) => sum + caller.refused, 0),
        limited: callers.reduce((sum, caller) => sum + caller.limited, 0),
        avgMs: null,
        units: null,
      };
  return {
    key,
    hours: usage.hours ?? hours,
    since: usage.since && usage.since > 0 ? usage.since : null,
    callers,
    totals,
  };
}

const MODEL_STATES: readonly ANetLocalModelState[] = [
  "absent",
  "installing",
  "installed",
  "starting",
  "running",
  "failed",
];

function mapModel(raw: z.output<typeof wireModelSchema>, installed: ReadonlySet<string>) {
  const model: ANetLocalModel = {
    id: raw.id,
    title: raw.title ?? raw.id,
    repo: raw.repo ?? "",
    size: raw.size ?? "",
    memoryGB: raw.memoryGB ?? 0,
    installed: installed.has(raw.id),
  };
  return model;
}

function mapSource(value: string | undefined): ANetLocalModelSource | null {
  return value === "modelscope" || value === "huggingface" ? value : null;
}

export function mapInference(engines: WireEngines, settings: WireSettings): ANetLocalInference {
  const llm = engines.mlx;
  const installed = new Set(llm.installedModels ?? []);
  return {
    // 未知状态按失败显示，说明取核心原文。
    state: MODEL_STATES.find((state) => state === llm.state) ?? "failed",
    detail: llm.detail ?? "",
    progress: Math.min(1, Math.max(0, llm.progress ?? 0)),
    selected: llm.model ? mapModel(llm.model, installed) : null,
    catalog: llm.catalog.map((model) => mapModel(model, installed)),
    runtimeInstalled: llm.runtimeInstalled ?? false,
    startedAt: llm.startedAt && llm.startedAt > 0 ? llm.startedAt : null,
    source: mapSource(llm.source ?? settings["llm.source"]),
    autostart: settings["llm.autostart"] ?? false,
  };
}

/** anet 0.3.9 的 hub.state 为 registered、registering、retrying、unregistered、idle、failed、error。 */
const HUB_REGISTERED = new Set(["registered", "connected", "online", "ready", "ok"]);

export function mapNode(info: WireNodeInfo): ANetLocalNode {
  const status = info.status;
  const hubState = status.hubState ?? "";
  return {
    running: status.running,
    aid: status.aid ?? "",
    name: status.name ?? "",
    hub: status.hub ?? "",
    hubState,
    registered: HUB_REGISTERED.has(hubState),
    version: status.version ?? "",
    message: status.message ?? "",
    offered: [...new Set(info.publicCapabilities.map((item) => item.id))],
  };
}

const SETUP_OUTCOMES: readonly ANetLocalSetupOutcome[] = [
  "ok",
  "done",
  "needs_action",
  "failed",
  "skipped",
];

/** 初始化的步骤（Setup.swift）。未知的 outcome 按 failed 显示，说明取核心原文。 */
export function mapSetupSteps(setup: WireNodeSetup): ANetLocalSetupStep[] {
  return setup.steps.map((step) => {
    const advice =
      step.advice && (step.advice.detail || step.advice.command)
        ? { detail: step.advice.detail ?? "", command: step.advice.command ?? "" }
        : null;
    return {
      id: step.id,
      outcome: SETUP_OUTCOMES.find((outcome) => outcome === step.outcome) ?? "failed",
      reason: textOrNull(step.reason),
      detail: textOrNull(step.detail),
      command: textOrNull(step.command),
      advice,
      suggestedHub: textOrNull(step.suggestedHub),
      hub: textOrNull(step.hub),
    };
  });
}

/** 初始化应答中的 node（同 GET /api/node）；格式不对时为 null，由调用方另行读取。 */
export function mapSetupNode(setup: WireNodeSetup): ANetLocalNode | null {
  const parsed = wireNodeInfoSchema.safeParse(setup.node);
  return parsed.success ? mapNode(parsed.data) : null;
}

const stringOf = (value: unknown): string | null =>
  typeof value === "string" && value !== "" ? value : null;

/** 本机试用的输出；结构不符时为 null。 */
export function mapTryOutput(
  capability: string,
  result: WireTry["result"],
): ANetLocalTryOutput | null {
  switch (capability) {
    case "llm.chat/1": {
      const text = stringOf(result.text);
      return text === null ? null : { kind: "reply", text };
    }
    case "text.summarize/1": {
      const summary = stringOf(result.summary);
      if (summary === null) return null;
      const todos = Array.isArray(result.todos)
        ? result.todos.filter((item): item is string => typeof item === "string" && item !== "")
        : [];
      return { kind: "summary", title: stringOf(result.title), summary, todos };
    }
    case "intent.classify": {
      const mode = stringOf(result.mode);
      if (mode === null) return null;
      return { kind: "intent", mode, confidence: typeof result.p === "number" ? result.p : null };
    }
    case "text.embed/1": {
      if (typeof result.dimension !== "number") return null;
      const count = Array.isArray(result.vectors) ? result.vectors.length : 0;
      return { kind: "embedding", dimension: result.dimension, count };
    }
    default:
      return null;
  }
}

export function tryModelOf(result: WireTry["result"]): string | null {
  return stringOf(result.model);
}

// ---- 请求正文 ----

/** POST /api/services/{key} 的设置项（enabled、scope、engine；只写给出的项）。 */
export function wireServiceSettingsBody(change: {
  readonly enabled?: boolean;
  readonly scope?: ANetLocalScope;
  readonly engine?: string;
}): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  if (change.enabled !== undefined) body.enabled = change.enabled;
  if (change.scope !== undefined) body.scope = change.scope;
  if (change.engine !== undefined) body.engine = change.engine;
  return body;
}

function wireLimits(limits: ANetLocalLimits) {
  return {
    perCallerPerMinute: limits.perCallerPerMinute,
    perCallerPerDay: limits.perCallerPerDay,
    totalPerMinute: limits.totalPerMinute,
    concurrent: limits.concurrent,
  };
}

/**
 * 1.0：POST /api/services/{key} `{limits: {<类别>: 四项 | null}}`。核心逐字段合并，未给出的类别不变；
 * null 使该类恢复缺省值。
 */
export function wireLimitsBody(
  callerClass: ANetLocalCallerClass,
  limits: ANetLocalLimits | null,
): Record<string, unknown> {
  return { limits: { [callerClass]: limits ? wireLimits(limits) : null } };
}

/**
 * 1.0：POST /api/services/{key}/grants `{aid, label?, expiresAt?, enabled?, limits?}`。没有该 AID 的授权时
 * 添加（缺省启用、长期有效、无单独限频），已有时只修改给出的字段；expiresAt 与 limits 为 null 时清除。
 * 单独限频写入全部四项（合同给出的是生效值）。
 */
export function wireGrantBody(grant: {
  readonly aid: string;
  readonly label?: string;
  readonly expiresAt?: number | null;
  readonly enabled?: boolean;
  readonly limits?: ANetLocalLimits | null;
}): Record<string, unknown> {
  const body: Record<string, unknown> = { aid: grant.aid };
  if (grant.label !== undefined) body.label = grant.label;
  if (grant.expiresAt !== undefined) body.expiresAt = grant.expiresAt;
  if (grant.enabled !== undefined) body.enabled = grant.enabled;
  if (grant.limits !== undefined) body.limits = grant.limits ? wireLimits(grant.limits) : null;
  return body;
}

/** 1.0：POST /api/node/setup `{hub?, name?}`（只在给出时发送）。 */
export function wireSetupBody(request: {
  readonly hub?: string;
  readonly name?: string;
}): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  if (request.hub !== undefined) body.hub = request.hub;
  if (request.name !== undefined) body.name = request.name;
  return body;
}

/** POST /api/engines/mlx/install|select 的 `{model}`；start 与 stop 没有正文。 */
export function wireModelBody(model: string | null): Record<string, unknown> {
  return model === null ? {} : { model };
}

/**
 * POST /api/settings：核心启动时载入所选模型（llm.autostart）。核心的登录项不经这里：后台核心由
 * ANet One 的 LaunchAgent 启动，从不登记自己。
 */
export function wireAutostartBody(enabled: boolean): Record<string, unknown> {
  return { "llm.autostart": enabled };
}

export function wireSourceBody(source: ANetLocalModelSource): Record<string, unknown> {
  return { "llm.source": source };
}

/** POST /api/try 的正文：对话能力以一条用户消息调用，其余以 text 调用。 */
export function wireTryBody(capability: string, text: string): Record<string, unknown> {
  if (capability === "llm.chat/1") {
    return {
      capability,
      args: { messages: [{ role: "user", content: text }], max_tokens: 400 },
    };
  }
  return { capability, args: { text } };
}
