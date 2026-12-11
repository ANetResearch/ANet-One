import { z } from "zod";
import type {
  ANetLocalAttention,
  ANetLocalCardSettings,
  ANetLocalCardSettingsValues,
  ANetLocalDevice,
  ANetLocalDevices,
  ANetLocalDiagnostics,
  ANetLocalEngines,
  ANetLocalLocalNetwork,
  ANetLocalMemoryMatch,
  ANetLocalPairOffer,
  ANetLocalPairOfferItem,
  ANetLocalPairOfferState,
  ANetLocalPermission,
  ANetLocalProviders,
  ANetLocalStorage,
  ANetLocalUsageReport,
  ANetLocalFeatures,
} from "./types.js";
import {
  listOf,
  nullableText,
  textOrNull,
  wireNodeStatusSchema,
  type WireSettings,
} from "./coreWireShared.js";

/**
 * 本机核心线上形状的第二部分（与 coreWire.ts 同一规则）：设备与配对、卡片设置、服务商、引擎、存储、
 * 诊断、权限与用量。经 coreWire.ts 导出；与核心核对接口时与 coreWire.ts 一起看。
 */

/** 0.3.0 的 GET /api/changes：变化计数、是否有变化与待处理事项。 */
export const wireChangesSchema = z.object({
  seq: z.number().int().nonnegative(),
  changed: z.boolean().nullish(),
  attention: z.array(z.unknown()).nullish(),
});
export type WireChanges = z.output<typeof wireChangesSchema>;

const ATTENTION_CODE = /^[a-z][a-z0-9_]{0,40}$/;

/**
 * 待处理事项（GET /api/attention 的 items，或 GET /api/changes 的 attention）：只取 code、severity、
 * service（service_not_ready）与 session（pairing_request 的会话编号）；核心的标题与说明不显示（界面按 code
 * 本地化）。格式不对的条目跳过。
 */
export function mapAttention(raw: readonly unknown[] | null | undefined): ANetLocalAttention[] {
  return (raw ?? []).flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const record = item as Record<string, unknown>;
    if (typeof record.code !== "string" || !ATTENTION_CODE.test(record.code)) return [];
    const session = record.session as { id?: unknown } | null | undefined;
    return [
      {
        code: record.code,
        severity: record.severity === "decision" ? "decision" : "problem",
        service: typeof record.service === "string" ? record.service.slice(0, 64) : null,
        session: typeof session?.id === "string" ? session.id.slice(0, 64) : null,
      },
    ];
  });
}

// ---- 设备、服务商、引擎、存储、诊断（0.2.1 的接口与 0.3.0 新增的字段） ----

const anyNumber = z.number().optional();
const flag = z.boolean().optional();
const texts = z.array(z.unknown()).nullish();

/** Unix 秒：0、负数与缺省都是「从未」或「未知」。 */
const timeOrNull = (value: number | null | undefined): number | null =>
  typeof value === "number" && value > 0 ? value : null;
const textList = (value: readonly unknown[] | null | undefined): string[] =>
  (value ?? []).filter((item): item is string => typeof item === "string" && item !== "");

/** Gateway.swift cards()：两类设备（0.2.1 之前没有 kind，均为卡片）。 */
export const wireDeviceSchema = z.object({
  id: z.string().min(1),
  kind: nullableText,
  name: nullableText,
  displayName: nullableText,
  enrolled: anyNumber,
  lastSeen: anyNumber,
  online: flag,
  address: nullableText,
  calls24h: anyNumber,
  aid: nullableText,
  contacts: anyNumber,
  pending: flag,
});
export const wirePairingSessionSchema = z.object({
  id: z.string().min(1),
  card: nullableText,
  code: z.string(),
  confirmed: flag,
  done: flag,
  rejected: flag,
  created: anyNumber,
});
export const wireOfferItemSchema = z.object({
  id: z.string().min(1),
  name: nullableText,
  createdAt: anyNumber,
  expiresAt: anyNumber,
  state: z.string(),
  usedAt: z.number().nullish(),
  device: nullableText,
});
/** Pairing.swift state()：卡片的配对窗口与本地网络权限的判断。 */
export const wirePairingSchema = z.object({
  open: flag,
  until: anyNumber,
  localNetwork: z.object({ state: nullableText }).nullish(),
  sessions: listOf(wirePairingSessionSchema),
});
/** API.swift cards()：`{cards, devices?, pairing, offers?, url, addresses, port}`。 */
export const wireDevicesSchema = z.object({
  cards: listOf(wireDeviceSchema),
  devices: z.unknown().optional(),
  pairing: wirePairingSchema.nullish(),
  offers: listOf(wireOfferItemSchema),
  url: nullableText,
  addresses: texts,
  port: z.number().nullish(),
});
export type WireDevices = z.output<typeof wireDevicesSchema>;

/** POST /api/devices/pair-offer 的应答 `{offer: {id, name, createdAt, expiresAt, qr, …}}`；secret 与 uri 不读取。 */
export const wireCreatedOfferSchema = z.object({
  offer: z.object({
    id: z.string().min(1),
    name: nullableText,
    createdAt: anyNumber,
    expiresAt: anyNumber,
    qr: z.string(),
  }),
});
export type WireCreatedOffer = z.output<typeof wireCreatedOfferSchema>;

/** CardState.swift：卡片状态文档中 ANet One 显示的部分。 */
export const wireCardStateSchema = z.object({
  card: nullableText,
  name: nullableText,
  settings: z.record(z.string(), z.unknown()).nullish(),
  synced: anyNumber,
  pending: flag,
});
export type WireCardState = z.output<typeof wireCardStateSchema>;

/** API.swift providers()：密钥从不出现；只读取下列非机密字段。 */
export const wireProviderSettingsSchema = z.object({
  minimax: z
    .object({ configured: z.boolean(), chatModel: nullableText, voice: nullableText })
    .nullish(),
  openai: z
    .object({
      configured: z.boolean(),
      hasKey: flag,
      baseURL: nullableText,
      model: nullableText,
    })
    .nullish(),
  apple: z
    .object({
      voice: nullableText,
      voices: listOf(z.object({ id: z.string(), name: nullableText, language: nullableText })),
    })
    .nullish(),
});
export type WireProviderSettings = z.output<typeof wireProviderSettingsSchema>;

/** POST /api/providers/{id}/test：`{ok, reply, ms}`。 */
export const wireProviderTestSchema = z.object({
  ok: flag,
  reply: nullableText,
  ms: anyNumber,
});
export type WireProviderTest = z.output<typeof wireProviderTestSchema>;

/** API.swift engines() 中大模型之外的部分。 */
export const wireEngineExtrasSchema = z.object({
  intent: z.object({ installed: flag, loaded: flag }).nullish(),
  embedding: z.object({ loaded: flag, dimension: anyNumber }).nullish(),
  asr: z
    .object({ installed: flag, supported: z.boolean().nullish(), locale: nullableText })
    .nullish(),
  tts: z.object({ voices: anyNumber }).nullish(),
  servers: listOf(z.object({ name: nullableText, baseURL: z.string().min(1), models: texts })),
});
export type WireEngineExtras = z.output<typeof wireEngineExtrasSchema>;

/** API.swift storage()。 */
export const wireStorageSchema = z.object({
  memory: z.object({ count: anyNumber, chars: anyNumber }).nullish(),
  blobs: z.object({ count: anyNumber, bytes: anyNumber }).nullish(),
  database: anyNumber,
  models: anyNumber,
  path: nullableText,
  items: listOf(
    z.object({
      id: z.number().int(),
      at: anyNumber,
      text: z.string(),
      kind: nullableText,
      source: nullableText,
    }),
  ),
  recordings: listOf(
    z.object({
      cid: z.string().min(1),
      at: anyNumber,
      name: nullableText,
      mime: nullableText,
      size: anyNumber,
      source: nullableText,
      kind: nullableText,
    }),
  ),
});
export type WireStorage = z.output<typeof wireStorageSchema>;

/** POST /api/storage/recall：`{items: [{id, text, kind, at, score}]}`。 */
export const wireRecallSchema = z.object({
  items: listOf(
    z.object({
      id: z.number().int(),
      text: z.string(),
      kind: nullableText,
      at: anyNumber,
      score: anyNumber,
    }),
  ),
});
export type WireRecall = z.output<typeof wireRecallSchema>;

/** API.swift status() 中诊断读取的部分（服务、卡片与大模型另有路由，不读取）。 */
export const wireStatusSchema = z.object({
  version: nullableText,
  uptime: anyNumber,
  gateway: z
    .object({
      port: z.number().nullish(),
      listening: flag,
      error: nullableText,
      addresses: texts,
      url: nullableText,
    })
    .nullish(),
  capabilitySocket: z.object({ ok: flag, error: nullableText }).nullish(),
  sync: z.object({ at: anyNumber, error: nullableText }).nullish(),
  pairing: z.object({ localNetwork: z.object({ state: nullableText }).nullish() }).nullish(),
});
export type WireStatus = z.output<typeof wireStatusSchema>;

/** API.swift nodeInfo() 的全部字段（诊断：访问策略与文件位置）。 */
export const wireNodeDetailsSchema = z.object({
  status: wireNodeStatusSchema,
  binary: nullableText,
  dataDir: nullableText,
  policy: nullableText,
  allow: texts,
  trust: texts,
  publicCapabilities: listOf(z.object({ id: z.string(), allow_only: z.unknown().optional() })),
  managedPeers: texts,
  socket: nullableText,
  sync: z.object({ at: anyNumber, error: nullableText }).nullish(),
});
export type WireNodeDetails = z.output<typeof wireNodeDetailsSchema>;

/** API.swift usage(hours:)。 */
export const wireUsageReportSchema = z.object({
  hours: anyNumber,
  totals: z
    .object({ calls: anyNumber, failures: anyNumber, avgMs: z.number().nullish() })
    .nullish(),
  byCapability: listOf(
    z.object({
      capability: z.string(),
      calls: anyNumber,
      failures: z.number().nullish(),
      avg_ms: z.number().nullish(),
      max_ms: z.number().nullish(),
    }),
  ),
  byCaller: listOf(
    z.object({
      caller: z.string(),
      caller_kind: nullableText,
      calls: anyNumber,
      failures: z.number().nullish(),
      last: anyNumber,
    }),
  ),
  recent: listOf(
    z.object({
      at: anyNumber,
      capability: z.string(),
      caller: nullableText,
      caller_kind: nullableText,
      engine: nullableText,
      ms: anyNumber,
      ok: z.union([z.boolean(), z.number()]).nullish(),
      error: nullableText,
    }),
  ),
});
export type WireUsageReport = z.output<typeof wireUsageReportSchema>;

/**
 * 0.3.0 的 GET /api/permissions：以权限为键的对象 `{app, localNetwork: {state, detail, needed,
 * instruction, …}, speechRecognition: {…}, keychain: {state, …}}`。也接受把这些放在 `permissions`
 * 之下（对象或 `[{id, state, …}]` 数组）的形状。逐项在 mapPermissions 中校验，未知字段忽略。
 */
export const wirePermissionsSchema = z.record(z.string(), z.unknown());
export type WirePermissions = z.output<typeof wirePermissionsSchema>;

/** POST /api/app/login-item 与 0.3.0 的 GET：`{enabled}`。 */
export const wireLoginItemSchema = z.object({ enabled: z.boolean() });

const DEVICE_STATES: readonly ANetLocalPairOfferState[] = ["open", "used", "expired", "withdrawn"];
const wholeOrZero = (value: number | null | undefined): number =>
  typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0;

function mapLocalNetwork(state: string | null | undefined): ANetLocalLocalNetwork | null {
  if (state === "allowed" || state === "denied" || state === "unknown") return state;
  return state ? "unknown" : null;
}

export function mapDevice(raw: z.output<typeof wireDeviceSchema>): ANetLocalDevice {
  return {
    id: raw.id,
    kind: raw.kind || "card",
    name: raw.name ?? "",
    displayName: raw.displayName ?? "",
    enrolledAt: timeOrNull(raw.enrolled),
    lastSeen: timeOrNull(raw.lastSeen),
    online: raw.online === true,
    address: raw.address ?? "",
    calls24h: wholeOrZero(raw.calls24h),
    aid: raw.aid ?? "",
    contacts: wholeOrZero(raw.contacts),
    pendingSync: raw.pending === true,
  };
}

export function mapOfferItem(raw: z.output<typeof wireOfferItemSchema>): ANetLocalPairOfferItem {
  return {
    id: raw.id,
    name: raw.name ?? "",
    createdAt: timeOrNull(raw.createdAt),
    expiresAt: timeOrNull(raw.expiresAt),
    // 未知状态按已失效显示：不再提供撤销。
    state: DEVICE_STATES.find((state) => state === raw.state) ?? "expired",
    usedAt: timeOrNull(raw.usedAt),
    device: textOrNull(raw.device),
  };
}

export function mapDevices(
  raw: WireDevices,
  settings: WireSettings | null,
  features: ANetLocalFeatures,
): ANetLocalDevices {
  const pairing = raw.pairing ?? null;
  return {
    devices: raw.cards.map(mapDevice),
    pairing: pairing
      ? {
          open: pairing.open === true && timeOrNull(pairing.until) !== null,
          until: timeOrNull(pairing.until),
          sessions: pairing.sessions.map((session) => ({
            id: session.id,
            card: session.card ?? "",
            code: session.code,
            confirmed: session.confirmed === true,
            done: session.done === true,
            rejected: session.rejected === true,
            createdAt: timeOrNull(session.created),
          })),
        }
      : null,
    offers: raw.offers.map(mapOfferItem),
    localNetwork: mapLocalNetwork(pairing?.localNetwork?.state),
    gateway: {
      url: raw.url ?? "",
      addresses: textList(raw.addresses),
      port: typeof raw.port === "number" && raw.port > 0 ? raw.port : null,
    },
    wakeCards: settings?.["inbox.wakeCards"] ?? null,
    phones: features.devices && features.pairOffers,
  };
}

/** 二维码 SVG 的上限：核心生成的二维码约 10–30 KiB。 */
export const MAX_QR_SVG_BYTES = 256 * 1024;

/** 二维码 SVG 允许的元素：核心只生成 svg、rect 与 path（QRCode.swift）。 */
const QR_SVG_ELEMENTS = new Set(["svg", "rect", "path", "g", "title", "desc"]);

/**
 * 二维码只接受纯图形的 SVG：以 <svg 开头、带 SVG 命名空间、只含 QR_SVG_ELEMENTS 中的元素，
 * 不含事件属性、链接、外部引用、样式、注释、CDATA 或实体声明。界面另以 <img> 显示（不作为标记插入
 * 页面），这里是第二道防线。
 */
export function isSafeQrSvg(svg: string): boolean {
  if (svg.length === 0 || Buffer.byteLength(svg, "utf8") > MAX_QR_SVG_BYTES) return false;
  const text = svg.trim();
  if (!/^<svg[\s>]/.test(text) || !text.endsWith("</svg>")) return false;
  if (!/^<svg[^>]*\sxmlns="http:\/\/www\.w3\.org\/2000\/svg"/.test(text)) return false;
  if (/<[!?]|\son[a-z]+\s*=|href|javascript:|url\s*\(|style\s*=|&/i.test(text)) return false;
  for (const match of text.matchAll(/<\/?\s*([^\s/>]+)/g)) {
    if (!QR_SVG_ELEMENTS.has(match[1] ?? "")) return false;
  }
  return true;
}

/** 创建的配对码：二维码不安全时为 null（调用方报告 bad-response）。 */
export function mapCreatedOffer(raw: WireCreatedOffer): ANetLocalPairOffer | null {
  const offer = raw.offer;
  if (!isSafeQrSvg(offer.qr)) return null;
  return {
    id: offer.id,
    name: offer.name ?? "",
    createdAt: timeOrNull(offer.createdAt),
    expiresAt: timeOrNull(offer.expiresAt),
    qrSvg: offer.qr.trim(),
  };
}

const READOUTS = ["always", "screen_off", "never"] as const;
const NETWORKS = ["ask", "allow", "deny"] as const;
/** CardState.swift 的取值（与核心的校验一致）。 */
export const CARD_SCREEN_OFF_CHOICES = [0, 15, 30, 60, 120, 300, 600] as const;
export const CARD_AUTO_LOCK_CHOICES = [0, 60, 300, 900, 3600] as const;
/** 卡片名称至多 16 个字符（CardStates.nameChars）。 */
export const CARD_NAME_MAX = 16;

function choiceOf<T extends string | number>(
  choices: readonly T[],
  value: unknown,
  fallback: T,
): T {
  return choices.find((choice) => choice === value) ?? fallback;
}

export function mapCardState(raw: WireCardState, card: string): ANetLocalCardSettings {
  const settings = raw.settings ?? {};
  const volume = typeof settings.volume === "number" ? Math.trunc(settings.volume) : 8;
  const screenOffBattery = choiceOf(CARD_SCREEN_OFF_CHOICES, settings.screen_off_s, 30);
  return {
    card: raw.card || card,
    name: raw.name ?? "",
    settings: {
      readout: choiceOf(READOUTS, settings.readout, "never"),
      screenOffBattery,
      // 较早的状态文档没有外接电源时的熄屏时间：与电池时相同（卡片的做法）。
      screenOffPower: choiceOf(CARD_SCREEN_OFF_CHOICES, settings.screen_off_ac_s, screenOffBattery),
      autoLock: choiceOf(CARD_AUTO_LOCK_CHOICES, settings.auto_lock_s, 300),
      volume: Math.min(10, Math.max(1, volume)),
      network: choiceOf(NETWORKS, settings.network, "ask"),
    },
    syncedAt: timeOrNull(raw.synced),
    pending: raw.pending === true,
  };
}

/** POST /api/cards/{id}/state：只写改动的部分。 */
export function wireCardStateBody(change: {
  readonly name?: string;
  readonly settings?: Partial<ANetLocalCardSettingsValues>;
}): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  if (change.name !== undefined) body.name = change.name;
  if (change.settings) {
    const s = change.settings;
    const settings: Record<string, unknown> = {};
    if (s.readout !== undefined) settings.readout = s.readout;
    if (s.screenOffBattery !== undefined) settings.screen_off_s = s.screenOffBattery;
    if (s.screenOffPower !== undefined) settings.screen_off_ac_s = s.screenOffPower;
    if (s.autoLock !== undefined) settings.auto_lock_s = s.autoLock;
    if (s.volume !== undefined) settings.volume = s.volume;
    if (s.network !== undefined) settings.network = s.network;
    if (Object.keys(settings).length > 0) body.settings = settings;
  }
  return body;
}

export function mapProviderSettings(raw: WireProviderSettings): ANetLocalProviders {
  return {
    minimax: raw.minimax
      ? {
          configured: raw.minimax.configured,
          chatModel: raw.minimax.chatModel ?? "",
          voice: raw.minimax.voice ?? "",
        }
      : null,
    openai: raw.openai
      ? {
          configured: raw.openai.configured,
          hasKey: raw.openai.hasKey === true,
          baseURL: raw.openai.baseURL ?? "",
          model: raw.openai.model ?? "",
        }
      : null,
    apple: raw.apple
      ? {
          voice: raw.apple.voice ?? "",
          voices: raw.apple.voices.map((voice) => ({
            id: voice.id,
            name: voice.name || voice.id,
            language: voice.language ?? "",
          })),
        }
      : null,
  };
}

/**
 * POST /api/providers/{id}：只写给出的项。key 为 null 时发送空字符串（核心据此删除密钥）。
 * 本函数的返回值含密钥，只交给客户端发送，不得记录。
 */
export function wireProviderBody(change: {
  readonly key?: string | null;
  readonly chatModel?: string;
  readonly voice?: string;
  readonly baseURL?: string;
  readonly model?: string;
}): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  if (change.key !== undefined) body.key = change.key ?? "";
  for (const field of ["chatModel", "voice", "baseURL", "model"] as const) {
    if (change[field] !== undefined) body[field] = change[field];
  }
  return body;
}

export function mapEngines(raw: WireEngineExtras): ANetLocalEngines {
  return {
    servers: raw.servers.map((server) => ({
      name: server.name || server.baseURL,
      baseURL: server.baseURL,
      models: textList(server.models),
    })),
    intent: raw.intent
      ? { installed: raw.intent.installed === true, loaded: raw.intent.loaded === true }
      : null,
    embedding: raw.embedding
      ? { loaded: raw.embedding.loaded === true, dimension: wholeOrZero(raw.embedding.dimension) }
      : null,
    asr: raw.asr
      ? {
          installed: raw.asr.installed === true,
          supported: typeof raw.asr.supported === "boolean" ? raw.asr.supported : null,
          locale: raw.asr.locale ?? "",
        }
      : null,
    tts: raw.tts ? { voices: wholeOrZero(raw.tts.voices) } : null,
  };
}

export function mapStorage(raw: WireStorage): ANetLocalStorage {
  return {
    memory: { count: wholeOrZero(raw.memory?.count), chars: wholeOrZero(raw.memory?.chars) },
    files: { count: wholeOrZero(raw.blobs?.count), bytes: wholeOrZero(raw.blobs?.bytes) },
    databaseBytes: wholeOrZero(raw.database),
    modelsBytes: wholeOrZero(raw.models),
    path: raw.path ?? "",
    memories: raw.items.map((item) => ({
      id: item.id,
      at: timeOrNull(item.at),
      text: item.text,
      kind: item.kind ?? "",
      source: item.source ?? "",
    })),
    recordings: raw.recordings.map((item) => ({
      cid: item.cid,
      at: timeOrNull(item.at),
      name: item.name ?? "",
      mime: item.mime ?? "",
      size: wholeOrZero(item.size),
      source: item.source ?? "",
      kind: item.kind ?? "",
    })),
  };
}

export function mapMemoryMatches(raw: WireRecall): ANetLocalMemoryMatch[] {
  return raw.items.map((item) => ({
    id: item.id,
    text: item.text,
    kind: item.kind ?? "",
    at: timeOrNull(item.at),
    score: typeof item.score === "number" ? item.score : 0,
  }));
}

/** 核心的权限标识（驼峰或连字符）到合同的标识。 */
const PERMISSION_IDS: Readonly<Record<string, string>> = {
  localNetwork: "local-network",
  "local-network": "local-network",
  local_network: "local-network",
  speechRecognition: "speech-recognition",
  "speech-recognition": "speech-recognition",
  speech_recognition: "speech-recognition",
  speech: "speech-recognition",
  keychain: "keychain",
};

/** 不是权限的键（GET /api/permissions 的 app 是应用的身份）。 */
const NOT_PERMISSIONS = new Set(["app"]);

function permissionStateOf(value: unknown): ANetLocalPermission["state"] {
  switch (value) {
    case "allowed":
    case "authorized":
    case "granted":
    case "ok":
      return "granted";
    case "denied":
      return "denied";
    case "restricted":
    // 钥匙串在当前会话中锁定（核心不在登录后的图形会话中运行）。
    case "locked":
      return "restricted";
    case "notDetermined":
    case "not_determined":
    case "not-determined":
      return "not-determined";
    default:
      return "unknown";
  }
}

function permissionOf(id: string, value: unknown): ANetLocalPermission | null {
  if (!value || typeof value !== "object" || NOT_PERMISSIONS.has(id)) return null;
  const record = value as Record<string, unknown>;
  const key = PERMISSION_IDS[id] ?? id;
  if (!/^[a-z][a-z0-9-]{0,40}$/.test(key)) return null;
  // 文件存储的密钥（不用钥匙串）不是一项权限。
  if (key === "keychain" && record.state === "not used") return null;
  const detail = [record.detail, record.error, record.instruction].find(
    (item): item is string => typeof item === "string" && item !== "",
  );
  return {
    id: key,
    state: permissionStateOf(record.state ?? (record.ok === false ? "denied" : undefined)),
    detail: detail ? detail.slice(0, 500) : null,
    // 核心说明不需要的权限（例如 macOS 26 的本机语音识别不需要语音识别授权）不要求本人处理。
    needed: record.needed !== false,
  };
}

/**
 * 0.3.0 的权限：以权限为键的对象（GET /api/permissions 的顶层，或 `permissions` 之下）或数组；
 * 格式不对的条目跳过。没有权限信息（较早的核心）时为 null。
 */
export function mapPermissions(raw: unknown): ANetLocalPermission[] | null {
  if (Array.isArray(raw)) {
    return raw.flatMap((item) => {
      const id = (item as { id?: unknown } | null)?.id;
      const permission = typeof id === "string" ? permissionOf(id, item) : null;
      return permission ? [permission] : [];
    });
  }
  if (raw && typeof raw === "object") {
    const record = raw as Record<string, unknown>;
    if ("permissions" in record) return mapPermissions(record.permissions);
    const items = Object.entries(record).flatMap(([id, value]) => {
      const permission = permissionOf(id, value);
      return permission ? [permission] : [];
    });
    return items.length > 0 ? items : null;
  }
  return null;
}

/** 较早的核心只报告本地网络（配对窗口中的判断）。 */
export function localNetworkPermission(state: string | null | undefined): ANetLocalPermission[] {
  if (!state) return [];
  return [{ id: "local-network", state: permissionStateOf(state), detail: null, needed: true }];
}

function mapPolicyCapability(raw: { id: string; allow_only?: unknown }) {
  const only = Array.isArray(raw.allow_only) ? textList(raw.allow_only) : null;
  return { id: raw.id, allowOnly: only && only.length > 0 ? only : null };
}

export function mapDiagnostics(
  status: WireStatus,
  node: WireNodeDetails,
  settings: WireSettings,
  permissions: readonly ANetLocalPermission[],
): ANetLocalDiagnostics {
  const gateway = status.gateway;
  const backend = settings.secretsBackend;
  return {
    uptime: typeof status.uptime === "number" && status.uptime >= 0 ? status.uptime : null,
    gateway: {
      listening: gateway?.listening === true,
      port: typeof gateway?.port === "number" && gateway.port > 0 ? gateway.port : null,
      url: gateway?.url ?? "",
      addresses: textList(gateway?.addresses),
      error: textOrNull(gateway?.error),
    },
    capabilityInterface: {
      ok: status.capabilitySocket?.ok === true,
      error: textOrNull(status.capabilitySocket?.error),
    },
    sync: {
      at: timeOrNull(node.sync?.at ?? status.sync?.at),
      error: textOrNull(node.sync?.error ?? status.sync?.error),
    },
    policy: {
      mode: node.policy ?? "",
      allow: textList(node.allow),
      trust: textList(node.trust),
      publicCapabilities: node.publicCapabilities.map(mapPolicyCapability),
      managedPeers: textList(node.managedPeers),
    },
    files: {
      dataDir: settings.dataDir ?? "",
      log: settings.log ?? "",
      apiSocket: settings.apiSocketPath ?? "",
      capabilitySocket: node.socket ?? "",
      nodeBinary: node.binary ?? "",
      nodeDataDir: node.dataDir ?? "",
    },
    secretsBackend: backend === "keychain" || backend === "file" ? backend : null,
    permissions: [...permissions],
  };
}

export function mapUsageReport(raw: WireUsageReport, hours: number): ANetLocalUsageReport {
  return {
    hours: typeof raw.hours === "number" && raw.hours > 0 ? raw.hours : hours,
    totals: {
      calls: wholeOrZero(raw.totals?.calls),
      failures: wholeOrZero(raw.totals?.failures),
      avgMs: raw.totals?.avgMs ?? null,
    },
    byCapability: raw.byCapability
      .map((item) => ({
        capability: item.capability,
        calls: wholeOrZero(item.calls),
        failures: wholeOrZero(item.failures),
        avgMs: item.avg_ms ?? null,
        maxMs: item.max_ms ?? null,
      }))
      .sort((a, b) => b.calls - a.calls),
    byCaller: raw.byCaller.map((item) => ({
      caller: item.caller,
      kind: item.caller_kind ?? "",
      calls: wholeOrZero(item.calls),
      failures: wholeOrZero(item.failures),
      lastCall: timeOrNull(item.last),
    })),
    recent: raw.recent.map((item) => ({
      at: timeOrNull(item.at),
      capability: item.capability,
      caller: item.caller ?? "",
      kind: item.caller_kind ?? "",
      engine: item.engine ?? "",
      ms: wholeOrZero(item.ms),
      ok: item.ok === true || item.ok === 1,
      error: textOrNull(item.error),
    })),
  };
}
