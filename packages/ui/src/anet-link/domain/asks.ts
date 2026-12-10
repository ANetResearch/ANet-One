import type { ANetInboxAnswerResult, ANetInboxAsk } from "@anet-one/services";

/**
 * 待决请求的呈现规则（纯函数）。与 Inbox 的仲裁一致：审批的第 0 项为允许，deny 为拒绝；
 * 高风险请求（风险 2 或原文外发）的非拒绝回答必须经本人再次确认（回答带 hold）。
 * 拒绝任何请求都不需要确认。
 */

/** Inbox 一次回答可携带的最大选项序号（contract.MaxOptions - 1）。 */
const MAX_CHOICE = 7;

export type ANetAskPhase = "open" | "answering" | "decided" | "expired";
export type ANetRiskLevel = "low" | "medium" | "high";

export type ANetAskAction =
  | { readonly kind: "allow"; readonly choice: number; readonly confirm: boolean }
  | { readonly kind: "deny"; readonly choice: number }
  | {
      readonly kind: "option";
      readonly choice: number;
      readonly label: string;
      readonly confirm: boolean;
    };

export type ANetAskOutcome =
  | { readonly kind: "answered" }
  | { readonly kind: "closed"; readonly by: string | null }
  | { readonly kind: "cancelled" }
  | { readonly kind: "expired" }
  | { readonly kind: "delivery-failed" };

export interface ANetAskView {
  readonly phase: ANetAskPhase;
  readonly riskLevel: ANetRiskLevel;
  /** 只在 open 时非空；没有可用操作时为空，界面不显示按钮。 */
  readonly actions: readonly ANetAskAction[];
  readonly outcome: ANetAskOutcome | null;
}

function isValidChoice(ask: ANetInboxAsk, choice: number): boolean {
  return (
    Number.isInteger(choice) && choice >= 0 && choice < ask.options.length && choice <= MAX_CHOICE
  );
}

export function riskLevelOf(ask: Pick<ANetInboxAsk, "risk" | "highRisk">): ANetRiskLevel {
  if (ask.highRisk) return "high";
  return ask.risk >= 1 ? "medium" : "low";
}

export function askPhaseOf(ask: ANetInboxAsk, nowSeconds: number): ANetAskPhase {
  switch (ask.state) {
    case "waiting":
      return ask.expires > nowSeconds ? "open" : "expired";
    case "answering":
      return "answering";
    case "expired":
      return "expired";
    default:
      return "decided";
  }
}

function actionsOf(ask: ANetInboxAsk): ANetAskAction[] {
  const deny: ANetAskAction[] = isValidChoice(ask, ask.deny)
    ? [{ kind: "deny", choice: ask.deny }]
    : [];
  if (ask.type === "approval") {
    const allow: ANetAskAction[] =
      ask.deny !== 0 && isValidChoice(ask, 0)
        ? [{ kind: "allow", choice: 0, confirm: ask.highRisk }]
        : [];
    return [...allow, ...deny];
  }
  if (ask.type === "choice") {
    return ask.options.flatMap((label, choice): ANetAskAction[] => {
      if (!isValidChoice(ask, choice)) return [];
      if (choice === ask.deny) return [{ kind: "deny", choice }];
      return [{ kind: "option", choice, label, confirm: ask.highRisk }];
    });
  }
  // 上下文请求等桌面不处理的类型：只能拒绝，其余在手机上回答。
  return deny;
}

function outcomeOf(ask: ANetInboxAsk, phase: ANetAskPhase): ANetAskOutcome | null {
  if (phase === "expired") return { kind: "expired" };
  if (ask.verdict?.error && ask.state === "waiting") return { kind: "delivery-failed" };
  if (phase !== "decided") return null;
  if (ask.state === "answered") return { kind: "answered" };
  if (ask.verdict?.reason === "cancelled") return { kind: "cancelled" };
  if (ask.verdict?.reason === "expired") return { kind: "expired" };
  return { kind: "closed", by: ask.verdict?.by ?? null };
}

export function describeAsk(ask: ANetInboxAsk, nowSeconds: number): ANetAskView {
  const phase = askPhaseOf(ask, nowSeconds);
  return {
    phase,
    riskLevel: riskLevelOf(ask),
    actions: phase === "open" ? actionsOf(ask) : [],
    outcome: outcomeOf(ask, phase),
  };
}

/** 先列可操作的请求（高风险在前、先到期在前），再列已决定的。 */
export function sortAsksForDisplay(
  asks: readonly ANetInboxAsk[],
  nowSeconds: number,
): ANetInboxAsk[] {
  const rank = (ask: ANetInboxAsk) => (askPhaseOf(ask, nowSeconds) === "open" ? 0 : 1);
  return [...asks].sort(
    (a, b) =>
      rank(a) - rank(b) || b.risk - a.risk || a.expires - b.expires || a.id.localeCompare(b.id),
  );
}

/** 回答结果对应的提示文案键与参数；本机请求已决定时由面板刷新体现，不另行提示。 */
export function answerFeedbackOf(
  result: ANetInboxAnswerResult,
  ask: Pick<ANetInboxAsk, "inboxName">,
): { readonly id: string; readonly values?: Record<string, string> } | null {
  if (result.outcome === "accepted") return null;
  if (result.outcome === "queued") {
    return { id: "anetLink.answer.queued", values: { inbox: ask.inboxName } };
  }
  switch (result.reason) {
    case "closed":
      return result.by
        ? { id: "anetLink.answer.closedBy", values: { device: result.by } }
        : { id: "anetLink.answer.closed" };
    case "expired":
      return { id: "anetLink.answer.expired" };
    case "unknown_request":
      return { id: "anetLink.answer.unknown" };
    case "needs_hold":
      return { id: "anetLink.answer.needsConfirmation" };
    default:
      return { id: "anetLink.answer.refused", values: { reason: result.reason ?? "unknown" } };
  }
}
