import type { ANetOnePermissionRequestParams } from "@anet-one/shared";
import type { CommandAck } from "@anet-one/shared/anet-one-protocol-v4";
import type { ANetOneAgentConversationCommandParams } from "./anetOneAgent.js";
import type { ANetOneAgentWorkspaceTarget } from "./anetOneAgentPluginParams.js";

/**
 * Host 内的权限请求观察者（ANet Inbox 权限桥，specs/anet-inbox-link.md「Permission bridge」）。
 *
 * Agent 进程经反向 RPC interaction/requestPermission 请求工具权限，等待期间按同一 requestId
 * 定期重发；本地弹窗经 v4 resolveInteraction 回答。观察者只得到通知，不参与应答：它的任何失败
 * 都被吞掉，不能阻塞或延迟权限请求。观察者不经 RPC 暴露，只由 Host 装配注入。
 */
export interface ANetOneAgentPermissionRequestObserver {
  /** 收到权限请求：首次与每次重发都通知。 */
  requested(event: {
    readonly workspace: ANetOneAgentWorkspaceTarget;
    readonly request: ANetOnePermissionRequestParams;
  }): void;
  /** 请求已不再等待：任一客户端的 resolveInteraction 已被接受，或 Agent 连接已结束。 */
  settled(event: {
    readonly workspace: ANetOneAgentWorkspaceTarget;
    readonly sessionId: string;
    readonly requestId: string;
  }): void;
}

export function notifyPermissionRequested(
  observer: ANetOneAgentPermissionRequestObserver | undefined,
  workspace: ANetOneAgentWorkspaceTarget,
  request: ANetOnePermissionRequestParams,
): void {
  if (!observer) return;
  try {
    observer.requested({ workspace, request });
  } catch {
    // 观察者失败不改变权限请求的处理。
  }
}

export function notifyPermissionSettled(
  observer: ANetOneAgentPermissionRequestObserver | undefined,
  workspace: ANetOneAgentWorkspaceTarget,
  sessionId: string,
  requestId: string,
): void {
  if (!observer) return;
  try {
    observer.settled({ workspace, sessionId, requestId });
  } catch {
    // 同上。
  }
}

/**
 * resolveInteraction 的确认：accepted、duplicate、noop 都表示交互已经收口（运行时对已回答的
 * 交互也回 accepted），此时通知观察者；被拒绝或失败的命令不改变等待状态。
 */
export function notifyResolveInteractionAck(
  observer: ANetOneAgentPermissionRequestObserver | undefined,
  params: ANetOneAgentConversationCommandParams,
  ack: CommandAck,
): void {
  if (!observer || params.envelope.type !== "resolveInteraction") return;
  if (ack.status !== "accepted" && ack.status !== "duplicate" && ack.status !== "noop") return;
  const sessionId = params.envelope.sessionId;
  const interactionId = (params.envelope.payload as { interactionId?: unknown } | null)
    ?.interactionId;
  if (!sessionId || typeof interactionId !== "string") return;
  notifyPermissionSettled(
    observer,
    {
      workspacePath: params.workspacePath,
      ...(params.workspaceIdentity ? { workspaceIdentity: params.workspaceIdentity } : {}),
    },
    sessionId,
    interactionId,
  );
}
