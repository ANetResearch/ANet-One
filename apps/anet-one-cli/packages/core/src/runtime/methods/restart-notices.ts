import { traceContextToLogContext, type MessageId } from "../deps.js";
import { systemReminderAttachmentEntry } from "../../agent/message-history.js";
import { MAX_RESTORED_NOTICES_PER_DELIVERY } from "../held-inputs.js";
import type { AgentRuntimeInternal } from "../internal.js";
import type { RegularTurnLoopState } from "./turn-loop-state.js";
import { persistAnnouncements } from "./context-refresh.js";

const RESTORED_NOTICES_INTRO =
  "These background results arrived before ANet One restarted and had not been read yet. They are delivered now, together.";

/**
 * 重启后送达的提醒（spec-base 5.1）：被重启中断的后台 Agent 与重启前未读的后台通知合成一条 task_status
 * 提醒，随下一轮落盘送达。恢复本身不开轮（重启规则）。未读通知写入成功后在账本记为 promoted；
 * 写入失败时保持 admitted，下一轮再送。
 */
export async function deliverRestartNotices(
  runtime: AgentRuntimeInternal,
  state: Pick<RegularTurnLoopState, "turnRequestState" | "turnTraceContext">,
): Promise<void> {
  const interruptedNotice = runtime.pendingPreviousRuntimeAgentNotice;
  const restored = runtime.pendingRestoredBackgroundNotices ?? [];
  if (!interruptedNotice && restored.length === 0) return;
  const shown = restored.slice(0, MAX_RESTORED_NOTICES_PER_DELIVERY);
  const sections = [
    ...(interruptedNotice ? [interruptedNotice] : []),
    ...(shown.length > 0
      ? [
          [
            RESTORED_NOTICES_INTRO,
            "",
            ...shown.map((notice) => notice.text),
            ...(restored.length > shown.length
              ? [`(${restored.length - shown.length} more results follow at the next step.)`]
              : []),
          ].join("\n\n"),
        ]
      : []),
  ];
  let messageId: MessageId | undefined;
  await persistAnnouncements(
    runtime,
    state.turnRequestState,
    [systemReminderAttachmentEntry("task_status", sections.join("\n\n"))],
    state.turnTraceContext,
    undefined,
    (id) => {
      messageId = id;
    },
  );
  runtime.pendingPreviousRuntimeAgentNotice = undefined;
  const rest = restored.slice(shown.length);
  runtime.pendingRestoredBackgroundNotices = rest.length > 0 ? rest : undefined;
  if (!messageId || !runtime.sessionStore?.markSessionInputPromoted) return;
  for (const notice of shown) {
    try {
      await runtime.sessionStore.markSessionInputPromoted({
        id: notice.id,
        sessionID: runtime.sessionId,
        promotedMessageID: messageId,
      });
    } catch (error) {
      runtime.logger?.warn("Failed to mark restored background notice promoted", {
        ...traceContextToLogContext(state.turnTraceContext),
        errorMessage: error instanceof Error ? error.message : String(error),
        event: "session_input.restored_notice_promote_failed",
        module: "core.runtime",
        pendingInputId: notice.id,
        status: "failed",
      });
    }
  }
}
