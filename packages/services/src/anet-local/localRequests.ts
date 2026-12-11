import {
  ANET_LOCAL_TRY_CAPABILITIES,
  type ANetLocalCardSettingsChange,
  type ANetLocalDeviceChange,
  type ANetLocalEngineChange,
  type ANetLocalInferenceChange,
  type ANetLocalNodeAction,
  type ANetLocalProviderChange,
  type ANetLocalServiceChange,
  type ANetLocalStorageChange,
  type ANetLocalTryRequest,
} from "./contract.js";
import type {
  ANetLocalCardSettingsValues,
  ANetLocalLimits,
  ANetLocalModelSource,
  ANetLocalProviderId,
  ANetLocalScope,
  ANetLocalSetupRequest,
} from "./types.js";

/**
 * 请求的校验（纯函数）。核心仍会再校验一次；这里挡住明显错误的输入，让 Host 不把它们发给核心，
 * 也让手机之外的调用方得到一致的错误。
 */

export const ANET_LOCAL_INVALID_REQUEST = "anet-local.invalid-request";

export function invalidRequest(field: string): Error {
  return Object.assign(new Error(`${ANET_LOCAL_INVALID_REQUEST}: ${field}`), {
    code: ANET_LOCAL_INVALID_REQUEST,
  });
}

const KEY_RE = /^[a-z0-9][a-z0-9._-]{0,31}$/;
const ENGINE_RE = /^[a-z0-9][a-z0-9._-]{0,31}$/;
const MODEL_RE = /^[a-z0-9][a-z0-9._-]{0,63}$/;
/** 与核心的 Grant.isAID 一致：以 bafy 开头，41–128 个 ASCII 字母或数字。 */
const AID_RE = /^bafy[A-Za-z0-9]{37,124}$/;

/** 备注不得含控制字符（换行、制表符等）。 */
function hasControlCharacter(text: string): boolean {
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    if (code < 0x20 || code === 0x7f) return true;
  }
  return false;
}

export const ANET_LOCAL_MAX_LABEL = 60;
/** 节点名称的上限（与核心的 NodeSetup.validName 一致）。 */
export const ANET_LOCAL_MAX_NODE_NAME = 64;
export const ANET_LOCAL_MAX_TRY_TEXT = 4000;
export const ANET_LOCAL_MAX_LIMIT = 1_000_000;
/** 用量的统计时段：1 小时到 90 天（与核心的 /api/usage 一致）。 */
export const ANET_LOCAL_MAX_USAGE_HOURS = 24 * 90;
/** 到期时间的上限（2100-01-01），挡住毫秒误当作秒的输入。 */
const MAX_EXPIRES_AT = 4_102_444_800;

const SCOPES: readonly ANetLocalScope[] = ["mine", "people", "public"];
const SOURCES: readonly ANetLocalModelSource[] = ["modelscope", "huggingface"];

export function isValidAid(value: string): boolean {
  return AID_RE.test(value);
}

function checkPattern(value: unknown, pattern: RegExp, field: string): string {
  if (typeof value !== "string" || !pattern.test(value)) throw invalidRequest(field);
  return value;
}

function checkBoolean(value: unknown, field: string): boolean | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "boolean") throw invalidRequest(field);
  return value;
}

function checkLabel(value: unknown): string {
  if (typeof value !== "string") throw invalidRequest("label");
  const label = value.trim();
  if ([...label].length > ANET_LOCAL_MAX_LABEL || hasControlCharacter(label)) {
    throw invalidRequest("label");
  }
  return label;
}

function checkExpiresAt(value: unknown): number | null {
  if (value === null) return null;
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value <= 0 ||
    value > MAX_EXPIRES_AT
  ) {
    throw invalidRequest("expiresAt");
  }
  return value;
}

export function checkLimits(value: unknown): ANetLocalLimits {
  if (!value || typeof value !== "object") throw invalidRequest("limits");
  const source = value as Record<string, unknown>;
  const field = (name: keyof ANetLocalLimits): number => {
    const item = source[name];
    if (
      typeof item !== "number" ||
      !Number.isInteger(item) ||
      item < 0 ||
      item > ANET_LOCAL_MAX_LIMIT
    ) {
      throw invalidRequest(`limits.${name}`);
    }
    return item;
  };
  return {
    perCallerPerMinute: field("perCallerPerMinute"),
    perCallerPerDay: field("perCallerPerDay"),
    totalPerMinute: field("totalPerMinute"),
    concurrent: field("concurrent"),
  };
}

export function checkServiceKey(value: unknown): string {
  return checkPattern(value, KEY_RE, "key");
}

/** 变化通知的 since：省略或 null 为立即应答；否则为非负整数。 */
export function checkChangesSince(value: unknown): number | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    throw invalidRequest("since");
  }
  return value;
}

export function checkUsageHours(value: unknown): number {
  if (value === undefined) return 24;
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 1 ||
    value > ANET_LOCAL_MAX_USAGE_HOURS
  ) {
    throw invalidRequest("hours");
  }
  return value;
}

/** 校验一项服务修改，返回只含已知字段的副本。 */
export function checkServiceChange(change: unknown): ANetLocalServiceChange {
  if (!change || typeof change !== "object") throw invalidRequest("change");
  const raw = change as Record<string, unknown>;
  const key = checkServiceKey(raw.key);
  switch (raw.kind) {
    case "settings": {
      const enabled = checkBoolean(raw.enabled, "enabled");
      let scope: ANetLocalScope | undefined;
      if (raw.scope !== undefined) {
        scope = SCOPES.find((item) => item === raw.scope);
        if (!scope) throw invalidRequest("scope");
      }
      const engine =
        raw.engine === undefined ? undefined : checkPattern(raw.engine, ENGINE_RE, "engine");
      if (enabled === undefined && scope === undefined && engine === undefined) {
        throw invalidRequest("settings");
      }
      return {
        kind: "settings",
        key,
        ...(enabled === undefined ? {} : { enabled }),
        ...(scope === undefined ? {} : { scope }),
        ...(engine === undefined ? {} : { engine }),
      };
    }
    case "limits": {
      if (raw.callerClass !== "card" && raw.callerClass !== "peer") {
        throw invalidRequest("callerClass");
      }
      return {
        kind: "limits",
        key,
        callerClass: raw.callerClass,
        limits: raw.limits === null ? null : checkLimits(raw.limits),
      };
    }
    case "grant-add":
      return {
        kind: "grant-add",
        key,
        aid: checkPattern(raw.aid, AID_RE, "aid"),
        label: checkLabel(raw.label ?? ""),
        expiresAt: checkExpiresAt(raw.expiresAt ?? null),
      };
    case "grant-update": {
      const update = {
        kind: "grant-update" as const,
        key,
        aid: checkPattern(raw.aid, AID_RE, "aid"),
        ...(raw.enabled === undefined ? {} : { enabled: checkBoolean(raw.enabled, "enabled") }),
        ...(raw.label === undefined ? {} : { label: checkLabel(raw.label) }),
        ...(raw.expiresAt === undefined ? {} : { expiresAt: checkExpiresAt(raw.expiresAt) }),
        ...(raw.limits === undefined
          ? {}
          : { limits: raw.limits === null ? null : checkLimits(raw.limits) }),
      };
      if (Object.keys(update).length === 3) throw invalidRequest("grant-update");
      return update;
    }
    case "grant-revoke":
      return { kind: "grant-revoke", key, aid: checkPattern(raw.aid, AID_RE, "aid") };
    default:
      throw invalidRequest("kind");
  }
}

export function checkInferenceChange(change: unknown): ANetLocalInferenceChange {
  if (!change || typeof change !== "object") throw invalidRequest("change");
  const raw = change as Record<string, unknown>;
  switch (raw.kind) {
    case "start":
    case "stop":
      return { kind: raw.kind };
    case "install":
    case "select":
      return { kind: raw.kind, model: checkPattern(raw.model, MODEL_RE, "model") };
    case "autostart": {
      const enabled = checkBoolean(raw.enabled, "enabled");
      if (enabled === undefined) throw invalidRequest("enabled");
      return { kind: "autostart", enabled };
    }
    case "source": {
      const source = SOURCES.find((item) => item === raw.source);
      if (!source) throw invalidRequest("source");
      return { kind: "source", source };
    }
    default:
      throw invalidRequest("kind");
  }
}

export function checkTryRequest(request: unknown): ANetLocalTryRequest {
  if (!request || typeof request !== "object") throw invalidRequest("request");
  const raw = request as Record<string, unknown>;
  const capability = ANET_LOCAL_TRY_CAPABILITIES.find((item) => item === raw.capability);
  if (!capability) throw invalidRequest("capability");
  if (typeof raw.text !== "string") throw invalidRequest("text");
  const text = raw.text.trim();
  if (text === "" || [...text].length > ANET_LOCAL_MAX_TRY_TEXT) throw invalidRequest("text");
  return { capability, text };
}

/** hub 地址：https，或回环地址上的 http；不带用户信息与查询（与核心的 NodeSetup.validHub 一致）。 */
export function isValidHub(value: string): boolean {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (!url.hostname || url.username || url.password || url.search) return false;
  if (url.protocol === "https:") return true;
  return url.protocol === "http:" && ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
}

/** 节点名称：1–64 个字符，不含控制字符。 */
export function isValidNodeName(value: string): boolean {
  const length = [...value].length;
  return length >= 1 && length <= ANET_LOCAL_MAX_NODE_NAME && !hasControlCharacter(value);
}

/** 节点初始化的输入：两项都可省略；给出时去掉首尾空白后校验。 */
export function checkSetupRequest(request: unknown): ANetLocalSetupRequest {
  if (request === undefined || request === null) return {};
  if (typeof request !== "object") throw invalidRequest("request");
  const raw = request as Record<string, unknown>;
  const out: { hub?: string; name?: string } = {};
  if (raw.hub !== undefined) {
    if (typeof raw.hub !== "string" || !isValidHub(raw.hub.trim())) throw invalidRequest("hub");
    out.hub = raw.hub.trim();
  }
  if (raw.name !== undefined) {
    if (typeof raw.name !== "string" || !isValidNodeName(raw.name.trim())) {
      throw invalidRequest("name");
    }
    out.name = raw.name.trim();
  }
  return out;
}

// ---- 设备、服务商、引擎、存储与节点（specs/anet-local-core-link.md 各分区） ----

/** 设备编号：卡片编号（十六进制）与手机编号；与核心的编号规则一致的宽松检查。 */
const DEVICE_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
/** 配对请求与配对码的编号（核心生成的十六进制）。 */
const TOKEN_RE = /^[A-Za-z0-9_-]{1,64}$/;
/** 文件的内容编号（CID）。 */
const CID_RE = /^[A-Za-z0-9]{8,128}$/;
/** 设备名称至多 40 个字符（核心的 rename 与 pair-offer）。 */
export const ANET_LOCAL_MAX_DEVICE_NAME = 40;
/** 卡片显示的名称至多 16 个字符（CardStates.nameChars）。 */
export const ANET_LOCAL_MAX_CARD_NAME = 16;
/** 服务商密钥至多 512 个字符、不含换行（与核心的 updateProvider 一致）。 */
export const ANET_LOCAL_MAX_KEY = 512;
/** 模型名、声音与接口地址等设置项的上限。 */
const MAX_PROVIDER_FIELD = 512;
/** 记忆与检索文字的上限。 */
export const ANET_LOCAL_MAX_MEMORY_TEXT = 4000;
/** 卡片配对窗口 30–600 秒；手机配对码 60–600 秒（核心的范围）。 */
const PAIRING_SECONDS = { min: 30, max: 600 } as const;
const OFFER_SECONDS = { min: 60, max: 600 } as const;

const READOUTS = ["always", "screen_off", "never"] as const;
const NETWORKS = ["ask", "allow", "deny"] as const;
const SCREEN_OFF = [0, 15, 30, 60, 120, 300, 600] as const;
const AUTO_LOCK = [0, 60, 300, 900, 3600] as const;
const PROVIDERS: readonly ANetLocalProviderId[] = ["minimax", "openai", "apple"];
const NODE_ACTIONS: readonly ANetLocalNodeAction[] = ["start", "stop", "restart", "sync"];

function checkName(value: unknown, max: number, field: string, allowEmpty: boolean): string {
  if (typeof value !== "string") throw invalidRequest(field);
  const name = value.trim();
  const length = [...name].length;
  if ((!allowEmpty && length === 0) || length > max || hasControlCharacter(name)) {
    throw invalidRequest(field);
  }
  return name;
}

function checkSeconds(value: unknown, range: { min: number; max: number }): number {
  if (typeof value !== "number" || !Number.isInteger(value)) throw invalidRequest("seconds");
  if (value < range.min || value > range.max) throw invalidRequest("seconds");
  return value;
}

export function checkDeviceId(value: unknown): string {
  return checkPattern(value, DEVICE_ID_RE, "id");
}

export function checkDeviceChange(change: unknown): ANetLocalDeviceChange {
  if (!change || typeof change !== "object") throw invalidRequest("change");
  const raw = change as Record<string, unknown>;
  switch (raw.kind) {
    case "pairing-open":
      return { kind: "pairing-open", seconds: checkSeconds(raw.seconds, PAIRING_SECONDS) };
    case "pairing-close":
      return { kind: "pairing-close" };
    case "pairing-answer": {
      const accept = checkBoolean(raw.accept, "accept");
      if (accept === undefined) throw invalidRequest("accept");
      return {
        kind: "pairing-answer",
        session: checkPattern(raw.session, TOKEN_RE, "session"),
        accept,
      };
    }
    case "offer-create":
      return {
        kind: "offer-create",
        name: checkName(raw.name ?? "", ANET_LOCAL_MAX_DEVICE_NAME, "name", true),
        ...(raw.seconds === undefined ? {} : { seconds: checkSeconds(raw.seconds, OFFER_SECONDS) }),
      };
    case "offer-withdraw":
      return { kind: "offer-withdraw", id: checkPattern(raw.id, TOKEN_RE, "id") };
    case "rename":
      return {
        kind: "rename",
        id: checkDeviceId(raw.id),
        name: checkName(raw.name, ANET_LOCAL_MAX_DEVICE_NAME, "name", false),
      };
    case "revoke":
      return { kind: "revoke", id: checkDeviceId(raw.id) };
    case "wake-cards": {
      const enabled = checkBoolean(raw.enabled, "enabled");
      if (enabled === undefined) throw invalidRequest("enabled");
      return { kind: "wake-cards", enabled };
    }
    default:
      throw invalidRequest("kind");
  }
}

function checkChoice<T extends string | number>(
  choices: readonly T[],
  value: unknown,
  field: string,
): T {
  const found = choices.find((choice) => choice === value);
  if (found === undefined) throw invalidRequest(field);
  return found;
}

export function checkCardSettingsChange(change: unknown): ANetLocalCardSettingsChange {
  if (!change || typeof change !== "object") throw invalidRequest("change");
  const raw = change as Record<string, unknown>;
  const id = checkDeviceId(raw.id);
  const out: { id: string; name?: string; settings?: Partial<ANetLocalCardSettingsValues> } = {
    id,
  };
  if (raw.name !== undefined) {
    out.name = checkName(raw.name, ANET_LOCAL_MAX_CARD_NAME, "name", false);
  }
  if (raw.settings !== undefined) {
    if (!raw.settings || typeof raw.settings !== "object") throw invalidRequest("settings");
    const s = raw.settings as Record<string, unknown>;
    const settings: {
      -readonly [K in keyof ANetLocalCardSettingsValues]?: ANetLocalCardSettingsValues[K];
    } = {};
    if (s.readout !== undefined) settings.readout = checkChoice(READOUTS, s.readout, "readout");
    if (s.screenOffBattery !== undefined) {
      settings.screenOffBattery = checkChoice(SCREEN_OFF, s.screenOffBattery, "screenOffBattery");
    }
    if (s.screenOffPower !== undefined) {
      settings.screenOffPower = checkChoice(SCREEN_OFF, s.screenOffPower, "screenOffPower");
    }
    if (s.autoLock !== undefined)
      settings.autoLock = checkChoice(AUTO_LOCK, s.autoLock, "autoLock");
    if (s.volume !== undefined) {
      if (
        typeof s.volume !== "number" ||
        !Number.isInteger(s.volume) ||
        s.volume < 1 ||
        s.volume > 10
      ) {
        throw invalidRequest("volume");
      }
      settings.volume = s.volume;
    }
    if (s.network !== undefined) settings.network = checkChoice(NETWORKS, s.network, "network");
    if (Object.keys(settings).length > 0) out.settings = settings;
  }
  if (out.name === undefined && out.settings === undefined) throw invalidRequest("change");
  return out;
}

/** 密钥：1–512 个字符，不含换行与其他控制字符；null 表示删除。错误信息不含密钥本身。 */
function checkKey(value: unknown): string | null {
  if (value === null) return null;
  if (typeof value !== "string") throw invalidRequest("key");
  const key = value.trim();
  if (key === "" || key.length > ANET_LOCAL_MAX_KEY || hasControlCharacter(key)) {
    throw invalidRequest("key");
  }
  return key;
}

function checkSetting(value: unknown, field: string): string {
  if (typeof value !== "string") throw invalidRequest(field);
  const text = value.trim();
  if (text.length > MAX_PROVIDER_FIELD || hasControlCharacter(text)) throw invalidRequest(field);
  return text;
}

/** 接口地址：空字符串（清除），或 http、https 地址（与核心的 bad_url 一致）。 */
function checkBaseURL(value: unknown): string {
  const text = checkSetting(value, "baseURL");
  if (text === "") return text;
  try {
    const url = new URL(text);
    if ((url.protocol === "http:" || url.protocol === "https:") && url.hostname) return text;
  } catch {
    // 落到下面的错误。
  }
  throw invalidRequest("baseURL");
}

export function checkProviderChange(change: unknown): ANetLocalProviderChange {
  if (!change || typeof change !== "object") throw invalidRequest("change");
  const raw = change as Record<string, unknown>;
  switch (raw.provider) {
    case "minimax": {
      const out = {
        provider: "minimax" as const,
        ...(raw.key === undefined ? {} : { key: checkKey(raw.key) }),
        ...(raw.chatModel === undefined
          ? {}
          : { chatModel: checkSetting(raw.chatModel, "chatModel") }),
        ...(raw.voice === undefined ? {} : { voice: checkSetting(raw.voice, "voice") }),
      };
      if (Object.keys(out).length === 1) throw invalidRequest("change");
      return out;
    }
    case "openai": {
      const out = {
        provider: "openai" as const,
        ...(raw.key === undefined ? {} : { key: checkKey(raw.key) }),
        ...(raw.baseURL === undefined ? {} : { baseURL: checkBaseURL(raw.baseURL) }),
        ...(raw.model === undefined ? {} : { model: checkSetting(raw.model, "model") }),
      };
      if (Object.keys(out).length === 1) throw invalidRequest("change");
      return out;
    }
    case "apple":
      return { provider: "apple", voice: checkSetting(raw.voice, "voice") };
    default:
      throw invalidRequest("provider");
  }
}

export function checkProviderId(request: unknown): ANetLocalProviderId {
  const provider = (request as { provider?: unknown } | null | undefined)?.provider;
  return checkChoice(PROVIDERS, provider, "provider");
}

export function checkEngineChange(change: unknown): ANetLocalEngineChange {
  if (!change || typeof change !== "object") throw invalidRequest("change");
  const raw = change as Record<string, unknown>;
  if (
    (raw.engine === "intent" || raw.engine === "embedding") &&
    (raw.action === "start" || raw.action === "stop")
  ) {
    return { engine: raw.engine, action: raw.action };
  }
  if (raw.engine === "asr" && raw.action === "install") return { engine: "asr", action: "install" };
  throw invalidRequest("engine");
}

function checkMemoryText(value: unknown, field: string): string {
  if (typeof value !== "string") throw invalidRequest(field);
  const text = value.trim();
  if (text === "" || [...text].length > ANET_LOCAL_MAX_MEMORY_TEXT) throw invalidRequest(field);
  return text;
}

export function checkStorageChange(change: unknown): ANetLocalStorageChange {
  if (!change || typeof change !== "object") throw invalidRequest("change");
  const raw = change as Record<string, unknown>;
  switch (raw.kind) {
    case "memory-add":
      return { kind: "memory-add", text: checkMemoryText(raw.text, "text") };
    case "memory-delete":
      if (typeof raw.id !== "number" || !Number.isInteger(raw.id) || raw.id < 0) {
        throw invalidRequest("id");
      }
      return { kind: "memory-delete", id: raw.id };
    case "recording-delete":
      return { kind: "recording-delete", cid: checkPattern(raw.cid, CID_RE, "cid") };
    default:
      throw invalidRequest("kind");
  }
}

export function checkSearchQuery(request: unknown): string {
  return checkMemoryText((request as { query?: unknown } | null | undefined)?.query, "query");
}

export function checkNodeAction(request: unknown): ANetLocalNodeAction {
  return checkChoice(
    NODE_ACTIONS,
    (request as { action?: unknown } | null | undefined)?.action,
    "action",
  );
}
