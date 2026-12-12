import {
  ANET_ROUTING_CLASSES,
  type ANetInboxRouting,
  type ANetInboxRoutingAgentRule,
  type ANetInboxRoutingChange,
  type ANetRoutingClass,
} from "@anet-one/services";

/**
 * The Routing tab (pure functions; specs/anet-inbox-link.md, "Routing tab"). The owner edits a
 * draft of the Inbox's routing policy; saving sends only what changed. The limits are the Inbox's
 * own checks (routing.Policy.Check), so that the page reports a problem before sending.
 */

export const ROUTING_APPS = ["claude-code", "anet-one", "mcp", "cli", "scheduler"] as const;
/** The device classes of the policy, in display order. */
export const ROUTING_CLASSES: readonly ANetRoutingClass[] = ANET_ROUTING_CLASSES;
export type ANetRoutingApp = (typeof ROUTING_APPS)[number];

export const MAX_AGENT_RULES = 64;
const THREAD_PATTERN = /^[A-Za-z0-9._:*-]{1,64}$/;
const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;
const MAX_SECONDS = 86_400;
const MAX_BUDGET = 1_000;
const MAX_RETENTION_DAYS = 3_650;

export type ANetRoutingProblem =
  | { readonly field: "quiet"; readonly cls: ANetRoutingClass }
  | { readonly field: "progressEvery"; readonly cls: ANetRoutingClass }
  | { readonly field: "cardBudget" }
  | { readonly field: "retention" }
  | { readonly field: "timing" }
  | { readonly field: "agents"; readonly index: number }
  | { readonly field: "agentsCount" };

function inRange(value: number, max: number): boolean {
  return Number.isInteger(value) && value >= 0 && value <= max;
}

/** Problems of a draft; an empty list means the Inbox will accept it. */
export function routingProblemsOf(draft: ANetInboxRouting): ANetRoutingProblem[] {
  const problems: ANetRoutingProblem[] = [];
  for (const cls of ANET_ROUTING_CLASSES) {
    const quiet = draft.quiet[cls];
    if (!CLOCK.test(quiet.from) || !CLOCK.test(quiet.to)) problems.push({ field: "quiet", cls });
    if (!inRange(draft.progressEvery[cls], MAX_SECONDS)) {
      problems.push({ field: "progressEvery", cls });
    }
  }
  if (
    !inRange(draft.cardBudget.alerting, MAX_BUDGET) ||
    !inRange(draft.cardBudget.silent, MAX_BUDGET)
  ) {
    problems.push({ field: "cardBudget" });
  }
  if (
    !inRange(draft.retention.contentDays, MAX_RETENTION_DAYS) ||
    !inRange(draft.retention.auditDays, MAX_RETENTION_DAYS)
  ) {
    problems.push({ field: "retention" });
  }
  if (
    !inRange(draft.visibleAfter, MAX_SECONDS) ||
    !inRange(draft.longTask, MAX_SECONDS) ||
    !inRange(draft.awayAfter, MAX_SECONDS)
  ) {
    problems.push({ field: "timing" });
  }
  if (draft.agents.length > MAX_AGENT_RULES) problems.push({ field: "agentsCount" });
  draft.agents.forEach((rule, index) => {
    if (!THREAD_PATTERN.test(rule.thread)) problems.push({ field: "agents", index });
  });
  return problems;
}

function sameRecord(a: object, b: object): boolean {
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  const keys = new Set([...Object.keys(left), ...Object.keys(right)]);
  return [...keys].every((key) => left[key] === right[key]);
}

function changedFields<T extends object>(saved: T, draft: T): Partial<T> | undefined {
  const change: Partial<T> = {};
  for (const key of Object.keys(draft) as (keyof T)[]) {
    if (saved[key] !== draft[key]) change[key] = draft[key];
  }
  return Object.keys(change).length > 0 ? change : undefined;
}

function perClass<T extends object>(
  saved: Readonly<Record<ANetRoutingClass, T>>,
  draft: Readonly<Record<ANetRoutingClass, T>>,
): Partial<Record<ANetRoutingClass, Partial<T>>> | undefined {
  const change: Partial<Record<ANetRoutingClass, Partial<T>>> = {};
  for (const cls of ANET_ROUTING_CLASSES) {
    const fields = changedFields(saved[cls], draft[cls]);
    if (fields) change[cls] = fields;
  }
  return Object.keys(change).length > 0 ? change : undefined;
}

function sameRules(
  a: readonly ANetInboxRoutingAgentRule[],
  b: readonly ANetInboxRoutingAgentRule[],
): boolean {
  return a.length === b.length && a.every((rule, index) => sameRecord(rule, b[index]!));
}

/** What the owner changed in the draft; the agent rules are sent as a whole list. */
export function routingChangeOf(
  saved: ANetInboxRouting,
  draft: ANetInboxRouting,
): ANetInboxRoutingChange {
  const progressEvery: Partial<Record<ANetRoutingClass, number>> = {};
  for (const cls of ANET_ROUTING_CLASSES) {
    if (saved.progressEvery[cls] !== draft.progressEvery[cls]) {
      progressEvery[cls] = draft.progressEvery[cls];
    }
  }
  const apps: Record<string, boolean> = {};
  for (const app of new Set([...Object.keys(saved.apps), ...Object.keys(draft.apps)])) {
    const before = saved.apps[app] ?? true;
    const after = draft.apps[app] ?? true;
    if (before !== after) apps[app] = after;
  }
  const change: Record<string, unknown> = {
    classes: perClass(saved.classes, draft.classes),
    quiet: perClass(saved.quiet, draft.quiet),
    agents: sameRules(saved.agents, draft.agents) ? undefined : draft.agents,
    apps: Object.keys(apps).length > 0 ? apps : undefined,
    progressEvery: Object.keys(progressEvery).length > 0 ? progressEvery : undefined,
    cardBudget: changedFields(saved.cardBudget, draft.cardBudget),
    retention: changedFields(saved.retention, draft.retention),
  };
  for (const key of [
    "redact",
    "phoneWake",
    "followups",
    "visibleAfter",
    "longTask",
    "awayAfter",
  ] as const) {
    if (saved[key] !== draft[key]) change[key] = draft[key];
  }
  return Object.fromEntries(
    Object.entries(change).filter(([, value]) => value !== undefined),
  ) as ANetInboxRoutingChange;
}

export function isRoutingChanged(saved: ANetInboxRouting, draft: ANetInboxRouting): boolean {
  return Object.keys(routingChangeOf(saved, draft)).length > 0;
}

/** A new rule, inserted before the catch-all rule so that it takes effect. */
export function addAgentRule(
  rules: readonly ANetInboxRoutingAgentRule[],
  thread: string,
): ANetInboxRoutingAgentRule[] {
  const rule: ANetInboxRoutingAgentRule = {
    thread,
    routing: true,
    approvals: "always",
    questions: "away",
    progress: "milestones",
    cardTitles: true,
  };
  const catchAll = rules.findIndex((entry) => entry.thread === "*");
  if (catchAll < 0) return [...rules, rule];
  return [...rules.slice(0, catchAll), rule, ...rules.slice(catchAll)];
}

export function moveAgentRule(
  rules: readonly ANetInboxRoutingAgentRule[],
  index: number,
  delta: -1 | 1,
): ANetInboxRoutingAgentRule[] {
  const target = index + delta;
  if (index < 0 || index >= rules.length || target < 0 || target >= rules.length) return [...rules];
  const next = [...rules];
  [next[index], next[target]] = [next[target]!, next[index]!];
  return next;
}

export function removeAgentRule(
  rules: readonly ANetInboxRoutingAgentRule[],
  index: number,
): ANetInboxRoutingAgentRule[] {
  return rules.filter((_, position) => position !== index);
}

export function replaceAgentRule(
  rules: readonly ANetInboxRoutingAgentRule[],
  index: number,
  change: Partial<ANetInboxRoutingAgentRule>,
): ANetInboxRoutingAgentRule[] {
  return rules.map((rule, position) => (position === index ? { ...rule, ...change } : rule));
}

/** Whether an application is routed (applications are on unless the owner turned them off). */
export function isAppRouted(routing: Pick<ANetInboxRouting, "apps">, app: string): boolean {
  return routing.apps[app] ?? true;
}
