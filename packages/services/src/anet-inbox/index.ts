// 浏览器安全的公共入口：合同，以及手机远控 attachment 的受限服务实例（纯函数，不含 node API）。
export { ANET_INBOX_REMOTE_HIGH_RISK_REFUSAL, IANetInboxService } from "./contract.js";
export { scopeANetInboxServiceForRemoteControl } from "./remoteControl.js";
export type {
  ANetInboxAnswerRequest,
  ANetInboxAnswerResult,
  ANetInboxAsk,
  ANetInboxDevice,
  ANetInboxFailure,
  ANetInboxIdentity,
  ANetInboxMessage,
  ANetInboxOffline,
  ANetInboxPanel,
  ANetInboxPermissionAnswer,
  ANetInboxRecipient,
  ANetInboxReply,
  ANetInboxSendRequest,
  ANetInboxSendResult,
  ANetInboxUpstream,
  ANetInboxVerdict,
} from "./contract.js";
