import type {
  ANetInboxDevice,
  ANetInboxIdentity,
  ANetInboxOffline,
  ANetInboxPanel,
  ANetInboxReply,
} from "@anet-one/services";
import type { ANetConnection } from "@/anet-link/domain/polling.js";

/**
 * 页面对 Inbox 的最近一次读取结果。唯一数据源是 Inbox；这里只保存打开页面期间的最近应答，
 * 离线时清空数据，避免对已不可用的 Inbox 显示可点的操作。
 */
export interface ANetViewState {
  readonly connection: ANetConnection;
  readonly offline: ANetInboxOffline | null;
  readonly identity: ANetInboxIdentity | null;
  readonly devices: readonly ANetInboxDevice[] | null;
  readonly panel: ANetInboxPanel | null;
}

export const INITIAL_ANET_VIEW_STATE: ANetViewState = {
  connection: "checking",
  offline: null,
  identity: null,
  devices: null,
  panel: null,
};

export type ANetViewEvent =
  | {
      readonly type: "status";
      readonly reply: ANetInboxReply<{ readonly inbox: ANetInboxIdentity }>;
    }
  | {
      readonly type: "devices";
      readonly reply: ANetInboxReply<{ readonly devices: readonly ANetInboxDevice[] }>;
    }
  | { readonly type: "panel"; readonly reply: ANetInboxReply<{ readonly panel: ANetInboxPanel }> }
  | { readonly type: "offline"; readonly offline: ANetInboxOffline };

function sameJson(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function goOffline(state: ANetViewState, offline: ANetInboxOffline): ANetViewState {
  if (state.connection === offline.state && sameJson(state.offline, offline)) return state;
  return { connection: offline.state, offline, identity: null, devices: null, panel: null };
}

function goOnline(state: ANetViewState, patch: Partial<ANetViewState>): ANetViewState {
  return { ...state, connection: "connected", offline: null, ...patch };
}

/** 应答归约：内容未变时保留原对象，2 秒一次的轮询不引起重新渲染。 */
export function reduceANetView(state: ANetViewState, event: ANetViewEvent): ANetViewState {
  switch (event.type) {
    case "offline":
      return goOffline(state, event.offline);
    case "status": {
      const reply = event.reply;
      if (reply.state !== "connected") return goOffline(state, reply);
      if (state.connection === "connected" && sameJson(state.identity, reply.inbox)) return state;
      return goOnline(state, { identity: reply.inbox });
    }
    case "devices": {
      const reply = event.reply;
      if (reply.state !== "connected") return goOffline(state, reply);
      if (state.connection === "connected" && sameJson(state.devices, reply.devices)) return state;
      return goOnline(state, { devices: reply.devices });
    }
    case "panel": {
      const reply = event.reply;
      if (reply.state !== "connected") return goOffline(state, reply);
      if (state.connection === "connected" && sameJson(state.panel, reply.panel)) return state;
      return goOnline(state, { panel: reply.panel });
    }
  }
}
