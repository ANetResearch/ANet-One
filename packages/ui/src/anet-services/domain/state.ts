import type {
  ANetLocalAttention,
  ANetLocalCore,
  ANetLocalDevices,
  ANetLocalDiagnostics,
  ANetLocalEngines,
  ANetLocalInference,
  ANetLocalNode,
  ANetLocalOffline,
  ANetLocalProviders,
  ANetLocalServiceEntry,
  ANetLocalServiceUsage,
  ANetLocalStorage,
  ANetLocalUsageReport,
} from "@/anet-services/contract.js";
import type { ANetLocalConnection } from "@/anet-services/domain/polling.js";

/**
 * 分区对核心的最近一次读取结果。唯一数据源是本机核心；这里只保存分区打开期间的最近应答，
 * 离线时清空数据，避免对已不可用的核心显示可点的操作。服务商密钥从不进入这里。
 */
export interface ANetLocalViewState {
  readonly connection: ANetLocalConnection;
  readonly offline: ANetLocalOffline | null;
  readonly core: ANetLocalCore | null;
  readonly services: readonly ANetLocalServiceEntry[] | null;
  readonly inference: ANetLocalInference | null;
  readonly node: ANetLocalNode | null;
  readonly providers: ANetLocalProviders | null;
  readonly engines: ANetLocalEngines | null;
  readonly devices: ANetLocalDevices | null;
  readonly storage: ANetLocalStorage | null;
  readonly diagnostics: ANetLocalDiagnostics | null;
  readonly usageReport: ANetLocalUsageReport | null;
  /** 核心报告的待处理事项（变化通知带来）；核心没有变化通知时为空。 */
  readonly attention: readonly ANetLocalAttention[];
  /** 按服务的用量；null 表示核心没有按服务的用量（较早的核心）。 */
  readonly usage: Readonly<Record<string, ANetLocalServiceUsage | null>>;
}

export const INITIAL_ANET_LOCAL_VIEW_STATE: ANetLocalViewState = {
  connection: "checking",
  offline: null,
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
  attention: [],
  usage: {},
};

type Connected<T> = { readonly state: "connected" } & T;
type Reply<T> = Connected<T> | ANetLocalOffline;

export type ANetLocalViewEvent =
  | { readonly type: "core"; readonly reply: Reply<{ readonly core: ANetLocalCore }> }
  | {
      readonly type: "services";
      readonly reply: Reply<{ readonly services: readonly ANetLocalServiceEntry[] }>;
    }
  | {
      readonly type: "inference";
      readonly reply: Reply<{ readonly inference: ANetLocalInference }>;
    }
  | { readonly type: "node"; readonly reply: Reply<{ readonly node: ANetLocalNode }> }
  | {
      readonly type: "providers";
      readonly reply: Reply<{ readonly providers: ANetLocalProviders }>;
    }
  | { readonly type: "engines"; readonly reply: Reply<{ readonly engines: ANetLocalEngines }> }
  | { readonly type: "devices"; readonly reply: Reply<{ readonly devices: ANetLocalDevices }> }
  | { readonly type: "storage"; readonly reply: Reply<{ readonly storage: ANetLocalStorage }> }
  | {
      readonly type: "diagnostics";
      readonly reply: Reply<{ readonly diagnostics: ANetLocalDiagnostics }>;
    }
  | {
      readonly type: "usageReport";
      readonly reply: Reply<{ readonly usage: ANetLocalUsageReport }>;
    }
  | {
      readonly type: "usage";
      readonly key: string;
      readonly reply: Reply<{ readonly usage: ANetLocalServiceUsage | null }>;
    }
  | { readonly type: "attention"; readonly attention: readonly ANetLocalAttention[] }
  | { readonly type: "offline"; readonly offline: ANetLocalOffline };

function sameJson(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function goOffline(state: ANetLocalViewState, offline: ANetLocalOffline): ANetLocalViewState {
  if (state.connection === offline.state && sameJson(state.offline, offline)) return state;
  return { ...INITIAL_ANET_LOCAL_VIEW_STATE, connection: offline.state, offline };
}

/** 写入一项数据：内容未变时保留原对象，定时读取不引起重新渲染。 */
function goOnline<K extends keyof ANetLocalViewState>(
  state: ANetLocalViewState,
  key: K,
  value: ANetLocalViewState[K],
): ANetLocalViewState {
  if (state.connection === "connected" && sameJson(state[key], value)) return state;
  return { ...state, connection: "connected", offline: null, [key]: value };
}

export function reduceANetLocalView(
  state: ANetLocalViewState,
  event: ANetLocalViewEvent,
): ANetLocalViewState {
  switch (event.type) {
    case "offline":
      return goOffline(state, event.offline);
    case "attention":
      return sameJson(state.attention, event.attention)
        ? state
        : { ...state, attention: event.attention };
    case "core":
      return event.reply.state === "connected"
        ? goOnline(state, "core", event.reply.core)
        : goOffline(state, event.reply);
    case "services":
      return event.reply.state === "connected"
        ? goOnline(state, "services", event.reply.services)
        : goOffline(state, event.reply);
    case "inference":
      return event.reply.state === "connected"
        ? goOnline(state, "inference", event.reply.inference)
        : goOffline(state, event.reply);
    case "node":
      return event.reply.state === "connected"
        ? goOnline(state, "node", event.reply.node)
        : goOffline(state, event.reply);
    case "providers":
      return event.reply.state === "connected"
        ? goOnline(state, "providers", event.reply.providers)
        : goOffline(state, event.reply);
    case "engines":
      return event.reply.state === "connected"
        ? goOnline(state, "engines", event.reply.engines)
        : goOffline(state, event.reply);
    case "devices":
      return event.reply.state === "connected"
        ? goOnline(state, "devices", event.reply.devices)
        : goOffline(state, event.reply);
    case "storage":
      return event.reply.state === "connected"
        ? goOnline(state, "storage", event.reply.storage)
        : goOffline(state, event.reply);
    case "diagnostics":
      return event.reply.state === "connected"
        ? goOnline(state, "diagnostics", event.reply.diagnostics)
        : goOffline(state, event.reply);
    case "usageReport":
      return event.reply.state === "connected"
        ? goOnline(state, "usageReport", event.reply.usage)
        : goOffline(state, event.reply);
    case "usage": {
      if (event.reply.state !== "connected") return goOffline(state, event.reply);
      const usage = event.reply.usage;
      if (state.connection === "connected" && sameJson(state.usage[event.key], usage)) return state;
      return {
        ...state,
        connection: "connected",
        offline: null,
        usage: { ...state.usage, [event.key]: usage },
      };
    }
  }
}

/** 本机大模型正在安装或载入：读取更勤。 */
export function inferenceBusyOf(state: ANetLocalViewState): boolean {
  const current = state.inference?.state;
  return current === "installing" || current === "starting";
}

/** 卡片配对窗口开放或有未用的手机配对码：设备读取更勤。 */
export function pairingActiveOf(state: ANetLocalViewState): boolean {
  const devices = state.devices;
  if (!devices) return false;
  return devices.pairing?.open === true || devices.offers.some((offer) => offer.state === "open");
}
