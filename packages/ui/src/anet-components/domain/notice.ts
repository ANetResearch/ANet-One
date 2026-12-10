import type { ANetComponentsActivityReply } from "@/anet-components/contract.js";
import { ANET_COMPONENT_NAMES } from "@/anet-components/domain/components.js";

/**
 * 首次启动提示（specs/anet-components.md「First launch」）：只反映 Host 的自动安装活动，
 * 本人在分区中的操作不弹提示。
 */

export interface ANetComponentsNoticeView {
  readonly phase: "running" | "finished";
  /** 「anet 0.3.9」「ANet Local 0.5.0」……按安装顺序。 */
  readonly items: readonly string[];
  readonly finished: number;
  readonly total: number;
  readonly failed: number;
  /** 活动的开始时间，用作同一次活动的标识。 */
  readonly startedAt: number;
  readonly finishedAt: number | null;
}

export interface ANetComponentsNoticePlan {
  /** 继续轮询：自动安装已排定但未决定，或正在进行。 */
  readonly poll: boolean;
  readonly view: ANetComponentsNoticeView | null;
}

/** 等待与进行中的轮询间隔。 */
export const ANET_COMPONENTS_NOTICE_POLL_MS = 1_500;
/** 打开窗口前不久刚结束的自动安装仍给出一次结果提示。 */
export const ANET_COMPONENTS_NOTICE_RECENT_MS = 60_000;

export function noticePlanOf(reply: ANetComponentsActivityReply): ANetComponentsNoticePlan {
  const activity = reply.activity;
  if (!activity || activity.trigger !== "automatic") {
    return { poll: reply.pending, view: null };
  }
  const items = activity.items.map((item) =>
    item.toVersion
      ? `${ANET_COMPONENT_NAMES[item.id]} ${item.toVersion}`
      : ANET_COMPONENT_NAMES[item.id],
  );
  const finished = activity.items.filter(
    (item) => item.state === "done" || item.state === "unchanged" || item.state === "failed",
  ).length;
  const failed = activity.items.filter((item) => item.state === "failed").length;
  return {
    poll: activity.state === "running" || reply.pending,
    view: {
      phase: activity.state,
      items,
      finished,
      total: activity.items.length,
      failed,
      startedAt: activity.startedAt,
      finishedAt: activity.finishedAt,
    },
  };
}

/** 结束的活动是否还值得提示：本窗口见过它在进行，或它刚结束不久。 */
export function shouldAnnounceFinished(
  view: ANetComponentsNoticeView,
  seenRunning: boolean,
  nowMs: number,
): boolean {
  if (view.phase !== "finished") return false;
  if (seenRunning) return true;
  return view.finishedAt !== null && nowMs - view.finishedAt <= ANET_COMPONENTS_NOTICE_RECENT_MS;
}
