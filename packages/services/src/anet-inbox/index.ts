// 浏览器安全的公共入口：只导出合同。Renderer 与 Web 经 @anet-one/services 引到这里。
export { IANetInboxService } from "./contract.js";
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
  ANetInboxRecipient,
  ANetInboxReply,
  ANetInboxSendRequest,
  ANetInboxSendResult,
  ANetInboxUpstream,
  ANetInboxVerdict,
} from "./contract.js";
