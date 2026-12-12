import {
  ANET_INBOX_REMOTE_HIGH_RISK_REFUSAL,
  type ANetInboxAnswerResult,
  type ANetInboxAsk,
} from "@anet-one/services";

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
  /** 这个表面不能允许它（手机远控上的高风险请求）：只能拒绝，允许须在电脑或本人设备上进行。 */
  readonly allowElsewhere: boolean;
  /**
   * 另一个人的电脑的请求，风险不是低：只能拒绝。那台电脑的协作授权只接受低风险、只一次的允许，
   * 本机的 Inbox 也不转交更高风险的允许。
   */
  readonly lowRiskOnly: boolean;
  /** 请求来自另一个人的电脑：回答只一次，不提供「本任务内允许」。 */
  readonly peer: boolean;
}

export interface ANetAskSurface {
  /**
   * 能否允许高风险请求。手机远控为 false：本人的审批模型不让远程表面允许高风险请求，
   * Host 也会拒绝这样的回答。缺省为 true（电脑本身）。
   */
  readonly canAllowHighRisk?: boolean;
  /** 请求来自另一个人的电脑（协作授权的上游）：只能允许低风险请求，且只一次。 */
  readonly peer?: boolean;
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

export function describeAsk(
  ask: ANetInboxAsk,
  nowSeconds: number,
  surface: ANetAskSurface = {},
): ANetAskView {
  const phase = askPhaseOf(ask, nowSeconds);
  // 上下文请求本来就只能拒绝（在手机上回答），不另作说明。
  const allowElsewhere =
    phase === "open" &&
    ask.highRisk &&
    surface.canAllowHighRisk === false &&
    (ask.type === "approval" || ask.type === "choice");
  const lowRiskOnly =
    phase === "open" &&
    !allowElsewhere &&
    surface.peer === true &&
    (ask.risk >= 1 || ask.highRisk) &&
    ask.type !== "context";
  const actions = phase === "open" ? actionsOf(ask) : [];
  return {
    phase,
    riskLevel: riskLevelOf(ask),
    actions:
      allowElsewhere || lowRiskOnly ? actions.filter((action) => action.kind === "deny") : actions,
    outcome: outcomeOf(ask, phase),
    allowElsewhere,
    lowRiskOnly,
    peer: surface.peer === true,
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
    case ANET_INBOX_REMOTE_HIGH_RISK_REFUSAL:
      return { id: "anetLink.answer.remoteHighRisk" };
    default:
      return { id: "anetLink.answer.refused", values: { reason: result.reason ?? "unknown" } };
  }
}

/**
 * Whether this surface may allow a high-risk request. Mobile remote control may not, unless
 * Settings > Security and control turns that restriction off on the desktop; the Host applies the
 * same switch when it forwards the answer (docs/anet/control.rst).
 */
export function canSurfaceAllowHighRisk(input: {
  readonly remoteControl: boolean;
  readonly remoteHighRiskApprovalRestricted: boolean;
}): boolean {
  return !input.remoteControl || !input.remoteHighRiskApprovalRestricted;
}
