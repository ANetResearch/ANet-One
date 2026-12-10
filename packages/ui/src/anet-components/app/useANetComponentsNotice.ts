import { useEffect, useRef } from "react";
import type { IANetComponentsService } from "@/anet-components/contract.js";
import {
  ANET_COMPONENTS_NOTICE_POLL_MS,
  noticePlanOf,
  shouldAnnounceFinished,
  type ANetComponentsNoticeView,
} from "@/anet-components/domain/notice.js";
import { toast, updateToast, type ToastOptions } from "@/components/ui/toast.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";

/** 同一次自动安装只提示一次结果，窗口内重新挂载也不重复。 */
const announcedActivities = new Set<number>();
const NOTICE_KEY = "anet-components-notice";
const FINISHED_DURATION_MS = 10_000;

/**
 * 首次启动提示（specs/anet-components.md「First launch」）：Host 的自动安装进行时显示一条不阻塞的提示，
 * 说明正在安装什么并链接到「组件」分区；结束后改为结果。自动安装未排定或已结束即停止轮询。
 */
export function useANetComponentsNotice(
  service: IANetComponentsService,
  onOpenComponents: () => void,
): void {
  const { intl, locale } = useANetOneIntl();
  const openRef = useRef(onOpenComponents);
  useEffect(() => {
    openRef.current = onOpenComponents;
  }, [onOpenComponents]);

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;
    let toastId: number | null = null;
    let seenRunning = false;
    const list = new Intl.ListFormat(locale, { type: "conjunction", style: "long" });

    const common = (): ToastOptions => ({
      position: "top-right",
      dedupeKey: NOTICE_KEY,
      dismissible: true,
      dismissLabel: intl.formatMessage({ id: "anetComponents.notice.dismiss" }),
      actionLabel: intl.formatMessage({ id: "anetComponents.notice.view" }),
      onAction: () => openRef.current(),
    });

    const show = (view: ANetComponentsNoticeView) => {
      const items = list.format(view.items);
      const running = view.phase === "running";
      const message = running
        ? `${intl.formatMessage({ id: "anetComponents.notice.installing" }, { items })}\n${intl.formatMessage(
            { id: "anetComponents.notice.progress" },
            { finished: view.finished, total: view.total },
          )}`
        : view.failed > 0
          ? `${intl.formatMessage(
              { id: "anetComponents.notice.failed" },
              { failed: view.failed, total: view.total },
            )}\n${intl.formatMessage({ id: "anetComponents.notice.failedHint" })}`
          : intl.formatMessage({ id: "anetComponents.notice.installed" }, { items });
      const options: ToastOptions = {
        ...common(),
        variant: running ? "info" : view.failed > 0 ? "warning" : "success",
        durationMs: running ? 0 : FINISHED_DURATION_MS,
      };
      if (toastId === null) toastId = toast(message, options);
      else updateToast(toastId, { message, ...options });
    };

    const tick = async () => {
      let reply;
      try {
        reply = await service.getActivity();
      } catch {
        return;
      }
      if (cancelled) return;
      const plan = noticePlanOf(reply);
      const view = plan.view;
      if (view?.phase === "running") {
        seenRunning = true;
        show(view);
      } else if (
        view &&
        !announcedActivities.has(view.startedAt) &&
        shouldAnnounceFinished(view, seenRunning, Date.now())
      ) {
        announcedActivities.add(view.startedAt);
        show(view);
      }
      if (plan.poll) timer = window.setTimeout(() => void tick(), ANET_COMPONENTS_NOTICE_POLL_MS);
    };

    void tick();
    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [intl, locale, service]);
}
