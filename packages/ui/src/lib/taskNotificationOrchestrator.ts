import type { TaskNotificationPayload } from "@anet-one/shared";
import type {
  ConversationSnapshot,
  PendingInteraction,
  SessionPendingInteractionSummary,
  SessionPhase,
  SessionSummary,
  UserInputRequestPayload,
} from "@anet-one/shared/anet-one-protocol-v4";
import type { IntlInstance } from "@/i18n/index.js";
import {
  failedReasonId,
  notificationCopyOf,
  shouldNotify,
  type NotificationKind,
  type NotificationSubject,
  type NotificationSwitches,
} from "@/native-surfaces/index.js";

type FormatMessage = IntlInstance["formatMessage"];

/**
 * 本机任务的系统通知（ia-spec 2.12.1）：标题是任务标题，正文是「{种类} · {细节}」；
 * 子任务从不通知；「已完成」只对这台电脑上开始的任务通知；设置 > 通知 的开关逐种生效。
 * 文案与规则在 ui:native-surfaces；这里只把 sessions-index 与 snapshot 的事实翻译成主题。
 */

/** Without switches, every kind notifies (the old behaviour; tests and callers without settings). */
const ALL_SWITCHES_ON: NotificationSwitches = {
  enabled: true,
  notifyNeedsYou: true,
  notifyFailed: true,
  notifyDone: true,
};

export interface LocalNotificationRules {
  readonly switches?: NotificationSwitches;
  /** A session another task started (a subtask, reported by the coordinator) never notifies. */
  readonly isSubtask?: (session: Pick<SessionSummary, "sessionId">) => boolean;
}

type TerminalOutcome =
  | { readonly kind: "done" }
  | { readonly kind: "failed"; readonly reason: "error" | "stopped" };

function terminalOutcomeForPhase(phase: SessionPhase): TerminalOutcome | null {
  if (phase === "completedSuccess") return { kind: "done" };
  if (phase === "completedInterrupted") return { kind: "failed", reason: "stopped" };
  if (phase === "error") return { kind: "failed", reason: "error" };
  return null;
}

function sameOutcome(left: TerminalOutcome | null, right: TerminalOutcome | null): boolean {
  if (left === null || right === null) return left === right;
  if (left.kind !== right.kind) return false;
  return left.kind === "done" || (right.kind === "failed" && left.reason === right.reason);
}

function payloadFor(
  subject: NotificationSubject,
  base: Pick<TaskNotificationPayload, "taskId" | "status" | "requestId">,
  rules: LocalNotificationRules,
  formatMessage: FormatMessage,
): TaskNotificationPayload | null {
  if (!shouldNotify(subject, rules.switches ?? ALL_SWITCHES_ON)) return null;
  const copy = notificationCopyOf(subject, (descriptor, values) =>
    formatMessage(descriptor, values),
  );
  if (!copy) return null;
  return {
    taskId: base.taskId,
    status: base.status,
    ...(base.requestId ? { requestId: base.requestId } : {}),
    title: copy.title,
    body: copy.body,
  };
}

/** The Done and Failed notifications of sessions whose last turn just ended. */
export function collectTerminalTaskNotificationPayloads(
  params: {
    previousBySessionId: ReadonlyMap<string, SessionSummary>;
    sessions: readonly SessionSummary[];
    formatMessage: FormatMessage;
  } & LocalNotificationRules,
): TaskNotificationPayload[] {
  const payloads: TaskNotificationPayload[] = [];
  for (const session of params.sessions) {
    const outcome = terminalOutcomeForPhase(session.phase);
    if (!outcome) continue;

    const previous = params.previousBySessionId.get(session.sessionId);
    if (!previous) continue;
    if (sameOutcome(terminalOutcomeForPhase(previous.phase), outcome)) continue;

    const subject: NotificationSubject = {
      kind: outcome.kind,
      source: "local",
      taskTitle: session.title,
      detail:
        outcome.kind === "done"
          ? (session.lastAssistantPreview ?? null)
          : params.formatMessage({ id: failedReasonId(outcome.reason) }),
      isSubtask: params.isSubtask?.(session) ?? false,
    };
    const payload = payloadFor(
      subject,
      { taskId: session.sessionId, status: outcome.kind === "done" ? "completed" : "failed" },
      params,
      params.formatMessage,
    );
    if (payload) payloads.push(payload);
  }
  return payloads;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const PLAN_TOOL_NAME = "ExitPlanMode";

function isPlanApprovalInteraction(payload: UserInputRequestPayload): boolean {
  if (payload.toolName === PLAN_TOOL_NAME) {
    return true;
  }
  if (!isPlainRecord(payload.schema)) {
    return false;
  }
  return (
    payload.schema.interaction === "plan_approval" || payload.schema.toolName === PLAN_TOOL_NAME
  );
}

function pendingInteractionSubject(
  snapshot: ConversationSnapshot,
  interaction: PendingInteraction,
): {
  kind: NotificationKind;
  detail: string | null;
  status: TaskNotificationPayload["status"];
} | null {
  // workspace Hook review 的唯一入口是 Settings；不得把它伪装成 permission/elicitation 系统通知。
  if (interaction.payload.kind === "workspaceHookReview") return null;
  if (interaction.payload.kind === "pluginInstall") {
    return { kind: "request", detail: interaction.payload.reason, status: "elicitation_request" };
  }
  if (interaction.payload.kind === "permission") {
    return {
      kind: "approval",
      detail: interaction.payload.toolName.trim() || interaction.payload.summary,
      status: "permission_request",
    };
  }
  if (isPlanApprovalInteraction(interaction.payload)) {
    return { kind: "plan", detail: snapshot.meta.title, status: "elicitation_request" };
  }
  return { kind: "question", detail: interaction.payload.prompt, status: "elicitation_request" };
}

/** Requests that newly appeared in the snapshot of the open task. */
export function collectPendingInteractionNotificationPayloads(
  params: {
    snapshot: ConversationSnapshot;
    seenRequestIds: ReadonlySet<string>;
    formatMessage: FormatMessage;
  } & LocalNotificationRules,
): TaskNotificationPayload[] {
  const { snapshot } = params;
  const isSubtask = params.isSubtask?.({ sessionId: snapshot.sessionId }) ?? false;
  return snapshot.pendingInteractions
    .filter((interaction) => !params.seenRequestIds.has(interaction.interactionId))
    .flatMap((interaction) => {
      const described = pendingInteractionSubject(snapshot, interaction);
      if (!described) return [];
      const payload = payloadFor(
        {
          kind: described.kind,
          source: "local",
          taskTitle: snapshot.meta.title,
          detail: described.detail,
          isSubtask,
        },
        {
          taskId: snapshot.sessionId,
          status: described.status,
          requestId: interaction.interactionId,
        },
        params,
        params.formatMessage,
      );
      return payload ? [payload] : [];
    });
}

function summarySubjectKind(summary: SessionPendingInteractionSummary): NotificationKind {
  if (summary.kind === "permission") return "approval";
  return summary.toolName === PLAN_TOOL_NAME ? "plan" : "question";
}

/**
 * Requests that newly appeared in the sessions-index (tasks that are not open in this window). The
 * index carries no question text, so a question notifies with its kind only; approvals name the tool.
 */
export function collectIndexedRequestNotificationPayloads(
  params: {
    previousBySessionId: ReadonlyMap<string, SessionSummary>;
    sessions: readonly SessionSummary[];
    formatMessage: FormatMessage;
  } & LocalNotificationRules,
): TaskNotificationPayload[] {
  const payloads: TaskNotificationPayload[] = [];
  for (const session of params.sessions) {
    const pending = session.pendingInteraction;
    if (!pending) continue;
    const previous = params.previousBySessionId.get(session.sessionId);
    if (!previous) continue;
    if (previous.pendingInteraction?.interactionId === pending.interactionId) continue;
    const kind = summarySubjectKind(pending);
    const payload = payloadFor(
      {
        kind,
        source: "local",
        taskTitle: session.title,
        detail: kind === "approval" ? (pending.toolName ?? null) : null,
        isSubtask: params.isSubtask?.(session) ?? false,
      },
      {
        taskId: session.sessionId,
        status: kind === "approval" ? "permission_request" : "elicitation_request",
        requestId: pending.interactionId,
      },
      params,
      params.formatMessage,
    );
    if (payload) payloads.push(payload);
  }
  return payloads;
}
