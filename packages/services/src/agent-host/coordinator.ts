import { createHash, randomUUID } from "node:crypto";
import { Emitter } from "@anet-one/rpc";
import type { SessionSummary } from "@anet-one/shared/anet-one-protocol-v4";
import {
  AGENT_HOST_COALESCE_MAX_MS,
  AGENT_HOST_COALESCE_QUIET_MS,
  AGENT_HOST_DEDUP_WINDOW_MS,
  AGENT_HOST_FEEDBACK,
  AGENT_HOST_LOOP_MAX_AGENTS,
  AGENT_HOST_LOOP_REMEMBERED_TURNS,
  AGENT_HOST_NOTICE_EVENTS,
  AGENT_HOST_TEXT_DEDUP_WINDOW_MS,
  MAX_AGENT_QUEUE_DEPTH,
  MAX_QUEUED_CREATIONS,
  MAX_WORKING_AGENTS_PER_COMPUTER,
  MAX_WORKING_SUBTASKS_PER_TASK,
  agentHostSessionKey,
  type AgentHostChange,
  type AgentHostNoticeEvent,
  type AgentHostSessionRef,
} from "./contract.js";
import { createAgentHostDelegations } from "./delegations.js";
import { createAgentHostReadService } from "./service.js";
import { listOwnerComputers, resolveTargetComputer } from "./computers.js";
import {
  describeSender,
  formatCoalesced,
  formatCreationNotice,
  formatSessionNotice,
  type AgentHostNoticeKind,
} from "./notices.js";
import type { MailboxRow } from "./store.js";
import { descendants, isAncestor, rootOf } from "./tree.js";
import type {
  AgentHostAdmission,
  AgentHostCoordinator,
  AgentHostCoordinatorOptions,
  AgentHostCreationAdmission,
  AgentHostDelivery,
  AgentHostDeliveryOutcome,
  AgentHostMessageInput,
  QueuedCreation,
} from "./coordinatorTypes.js";

export type {
  AgentHostAdmission,
  AgentHostCoordinator,
  AgentHostCoordinatorOptions,
  AgentHostCreationAdmission,
  AgentHostDelivery,
  AgentHostDeliveryOutcome,
  AgentHostMessageInput,
} from "./coordinatorTypes.js";

/*
 * 协调器（spec-base 5.3）：订阅与通知恰好一次、信箱（合并、去重、深度、重启后 held）、创建排队与
 * 工作上限（D5）、Inbox 任务映射的持久化。会话状态只读 sessions-index；投递经 deliver 端口
 * （Host 的 v4 sendText），协调器自己不运行 Agent，也不回答任何请求。
 */

interface CachedSession {
  readonly ref: AgentHostSessionRef;
  readonly phase: SessionSummary["phase"];
  readonly lastActivityAt: number;
  readonly title: string;
}

const RESERVATION_TTL_MS = 120_000;
const isWorkingPhase = (phase: SessionSummary["phase"] | undefined) =>
  phase === "running" || phase === "prewarming";

function noticeKindOf(phase: SessionSummary["phase"]): AgentHostNoticeKind | undefined {
  if (phase === "completedSuccess") return "finished";
  if (phase === "error") return "failed";
  if (phase === "completedInterrupted") return "stopped";
  return undefined;
}
const noticeEventOf = (kind: AgentHostNoticeKind): AgentHostNoticeEvent =>
  kind === "finished" ? "finished" : kind === "needs_you" ? "needs_you" : "failed";

export function createAgentHostCoordinator(
  options: AgentHostCoordinatorOptions,
): AgentHostCoordinator {
  const { store } = options;
  const now = options.now ?? Date.now;
  const setTimer = options.setTimer ?? ((run, ms) => setTimeout(run, ms));
  const clearTimer =
    options.clearTimer ?? ((handle) => clearTimeout(handle as ReturnType<typeof setTimeout>));
  const changed = new Emitter<AgentHostChange>();
  const sessions = new Map<string, CachedSession>();
  const reservations = new Map<
    string,
    { rootKey: string | undefined; at: number; sessionKey?: string; remote?: boolean }
  >();
  const creations: QueuedCreation[] = [];
  /** 回环保护：被某个作者的通知启动的回合（收件人 → 作者），至多记住 50 个。 */
  const startedByNotice = new Map<string, string>();
  const pumps = new Map<string, { first: number; timer: unknown }>();
  const delivering = new Set<string>();
  /** 已收到第一份 sessions-index 的工作区：第一份只建立基线，不推断任何回合刚结束。 */
  const primed = new Set<string>();
  /**
   * 被停止的会话（本人 Stop、Stop and send 或其他会话 InterruptSession 后，进入 completedInterrupted）：
   * 会话写给它的通知保留（held），直到它再次工作（本人发了消息或继续）。本人的消息照常投递。
   */
  const paused = new Set<string>();
  let lastPrune = 0;
  let disposed = false;

  const warn = (message: string) => options.logger?.warn(`Agent host: ${message}`);
  const fire = (session?: AgentHostSessionRef) => {
    if (!disposed) changed.fire(session ? { session } : {});
  };

  // 交给另一台电脑的子任务（引用带 computer）在结束前算作工作中。
  const working = (ref: AgentHostSessionRef): boolean =>
    ref.computer !== undefined
      ? delegations.isOpen(ref)
      : isWorkingPhase(sessions.get(agentHostSessionKey(ref))?.phase);

  function expireReservations(): void {
    const cutoff = now() - RESERVATION_TTL_MS;
    for (const [id, reservation] of reservations) {
      const observed = reservation.sessionKey !== undefined && sessions.has(reservation.sessionKey);
      if (observed || reservation.at < cutoff) reservations.delete(id);
    }
  }
  function workingAgents(): number {
    expireReservations();
    let count = [...reservations.values()].filter((entry) => !entry.remote).length;
    for (const session of sessions.values()) if (isWorkingPhase(session.phase)) count += 1;
    return count;
  }
  function workingSubtasks(root: AgentHostSessionRef): number {
    expireReservations();
    const rootKey = agentHostSessionKey(root);
    let count = 0;
    for (const reservation of reservations.values())
      if (reservation.rootKey === rootKey) count += 1;
    for (const child of descendants(store, root)) if (working(child)) count += 1;
    return count;
  }

  /* ── 信箱 ── */

  const fingerprintOf = (input: AgentHostMessageInput) =>
    createHash("sha256")
      .update(
        JSON.stringify([
          input.sender.kind === "session"
            ? agentHostSessionKey(input.sender.session)
            : input.sender,
          agentHostSessionKey(input.recipient),
          input.key !== undefined ? { key: input.key } : input.text,
        ]),
      )
      .digest("hex");

  async function depthOf(recipient: AgentHostSessionRef): Promise<number> {
    const pending = store.pendingMessages(recipient).length;
    const queued = (await options.readQueueLength?.(recipient).catch(() => null)) ?? 0;
    return pending + queued;
  }

  function pruneOccasionally(at: number): void {
    store.pruneDelivered(at - AGENT_HOST_DEDUP_WINDOW_MS);
    if (at - lastPrune < 60 * 60_000) return;
    lastPrune = at;
    store.prune(at);
  }

  async function admit(
    input: AgentHostMessageInput & { readonly id?: string },
    state: "delivering" | "queued" | "held",
  ): Promise<AgentHostAdmission> {
    const at = now();
    pruneOccasionally(at);
    // 同一个请求的重试按自己的 id 识别（spec-base 4.2 第 3 条），不靠正文。
    if (input.id) {
      const same = store.findMessage(input.id);
      if (same) return { status: "retry", id: same.id, feedback: feedbackFor(input) };
    }
    const fingerprint = fingerprintOf(input);
    // 带键的消息（Inbox 消息 id、通知的回合）10 分钟内只接收一次；不带键的只挡住几秒内的连发，
    // 以及仍在等待投递的同一句话。隔一会儿再说一次「继续」是新的指示，照常接收。
    const keyed = input.key !== undefined;
    const earlier =
      store.findFingerprint(
        fingerprint,
        at - (keyed ? AGENT_HOST_DEDUP_WINDOW_MS : AGENT_HOST_TEXT_DEDUP_WINDOW_MS),
      ) ??
      (keyed
        ? undefined
        : store.pendingMessages(input.recipient).find((row) => row.fingerprint === fingerprint));
    if (earlier) return { status: "duplicate", feedback: AGENT_HOST_FEEDBACK.duplicate };
    if ((await depthOf(input.recipient)) >= MAX_AGENT_QUEUE_DEPTH)
      return { status: "full", feedback: AGENT_HOST_FEEDBACK.full };
    const row = store.insertMessage({
      id: input.id ?? `mbx_${randomUUID()}`,
      recipient: input.recipient,
      sender: input.sender,
      text: input.text,
      attachments: input.attachments ?? [],
      // interrupt 只属于本人的「停止并发送」，不经信箱。
      behaviour: input.behaviour === "interrupt" ? "join" : input.behaviour,
      ceiling: input.ceiling,
      fingerprint,
      state,
      at,
    });
    fire(input.recipient);
    return {
      status: "accepted",
      id: row.id,
      recipientWorking: working(input.recipient),
      feedback: feedbackFor(input),
    };
  }
  function feedbackFor(input: AgentHostMessageInput): string {
    if (!working(input.recipient)) return AGENT_HOST_FEEDBACK.started;
    return input.behaviour === "after" ? AGENT_HOST_FEEDBACK.after : AGENT_HOST_FEEDBACK.joined;
  }

  function schedule(recipient: AgentHostSessionRef, immediate = false): void {
    if (disposed) return;
    const key = agentHostSessionKey(recipient);
    const current = pumps.get(key);
    const first = current?.first ?? now();
    if (current) clearTimer(current.timer);
    // 安静 2 秒后投递；从第一条起最多 10 秒。
    const wait = immediate
      ? 0
      : Math.max(
          0,
          Math.min(AGENT_HOST_COALESCE_QUIET_MS, first + AGENT_HOST_COALESCE_MAX_MS - now()),
        );
    pumps.set(key, { first, timer: setTimer(() => void flush(recipient), wait) });
  }

  type MailboxGroup = {
    readonly kind: "owner" | "session" | "host";
    readonly rows: MailboxRow[];
  };
  /**
   * 按来源分组：本人与设备的行一组（最先投递，带 keepQueueAndSend），每个会话作者各一组，协调器自己的
   * 说明一组。不同来源绝不合并为一次输入。
   */
  function groupsOf(rows: readonly MailboxRow[]): MailboxGroup[] {
    const groups = new Map<string, MailboxGroup>();
    for (const row of rows) {
      const kind =
        row.sender.kind === "session" ? "session" : row.sender.kind === "host" ? "host" : "owner";
      const key =
        row.sender.kind === "session" ? `session:${agentHostSessionKey(row.sender.session)}` : kind;
      const group = groups.get(key) ?? { kind, rows: [] };
      group.rows.push(row);
      groups.set(key, group);
    }
    return [...groups.values()].sort(
      (left, right) =>
        Number(right.kind === "owner") - Number(left.kind === "owner") ||
        left.rows[0]!.seq - right.rows[0]!.seq,
    );
  }

  async function flush(recipient: AgentHostSessionRef): Promise<void> {
    const key = agentHostSessionKey(recipient);
    pumps.delete(key);
    if (disposed || delivering.has(key)) return;
    const rows = store.pendingMessages(recipient).filter((row) => row.state !== "delivering");
    if (rows.length === 0) return;
    delivering.add(key);
    try {
      let taskState: "active" | "archived" | "deleted" | "unknown" | undefined;
      for (const group of groupsOf(rows)) {
        if (disposed) return;
        const recipientWorking = working(recipient);
        // held 行（重启前留下或投递未成）只在收件人运行时投递；新的行（queued）主动投递，子任务的进展
        // 除外：收件人在合并窗口里停下时，进展保留到它下次工作，不唤醒它。
        const queued = group.rows.filter((row) => row.state === "queued");
        if (!recipientWorking && !queued.some((row) => !delegations.isQuiet(row.id))) {
          store.setMessageState(
            queued.map((row) => row.id),
            "held",
          );
          continue;
        }
        const ids = group.rows.map((row) => row.id);
        if (group.kind !== "owner") {
          // 被停止的收件人：会话与协调器的说明等它再次工作；不替本人重新开始它。
          if (paused.has(key) && !recipientWorking) {
            store.setMessageState(ids, "held");
            continue;
          }
          taskState ??= options.readTaskState
            ? await options.readTaskState(recipient).catch(() => "unknown" as const)
            : "unknown";
          if (taskState === "deleted") {
            store.deleteMessages(ids);
            continue;
          }
          if (taskState === "archived") {
            store.setMessageState(ids, "held");
            continue;
          }
        }
        await deliverGroup(recipient, group);
      }
    } finally {
      delivering.delete(key);
      fire(recipient);
    }
    // 投递期间又到的消息。
    if (store.pendingMessages(recipient).some((row) => row.state === "queued")) schedule(recipient);
  }

  async function deliverGroup(recipient: AgentHostSessionRef, group: MailboxGroup): Promise<void> {
    const ids = group.rows.map((row) => row.id);
    store.setMessageState(ids, "delivering");
    try {
      const outcome = await options
        .deliver(recipient, compose(group))
        .catch((): AgentHostDeliveryOutcome => "unavailable");
      if (outcome === "accepted") {
        store.setMessageState(ids, "delivered", now());
        rememberNoticeStart(recipient, group.rows);
        return;
      }
      // 收件人拒绝或不可用：保留到它下次运行。
      store.setMessageState(ids, "held");
      if (group.kind === "owner")
        warn(
          `a message from the owner's device was not accepted by session ${recipient.sessionId} (${outcome}); it is kept and delivered when the session next works`,
        );
    } catch (error) {
      warn(`delivery failed: ${error instanceof Error ? error.message : String(error)}`);
      store.setMessageState(ids, "held");
    }
  }

  function compose(group: MailboxGroup): AgentHostDelivery {
    const { rows } = group;
    const authors = rows.map((row) => {
      if (row.sender.kind !== "session") return describeSender(row.sender);
      const cached = sessions.get(agentHostSessionKey(row.sender.session));
      return describeSender(row.sender, cached?.title);
    });
    const author = rows[0]!.sender;
    const id =
      rows.length === 1
        ? rows[0]!.id
        : `mbx_${createHash("sha256")
            .update(rows.map((row) => row.id).join("\n"))
            .digest("hex")
            .slice(0, 32)}`;
    return {
      id,
      text: formatCoalesced(
        rows.map((row, index) => ({ author: authors[index]!, text: row.text })),
      ),
      behaviour: rows.some((row) => row.behaviour === "join") ? "join" : "after",
      ...(group.kind === "session" && author.kind === "session"
        ? { source: { kind: "session" as const, sessionId: author.session.sessionId } }
        : {}),
      ownerInput: group.kind === "owner",
    };
  }

  function rememberNoticeStart(recipient: AgentHostSessionRef, rows: readonly MailboxRow[]): void {
    if (working(recipient)) return;
    const author = rows.find((row) => row.sender.kind === "session")?.sender;
    if (author?.kind !== "session") return;
    const key = agentHostSessionKey(recipient);
    startedByNotice.delete(key);
    startedByNotice.set(key, agentHostSessionKey(author.session));
    while (startedByNotice.size > AGENT_HOST_LOOP_REMEMBERED_TURNS)
      startedByNotice.delete(startedByNotice.keys().next().value!);
  }

  /* ── 通知 ── */

  async function notify(
    target: AgentHostSessionRef,
    kind: AgentHostNoticeKind,
    claim: (subscriptionId: string) => boolean,
    extra: { readonly request?: string; readonly key: string },
  ): Promise<void> {
    const subscriptions = store
      .subscriptionsOfTarget(target)
      .filter((row) => row.events.includes(noticeEventOf(kind)));
    if (subscriptions.length === 0) return;
    const targetKey = agentHostSessionKey(target);
    const starter = startedByNotice.get(targetKey);
    const claimed = subscriptions.filter((row) => {
      // 回环保护：这个回合由订阅者自己的通知启动，结束时不再通知它。
      if (kind !== "needs_you" && starter === agentHostSessionKey(row.subscriber)) {
        options.logger?.debug?.(`Agent host: suppressed a notice loop for ${target.sessionId}`);
        claim(row.id);
        return false;
      }
      return claim(row.id);
    });
    if (kind !== "needs_you") startedByNotice.delete(targetKey);
    if (claimed.length === 0) return;
    const detail =
      kind === "needs_you" ? null : await options.readSessionDetail?.(target).catch(() => null);
    const cached = sessions.get(targetKey);
    const text = formatSessionNotice({
      kind,
      sessionId: target.sessionId,
      title: detail?.title ?? cached?.title,
      ...(detail?.lastReply ? { lastReply: detail.lastReply } : {}),
      ...(detail?.error && kind !== "finished" ? { error: detail.error } : {}),
      ...(extra.request ? { request: extra.request } : {}),
    });
    for (const row of claimed) {
      const admission = await admit(
        {
          recipient: row.subscriber,
          sender: { kind: "session", session: target },
          text,
          behaviour: "join",
          ceiling: "unknown",
          // 恰好一次由 claim 保证；同一正文的不同回合不能被当作重复。
          key: `notice:${kind}:${extra.key}`,
        },
        "queued",
      );
      if (admission.status === "accepted") schedule(row.subscriber);
    }
  }

  /* ── 创建排队 ── */

  function admitCreation(
    creator: AgentHostSessionRef | undefined,
    remote = false,
  ): AgentHostCreationAdmission {
    const root = creator ? rootOf(store, creator) : undefined;
    const rootKey = root ? agentHostSessionKey(root) : undefined;
    // 先到先得：已有排队的创建时新的也排在后面。交给另一台电脑的只受任务上限。
    if (!remote && creations.some((entry) => entry.reason === "computer"))
      return creations.length >= MAX_QUEUED_CREATIONS
        ? { kind: "refused", feedback: AGENT_HOST_FEEDBACK.creationRefused }
        : { kind: "queue", reason: "computer" };
    // 交给另一台电脑的不排在只因电脑上限而排队的创建之后。
    const ahead = (entry: QueuedCreation) => !(remote && entry.reason === "computer");
    if (rootKey && creations.some((entry) => entry.rootKey === rootKey && ahead(entry)))
      return creations.length >= MAX_QUEUED_CREATIONS
        ? { kind: "refused", feedback: AGENT_HOST_FEEDBACK.creationRefused }
        : { kind: "queue", reason: "task" };
    const overComputer = !remote && workingAgents() >= MAX_WORKING_AGENTS_PER_COMPUTER;
    const overTask = root ? workingSubtasks(root) >= MAX_WORKING_SUBTASKS_PER_TASK : false;
    if (overComputer || overTask) {
      if (creations.length >= MAX_QUEUED_CREATIONS)
        return { kind: "refused", feedback: AGENT_HOST_FEEDBACK.creationRefused };
      return { kind: "queue", reason: overTask ? "task" : "computer" };
    }
    const reservation = `rsv_${randomUUID()}`;
    reservations.set(reservation, { rootKey, at: now(), remote });
    return { kind: "start", reservation };
  }

  function pumpCreations(): void {
    if (disposed) return;
    for (let index = 0; index < creations.length; ) {
      const entry = creations[index]!;
      if (!entry.remote && workingAgents() >= MAX_WORKING_AGENTS_PER_COMPUTER) {
        index += 1;
        continue;
      }
      const root = entry.creator ? rootOf(store, entry.creator) : undefined;
      if (root && workingSubtasks(root) >= MAX_WORKING_SUBTASKS_PER_TASK) {
        index += 1;
        continue;
      }
      creations.splice(index, 1);
      store.deleteCreations([entry.id]);
      const reservation = `rsv_${randomUUID()}`;
      reservations.set(reservation, { rootKey: entry.rootKey, at: now(), remote: entry.remote });
      void entry
        .start()
        .then((session) => {
          coordinator.bindReservation(reservation, session);
          if (session && entry.creator && entry.notify && !entry.remote)
            void enqueueNotice(entry.creator, session, "started");
          if (!session && entry.creator && !entry.remote)
            void enqueueNotice(entry.creator, undefined, "not_started");
        })
        .catch((error) => {
          coordinator.bindReservation(reservation, undefined);
          warn(`queued creation failed: ${error instanceof Error ? error.message : String(error)}`);
          if (entry.creator) void enqueueNotice(entry.creator, undefined, "not_started");
        })
        .finally(() => fire(entry.creator));
    }
  }

  async function enqueueNotice(
    recipient: AgentHostSessionRef,
    session: AgentHostSessionRef | undefined,
    kind: "started" | "not_started",
  ): Promise<void> {
    const text = formatSessionNotice({
      kind,
      sessionId: session?.sessionId ?? "not assigned",
      ...(kind === "not_started"
        ? {
            error:
              "The queued CreateSession request could not be started. Create it again if it is still needed.",
          }
        : {}),
    });
    const admission = await admit(
      {
        recipient,
        sender: session ? { kind: "session", session } : { kind: "host" },
        text,
        behaviour: "join",
        ceiling: "unknown",
        key: `creation:${kind}:${session?.sessionId ?? randomUUID()}`,
      },
      "queued",
    );
    if (admission.status === "accepted") schedule(recipient);
  }

  /** 协调器关于排队创建的说明（取消或因重启丢失）。 */
  async function enqueueCreationNotice(
    recipient: AgentHostSessionRef,
    kind: "cancelled" | "lost",
    count: number,
    state: "queued" | "held",
  ): Promise<void> {
    const admission = await admit(
      {
        recipient,
        sender: { kind: "host" },
        text: formatCreationNotice(kind, count),
        behaviour: "join",
        ceiling: "unknown",
        key: `creation:${kind}:${randomUUID()}`,
      },
      state,
    );
    if (admission.status === "accepted" && state === "queued") schedule(recipient);
  }

  /** 去掉某个创建者排队的创建；返回去掉的条数。 */
  function dropCreationsOf(creator: AgentHostSessionRef): number {
    const creatorKey = agentHostSessionKey(creator);
    const dropped = creations.filter(
      (entry) => entry.creator && agentHostSessionKey(entry.creator) === creatorKey,
    );
    if (dropped.length === 0) return 0;
    for (const entry of dropped) creations.splice(creations.indexOf(entry), 1);
    store.deleteCreations(dropped.map((entry) => entry.id));
    for (const entry of dropped) entry.dropped?.();
    return dropped.length;
  }

  /** 会话被停止：它排队的创建作废，它收到的通知保留到它再次工作。 */
  function sessionStopped(ref: AgentHostSessionRef): void {
    paused.add(agentHostSessionKey(ref));
    const count = dropCreationsOf(ref);
    if (count > 0) void enqueueCreationNotice(ref, "cancelled", count, "held");
  }

  const service = createAgentHostReadService({
    store,
    changed,
    working,
    workingAgents,
    queuedCreations: () => creations,
    listComputers: () => listOwnerComputers(options.inbox),
  });

  const coordinator: AgentHostCoordinator = {
    service,
    sessionsChanged(workspace, summaries) {
      if (disposed) return;
      const workspaceKey = workspace.workspaceIdentity?.trim() || workspace.workspacePath;
      // 第一份快照（Host 启动或运行时重新可用）只建立基线：存储的摘要可能是崩溃前的旧结果，
      // 不能当作回合刚结束（重启规则：启动时不重放任何东西）。
      const priming = !primed.has(workspaceKey);
      primed.add(workspaceKey);
      const seen = new Set<string>();
      let anyChange = false;
      for (const summary of summaries) {
        const ref: AgentHostSessionRef = {
          workspacePath: workspace.workspacePath,
          ...(workspace.workspaceIdentity
            ? { workspaceIdentity: workspace.workspaceIdentity }
            : {}),
          sessionId: summary.sessionId,
        };
        const key = agentHostSessionKey(ref);
        seen.add(key);
        const previous = sessions.get(key);
        const lastActivityAt = Number(summary.lastActivityAt) || 0;
        sessions.set(key, { ref, phase: summary.phase, lastActivityAt, title: summary.title });
        if (previous?.phase !== summary.phase) anyChange = true;
        if (isWorkingPhase(summary.phase)) paused.delete(key);
        else if (summary.phase === "completedInterrupted") {
          if (priming) paused.add(key);
          else if (isWorkingPhase(previous?.phase)) sessionStopped(ref);
        }
        const kind = noticeKindOf(summary.phase);
        const ended =
          !priming && kind && (previous === undefined || previous.phase !== summary.phase);
        if (ended && kind) {
          void notify(
            ref,
            kind,
            (id) => {
              const row = store.subscriptionsOfTarget(ref).find((candidate) => candidate.id === id);
              // 订阅之前已经结束的回合不通知；同一回合只通知一次。
              if (!row || lastActivityAt <= row.created) return false;
              return store.claimTurn(id, lastActivityAt, now());
            },
            { key: String(lastActivityAt) },
          );
        }
        // 收件人开始运行：held 的消息并入它的工作。
        if (isWorkingPhase(summary.phase) && !isWorkingPhase(previous?.phase)) {
          if (store.pendingMessages(ref).length > 0) schedule(ref, true);
        }
      }
      for (const [key, cached] of sessions) {
        const cachedWorkspace = cached.ref.workspaceIdentity?.trim() || cached.ref.workspacePath;
        if (cachedWorkspace === workspaceKey && !seen.has(key)) {
          sessions.delete(key);
          paused.delete(key);
          // 会话已删除：它排队的创建不再开始。
          dropCreationsOf(cached.ref);
          anyChange = true;
        }
      }
      if (anyChange) {
        pumpCreations();
        fire();
      }
    },
    needsYou(session, request) {
      void notify(session, "needs_you", (id) => store.claimRequest(id, request.requestId, now()), {
        request: request.kind,
        key: request.requestId,
      });
    },
    subscribe(input) {
      const subscriberKey = agentHostSessionKey(input.subscriber);
      if (
        subscriberKey === agentHostSessionKey(input.target) ||
        isAncestor(store, input.target, input.subscriber)
      )
        return { status: "refused", feedback: AGENT_HOST_FEEDBACK.subscriptionRefused };
      const existing = store.subscriptionsOfSubscriber(input.subscriber);
      const already = existing.some(
        (row) => agentHostSessionKey(row.target) === agentHostSessionKey(input.target),
      );
      if (!already && existing.length >= AGENT_HOST_LOOP_MAX_AGENTS)
        return { status: "refused", feedback: AGENT_HOST_FEEDBACK.subscriptionLimit };
      store.upsertSubscription(
        {
          id: `sub_${randomUUID()}`,
          subscriber: input.subscriber,
          target: input.target,
          events: input.events ?? AGENT_HOST_NOTICE_EVENTS,
          boundToParent: input.boundToParent,
        },
        now(),
      );
      fire(input.subscriber);
      return { status: "subscribed", feedback: AGENT_HOST_FEEDBACK.subscribed };
    },
    admitMessage: (input) => admit(input, "delivering"),
    settleMessage(id, delivered) {
      if (delivered) store.setMessageState([id], "delivered", now());
      else store.deleteMessages([id]);
    },
    async enqueueMessage(input) {
      const admission = await admit(input, "queued");
      if (admission.status === "accepted") schedule(input.recipient);
      return admission;
    },
    discardOwnerMessages(recipient) {
      const rows = store
        .pendingMessages(recipient)
        .filter(
          (row) =>
            row.state !== "delivering" &&
            (row.sender.kind === "device" || row.sender.kind === "owner"),
        );
      store.deleteMessages(rows.map((row) => row.id));
      if (rows.length > 0) fire(recipient);
      return rows.length;
    },
    admitCreation,
    bindReservation(reservation, session) {
      const current = reservations.get(reservation);
      if (!current) return;
      // 交给另一台电脑的子任务由它自己计数（结束前算作工作中）。
      if (!session || session.computer) reservations.delete(reservation);
      else reservations.set(reservation, { ...current, sessionKey: agentHostSessionKey(session) });
      pumpCreations();
    },
    queueCreation(input) {
      const root = input.creator ? rootOf(store, input.creator) : undefined;
      const id = `crq_${randomUUID()}`;
      creations.push({
        id,
        creator: input.creator,
        rootKey: root ? agentHostSessionKey(root) : undefined,
        reason: input.reason,
        notify: input.notify,
        ...(input.remote ? { remote: true } : {}),
        start: input.start,
        ...(input.dropped ? { dropped: input.dropped } : {}),
      });
      // 条件可能已变（交给另一台电脑的不等无关的变化）；在调用方记下排队之后再试。
      void Promise.resolve().then(pumpCreations);
      // 只为重启后告诉创建者：创建本身不重放（重启规则）。
      store.insertCreation({ id, creator: input.creator, reason: input.reason, at: now() });
      fire(input.creator);
      const position = creations.length;
      return { position, feedback: AGENT_HOST_FEEDBACK.creationQueued(position, input.reason) };
    },
    isWorking: working,
    parentOf: (session) => store.parentOf(session),
    resolveComputer: (computer) => resolveTargetComputer(computer, options.inbox),
    delegateCreation: (request) => delegations.create(request),
    knownDelegation: (id, creator) => delegations.known(id, creator),
    inheritOrigin: (source, child) => delegations.inherit(source, child),
    listComputers: () => listOwnerComputers(options.inbox),
    taskLinks: {
      load: () =>
        store.listTaskLinks().map((link) => ({ taskId: link.inboxTask, session: link.session })),
      save: (taskId, session) => store.setTaskLink(taskId, session, now()),
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      delegations.dispose();
      for (const pump of pumps.values()) clearTimer(pump.timer);
      pumps.clear();
      creations.length = 0;
      changed.dispose();
      store.close();
    },
  };
  const delegations = createAgentHostDelegations({
    store,
    inbox: options.delegations,
    now,
    setTimer,
    clearTimer,
    warn,
    admitCreation: (creator) => admitCreation(creator, true),
    release: (reservation) => coordinator.bindReservation(reservation, undefined),
    queue: (creator, notify, start, dropped) =>
      coordinator.queueCreation({ creator, reason: "task", notify, remote: true, start, dropped }),
    subscribe: (input) => coordinator.subscribe(input),
    admitMessage: admit,
    schedule,
    isWorking: working,
    changed: (creator) => {
      pumpCreations();
      fire(creator);
    },
  });
  // 上一次运行排队、尚未开始的创建：不重放，告诉创建者它们丢失了（它被告知过不要重复创建）。
  const lost = new Map<string, { ref: AgentHostSessionRef; count: number }>();
  try {
    store.prune(now());
    lastPrune = now();
    for (const row of store.takeCreations()) {
      if (!row.creator) continue;
      const key = agentHostSessionKey(row.creator);
      const entry = lost.get(key) ?? { ref: row.creator, count: 0 };
      entry.count += 1;
      lost.set(key, entry);
    }
  } catch (error) {
    warn(
      `reading queued creations failed: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  for (const { ref, count } of lost.values())
    void enqueueCreationNotice(ref, "lost", count, "held");
  return coordinator;
}
