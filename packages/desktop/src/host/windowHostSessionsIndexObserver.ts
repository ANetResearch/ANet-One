import {
  createSessionsIndexObserver,
  type SessionsIndexAgentService,
  type SessionsIndexObserver,
} from "@anet-one/services";
import type { SessionSummary } from "@anet-one/shared/anet-one-protocol-v4";

const SUBSCRIBER_SCOPE = "window-controller";

export type WindowHostSessionsIndexObserver = SessionsIndexObserver;

/**
 * Window Host 的被动 sessions-index 观察器（实现见 @anet-one/services 的
 * createSessionsIndexObserver）。订阅者作用域固定为 window-controller。
 */
export function createWindowHostSessionsIndexObserver(options: {
  agentService: SessionsIndexAgentService;
  target: { workspacePath: string; workspaceIdentity?: string };
  onSessionsChange: (sessions: SessionSummary[]) => void;
  onError?: (error: unknown) => void;
}): WindowHostSessionsIndexObserver {
  return createSessionsIndexObserver({ ...options, subscriberScope: SUBSCRIBER_SCOPE });
}
