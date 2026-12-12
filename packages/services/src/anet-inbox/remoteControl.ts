import { isProtectionEnabled } from "@anet-one/shared";
import {
  ANET_INBOX_REMOTE_HIGH_RISK_REFUSAL,
  type ANetInboxAnswerRequest,
  type IANetInboxService,
} from "./contract.js";

/**
 * 手机远控（web-remote-replayable attachment）使用的 ANet Inbox 服务（specs/anet-inbox-link.md
 * 「Mobile remote control」）。
 *
 * 经 Host 的回答在 Inbox 看来是这台电脑的回答；按本人的审批模型，远程表面不能允许高风险请求：
 *
 * - 读取、发送消息、拒绝任何请求、回答低于高风险的请求照常转交；
 * - 允许高风险请求（风险 2 或原文外发；选择题中拒绝以外的选项同样算允许）由 Host 拒绝，
 *   结果为 refused / remote_high_risk，回答不送达 Inbox；
 * - 转交的回答一律不带 hold：面板中找不到该请求（或风险与面板不一致）时，Inbox 自己也会以
 *   needs_hold 拒绝未经本人确认的高风险允许，本机请求与上游请求都如此。
 *
 * 判断只依赖 Host 为该 attachment 选定的实例，不依赖手机发来的任何字段。
 *
 * Settings > Security and control「Phone approval of high-risk requests」关闭时（只能在桌面上关闭），
 * 高风险请求的允许照常转交，并带上手机界面确认对话框给出的 hold；开关在每次回答时读取。
 */
export function scopeANetInboxServiceForRemoteControl(
  service: IANetInboxService,
): IANetInboxService {
  const answerAsk: IANetInboxService["answerAsk"] = async (request: ANetInboxAnswerRequest) => {
    const restricted = isProtectionEnabled("remoteHighRiskApproval");
    const forwarded: ANetInboxAnswerRequest = {
      id: request?.id,
      inbox: request?.inbox,
      choice: request?.choice,
      hold: !restricted && request?.hold === true,
    };
    const reply = await service.getPanel();
    if (reply.state !== "connected") return reply;
    const ask = reply.panel.asks.find(
      (item) => item.id === forwarded.id && item.inbox === forwarded.inbox,
    );
    if (restricted && ask?.highRisk && forwarded.choice !== ask.deny) {
      return {
        state: "connected",
        answer: { outcome: "refused", reason: ANET_INBOX_REMOTE_HIGH_RISK_REFUSAL, by: null },
      };
    }
    return service.answerAsk(forwarded);
  };
  return {
    getStatus: () => service.getStatus(),
    listDevices: () => service.listDevices(),
    getPanel: () => service.getPanel(),
    answerAsk,
    sendMessage: (request) => service.sendMessage(request),
    onDidAnswerPermission: service.onDidAnswerPermission,
  };
}
