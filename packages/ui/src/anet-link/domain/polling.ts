/**
 * ANet 页的轮询节奏（specs/anet-inbox-link.md「Polling」）。纯函数：只决定间隔，不持有计时器。
 */

/** 面板（待决请求与会话）每 2 秒；设备与状态每 10 秒；Inbox 不可用时每 10 秒只查状态。 */
export const ANET_PANEL_POLL_MS = 2_000;
export const ANET_DEVICES_POLL_MS = 10_000;
export const ANET_STATUS_POLL_MS = 10_000;
export const ANET_OFFLINE_RECHECK_MS = 10_000;

export type ANetConnection =
  | "checking"
  | "connected"
  | "not-installed"
  | "unsupported"
  | "unavailable";

export type ANetPollKind = "status" | "devices" | "panel";

/** 每类读取的间隔；null 表示不轮询。 */
export type ANetPollingPlan = Readonly<Record<ANetPollKind, number | null>>;

/**
 * 轮询档位：online 读全部，offline 只低频检查状态，none 不读。
 * 计时器按档位重建：checking 与 connected 同档，首次应答不会重建计时器。
 */
export type ANetPollingClass = "online" | "offline" | "none";

export function pollingClassOf(input: {
  visible: boolean;
  connection: ANetConnection;
}): ANetPollingClass {
  if (!input.visible || input.connection === "unsupported") return "none";
  if (input.connection === "connected" || input.connection === "checking") return "online";
  return "offline";
}

export function pollingPlanOf(pollingClass: ANetPollingClass): ANetPollingPlan {
  switch (pollingClass) {
    case "online":
      return {
        status: ANET_STATUS_POLL_MS,
        devices: ANET_DEVICES_POLL_MS,
        panel: ANET_PANEL_POLL_MS,
      };
    case "offline":
      // 未安装或不应答：只低频检查状态（服务只检查套接字），装好后页面自动恢复。
      return { status: ANET_OFFLINE_RECHECK_MS, devices: null, panel: null };
    case "none":
      return { status: null, devices: null, panel: null };
  }
}

/** 页面隐藏后再显示、或计划切换时：距上次读取已超过间隔的立即读取，否则等剩余时间。 */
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
