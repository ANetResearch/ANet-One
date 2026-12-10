import {
  ANET_LOCAL_TRY_CAPABILITIES,
  type ANetLocalCorePage,
  type ANetLocalInferenceChange,
  type ANetLocalServiceChange,
  type ANetLocalTryRequest,
} from "./contract.js";
import type {
  ANetLocalLimits,
  ANetLocalModelSource,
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
const PAGES: readonly ANetLocalCorePage[] = ["models", "services"];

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
    case "start-at-login": {
      const enabled = checkBoolean(raw.enabled, "enabled");
      if (enabled === undefined) throw invalidRequest("enabled");
      return { kind: "start-at-login", enabled };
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

export function checkCorePage(request: unknown): ANetLocalCorePage {
  const page = (request as { page?: unknown } | null | undefined)?.page;
  const known = PAGES.find((item) => item === page);
  if (!known) throw invalidRequest("page");
  return known;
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
