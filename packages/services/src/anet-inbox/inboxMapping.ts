import {
  ANET_ROUTING_CLASSES,
  type ANetInboxAnswerResult,
  type ANetInboxAsk,
  type ANetInboxAskOutcome,
  type ANetInboxDevice,
  type ANetInboxIdentity,
  type ANetInboxMessage,
  type ANetInboxPanel,
  type ANetInboxRouting,
  type ANetInboxRoutingAgentRule,
  type ANetInboxRoutingChange,
  type ANetInboxRoutingQuiet,
  type ANetInboxRoutingSwitches,
  type ANetInboxSessionRef,
  type ANetInboxTask,
  type ANetInboxTaskDetail,
  type ANetInboxTaskInput,
  type ANetInboxTaskProgress,
  type ANetInboxVerdict,
  type ANetRoutingClass,
} from "./contract.js";
import {
  wireVerdictSchema,
  type WireAck,
  type WireAskResult,
  type WireDevice,
  type WireInput,
  type WireMessage,
  type WirePanel,
  type WirePanelItem,
  type WireRouting,
  type WireStatus,
  type WireStatusObject,
  type WireStoredMessage,
  type WireTaskDetail,
  type WireTaskInfo,
} from "./inboxWire.js";

/** Inbox 的应答到服务合同的纯映射；空字符串统一为 null，避免界面区分两种「没有」。 */

const textOrNull = (value: string | undefined): string | null => (value ? value : null);

export function mapIdentity(status: WireStatus): ANetInboxIdentity {
  return {
    aid: status.aid,
    name: status.name,
    version: status.version,
    nodeUp: status.node_up,
    nodeVersion: textOrNull(status.node_version),
    pendingAsks: status.pending?.length ?? 0,
    devices: status.devices.length,
    contract: textOrNull(status.contract),
    features: status.features ?? [],
  };
}

export function mapDevice(device: WireDevice): ANetInboxDevice {
  return {
    aid: device.aid,
    kind: device.kind,
    name: device.name,
    added: device.added,
    lastSeen: device.last_seen && device.last_seen > 0 ? device.last_seen : null,
    registeredBy: textOrNull(device.via),
    maxRisk: device.max_risk,
  };
}

function mapVerdict(raw: unknown): ANetInboxVerdict | null {
  if (raw === undefined || raw === null) return null;
  const parsed = wireVerdictSchema.safeParse(raw);
  if (!parsed.success) return null;
  return {
    accepted: parsed.data.accepted ?? null,
    reason: textOrNull(parsed.data.reason),
    by: textOrNull(parsed.data.by),
    choice: parsed.data.choice ?? null,
    error: textOrNull(parsed.data.error),
  };
}

/** 一条 kind ask 的消息到请求（面板条目与任务详情共用）；没有 ask 对象时为 null。 */
export function mapAskMessage(
  message: WireMessage,
  where: {
    readonly id?: string;
    readonly inbox: string;
    readonly inboxName: string;
    readonly state: string;
    readonly received: number;
    readonly verdict?: unknown;
  },
): ANetInboxAsk | null {
  const ask = message.ask;
  if (!ask) return null;
  return {
    id: where.id ?? message.id,
    inbox: where.inbox,
    inboxName: where.inboxName,
    state: where.state,
    received: where.received,
    text: message.text ?? "",
    title: textOrNull(message.title),
    agent: textOrNull(message.agent),
    thread: textOrNull(message.thread),
    type: ask.type,
    risk: ask.risk,
    // 与 Inbox 的 contract.HighRisk 相同：风险 2 或原文外发（p0raw）。
    highRisk: ask.risk >= 2 || ask.kind === "p0raw",
    category: textOrNull(ask.category),
    expires: ask.expires,
    options: ask.options ?? [],
    deny: ask.deny,
    reason: textOrNull(ask.reason),
    detail: textOrNull(ask.detail),
    preview: textOrNull(ask.preview),
    verdict: mapVerdict(where.verdict),
    scopes: ask.scopes ?? [],
    form: textOrNull(ask.form),
    free: Math.max(0, ask.free ?? 0),
    multi: ask.multi ? { min: ask.multi.min, max: ask.multi.max } : null,
    questions: (ask.questions ?? []).map((question) => ({
      text: question.text,
      header: textOrNull(question.header),
      options: (question.options ?? []).map((option) => ({
        label: option.label,
        description: textOrNull(option.desc),
      })),
      multi: question.multi === true,
      free: Math.max(0, question.free ?? 0),
    })),
    taskId: textOrNull(message.reply_to),
    src: textOrNull(ask.src),
  };
}

/** 面板中的请求；没有 ask 对象的条目不是请求，跳过。 */
export function mapAsk(item: WirePanelItem): ANetInboxAsk | null {
  return mapAskMessage(item.message, {
    id: item.id,
    inbox: item.inbox,
    inboxName: item.inbox_name,
    state: item.state,
    received: item.received,
    verdict: item.verdict,
  });
}

function mapProgress(message: WireMessage): ANetInboxMessage["progress"] {
  if (message.status) {
    return { state: message.status.state, step: textOrNull(message.status.step) };
  }
  if (message.result) return { state: message.result.state, step: null };
  return null;
}

export function mapMessageBody(
  message: WireMessage,
): Omit<ANetInboxMessage, "direction" | "peer" | "inbox" | "inboxName" | "received"> {
  return {
    id: message.id,
    kind: message.kind,
    at: message.at,
    text: message.text ?? "",
    title: textOrNull(message.title),
    agent: textOrNull(message.agent),
    thread: textOrNull(message.thread),
    replyTo: textOrNull(message.reply_to),
    progress: mapProgress(message),
    priority: message.pri ?? null,
  };
}

/** 面板最近条目：上游 Inbox 发来的消息为 in；本机发出的通知、结果与本人向上游的提问为 out。 */
export function mapPanelItem(item: WirePanelItem): ANetInboxMessage {
  const fromUpstream = item.inbox !== "" && item.message.kind !== "sent";
  return {
    ...mapMessageBody(item.message),
    direction: fromUpstream ? "in" : "out",
    peer: fromUpstream ? item.inbox : null,
    inbox: item.inbox,
    inboxName: textOrNull(item.inbox_name),
    received: item.received,
  };
}

export function mapStoredMessage(stored: WireStoredMessage): ANetInboxMessage {
  return {
    ...mapMessageBody(stored.message),
    direction: stored.dir === "in" ? "in" : "out",
    peer: textOrNull(stored.peer),
    inbox: "",
    inboxName: null,
    received: stored.received,
  };
}

export function mapPanel(panel: WirePanel, messages: readonly WireStoredMessage[]): ANetInboxPanel {
  return {
    seq: panel.seq,
    inboxName: panel.name,
    asks: panel.asks.flatMap((item) => {
      const ask = mapAsk(item);
      return ask ? [ask] : [];
    }),
    recent: panel.recent.map(mapPanelItem),
    messages: messages.map(mapStoredMessage),
    upstreams: panel.inboxes.map((upstream) => ({
      aid: upstream.aid,
      name: upstream.name,
      peer: upstream.peer === true,
    })),
  };
}

/**
 * contract.Ack 到回答结果：本机请求返回仲裁结果（accepted 为真即已决定）；
 * 发往上游的回答返回 {state: "queued"}，结果稍后出现在面板中。
 */
export function mapAnswerAck(ack: WireAck): ANetInboxAnswerResult {
  if (ack.accepted === true) return { outcome: "accepted", reason: null, by: textOrNull(ack.by) };
  if (ack.accepted === undefined && ack.state === "queued") {
    return { outcome: "queued", reason: null, by: null };
  }
  return { outcome: "refused", reason: textOrNull(ack.reason), by: textOrNull(ack.by) };
}

export function mapTaskProgress(
  status: WireStatusObject | null | undefined,
): ANetInboxTaskProgress | null {
  if (!status) return null;
  return {
    state: status.state,
    event: textOrNull(status.ev),
    step: textOrNull(status.step),
    n: status.n ?? null,
    of: status.of ?? null,
    percent: status.pct ?? null,
  };
}

export function mapTask(task: WireTaskInfo, session: ANetInboxSessionRef | null): ANetInboxTask {
  return {
    id: task.id,
    thread: task.thread,
    title: task.title,
    text: textOrNull(task.text),
    state: task.state,
    app: textOrNull(task.app),
    agent: textOrNull(task.agent),
    from: textOrNull(task.from),
    after: textOrNull(task.after),
    created: task.created,
    updated: task.updated,
    progress: mapTaskProgress(task.progress),
    result: textOrNull(task.result),
    waiting: task.waiting ?? [],
    held: Math.max(0, task.held ?? 0),
    session,
    ...sessionFieldsOf(task),
  };
}

/**
 * 合同 1.2 的任务对象字段（会话键、轮次、提示、来源）：只带 Inbox 给出的字段，较早的 Inbox 的任务与
 * 合同 1.1 时完全相同。系统注入的一轮不带提示。
 */
export function sessionFieldsOf(task: {
  readonly session?: string | null;
  readonly turn?: number | null;
  readonly prompt?: string | null;
  readonly origin?: string | null;
}): Pick<ANetInboxTask, "sessionKey" | "turn" | "prompt" | "origin"> {
  const origin = task.origin === "owner" || task.origin === "system" ? task.origin : null;
  return {
    ...(task.session ? { sessionKey: task.session } : {}),
    ...(typeof task.turn === "number" && task.turn > 0 ? { turn: task.turn } : {}),
    ...(task.prompt && origin !== "system" ? { prompt: task.prompt } : {}),
    ...(origin ? { origin } : {}),
  };
}

function mapInput(input: WireInput): ANetInboxTaskInput {
  return {
    id: input.id,
    text: input.text,
    at: input.at,
    from: textOrNull(input.from),
    taken: input.taken === true,
  };
}

/** GET /v1/ask 的应答到请求的结局。 */
export function mapAskOutcome(result: WireAskResult): ANetInboxAskOutcome {
  return {
    state: result.state,
    choice: result.choice ?? null,
    option: textOrNull(result.option),
    choices: result.choices ?? [],
    values: (result.values ?? []).map((entry) => entry ?? []),
    text: textOrNull(result.text),
    by: textOrNull(result.by),
    via: textOrNull(result.via),
    grant: textOrNull(result.grant),
    scope: textOrNull(result.scope),
  };
}

/**
 * 任务详情。asks 为任务的请求（创建时的消息），结局由调用方另行读取后给出（按 id）；
 * 读不到结局的请求结局为 null。请求在面板中的状态（waiting 等）取自结局，缺省为 waiting。
 */
export function mapTaskDetail(
  detail: WireTaskDetail,
  session: ANetInboxSessionRef | null,
  outcomes: ReadonlyMap<string, ANetInboxAskOutcome>,
  inboxName: string,
): ANetInboxTaskDetail {
  return {
    task: mapTask(detail.task, session),
    messages: detail.messages.map(mapStoredMessage),
    asks: detail.asks.flatMap((message) => {
      const outcome = outcomes.get(message.id) ?? null;
      const ask = mapAskMessage(message, {
        inbox: "",
        inboxName,
        state: outcome ? outcome.state : "waiting",
        received: message.at,
      });
      return ask ? [{ ask, outcome }] : [];
    }),
    inputs: detail.inputs.map(mapInput),
  };
}

// ---------------------------------------------------------------- routing

/** Inbox 的缺省策略（routing.Default，Inbox 0.2.0）；读到的策略缺少字段时按它补齐。 */
const DEFAULT_SWITCHES: Record<ANetRoutingClass, ANetInboxRoutingSwitches> = {
  card: { decisions: true, lifecycle: true, progress: false, conversation: true },
  phone: { decisions: true, lifecycle: true, progress: true, conversation: true },
  desktop: { decisions: true, lifecycle: true, progress: true, conversation: true },
};
const DEFAULT_QUIET: Record<ANetRoutingClass, ANetInboxRoutingQuiet> = {
  card: { on: true, from: "22:00", to: "07:30", asks: "hold" },
  phone: { on: false, from: "22:00", to: "07:30", asks: "hold" },
  desktop: { on: false, from: "22:00", to: "07:30", asks: "hold" },
};
const DEFAULT_PROGRESS_EVERY: Record<ANetRoutingClass, number> = {
  card: 600,
  phone: 60,
  desktop: 10,
};
const DEFAULT_RULE: ANetInboxRoutingAgentRule = {
  thread: "*",
  routing: true,
  approvals: "always",
  questions: "away",
  progress: "milestones",
  cardTitles: true,
};

function recordOf(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}
const boolOr = (value: unknown, fallback: boolean): boolean =>
  typeof value === "boolean" ? value : fallback;
const intOr = (value: unknown, fallback: number): number =>
  typeof value === "number" && Number.isFinite(value) ? Math.trunc(value) : fallback;
const textOr = (value: unknown, fallback: string): string =>
  typeof value === "string" && value !== "" ? value : fallback;
function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

function mapRule(raw: unknown): ANetInboxRoutingAgentRule | null {
  const rule = recordOf(raw);
  if (typeof rule.thread !== "string" || rule.thread === "") return null;
  return {
    thread: rule.thread,
    routing: boolOr(rule.routing, true),
    approvals: oneOf(rule.approvals, ["always", "away", "never"], "always"),
    questions: oneOf(rule.questions, ["always", "away", "never"], "away"),
    progress: oneOf(rule.progress, ["milestones", "all", "off"], "milestones"),
    cardTitles: boolOr(rule.card_titles, true),
  };
}

/** GET /v1/routing 的策略到界面使用的结构；缺少的字段取 Inbox 的缺省值。 */
export function mapRouting(raw: WireRouting): ANetInboxRouting {
  const classes = recordOf(raw.classes);
  const quiet = recordOf(raw.quiet);
  const every = recordOf(raw.progress_every_s);
  const budget = recordOf(raw.card_budget);
  const retention = recordOf(raw.retention);
  const apps = recordOf(raw.apps);
  const agents = Array.isArray(raw.agents)
    ? raw.agents.flatMap((rule) => {
        const mapped = mapRule(rule);
        return mapped ? [mapped] : [];
      })
    : [];
  const byClass = <T>(read: (cls: ANetRoutingClass) => T) =>
    Object.fromEntries(ANET_ROUTING_CLASSES.map((cls) => [cls, read(cls)])) as Record<
      ANetRoutingClass,
      T
    >;
  return {
    classes: byClass((cls) => {
      const entry = recordOf(classes[cls]);
      const fallback = DEFAULT_SWITCHES[cls];
      return {
        decisions: boolOr(entry.decisions, fallback.decisions),
        lifecycle: boolOr(entry.lifecycle, fallback.lifecycle),
        progress: boolOr(entry.progress, fallback.progress),
        conversation: boolOr(entry.conversation, fallback.conversation),
      };
    }),
    deviceOverrides: Object.keys(recordOf(raw.devices)).length,
    agents: agents.length > 0 ? agents : [DEFAULT_RULE],
    apps: Object.fromEntries(
      Object.entries(apps).filter(
        (entry): entry is [string, boolean] => typeof entry[1] === "boolean",
      ),
    ),
    quiet: byClass((cls) => {
      const entry = recordOf(quiet[cls]);
      const fallback = DEFAULT_QUIET[cls];
      return {
        on: boolOr(entry.on, fallback.on),
        from: textOr(entry.from, fallback.from),
        to: textOr(entry.to, fallback.to),
        asks: oneOf(entry.asks, ["hold", "quiet", "deliver"], fallback.asks),
      };
    }),
    cardBudget: { alerting: intOr(budget.alerting, 6), silent: intOr(budget.silent, 30) },
    progressEvery: byClass((cls) => intOr(every[cls], DEFAULT_PROGRESS_EVERY[cls])),
    redact: boolOr(raw.redact, true),
    retention: {
      contentDays: intOr(retention.content_days, 30),
      auditDays: intOr(retention.audit_days, 90),
    },
    phoneWake: boolOr(raw.phone_wake, true),
    followups: boolOr(raw.followups, true),
    visibleAfter: intOr(raw.visible_after_s, 120),
    longTask: intOr(raw.long_task_s, 120),
    awayAfter: intOr(raw.away_after_s, 120),
  };
}

function compact(entries: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(entries).filter(([, value]) => value !== undefined));
}

function classPatch<T>(
  value: Partial<Record<ANetRoutingClass, T>> | undefined,
  map: (entry: T) => unknown,
): Record<string, unknown> | undefined {
  if (!value) return undefined;
  const patch: Record<string, unknown> = {};
  for (const cls of ANET_ROUTING_CLASSES) {
    const entry = value[cls];
    if (entry !== undefined) patch[cls] = map(entry);
  }
  return Object.keys(patch).length > 0 ? patch : undefined;
}

/**
 * 对路由策略的修改到 JSON 合并补丁（RFC 7396，POST /v1/routing）：对象逐层合并，agents 整体替换。
 * 只出现本人改变的字段；Inbox 校验整个结果，拒绝时策略不变。
 */
export function routingPatchOf(change: ANetInboxRoutingChange): Record<string, unknown> {
  return compact({
    classes: classPatch(change.classes, (entry) => compact({ ...entry })),
    agents: change.agents?.map((rule) => ({
      thread: rule.thread,
      routing: rule.routing,
      approvals: rule.approvals,
      questions: rule.questions,
      progress: rule.progress,
      card_titles: rule.cardTitles,
    })),
    apps: change.apps && Object.keys(change.apps).length > 0 ? { ...change.apps } : undefined,
    quiet: classPatch(change.quiet, (entry) => compact({ ...entry })),
    card_budget: change.cardBudget ? compact({ ...change.cardBudget }) : undefined,
    progress_every_s: classPatch(change.progressEvery, (entry) => entry),
    redact: change.redact,
    retention: change.retention
      ? compact({
          content_days: change.retention.contentDays,
          audit_days: change.retention.auditDays,
        })
      : undefined,
    phone_wake: change.phoneWake,
    followups: change.followups,
    visible_after_s: change.visibleAfter,
    long_task_s: change.longTask,
    away_after_s: change.awayAfter,
  });
}
