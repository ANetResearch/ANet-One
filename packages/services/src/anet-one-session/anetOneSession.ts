import { ServiceChannels } from "@anet-one/shared";
import type {
  TraceId,
  ANetOneAgentMcpServer,
  ANetOneDeliveryKind,
  ANetOneMessageWithParts,
  ModelSelection,
  ANetOnePermissionRequestParams,
  ANetOneProviderRuntimeHeadersRequestParams,
  ANetOneUserInputRequestParams,
  ANetOneUserInputResponse,
  ANetOneSessionInfo,
  ANetOneSessionImportHistory,
  ANetOneSessionEvent,
  ANetOneSessionMode,
  ANetOneSessionPersistence,
  ANetOneSessionStateSnapshot,
  ANetOneStateUpdatedNotification,
  ANetOneWorkspacePresentation,
} from "@anet-one/shared";
import { createServiceDescriptor } from "#src/descriptors.js";
import type { ProviderRuntimeHeadersUiResponse } from "#src/anet-one-agent/anetOneAgent.js";

export interface ANetOneSessionWorkspaceTarget {
  workspacePath: string;
  workspaceIdentity?: string;
  remoteSessionId?: string;
}

export type ANetOneSessionReadWorkspacePresentationParams = ANetOneSessionWorkspaceTarget;

export interface ANetOneTaskTarget extends ANetOneSessionWorkspaceTarget {
  sessionId: string;
}

export interface ANetOneSessionCreateParams extends ANetOneSessionWorkspaceTarget {
  /** 仅导入事务使用的预分配 ID；普通新会话继续由 Agent 分配。 */
  sessionId?: string;
  sessionTraceId?: TraceId;
  parentSessionId?: string;
  mode?: ANetOneSessionMode;
  model?: ModelSelection;
  persistence?: ANetOneSessionPersistence;
  thoughtLevel?: string;
  mcpServers?: ANetOneAgentMcpServer[];
  importedHistory?: ANetOneSessionImportHistory;
}

export interface ANetOneSessionResumeParams extends ANetOneTaskTarget {
  model?: ModelSelection;
  thoughtLevel?: string;
  mcpServers?: ANetOneAgentMcpServer[];
  /**
   * 默认广播 resume 得到的历史快照，并让 shadow 订阅请求初始 snapshot。
   * 续聊发送前的 runtime 预恢复会关闭它，避免旧终态快照覆盖本地已开始的新输入运行态。
   */
  broadcastSnapshot?: boolean;
}

export interface ANetOneSessionListParams extends ANetOneSessionWorkspaceTarget {
  limit?: number;
}

export interface ANetOneSessionReadParams extends ANetOneTaskTarget {
  deliveryKind?: ANetOneDeliveryKind;
  messageLimit?: number;
  afterSeq?: number;
}

export interface ANetOneSessionMessagesParams extends ANetOneTaskTarget {
  afterMessageId?: string;
  limit?: number;
}

export interface ANetOneSessionEventsParams extends ANetOneTaskTarget {
  afterSeq?: number;
  limit?: number;
}

export interface ANetOneSessionSetModelParams extends ANetOneTaskTarget {
  model: ModelSelection;
  expectedRevision?: number;
  persistAsWorkspaceLastUsed?: boolean;
}

export interface ANetOneSessionSetThoughtLevelParams extends ANetOneTaskTarget {
  thoughtLevel?: string;
  expectedRevision?: number;
  persistAsWorkspaceLastUsed?: boolean;
}

export interface ANetOneSessionSetModeParams extends ANetOneTaskTarget {
  mode: ANetOneSessionMode;
  expectedRevision?: number;
}

export interface ANetOneSessionRespondProviderRuntimeHeadersParams extends ANetOneTaskTarget {
  requestId: string;
  response: ProviderRuntimeHeadersUiResponse;
}

export interface ANetOneSessionSubscribeParams extends ANetOneTaskTarget {
  deliveryKind: ANetOneDeliveryKind;
  afterSeq?: number;
  includeSnapshot?: boolean;
  eventCoalescing?: {
    mode: "background-summary";
    intervalMs?: number;
  };
}

export type ANetOneSessionServiceEvent =
  | { type: "session.event"; event: ANetOneSessionEvent }
  | { type: "state.updated"; notification: ANetOneStateUpdatedNotification }
  | { type: "permission.request"; request: ANetOnePermissionRequestParams }
  | { type: "userInput.request"; request: ANetOneUserInputRequestParams }
  | {
      type: "userInput.response";
      requestId: string;
      response: ANetOneUserInputResponse;
    }
  | { type: "providerRuntimeHeaders.request"; request: ANetOneProviderRuntimeHeadersRequestParams }
  | { type: "snapshot"; snapshot: ANetOneSessionStateSnapshot };

export interface ANetOneSessionInitializeResult {
  available: boolean;
  workspaceKey: string;
  protocolName?: string;
  protocolVersion?: number;
  transportKind?: "stdio" | "websocket";
  reason?: string;
  reasonCode?: "provider_not_ready";
}

export interface ANetOneSessionWorkspaceRuntimeIdentity {
  generation: number;
  identity: string;
  processId?: number;
  workspaceKey: string;
}

export interface IANetOneSessionService {
  initializeWorkspace(params: ANetOneSessionWorkspaceTarget): Promise<ANetOneSessionInitializeResult>;
  getWorkspaceRuntimeIdentity(
    params: ANetOneSessionWorkspaceTarget,
  ): Promise<ANetOneSessionWorkspaceRuntimeIdentity>;
  readWorkspacePresentation(
    params: ANetOneSessionReadWorkspacePresentationParams,
  ): Promise<ANetOneWorkspacePresentation>;
  createSession(params: ANetOneSessionCreateParams): Promise<ANetOneSessionStateSnapshot>;
  resumeSession(params: ANetOneSessionResumeParams): Promise<ANetOneSessionStateSnapshot>;
  listSessions(params: ANetOneSessionListParams): Promise<ANetOneSessionInfo[]>;
  readSession(params: ANetOneSessionReadParams): Promise<ANetOneSessionStateSnapshot>;
  readSessionMessages(params: ANetOneSessionMessagesParams): Promise<ANetOneMessageWithParts[]>;
  readSessionEvents(params: ANetOneSessionEventsParams): Promise<ANetOneSessionEvent[]>;
  promoteDeferredDraftSession(params: ANetOneTaskTarget): Promise<void>;
  closeSession(params: ANetOneTaskTarget): Promise<void>;
  closeDeferredDraftSession(params: ANetOneTaskTarget): Promise<boolean>;
  setModel(params: ANetOneSessionSetModelParams): Promise<ANetOneSessionStateSnapshot>;
  setThoughtLevel(params: ANetOneSessionSetThoughtLevelParams): Promise<ANetOneSessionStateSnapshot>;
  setMode(params: ANetOneSessionSetModeParams): Promise<ANetOneSessionStateSnapshot>;
  respondProviderRuntimeHeaders(
    params: ANetOneSessionRespondProviderRuntimeHeadersParams,
  ): Promise<void>;
  // M5 删波次 2：onDynamicSessionEvent（旧 session/subscribe 词表的 renderer 订阅面）
  // 已删除——v4 UI 走 agentService 的 conversation/sessions-index 帧通道，
  // 该方法在 renderer 侧已无任何调用者（grep packages/ui packages/desktop 为零）。
}

export const IANetOneSessionService = createServiceDescriptor<IANetOneSessionService>(
  ServiceChannels.ANetOneSession,
);
