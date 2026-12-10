/**
 * anet-inbox 标准调用示例：读取面板，允许第一条等待中的低风险审批。
 * 高风险请求需要本人再次确认，示例不代为确认。
 */
import type { ANetInboxAnswerResult, IANetInboxService } from "./contract.js";

export async function exampleAllowFirstLowRiskApproval(
  service: IANetInboxService,
): Promise<ANetInboxAnswerResult | null> {
  const reply = await service.getPanel();
  if (reply.state !== "connected") return null;
  const ask = reply.panel.asks.find(
    (item) => item.state === "waiting" && item.type === "approval" && !item.highRisk,
  );
  if (!ask) return null;
  const answered = await service.answerAsk({
    id: ask.id,
    inbox: ask.inbox,
    choice: 0,
    hold: false,
  });
  return answered.state === "connected" ? answered.answer : null;
}
