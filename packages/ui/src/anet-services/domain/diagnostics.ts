import type {
  ANetLocalAttention,
  ANetLocalDiagnostics,
  ANetLocalPermission,
} from "@/anet-services/contract.js";
import type { ANetStatusShape } from "@/anet-services/domain/inference.js";

/**
 * 「数据」与「诊断」分区的纯逻辑（specs/anet-local-core-link.md「Data section」「Diagnostics section」）。
 */

/** 记忆一条的长度上限（与 Host 的校验一致）。 */
export const ANET_LOCAL_MEMORY_TEXT_MAX = 4_000;

export function memoryTextError(text: string): "empty" | "tooLong" | null {
  const value = text.trim();
  if (value.length === 0) return "empty";
  if (value.length > ANET_LOCAL_MEMORY_TEXT_MAX) return "tooLong";
  return null;
}

const UNITS = ["B", "KB", "MB", "GB", "TB"] as const;

/** 字节数的显示（1024 进制，一位小数）。 */
export function bytesText(bytes: number, locale?: string): string {
  let value = Math.max(0, bytes);
  let unit = 0;
  while (value >= 1024 && unit < UNITS.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const digits = unit === 0 || value >= 100 ? 0 : 1;
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(value)} ${UNITS[unit]}`;
}

/** 运行时长：天、小时、分钟。 */
export function uptimeOf(seconds: number): {
  readonly id: string;
  readonly values: Record<string, number>;
} {
  const days = Math.floor(seconds / 86_400);
  const hours = Math.floor((seconds % 86_400) / 3_600);
  const minutes = Math.floor((seconds % 3_600) / 60);
  if (days > 0) return { id: "anetServices.diagnostics.uptime.days", values: { days, hours } };
  if (hours > 0) {
    return { id: "anetServices.diagnostics.uptime.hours", values: { hours, minutes } };
  }
  return { id: "anetServices.diagnostics.uptime.minutes", values: { minutes } };
}

const KNOWN_PERMISSIONS = new Set(["local-network", "speech-recognition", "keychain"]);

export interface ANetLocalPermissionRow {
  readonly id: string;
  /** anetServices.permission.<id>；未知的权限为 null，界面显示 id。 */
  readonly labelId: string | null;
  readonly shape: ANetStatusShape;
  /** anetServices.permission.state.* */
  readonly stateId: string;
  /** 需要本人处理时的说明（anetServices.permission.<id>.action）；不需要时为 null。 */
  readonly actionId: string | null;
}

/**
 * 权限的显示。核心说明不需要的权限（语音识别）只显示状态，从不提示本人去授权；本地网络只在
 * 被拒绝时给出处理方法；钥匙串锁定时说明原因。
 */
export function permissionRowOf(permission: ANetLocalPermission): ANetLocalPermissionRow {
  const known = KNOWN_PERMISSIONS.has(permission.id);
  const blocked = permission.state === "denied" || permission.state === "restricted";
  const needsAction = permission.needed && blocked && known;
  return {
    id: permission.id,
    labelId: known ? `anetServices.permission.${permission.id}` : null,
    shape: permission.state === "granted" ? "solid" : needsAction ? "hollow" : "secondary",
    stateId: !permission.needed
      ? "anetServices.permission.state.notNeeded"
      : `anetServices.permission.state.${permission.state}`,
    actionId: needsAction ? `anetServices.permission.${permission.id}.action` : null,
  };
}

const KNOWN_ATTENTION = new Set([
  "pairing_request",
  "local_network_denied",
  "node_not_running",
  "sync_failed",
  "gateway_not_listening",
  "capability_socket_failed",
  "service_not_ready",
]);

/** 待处理事项的本地化文案（核心的标题与说明不显示）；未知的 code 不显示。 */
export function attentionMessagesOf(
  attention: readonly ANetLocalAttention[],
): readonly {
  readonly code: string;
  readonly id: string;
  readonly values?: Record<string, string>;
}[] {
  return attention.flatMap((item) =>
    KNOWN_ATTENTION.has(item.code)
      ? [
          {
            code: item.code,
            // 未指明服务的「服务未就绪」用不带服务名的文案。
            id:
              item.code === "service_not_ready" && !item.service
                ? "anetServices.attention.service_not_ready.any"
                : `anetServices.attention.${item.code}`,
            values: item.service ? { service: item.service } : undefined,
          },
        ]
      : [],
  );
}

/** 运行状态的各项：形状与文字。 */
export function runStateOf(diagnostics: ANetLocalDiagnostics): readonly {
  readonly id: "gateway" | "capabilityInterface" | "sync";
  readonly shape: ANetStatusShape;
  readonly stateId: string;
  readonly error: string | null;
}[] {
  return [
    {
      id: "gateway",
      shape: diagnostics.gateway.listening ? "solid" : "hollow",
      stateId: diagnostics.gateway.listening
        ? "anetServices.diagnostics.gateway.listening"
        : "anetServices.diagnostics.gateway.notListening",
      error: diagnostics.gateway.error,
    },
    {
      id: "capabilityInterface",
      shape: diagnostics.capabilityInterface.ok ? "solid" : "hollow",
      stateId: diagnostics.capabilityInterface.ok
        ? "anetServices.diagnostics.capability.ok"
        : "anetServices.diagnostics.capability.failed",
      error: diagnostics.capabilityInterface.error,
    },
    {
      id: "sync",
      shape: diagnostics.sync.error
        ? "hollow"
        : diagnostics.sync.at === null
          ? "secondary"
          : "solid",
      stateId: diagnostics.sync.error
        ? "anetServices.diagnostics.sync.failed"
        : diagnostics.sync.at === null
          ? "anetServices.diagnostics.sync.never"
          : "anetServices.diagnostics.sync.done",
      error: diagnostics.sync.error,
    },
  ];
}
