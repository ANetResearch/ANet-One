import type { IANetOneAgentService } from "./anet-one-agent/anetOneAgent.js";
import type { ANetOneAgentInteractionObserver } from "./anet-one-agent/interactionObserver.js";
import { createHostCommandEnvelope } from "./anet-one-agent/anetOneV4HostCommand.js";
import { readBotGroupRuntimeSnapshot } from "./anet-one-agent/groupRuntimeSnapshot.js";
import type { IANetInboxService } from "./anet-inbox/index.js";
import {
  createAgentHostCoordinator,
  createAgentHostStore,
  getAgentHostStorePath,
  type AgentHostCoordinator,
  type AgentHostDeliveryOutcome,
} from "./agent-host/node.js";
import type { AgentHostSessionRef } from "./agent-host/index.js";

/*
 * 协调器在 Host 内的装配（spec-base 5.3）：投递经 v4 sendText，通知正文读会话快照与最后一条回复，
 * 电脑读 Inbox。只在这台电脑的 Host（desktop-local、standalone-server）上创建。
 */

/** 通知正文与队列长度的读取至多等 3 秒：读不到时通知照发，深度只按信箱计算。 */
const READ_TIMEOUT_MS = 3_000;
function bounded<T>(work: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    work,
    new Promise<T>((_, reject) => {
      timer = setTimeout(() => reject(new Error("read timed out")), READ_TIMEOUT_MS);
    }),
  ]).finally(() => clearTimeout(timer));
}
const accepted = (ack: { status: string }) =>
  ack.status === "accepted" || ack.status === "duplicate" || ack.status === "noop";
const target = (session: AgentHostSessionRef) => ({
  workspacePath: session.workspacePath,
  ...(session.workspaceIdentity ? { workspaceIdentity: session.workspaceIdentity } : {}),
  sessionId: session.sessionId,
});

export function createHostAgentCoordinator(options: {
  /** 延迟取得：Agent 服务在协调器之后创建。 */
  agent: () => IANetOneAgentService;
  /** 延迟取得：Inbox 服务可能不在。 */
  inbox: () => IANetInboxService | undefined;
  /** 延迟取得：任务列表（归档与删除的事实）。 */
  tasks?: () =>
    | {
        readTree(params?: { includeDeletedTasks?: boolean }): Promise<{
          readonly tasks: readonly { readonly taskId: string; readonly archived: boolean }[];
          readonly deletedTasks?: readonly { readonly taskId: string }[];
        }>;
      }
    | undefined;
  path?: string;
}): AgentHostCoordinator | undefined {
  const store = createAgentHostStore(options.path ?? getAgentHostStorePath());
  try {
    store.open();
  } catch (error) {
    console.warn(
      "[agent-host] coordinator store unavailable:",
      error instanceof Error ? error.message : String(error),
    );
    return undefined;
  }
  return createAgentHostCoordinator({
    store,
    async deliver(recipient, delivery): Promise<AgentHostDeliveryOutcome> {
      const ack = await options.agent().sendConversationCommandV4({
        workspacePath: recipient.workspacePath,
        ...(recipient.workspaceIdentity ? { workspaceIdentity: recipient.workspaceIdentity } : {}),
        envelope: createHostCommandEnvelope({
          type: "sendText",
          sessionId: recipient.sessionId,
          // 只用自己的 id 重试：同一批行的投递 id 不变，CLI 按 commandId 去重。
          commandId: delivery.id,
          clientId: "agent-host",
          payload: {
            text: delivery.text,
            requestedDelivery: delivery.behaviour === "after" ? "queue" : "guide",
            ...(delivery.source ? { source: delivery.source } : {}),
            // 本人的消息可以继续暂停的队列；会话之间的通知不替本人做这个决定。
            ...(delivery.ownerInput ? { heldQueueDisposition: "keepQueueAndSend" as const } : {}),
          },
        }),
      });
      if (accepted(ack)) return "accepted";
      return ack.status === "rejected" || ack.status === "stale" ? "rejected" : "unavailable";
    },
    async readSessionDetail(session) {
      const agent = options.agent();
      const [snapshot, messages] = await Promise.all([
        bounded(readBotGroupRuntimeSnapshot(agent, target(session))).catch(() => undefined),
        bounded(
          agent.readSessionMessages({ ...target(session), limit: 5, direction: "backward" }),
        ).catch(() => []),
      ]);
      const lastAssistant = [...messages]
        .reverse()
        .find((message) => message.info.role === "assistant");
      const lastReply = lastAssistant?.parts
        .filter((part) => part.type === "text")
        .map((part) => (part as { text?: string }).text ?? "")
        .join("\n");
      return {
        ...(snapshot?.meta.title ? { title: snapshot.meta.title } : {}),
        ...(lastReply ? { lastReply } : {}),
        ...(snapshot?.control.lastError?.message
          ? { error: snapshot.control.lastError.message }
          : {}),
      };
    },
    async readTaskState(session) {
      const reader = options.tasks?.();
      if (!reader) return "unknown";
      const tree = await bounded(reader.readTree({ includeDeletedTasks: true }));
      // 只按明确的事实处理：任务列表中归档或删除。不在列表中的会话（例如未登记为任务的）照常投递。
      const task = tree.tasks.find((candidate) => candidate.taskId === session.sessionId);
      if (task) return task.archived ? "archived" : "active";
      return tree.deletedTasks?.some((candidate) => candidate.taskId === session.sessionId)
        ? "deleted"
        : "unknown";
    },
    async readQueueLength(session) {
      const snapshot = await bounded(readBotGroupRuntimeSnapshot(options.agent(), target(session)));
      return snapshot.queue.items.length;
    },
    inbox: {
      async thisComputer() {
        const reply = await options.inbox()?.getStatus();
        return reply?.state === "connected"
          ? { aid: reply.inbox.aid, name: reply.inbox.name }
          : null;
      },
      async joinedComputers() {
        const reply = await options.inbox()?.listComputers();
        return reply?.state === "connected" ? reply.computers : [];
      },
    },
    logger: {
      warn: (message) => console.warn(`[agent-host] ${message}`),
    },
  });
}

/** 把 Agent 服务唯一的交互观察者分给多个监听者；一个失败不影响其他。 */
export function composeInteractionObservers(
  observers: readonly (ANetOneAgentInteractionObserver | undefined)[],
): ANetOneAgentInteractionObserver | undefined {
  const present = observers.filter(
    (observer): observer is ANetOneAgentInteractionObserver => observer !== undefined,
  );
  if (present.length === 0) return undefined;
  if (present.length === 1) return present[0];
  const each = (run: (observer: ANetOneAgentInteractionObserver) => void) => {
    for (const observer of present) {
      try {
        run(observer);
      } catch {
        // 观察者失败不改变请求的处理，也不影响其他观察者。
      }
    }
  };
  return {
    permissionRequested: (event) => each((observer) => observer.permissionRequested(event)),
    userInputRequested: (event) => each((observer) => observer.userInputRequested?.(event)),
    settled: (event) => each((observer) => observer.settled(event)),
  };
}

/** 协调器对等待本人的请求的观察：只通知订阅者，不回答。 */
export function agentHostInteractionObserver(
  coordinator: AgentHostCoordinator,
): ANetOneAgentInteractionObserver {
  const ref = (
    workspace: { workspacePath: string; workspaceIdentity?: string },
    sessionId: string,
  ) => ({
    workspacePath: workspace.workspacePath,
    ...(workspace.workspaceIdentity ? { workspaceIdentity: workspace.workspaceIdentity } : {}),
    sessionId,
  });
  return {
    permissionRequested: ({ workspace, request }) =>
      coordinator.needsYou(ref(workspace, request.sessionId), {
        requestId: request.requestId,
        kind: `an approval to use ${request.toolName}`,
      }),
    userInputRequested: ({ workspace, request }) =>
      coordinator.needsYou(ref(workspace, request.sessionId), {
        requestId: request.requestId,
        kind:
          request.toolName === "ExitPlanMode"
            ? "a plan approval"
            : request.questions?.length
              ? "a question"
              : "a request",
      }),
    settled: () => {},
  };
}
