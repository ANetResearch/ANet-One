import { useEffect, useRef } from "react";
import type { IPlatformService } from "@anet-one/shared";
import type { ANetInboxAttention, IANetInboxService } from "@/anet-link/contract.js";
import { requestANetRequestOpen } from "@/anet-link/app/anetPageNavigation.js";
import {
  AttentionTargets,
  attentionSubjectOf,
  attentionTaskTitleOf,
  isAttentionNotificationId,
} from "@/anet-link/domain/attention.js";
import { notificationCopyOf } from "@/native-surfaces/index.js";
import { useANetTaskSources } from "@/task-list/index.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";
import { revealInvisibleText } from "@/components/ai-elements/message.js";

const targets = new AttentionTargets();

/** Remembers what a notification of this window opens; returns the notification's id. */
export function rememberANetNotification(attention: ANetInboxAttention): string {
  return targets.remember(attention);
}

/**
 * Desktop notifications for the requests and failed tasks of other agents (specs/anet-inbox-link.md,
 * "Notifications"). The Host reports them while a window listens and the owner's switch
 * "anetInboxNotificationsEnabled" is on; requests of ANet One's own sessions are not reported,
 * because ANet One already notifies for them. The system shows nothing while an ANet One window
 * has the focus. Each window shows the notifications it is told of; the main process drops
 * duplicates of other windows.
 */
export function useANetAttentionNotifications(
  service: IANetInboxService | null,
  platform: Pick<IPlatformService, "showTaskNotification"> | null | undefined,
  enabled: boolean,
): void {
  const { intl } = useANetOneIntl();
  // The window's rows name the task a request belongs to (2.12.1); read when a notice arrives.
  const sources = useANetTaskSources();
  const rowsRef = useRef(sources?.rows ?? []);
  rowsRef.current = sources?.rows ?? [];
  useEffect(() => {
    if (!service || !platform || !enabled) return;
    let subscription: ReturnType<IANetInboxService["onDidRequestAttention"]> | undefined;
    try {
      subscription = service.onDidRequestAttention((attention) => {
        const subject = attentionSubjectOf(
          attention,
          attentionTaskTitleOf(attention, rowsRef.current),
        );
        const copy = notificationCopyOf(subject, (descriptor, values) =>
          intl.formatMessage(descriptor, values),
        );
        if (!copy) return;
        const taskId = rememberANetNotification(attention);
        try {
          platform.showTaskNotification({
            taskId,
            status: attention.kind === "decision" ? "permission_request" : "failed",
            requestId: attention.id,
            // Agents' text with invisible or direction-changing characters is written out visibly.
            title: revealInvisibleText(copy.title),
            body: revealInvisibleText(copy.body),
          });
        } catch (error) {
          logger.warn("[ANet] notification not shown", {
            error: error instanceof Error ? error.message : String(error),
          });
        }
      });
    } catch (error) {
      logger.warn("[ANet] attention subscription failed", {
        error: error instanceof Error ? error.message : String(error),
      });
    }
    return () => subscription?.dispose();
  }, [enabled, intl, platform, service]);
}

/**
 * Handles the click on a notification of this window: opens the Tasks destination with the session
 * or task the request belongs to selected, or the request itself when it belongs to neither.
 * Returns false for notifications of other kinds.
 */
export function handleANetNotificationClick(id: string): boolean {
  if (!isAttentionNotificationId(id)) return false;
  const target = targets.take(id);
  requestANetRequestOpen({
    id: target?.id ?? "",
    inbox: target?.inbox ?? "",
    taskId: target?.taskId ?? null,
  });
  return true;
}
