import type { IANetOneAgentService } from "./anet-one-agent/anetOneAgent.js";
import type { ANetOneAgentInteractionObserver } from "./anet-one-agent/interactionObserver.js";
import { createHostCommandEnvelope } from "./anet-one-agent/anetOneV4HostCommand.js";
import { readBotGroupRuntimeSnapshot } from "./anet-one-agent/groupRuntimeSnapshot.js";
import type { ANetInboxDelegation, IANetInboxService } from "./anet-inbox/index.js";
import {
  createAgentHostCoordinator,
  createAgentHostStore,
  getAgentHostStorePath,
  type AgentHostCoordinator,
  type AgentHostDelegationReadiness,
  type AgentHostDeliveryOutcome,
  type AgentHostInboxDelegations,
  type AgentHostRemoteDelegation,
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
      // 合同 1.3：本人的其他电脑；Inbox 不在时为 null，早于 0.4 时 supported 为 false。
      async ownerComputers() {
        const reply = await options.inbox()?.listOwnerComputers();
        return reply?.state === "connected"
          ? { supported: reply.supported, computers: reply.computers }
          : null;
      },
      delegationReadiness: () => delegationReadiness(options.inbox),
    },
    delegations: inboxDelegations(options.inbox),
    logger: {
      warn: (message) => console.warn(`[agent-host] ${message}`),
    },
  });
}

/** 这台电脑能否发出子任务：Inbox 合同 1.3 的状态（链接运行、提供委托）。 */
async function delegationReadiness(
  inbox: () => IANetInboxService | undefined,
): Promise<AgentHostDelegationReadiness> {
  const reply = await inbox()?.getOneStatus();
  if (!reply || reply.state === "not-installed" || reply.state === "unavailable") return "absent";
  if (reply.state === "unsupported") return "unsupported";
  if (!reply.one.delegate) return "no_delegate";
  return reply.one.active ? "ready" : "link_inactive";
}

/** 协调器的委托端口：经 Inbox 服务的 delegateTask、getDelegation、onDidChangeDelegation。 */
export function inboxDelegations(
  inbox: () => IANetInboxService | undefined,
): AgentHostInboxDelegations {
  const remote = (delegation: ANetInboxDelegation): AgentHostRemoteDelegation => ({
    id: delegation.id,
    title: delegation.title,
    state: delegation.state,
    reason: delegation.reason,
    remoteTask: delegation.remoteTask,
    step: delegation.step,
    result: delegation.result,
  });
  return {
    async delegate(request) {
      const service = inbox();
      if (!service) throw new Error("ANet Inbox service is not available");
      const reply = await service.delegateTask({
        id: request.id,
        computer: request.computer,
        title: request.title,
        brief: request.brief,
        notify: request.notify,
        session: target(request.session),
      });
      if (reply.state !== "connected") throw new Error("ANet Inbox is not connected");
      if (reply.result.outcome === "sent")
        return { outcome: "sent", delegation: remote(reply.result.delegation) };
      // not_supported 可能来自这台电脑的链接（任务路由关闭、Inbox 不提供委托）：按本机原因说明。
      const local =
        reply.result.reason === "not_supported" ? await delegationReadiness(inbox) : "ready";
      return {
        outcome: "refused",
        reason: local === "link_inactive" || local === "no_delegate" ? local : reply.result.reason,
        detail: reply.result.detail,
      };
    },
    async delegation(id) {
      const reply = await inbox()?.getDelegation({ id });
      // 回答了但不知道（unknown_request、降级后的 404）：unknown；读不到（Inbox 停止、卸载）：null。
      if (reply?.state !== "connected") return null;
      return reply.delegation ? remote(reply.delegation) : "unknown";
    },
    onDidChange(listener) {
      const service = inbox();
      return service?.onDidChangeDelegation((delegation) => listener(remote(delegation)));
    },
    async originOf(session) {
      const reply = await inbox()?.getWorkOrigin(target(session));
      return reply?.origin?.kind ?? null;
    },
  };
}

/** 把一次 sessions 变化分给多个监听者（任务路由、协调器、Inbox 链接）；一个失败不影响其他。 */
export function forEachSessionsListener<T>(
  listeners: readonly T[],
  run: (listener: T) => void,
): void {
  for (const listener of listeners) {
    try {
      run(listener);
    } catch (error) {
      console.warn(
        `[agent-host] a sessions listener failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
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
