import { ANET_LOCAL_TRY_CAPABILITIES } from "@anet-one/services";
import type {
  ANetLocalGrant,
  ANetLocalLimits,
  ANetLocalOutcome,
  ANetLocalRefusal,
  ANetLocalScope,
  ANetLocalServiceEntry,
} from "@/anet-services/contract.js";

/**
 * 服务列表的界面逻辑（specs/anet-local-core-link.md「Services section」）。纯函数，不持有状态。
 */

/** 消息 id 与参数；界面用 intl.formatMessage 显示。 */
export interface ANetLocalMessage {
  readonly id: string;
  readonly values?: Readonly<Record<string, string | number>>;
}

/** 核心的服务（ANet Local Services.swift 的 serviceSpecs）：有译文的服务；其余显示核心的原文。 */
const KNOWN_SERVICES = new Set([
  "voice",
  "chat",
  "summarize",
  "vision",
  "asr",
  "tts",
  "intent",
  "embed",
  "memory",
  "recordings",
]);
const KNOWN_ENGINES = new Set([
  "minimax",
  "mlx",
  "openai",
  "apple",
  "local",
  "network",
  "pipeline",
]);

/** 服务名称与说明的消息 id；未知服务为 null（显示核心的原文）。 */
export function serviceTextIds(key: string): { title: string; summary: string } | null {
  if (!KNOWN_SERVICES.has(key)) return null;
  return {
    title: `anetServices.service.${key}.title`,
    summary: `anetServices.service.${key}.summary`,
  };
}

/** 引擎名称的消息 id；未知引擎为 null（显示核心的原文）。 */
export function engineTextId(id: string): string | null {
  return KNOWN_ENGINES.has(id) ? `anetServices.engine.${id}` : null;
}

/** 本机大模型在核心中的引擎标识。 */
export const LOCAL_MODEL_ENGINE = "mlx";
export const CHAT_SERVICE_KEY = "chat";

export const SCOPE_ORDER: readonly ANetLocalScope[] = ["mine", "people", "public"];

export interface ANetScopeOption {
  readonly scope: ANetLocalScope;
  readonly labelId: string;
  readonly descriptionId: string;
  /** 涉及个人数据的服务不能设为所有人：选项停用，并在选择之前说明原因。 */
  readonly disabled: boolean;
}

export function scopeOptionsOf(service: ANetLocalServiceEntry): readonly ANetScopeOption[] {
  return SCOPE_ORDER.map((scope) => ({
    scope,
    labelId: `anetServices.scope.${scope}`,
    descriptionId: `anetServices.scope.${scope}.description`,
    disabled: scope === "public" && !service.publicAllowed,
  }));
}

/** 需要确认的修改：扩大到所有人、撤销授权、正在运行时换模型。 */
export type ANetLocalConfirmation =
  | { readonly kind: "scope-public"; readonly service: string }
  | { readonly kind: "revoke"; readonly service: string; readonly grant: string }
  | { readonly kind: "select-model"; readonly model: string }
  | { readonly kind: "revoke-device"; readonly id: string; readonly name: string }
  | { readonly kind: "clear-key"; readonly provider: "minimax" | "openai"; readonly name: string }
  | { readonly kind: "delete-memory"; readonly id: number }
  | { readonly kind: "delete-recording"; readonly cid: string; readonly name: string }
  | { readonly kind: "stop-node" };

/** 改为某个范围是否需要确认：只有扩大到所有人需要。 */
export function scopeNeedsConfirmation(from: ANetLocalScope, to: ANetLocalScope): boolean {
  return to === "public" && from !== "public";
}

export function confirmationTextOf(confirmation: ANetLocalConfirmation): {
  readonly title: ANetLocalMessage;
  readonly consequence: ANetLocalMessage;
  readonly action: ANetLocalMessage;
} {
  switch (confirmation.kind) {
    case "scope-public":
      return {
        title: {
          id: "anetServices.confirm.public.title",
          values: { service: confirmation.service },
        },
        consequence: { id: "anetServices.confirm.public.consequence" },
        action: { id: "anetServices.confirm.public.action" },
      };
    case "revoke":
      return {
        title: { id: "anetServices.confirm.revoke.title", values: { name: confirmation.grant } },
        consequence: {
          id: "anetServices.confirm.revoke.consequence",
          values: { name: confirmation.grant, service: confirmation.service },
        },
        action: { id: "anetServices.confirm.revoke.action" },
      };
    case "select-model":
      return {
        title: { id: "anetServices.confirm.select.title", values: { model: confirmation.model } },
        consequence: { id: "anetServices.confirm.select.consequence" },
        action: { id: "anetServices.confirm.select.action" },
      };
    case "revoke-device":
      return {
        title: {
          id: "anetServices.confirm.revokeDevice.title",
          values: { name: confirmation.name },
        },
        consequence: { id: "anetServices.confirm.revokeDevice.consequence" },
        action: { id: "anetServices.confirm.revokeDevice.action" },
      };
    case "clear-key":
      return {
        title: { id: "anetServices.confirm.clearKey.title", values: { name: confirmation.name } },
        consequence: { id: "anetServices.confirm.clearKey.consequence" },
        action: { id: "anetServices.confirm.clearKey.action" },
      };
    case "delete-memory":
      return {
        title: { id: "anetServices.confirm.deleteMemory.title" },
        consequence: { id: "anetServices.confirm.deleteMemory.consequence" },
        action: { id: "anetServices.confirm.delete.action" },
      };
    case "delete-recording":
      return {
        title: {
          id: "anetServices.confirm.deleteRecording.title",
          values: { name: confirmation.name },
        },
        consequence: { id: "anetServices.confirm.deleteRecording.consequence" },
        action: { id: "anetServices.confirm.delete.action" },
      };
    case "stop-node":
      return {
        title: { id: "anetServices.confirm.stopNode.title" },
        consequence: { id: "anetServices.confirm.stopNode.consequence" },
        action: { id: "anetServices.confirm.stopNode.action" },
      };
  }
}

/** 对话服务是否使用本机大模型。 */
export function chatUsesLocalModel(services: readonly ANetLocalServiceEntry[] | null): boolean {
  return (
    services?.find((service) => service.key === CHAT_SERVICE_KEY)?.engine === LOCAL_MODEL_ENGINE
  );
}

/**
 * 「对话服务使用本机大模型」开关对应的引擎。开启选本机大模型；关闭选第一个已就绪的其他引擎，
 * 都未就绪时选核心列出的第一个其他引擎。无需修改或无法修改时为 null。
 */
export function chatEngineFor(
  services: readonly ANetLocalServiceEntry[] | null,
  useLocal: boolean,
): string | null {
  const chat = services?.find((service) => service.key === CHAT_SERVICE_KEY);
  if (!chat || !chat.engines.some((engine) => engine.id === LOCAL_MODEL_ENGINE)) return null;
  if (useLocal) return chat.engine === LOCAL_MODEL_ENGINE ? null : LOCAL_MODEL_ENGINE;
  if (chat.engine !== LOCAL_MODEL_ENGINE) return null;
  const others = chat.engines.filter((engine) => engine.id !== LOCAL_MODEL_ENGINE);
  return (others.find((engine) => engine.ready) ?? others[0])?.id ?? null;
}

/** 本机试用：服务的第一个可试用的文字能力；涉及个人数据的服务不在 ANet One 中试用。 */
export function tryCapabilityOf(service: ANetLocalServiceEntry): string | null {
  if (!service.publicAllowed) return null;
  const capabilities: readonly string[] = ANET_LOCAL_TRY_CAPABILITIES;
  return service.capabilities.find((capability) => capabilities.includes(capability)) ?? null;
}

// ---- 授权 ----

/** 与核心的 Grant.isAID 一致：以 bafy 开头，41–128 个 ASCII 字母或数字。 */
const AID_RE = /^bafy[A-Za-z0-9]{37,124}$/;
export const GRANT_LABEL_MAX = 60;

export function isValidAid(value: string): boolean {
  return AID_RE.test(value);
}

/** 新授权的有效期（天）；null 为不过期。 */
export const GRANT_EXPIRY_CHOICES = [null, 1, 7, 30, 90] as const;
export type ANetGrantExpiryChoice = (typeof GRANT_EXPIRY_CHOICES)[number];

export function expiresAtOf(choice: ANetGrantExpiryChoice, nowSeconds: number): number | null {
  return choice === null ? null : Math.floor(nowSeconds) + choice * 86_400;
}

export type ANetGrantStatus =
  | { readonly kind: "active"; readonly expiresAt: number | null }
  | { readonly kind: "disabled"; readonly expiresAt: number | null }
  | { readonly kind: "expired"; readonly expiresAt: number };

/** 授权的状态取核心给出的 state（停用优先于到期，与核心一致）。 */
export function grantStatusOf(grant: ANetLocalGrant): ANetGrantStatus {
  if (grant.state === "expired" && grant.expiresAt !== null) {
    return { kind: "expired", expiresAt: grant.expiresAt };
  }
  return { kind: grant.state === "disabled" ? "disabled" : "active", expiresAt: grant.expiresAt };
}

/** 授权对象的显示名：备注，没有时为缩短的 AID。 */
export function grantNameOf(grant: ANetLocalGrant): string {
  return grant.label || shortId(grant.aid);
}

/** 长标识的缩写：前 10 位与后 6 位。 */
export function shortId(value: string): string {
  return value.length > 20 ? `${value.slice(0, 10)}…${value.slice(-6)}` : value;
}

/** 添加授权的输入检查；返回错误消息 id，通过时为 null。 */
export function grantInputError(
  aid: string,
  label: string,
  grants: readonly ANetLocalGrant[],
): string | null {
  const trimmed = aid.trim();
  if (trimmed === "") return null;
  if (!isValidAid(trimmed)) return "anetServices.grants.invalidAid";
  if (grants.some((grant) => grant.aid === trimmed)) return "anetServices.grants.duplicate";
  if ([...label.trim()].length > GRANT_LABEL_MAX) return "anetServices.grants.labelTooLong";
  return null;
}

// ---- 限频 ----

export const LIMIT_FIELDS = [
  "perCallerPerMinute",
  "perCallerPerDay",
  "totalPerMinute",
  "concurrent",
] as const satisfies ReadonlyArray<keyof ANetLocalLimits>;

export type ANetLimitsDraft = Readonly<Record<keyof ANetLocalLimits, string>>;
export const LIMIT_MAX = 1_000_000;

export function limitsDraftOf(limits: ANetLocalLimits): ANetLimitsDraft {
  return {
    perCallerPerMinute: String(limits.perCallerPerMinute),
    perCallerPerDay: String(limits.perCallerPerDay),
    totalPerMinute: String(limits.totalPerMinute),
    concurrent: String(limits.concurrent),
  };
}

/** 草稿转为限频：每项为 0 到 1000000 的整数（0 表示不限）；不合法时给出第一项不合法的字段。 */
export function parseLimitsDraft(
  draft: ANetLimitsDraft,
): { readonly limits: ANetLocalLimits } | { readonly invalid: keyof ANetLocalLimits } {
  const values: Partial<Record<keyof ANetLocalLimits, number>> = {};
  for (const field of LIMIT_FIELDS) {
    const text = draft[field].trim();
    if (!/^\d{1,7}$/.test(text) || Number(text) > LIMIT_MAX) return { invalid: field };
    values[field] = Number(text);
  }
  return { limits: values as ANetLocalLimits };
}

export function sameLimits(a: ANetLocalLimits | null, b: ANetLocalLimits | null): boolean {
  if (a === null || b === null) return a === b;
  return LIMIT_FIELDS.every((field) => a[field] === b[field]);
}

/** 一类限频是否为缺省值；核心未给出缺省值时视为是（不提供「恢复缺省值」）。 */
export function limitsAreDefault(
  limits: ANetLocalLimits,
  defaults: ANetLocalLimits | null | undefined,
): boolean {
  return !defaults || sameLimits(limits, defaults);
}

// ---- 用量 ----

/** 调用方类别的消息 id：本人卡片、其他 ANet 用户、这台电脑；未知类别为 null。 */
export function callerKindTextId(kind: string): string | null {
  return kind === "card" || kind === "peer" || kind === "local"
    ? `anetServices.usage.kind.${kind}`
    : null;
}

// ---- 结果 ----

/** 核心拒绝的说明（ANet Local 本机核心接口 1.0 的错误码）：已知的有译文，其余给出错误码。 */
const KNOWN_REFUSALS = new Set([
  // 服务设置（400）
  "personal_data_not_public",
  "bad_scope",
  "bad_engine",
  "bad_limits",
  // 授权（400、404）
  "bad_grants",
  "duplicate_grant",
  "too_many_grants",
  "aid_required",
  "bad_aid",
  "bad_label",
  "bad_expires_at",
  "bad_enabled",
  "no_such_grant",
  "no_such_service",
  // 调用（403、429、503）
  "not_allowed",
  "grant_expired",
  "provider_not_configured",
  "engine_unavailable",
  "engine_failed",
  "node_not_running",
  // 本机大模型与应用操作
  "bad_model",
  "not_installed",
  "no_such_action",
  "unexpected_result",
  // 设备、服务商与数据
  "no_such_card",
  "no_such_session",
  "no_such_offer",
  "no_such_provider",
  "bad_name",
  "bad_settings",
  "bad_key",
  "unsafe_qr",
  "text_required",
  "bad_cid",
]);

export function refusalMessageOf(refusal: ANetLocalRefusal): ANetLocalMessage {
  if (refusal.code === "rate_limited") {
    return refusal.retryAfter !== null && refusal.retryAfter > 0
      ? { id: "anetServices.refusal.rate_limited", values: { seconds: refusal.retryAfter } }
      : { id: "anetServices.refusal.rate_limited.later" };
  }
  if (KNOWN_REFUSALS.has(refusal.code)) return { id: `anetServices.refusal.${refusal.code}` };
  return { id: "anetServices.refusal.other", values: { code: refusal.code } };
}

/** 修改之后的提示；成功不提示（界面已显示读回的值）。 */
export function outcomeMessageOf(outcome: ANetLocalOutcome): ANetLocalMessage | null {
  switch (outcome.outcome) {
    case "applied":
      return null;
    case "refused":
      return refusalMessageOf(outcome.refusal);
    case "unsupported":
      return { id: "anetServices.older.action" };
  }
}
