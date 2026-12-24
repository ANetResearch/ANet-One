import { useEffect, useMemo, useRef, useState } from "react";
import type { IPlatformService, TaskNotificationPayload } from "@anet-one/shared";
import type { ConversationSnapshot, SessionSummary } from "@anet-one/shared/anet-one-protocol-v4";
import { useServices } from "@/hooks/useServices.js";
import { useOptionalBaseWorkspaceServices } from "@/hooks/useWorkspaceServices.js";
import type { IntlInstance } from "@/i18n/index.js";
import { logger } from "@/logger.js";
import {
  collectIndexedRequestNotificationPayloads,
  collectPendingInteractionNotificationPayloads,
  collectTerminalTaskNotificationPayloads,
} from "@/lib/taskNotificationOrchestrator.js";
import {
  attachSubtaskSource,
  hasSubtaskSource,
  isKnownSubtask,
  isSessionRequestsWatched,
  isTaskStartedHere,
  markRequestNotified,
  noteSubtaskIndex,
  rememberLocalRequest,
  rememberLocalTaskLocation,
  rememberTaskNotification,
  subtaskActivitySourceOf,
  syncLocalRequestsOfTask,
  useNotificationSwitches,
  watchSessionRequests,
  whenSubtasksSettled,
} from "@/native-surfaces/index.js";
import {
  acquireSessionsIndex,
  releaseSessionsIndex,
  type SessionsIndexScope,
} from "@/v4/sessionsIndexRegistry.js";
import type { SessionsIndexStoreStatus } from "@/v4/sessionsIndexStore.js";

type FormatMessage = IntlInstance["formatMessage"];
type TaskNotificationPlatform = Pick<IPlatformService, "showTaskNotification">;

interface WorkspaceTerminalTaskNotificationsParams {
  workspacePath: string;
  workspaceIdentity?: string;
  endpointKey?: string | null;
  enabled: boolean;
  rpcReady: boolean;
  platform: TaskNotificationPlatform | null | undefined;
  formatMessage: FormatMessage;
}

interface PendingInteractionTaskNotificationsParams {
  snapshot: ConversationSnapshot | null;
  enabled: boolean;
  platform: TaskNotificationPlatform | null | undefined;
  formatMessage: FormatMessage;
}

interface SessionsIndexNotificationState {
  signature: string;
  sessions: readonly SessionSummary[];
  status: SessionsIndexStoreStatus;
}

function trimOptional(value: string | null | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function buildWorkspaceNotificationSignature(params: {
  workspacePath: string;
  workspaceIdentity?: string;
  endpointKey?: string;
}): string {
  return [
    params.endpointKey ?? "__base__",
    params.workspaceIdentity ?? "",
    params.workspacePath,
  ].join("\0");
}

function toSessionMap(sessions: readonly SessionSummary[]): Map<string, SessionSummary> {
  return new Map(sessions.map((session) => [session.sessionId, session]));
}

/** Subtasks come from the coordinator of this computer (lane runtime); without it nothing is one. */
function isSubtask(session: { sessionId: string }): boolean {
  return isKnownSubtask(session.sessionId);
}

function showTaskNotification(
  platform: TaskNotificationPlatform,
  payload: TaskNotificationPayload,
): void {
  if (payload.requestId) {
    // 两条来源（打开中任务的 snapshot、sessions-index）共用记录：同一请求只通知一次。
    rememberLocalRequest(payload.taskId, payload.requestId);
    if (!markRequestNotified(payload.requestId)) return;
  }
  // 点击只在通知来自请求时把该请求带到眼前；「已完成」「未完成」的通知只打开任务。
  rememberTaskNotification(payload.taskId, payload.requestId ?? null);
  try {
    platform.showTaskNotification(payload);
  } catch (error) {
    logger.warn("[task-notification] 触发平台通知失败", {
      taskId: payload.taskId,
      status: payload.status,
      error,
    });
  }
}

/**
 * Shows a notification unless the coordinator reports its task as a subtask. With a coordinator,
 * reads in flight (a subtask just linked) are awaited briefly first; without one nothing waits.
 */
function showUnlessSubtask(
  platform: TaskNotificationPlatform,
  payload: TaskNotificationPayload,
  beforeShow?: () => Promise<boolean>,
): void {
  if (isKnownSubtask(payload.taskId)) return;
  if (!hasSubtaskSource() && !beforeShow) {
    showTaskNotification(platform, payload);
    return;
  }
  void (async () => {
    if (hasSubtaskSource()) await whenSubtasksSettled();
    if (isKnownSubtask(payload.taskId)) return;
    if (beforeShow && !(await beforeShow())) return;
    showTaskNotification(platform, payload);
  })().catch((error: unknown) => {
    logger.warn("[task-notification] 通知判断失败", { taskId: payload.taskId, error });
  });
}

/**
 * v4 任务终态通知编排。
 *
 * v4 重构删掉旧 renderer background monitor 后，platform 通知通道仍在，
 * 但 sessions-index 事实没有再被翻译成展示命令，导致任务完成/失败没有系统通知。
 * 这里只在 renderer 做“已观察边沿”的通知意图，事实仍以 sessions-index 为准；
 * 是否因窗口活跃而抑制通知继续交给 desktop/web platform 层判断。
 */
export function useWorkspaceTerminalTaskNotifications({
  workspacePath,
  workspaceIdentity: rawWorkspaceIdentity,
  endpointKey: rawEndpointKey,
  enabled,
  rpcReady,
  platform,
  formatMessage,
}: WorkspaceTerminalTaskNotificationsParams): void {
  const { anetOneAgentService } = useServices();
  const switches = useNotificationSwitches(enabled);
  const baseServices = useOptionalBaseWorkspaceServices();
  const workspaceIdentity = trimOptional(rawWorkspaceIdentity);
  const endpointKey = trimOptional(rawEndpointKey);
  const workspaceKey = workspaceIdentity ?? workspacePath;
  const signature = useMemo(
    () =>
      buildWorkspaceNotificationSignature({
        workspacePath,
        ...(workspaceIdentity ? { workspaceIdentity } : {}),
        ...(endpointKey ? { endpointKey } : {}),
      }),
    [endpointKey, workspaceIdentity, workspacePath],
  );
  const [indexState, setIndexState] = useState<SessionsIndexNotificationState>({
    signature,
    sessions: [],
    status: "idle",
  });
  const previousBySessionIdRef = useRef<Map<string, SessionSummary> | null>(null);
  // 子任务由这台电脑的协调者（svc:agent-host）报告；远端 workspace 与没有协调者的 Host 不判子任务。
  const subtaskSource = endpointKey ? null : subtaskActivitySourceOf(baseServices);

  useEffect(() => {
    if (!enabled || !subtaskSource) return;
    return attachSubtaskSource(subtaskSource);
  }, [enabled, subtaskSource]);

  useEffect(() => {
    previousBySessionIdRef.current = null;
    setIndexState({ signature, sessions: [], status: "idle" });
  }, [signature]);

  useEffect(() => {
    if (!enabled || !rpcReady || !platform) {
      // App 壳在 remote attachment 就绪前会先挂载，旧通知 hook
      // 只看用户开关就订阅 sessions-index，从而越过 conversation 的 readiness gate
      // 访问断连代理。这里共用 workspace rpcReady；本地 workspace 始终为 true。
      previousBySessionIdRef.current = null;
      setIndexState({ signature, sessions: [], status: "idle" });
      return;
    }

    const registryScope: SessionsIndexScope = {
      workspaceKey,
      workspacePath,
      ...(workspaceIdentity ? { workspaceIdentity } : {}),
      ...(endpointKey ? { endpointKey } : {}),
    };
    const store = acquireSessionsIndex(registryScope, anetOneAgentService);
    const syncState = () => {
      setIndexState({
        signature,
        sessions: store.getSessions(),
        status: store.getStatus(),
      });
    };
    const unsubscribe = store.subscribe(syncState);
    syncState();

    return () => {
      unsubscribe();
      releaseSessionsIndex(registryScope, store);
    };
  }, [
    enabled,
    endpointKey,
    platform,
    rpcReady,
    signature,
    workspaceIdentity,
    workspaceKey,
    workspacePath,
    anetOneAgentService,
  ]);

  useEffect(() => {
    if (
      !enabled ||
      !platform ||
      indexState.signature !== signature ||
      indexState.status !== "live"
    ) {
      return;
    }

    // 请求 id → 任务：通知点击与 anet-one://request 深链据此打开持有请求的任务；任务所在项目
    // 供 anet-one://task 与通知点击打开不在列表缓存里的任务。已回答的请求被忘记。
    for (const session of indexState.sessions) {
      if (!endpointKey) {
        rememberLocalTaskLocation(session.sessionId, {
          workspacePath,
          ...(workspaceIdentity ? { workspaceIdentity } : {}),
        });
      }
      if (session.pendingInteraction) {
        rememberLocalRequest(session.sessionId, session.pendingInteraction.interactionId);
      } else if (!isSessionRequestsWatched(session.sessionId)) {
        syncLocalRequestsOfTask(session.sessionId, []);
      }
    }
    const previousBySessionId = previousBySessionIdRef.current;
    const nextBySessionId = toSessionMap(indexState.sessions);
    if (subtaskSource) {
      noteSubtaskIndex(
        subtaskSource,
        { workspacePath, ...(workspaceIdentity ? { workspaceIdentity } : {}) },
        indexState.sessions,
        previousBySessionId ? new Set(previousBySessionId.keys()) : null,
      );
    }
    if (!previousBySessionId) {
      previousBySessionIdRef.current = nextBySessionId;
      return;
    }

    const rules = { switches, isSubtask };
    const payloads = collectTerminalTaskNotificationPayloads({
      previousBySessionId,
      sessions: indexState.sessions,
      formatMessage,
      ...rules,
    });
    // 「已完成」只对这台电脑上开始的任务通知（ia-spec 2.12.1）：从手机或其他电脑交来的任务，
    // 结果由 Inbox 送回发起的设备。只有本机 Host 知道来源（contract 1.3 的 getWorkOrigin，按
    // getOneStatus 判断能力）；远端 workspace 的任务视为本窗口开始。
    const originService = endpointKey ? null : (baseServices?.anetInboxService ?? null);
    for (const payload of payloads) {
      if (payload.status !== "completed" || !originService) {
        showUnlessSubtask(platform, payload);
        continue;
      }
      showUnlessSubtask(platform, payload, () =>
        isTaskStartedHere(originService, {
          workspacePath,
          ...(workspaceIdentity ? { workspaceIdentity } : {}),
          sessionId: payload.taskId,
        }),
      );
    }
    // 不在本窗口打开的任务的请求：sessions-index 只带种类与工具名；打开中的任务由 snapshot 通知。
    const requestPayloads = collectIndexedRequestNotificationPayloads({
      previousBySessionId,
      sessions: indexState.sessions.filter(
        (session) => !isSessionRequestsWatched(session.sessionId),
      ),
      formatMessage,
      ...rules,
    });
    for (const payload of requestPayloads) {
      showUnlessSubtask(platform, payload);
    }
    previousBySessionIdRef.current = nextBySessionId;
  }, [
    baseServices,
    enabled,
    endpointKey,
    formatMessage,
    indexState,
    platform,
    signature,
    subtaskSource,
    switches,
    workspaceIdentity,
    workspacePath,
  ]);
}

/**
 * 当前 conversation snapshot 的阻塞交互通知。
 *
 * 首个 snapshot 只作为基线，避免订阅历史/恢复 replayable snapshot 时重放旧权限弹窗通知；
 * 后续新增 interactionId 才发通知，重复 pending 不会刷屏。
 */
export function usePendingInteractionTaskNotifications({
  snapshot,
  enabled,
  platform,
  formatMessage,
}: PendingInteractionTaskNotificationsParams): void {
  const seenRef = useRef<{ sessionId: string; seenRequestIds: Set<string> } | null>(null);
  const switches = useNotificationSwitches(enabled);
  const sessionId = snapshot?.sessionId ?? null;

  // 本任务的请求由这里通知（带问题文字）；sessions-index 一侧跳过它。
  useEffect(() => {
    if (!enabled || !sessionId) return;
    return watchSessionRequests(sessionId);
  }, [enabled, sessionId]);

  useEffect(() => {
    if (!enabled || !snapshot) {
      seenRef.current = null;
      return;
    }

    const currentRequestIds = snapshot.pendingInteractions.map(
      (interaction) => interaction.interactionId,
    );
    const currentSeen = seenRef.current;
    for (const requestId of currentRequestIds) rememberLocalRequest(snapshot.sessionId, requestId);
    syncLocalRequestsOfTask(snapshot.sessionId, currentRequestIds);
    if (!currentSeen || currentSeen.sessionId !== snapshot.sessionId) {
      seenRef.current = {
        sessionId: snapshot.sessionId,
        seenRequestIds: new Set(currentRequestIds),
      };
      return;
    }

    if (platform) {
      const payloads = collectPendingInteractionNotificationPayloads({
        snapshot,
        seenRequestIds: currentSeen.seenRequestIds,
        formatMessage,
        switches,
        isSubtask,
      });
      for (const payload of payloads) {
        showUnlessSubtask(platform, payload);
      }
    }

    for (const requestId of currentRequestIds) {
      currentSeen.seenRequestIds.add(requestId);
    }
  }, [enabled, formatMessage, platform, snapshot, switches]);
}
