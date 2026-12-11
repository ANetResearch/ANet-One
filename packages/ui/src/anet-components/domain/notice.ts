import type { ANetComponentsActivityReply } from "@/anet-components/contract.js";
import { ANET_COMPONENT_NAMES } from "@/anet-components/domain/components.js";

/**
 * 首次启动提示（specs/anet-components.md「First launch」）：只反映 Host 的自动运行活动，
 * 本人在分区中的操作不弹提示。本机核心的设置不作为一个应用列出：提示说明 ANet One 设置了本机服务。
 */

export interface ANetComponentsNoticeView {
  readonly phase: "running" | "finished";
  /** 安装的组件：「anet 0.3.9」「ANet Inbox 0.1.0」……按安装顺序；不含本机核心。 */
  readonly items: readonly string[];
  /** 本机核心的设置（迁移、首次设置或换用更新的核心）：进行中、完成、失败；没有为 null。 */
  readonly core: "running" | "done" | "failed" | null;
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
  const installs = activity.items.filter((item) => item.id !== "anet-local");
  const items = installs.map((item) => {
    const name = ANET_COMPONENT_NAMES[item.id as keyof typeof ANET_COMPONENT_NAMES];
    return item.toVersion ? `${name} ${item.toVersion}` : name;
  });
  const coreItem = activity.items.find((item) => item.id === "anet-local") ?? null;
  const core = !coreItem
    ? null
    : coreItem.state === "failed"
      ? "failed"
      : coreItem.state === "pending" || coreItem.state === "running"
        ? "running"
        : "done";
  const finished = activity.items.filter(
    (item) => item.state === "done" || item.state === "unchanged" || item.state === "failed",
  ).length;
  const failed = activity.items.filter((item) => item.state === "failed").length;
  return {
    poll: activity.state === "running" || reply.pending,
    view: {
      phase: activity.state,
      items,
      core,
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

/** 提示的文案：逐行的消息键与参数，以及提示的样式。items 由调用方按语言连接后传入。 */
export function noticeMessagesOf(
  view: ANetComponentsNoticeView,
  items: string,
): {
  readonly lines: readonly {
    readonly id: string;
    readonly values?: Record<string, string | number>;
  }[];
  readonly variant: "info" | "warning" | "success";
} {
  const lines: { id: string; values?: Record<string, string | number> }[] = [];
  if (view.phase === "running") {
    if (view.core !== null) lines.push({ id: "anetComponents.notice.coreSettingUp" });
    if (view.items.length > 0)
      lines.push({ id: "anetComponents.notice.installing", values: { items } });
    lines.push({
      id: "anetComponents.notice.progress",
      values: { finished: view.finished, total: view.total },
    });
    return { lines, variant: "info" };
  }
  const coreFailed = view.core === "failed";
  const installsFailed = view.failed - (coreFailed ? 1 : 0);
  if (view.failed > 0) {
    if (coreFailed) lines.push({ id: "anetComponents.notice.coreFailed" });
    else if (view.core === "done") lines.push({ id: "anetComponents.notice.coreDone" });
    if (installsFailed > 0) {
      lines.push({
        id: "anetComponents.notice.failed",
        values: { failed: installsFailed, total: view.items.length },
      });
    }
    lines.push({ id: "anetComponents.notice.failedHint" });
    return { lines, variant: "warning" };
  }
  if (view.core === "done") lines.push({ id: "anetComponents.notice.coreDone" });
  if (view.items.length > 0)
    lines.push({ id: "anetComponents.notice.installed", values: { items } });
  return { lines, variant: "success" };
}
