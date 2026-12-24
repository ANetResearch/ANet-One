import type { Event } from "@anet-one/rpc";
import { ServiceChannels } from "@anet-one/shared";
import { createServiceDescriptor } from "../descriptors.js";

/**
 * ANet Inbox 服务合同（specs/anet-inbox-link.md）。
 *
 * ANet One 不直接与 anet 守护进程或 hub 通信，只经本机常驻的 ANet Inbox。本服务在 Host 内
 * 经 Unix 套接字 `<Inbox 目录>/run/inbox.sock` 调用 Inbox 的本机接口。数据的唯一所有者是
 * Inbox：本服务每次调用都重新检查套接字；唯一的本机副本是会话记录本机存储（logStoreContract.ts），
 * 它按本人设置的上限滚动保存会话与精简记录，界面先读它再合并实时读取。
 */

import type { IANetInboxGrantOperations } from "./grantContract.js";
import type {
  ANetInboxComputerAccept,
  ANetInboxComputerAcceptResult,
  ANetInboxDeviceRemoveResult,
  ANetInboxPairingResult,
} from "./pairingContract.js";
import type { IANetInboxLogStoreOperations } from "./logStoreContract.js";
import type { IANetInboxOneOperations } from "./oneContract.js";
import type {
  IANetInboxComputerOperations,
  IANetInboxRemoteTaskOperations,
} from "./remoteContract.js";
import type { IANetInboxRunOnOperations } from "./runOnContract.js";
import type { IANetInboxSessionOperations } from "./sessionContract.js";
import type { IANetInboxTaskOperations } from "./taskContract.js";
import type {
  ANetInboxAnswerRequest,
  ANetInboxAnswerResult,
  ANetInboxAttention,
  ANetInboxDevice,
  ANetInboxIdentity,
  ANetInboxInteractionAnswer,
  ANetInboxPanel,
  ANetInboxPermissionAnswer,
  ANetInboxReply,
  ANetInboxSendRequest,
  ANetInboxSendResult,
} from "./types.js";

export type {
  ANetInboxAnswerRequest,
  ANetInboxAnswerResult,
  ANetInboxAsk,
  ANetInboxAttention,
  ANetInboxDevice,
  ANetInboxFailure,
  ANetInboxIdentity,
  ANetInboxInteractionAnswer,
  ANetInboxMessage,
  ANetInboxOffline,
  ANetInboxPanel,
  ANetInboxPermissionAnswer,
  ANetInboxQuestion,
  ANetInboxRecipient,
  ANetInboxReply,
  ANetInboxSendRequest,
  ANetInboxSendResult,
  ANetInboxUpstream,
  ANetInboxVerdict,
} from "./types.js";
export {
  cleanInboxName,
  clipUtf8,
  isComputerNameValid,
  isInboxAid,
  isThreadName,
  readInboxJoinText,
  type ANetInboxComputer,
  type ANetInboxComputerActionResult,
  type ANetInboxComputerCheck,
  type ANetInboxComputerRef,
  type ANetInboxJoinText,
  type ANetInboxJoinTextProblem,
  type ANetInboxPanelChange,
  type ANetInboxRemoteAsk,
  type ANetInboxRemoteSendResult,
  type ANetInboxRemoteSent,
  type ANetInboxRemoteTask,
  type ANetInboxRemoteTaskDetail,
  type IANetInboxComputerOperations,
  type IANetInboxRemoteTaskOperations,
} from "./remoteContract.js";
export {
  ANET_INBOX_GRANT_DEFAULT_DAYS,
  ANET_INBOX_GRANT_MAX_DAYS,
  ANET_INBOX_GRANT_MAX_THREADS,
  ANET_INBOX_PEER_MAYS,
  grantRequestProblems,
  type ANetInboxGrant,
  type ANetInboxGrantBody,
  type ANetInboxGrantProblem,
  type ANetInboxGrantRequest,
  type ANetInboxGrantResult,
  type ANetInboxGrantRevokeResult,
  type ANetInboxPeerMay,
  type IANetInboxGrantOperations,
} from "./grantContract.js";
export type {
  ANetInboxAcceptWorkResult,
  ANetInboxDelegateRequest,
  ANetInboxDelegateResult,
  ANetInboxDelegation,
  ANetInboxDelegationState,
  ANetInboxOneSessionRef,
  ANetInboxOneStatus,
  ANetInboxOwnerComputer,
  ANetInboxPresenceReport,
  ANetInboxWorkOrigin,
  IANetInboxOneOperations,
} from "./oneContract.js";
export {
  ANET_INBOX_PAIRING_MAX_MINUTES,
  type ANetInboxComputerAccept,
  type ANetInboxComputerAcceptResult,
  type ANetInboxDeviceRemoveResult,
  type ANetInboxPairing,
  type ANetInboxPairingResult,
} from "./pairingContract.js";
export {
  ANET_INBOX_RUN_ON_NOT_RESPONDING,
  type ANetInboxComputerProject,
  type ANetInboxComputerProjects,
  type IANetInboxRunOnOperations,
} from "./runOnContract.js";
export {
  ANET_INBOX_LOG_STORE_DEFAULT_LIMIT_MB,
  ANET_INBOX_LOG_STORE_LIMIT_CHOICES_MB,
  ANET_INBOX_LOG_STORE_MAX_LIMIT_MB,
  logStoreLimitMbOf,
  type ANetInboxLogStoreClearResult,
  type ANetInboxLogStoreStatus,
  type ANetInboxStoredSessionDetail,
  type ANetInboxStoredSessions,
  type ANetInboxStoredTranscript,
  type IANetInboxLogStoreOperations,
} from "./logStoreContract.js";
export {
  ANET_INBOX_SESSION_REFUSALS,
  ANET_ONE_INBOX_CONTRACT,
  ANET_ONE_INBOX_FEATURES,
  type ANetInboxResumeResult,
  type ANetInboxSession,
  type ANetInboxSessionDetail,
  type ANetInboxSessionLast,
  type ANetInboxSessionState,
  type ANetInboxSessionStep,
  type ANetInboxSessionTurn,
  type ANetInboxTranscriptEntry,
  type ANetInboxTranscriptEntryDetail,
  type ANetInboxTranscriptPage,
  type ANetInboxTranscriptRole,
  type ANetInboxTranscriptToolState,
  type IANetInboxSessionOperations,
} from "./sessionContract.js";
export {
  ANET_ROUTING_CLASSES,
  type ANetInboxAskOutcome,
  type ANetInboxRouting,
  type ANetInboxRoutingAgentRule,
  type ANetInboxRoutingChange,
  type ANetInboxRoutingQuiet,
  type ANetInboxRoutingResult,
  type ANetInboxRoutingSwitches,
  type ANetInboxSessionRef,
  type ANetInboxTask,
  type ANetInboxTaskActionResult,
  type ANetInboxTaskAsk,
  type ANetInboxTaskDetail,
  type ANetInboxTaskInput,
  type ANetInboxTaskListState,
  type ANetInboxTaskMessageResult,
  type ANetInboxTaskProgress,
  type ANetRoutingClass,
  type ANetRoutingDecisionMode,
  type ANetRoutingProgressMode,
  type ANetRoutingQuietAsks,
  type IANetInboxTaskOperations,
} from "./taskContract.js";

/**
 * 连接、设备、面板、回答与消息；任务与路由策略见 IANetInboxTaskOperations（taskContract.ts），
 * 其他电脑与其任务见 IANetInboxComputerOperations、IANetInboxRemoteTaskOperations
 * （remoteContract.ts）；协作授权见 IANetInboxGrantOperations（grantContract.ts）；合同 1.2 的会话、
 * 精简记录与继续会话见 IANetInboxSessionOperations（sessionContract.ts）；会话记录本机存储的读取与清除见
 * IANetInboxLogStoreOperations（logStoreContract.ts）。合同 1.3 的 Run on（另一台电脑的项目与在那里
 * 开始的任务）见 IANetInboxRunOnOperations（runOnContract.ts）。
 */
export interface IANetInboxService
  extends
    IANetInboxTaskOperations,
    IANetInboxComputerOperations,
    IANetInboxRemoteTaskOperations,
    IANetInboxGrantOperations,
    IANetInboxSessionOperations,
    IANetInboxLogStoreOperations,
    IANetInboxOneOperations,
    IANetInboxRunOnOperations {
  getStatus(): Promise<ANetInboxReply<{ readonly inbox: ANetInboxIdentity }>>;
  listDevices(): Promise<ANetInboxReply<{ readonly devices: readonly ANetInboxDevice[] }>>;
  getPanel(): Promise<ANetInboxReply<{ readonly panel: ANetInboxPanel }>>;
  answerAsk(
    request: ANetInboxAnswerRequest,
  ): Promise<ANetInboxReply<{ readonly answer: ANetInboxAnswerResult }>>;
  sendMessage(
    request: ANetInboxSendRequest,
  ): Promise<ANetInboxReply<{ readonly sent: ANetInboxSendResult }>>;
  /** 权限桥：设备的回答已交给本机的权限请求（界面据此说明由哪台设备回答）。 */
  readonly onDidAnswerPermission: Event<ANetInboxPermissionAnswer>;
  /** 任务路由：设备的回答已交给本机会话的问题或计划审批。 */
  readonly onDidAnswerInteraction: Event<ANetInboxInteractionAnswer>;
  /**
   * 其他 Agent 需要本人的事项（系统通知用）。第一个订阅者到来时 Host 开始长轮询面板，最后一个
   * 离开时停止；设置「其他 Agent 的请求显示系统通知」关闭时不触发。
   */
  readonly onDidRequestAttention: Event<ANetInboxAttention>;
  // ---- ANet page: pairing, device removal and the accept switch (ia-spec 2.8.2, 2.8.3)
  /**
   * Opens a pairing window of 1–10 minutes (`POST /v1/pair`) and returns the text for the QR code.
   * Refused on the phone's restricted instance (remote_read_only).
   */
  openPairing(
    minutes: number,
  ): Promise<ANetInboxReply<{ readonly result: ANetInboxPairingResult }>>;
  /** Removes a device from the owner's group (`POST /v1/devices/remove`). Refused on the phone. */
  removeDevice(
    id: string,
  ): Promise<ANetInboxReply<{ readonly result: ANetInboxDeviceRemoveResult }>>;
  /**
   * The owner's other computers with the switch "Accept subtasks from {name}" (`GET /v1/computers`,
   * ANet Inbox 0.4); `supported: false` with an older Inbox.
   */
  listComputerAccept(): Promise<
    ANetInboxReply<{
      readonly supported: boolean;
      readonly computers: readonly ANetInboxComputerAccept[];
    }>
  >;
  /** Turns the switch on or off (`POST /v1/computers/accept`, decision D4). Refused on the phone. */
  setComputerAccept(
    computer: string,
    accept: boolean,
  ): Promise<ANetInboxReply<{ readonly result: ANetInboxComputerAcceptResult }>>;
}

/** 手机远控经 Host 回答时 Host 给出的拒绝原因：高风险请求只能在电脑或本人设备上允许。 */
export const ANET_INBOX_REMOTE_HIGH_RISK_REFUSAL = "remote_high_risk";

/**
 * 手机远控修改路由策略、加入或移除电脑、修改协作授权时 Host 给出的拒绝原因：这些只能在电脑上
 * 修改。
 */
export const ANET_INBOX_REMOTE_READ_ONLY_REFUSAL = "remote_read_only";

/** Inbox 是否提供合同 1.1 的任务与路由（Inbox 0.2.0 起）。 */
export function inboxSupportsTasks(
  identity: Pick<ANetInboxIdentity, "contract" | "features">,
): boolean {
  if (!identity.contract) return false;
  const [major, minor] = identity.contract.split(".").map((part) => Number.parseInt(part, 10));
  if (!Number.isFinite(major) || !Number.isFinite(minor)) return false;
  return (major! > 1 || (major === 1 && minor! >= 1)) && identity.features.includes("task");
}

export const IANetInboxService = createServiceDescriptor<IANetInboxService>(
  ServiceChannels.ANetInbox,
);
