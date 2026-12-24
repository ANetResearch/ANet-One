import {
  AGENT_HOST_NOTICE_EVENTS,
  agentHostSessionKey,
  type AgentHostNoticeEvent,
  type AgentHostSessionRef,
} from "./contract.js";
import {
  OTHER_COMPUTERS_LINK_INACTIVE,
  OTHER_COMPUTERS_NOT_AVAILABLE,
  OTHER_COMPUTERS_NO_DELEGATE,
} from "./computers.js";
import type { AgentHostAdmission, AgentHostMessageInput } from "./coordinatorTypes.js";
import { formatDelegationNotice, type AgentHostDelegationNoticeKind } from "./notices.js";
import {
  isOpenDelegationState,
  type AgentHostStore,
  type DelegationRow,
  type DelegationState,
} from "./store.js";
import { rootOf } from "./tree.js";
import type {
  AgentHostDelegationOutcome,
  AgentHostDelegationRequest,
  AgentHostInboxDelegations,
  AgentHostRemoteDelegation,
} from "./delegationTypes.js";

/*
 * 交给本人另一台电脑的子任务（spec-base 6.6，决定 D4、D5）。CreateSession(computer) 经 Inbox 的
 * delegateTask 发出；子任务是创建者的一个订阅目标（delegationRef，带 computer），所以任务树、工作上限
 * 与恰好一次的通知都沿用协调器的订阅。进展只在创建者工作时并入，空闲时保留到它下次工作，只留最新一条；
 * 结束（完成、失败、取消、未能开始）恰好通知一次。一跳：运行着委托来的工作的会话（或它所在任务的根，
 * 或分叉、创建自这样的会话）不能再委托。子任务在那台电脑的「ANet Tasks」文件夹中运行，不带这台电脑的
 * 项目与文件。
 */

export type {
  AgentHostDelegationOutcome,
  AgentHostDelegationRequest,
  AgentHostInboxDelegations,
  AgentHostRemoteDelegation,
} from "./delegationTypes.js";

/** 协调器提供给委托的内部操作。 */
export interface AgentHostDelegationDeps {
  readonly store: AgentHostStore;
  readonly inbox: AgentHostInboxDelegations | undefined;
  readonly now: () => number;
  readonly setTimer: (run: () => void, ms: number) => unknown;
  readonly clearTimer: (handle: unknown) => void;
  admitCreation(
    creator: AgentHostSessionRef,
  ):
    | { readonly kind: "start"; readonly reservation: string }
    | { readonly kind: "queue" }
    | { readonly kind: "refused"; readonly feedback: string };
  release(reservation: string): void;
  /** 排队（超过任务上限）；dropped 在协调器取消这个排队的创建时调用（创建者被停止或删除）。 */
  queue(
    creator: AgentHostSessionRef,
    notify: boolean,
    start: () => Promise<AgentHostSessionRef | undefined>,
    dropped: () => void,
  ): { readonly feedback: string };
  subscribe(input: {
    readonly subscriber: AgentHostSessionRef;
    readonly target: AgentHostSessionRef;
    readonly boundToParent: true;
    readonly events: readonly AgentHostNoticeEvent[];
  }): unknown;
  /** 信箱的接纳（去重、深度）与投递排程（协调器的 admit 与 schedule）。 */
  admitMessage(input: AgentHostMessageInput, state: "queued" | "held"): Promise<AgentHostAdmission>;
  schedule(recipient: AgentHostSessionRef): void;
  /** 创建者（本机会话）正在工作。 */
  isWorking(session: AgentHostSessionRef): boolean;
  /** 子任务开始或结束：重新计算上限、通知窗口。 */
  changed(creator: AgentHostSessionRef): void;
  warn(message: string): void;
}

/** 轮询仍未结束的子任务的间隔：事件丢失（例如 Host 重启期间结束的）时由它补上。 */
export const DELEGATION_POLL_MS = 60_000;
/** 「最后一次」：结束的通知用它认领订阅，之后的进展不再通知。 */
const FINAL_TURN = Number.MAX_SAFE_INTEGER;
/** Inbox 连续这么多次回答不知道一个未结束的子任务，就把它结束（重装、降级、重置，或从未记下）。 */
export const DELEGATION_UNKNOWN_READS = 3;
/** 这台电脑的 Inbox 连续这么久读不到（停止或卸载），未结束的子任务就结束：结果到不了。 */
export const DELEGATION_UNREADABLE_MS = 24 * 60 * 60_000;
/** 子任务在那台电脑上运行的位置：模型据此写出自足的提示词与交接说明。 */
const RUNS_THERE =
  "it runs there in a session of its own, in that computer's ANet Tasks folder, without this project or any of this computer's files";

/** 子任务在协调器中的引用：computer 为那台电脑的 AID，sessionId 为子任务的 id。 */
export function delegationRef(row: { id: string; computer: string }): AgentHostSessionRef {
  return { workspacePath: "", sessionId: row.id, computer: row.computer };
}

/** 发出与结束时的原因，写给模型的一句话。 */
export function delegationReasonText(reason: string, computer: string): string {
  switch (reason) {
    case "delegation_off":
      return `${computer} does not accept work from agents on this computer. The owner can switch on "Accept subtasks from" this computer in its panel on the ANet page of ${computer}.`;
    case "unreachable":
      return `${computer} could not be reached within 24 hours.`;
    case "one_hop":
      return "This session runs work delegated from another computer; such work cannot be delegated again. Do it here, or create a session on this computer.";
    case "too_many":
      return "This computer already has 8 subtasks open on other computers. Wait for one to end before you delegate another.";
    case "not_supported":
      return `${computer} cannot take subtasks: it needs ANet Inbox 0.4 or later.`;
    case "unknown_computer":
      return `${computer} is not one of the owner's computers known to ANet Inbox. Use ListComputers.`;
    case "unknown_project":
    case "unknown_role":
      return `${computer} does not know the project or role of this subtask.`;
    case "too_large":
    case "bad_brief":
      return "The prompt and brief must be between 1 byte and 12 KiB together.";
    case "not_owner":
      return `${computer} accepts subtasks only from the owner's own computers.`;
    case "link_inactive":
      return OTHER_COMPUTERS_LINK_INACTIVE;
    case "no_delegate":
      return OTHER_COMPUTERS_NO_DELEGATE;
    case "not_recorded":
      return "ANet Inbox on this computer did not record the subtask, so it was not sent. Create it again if it is still needed.";
    case "inbox_gone":
      return `ANet Inbox on this computer has not been reachable for 24 hours, so the result from ${computer} cannot arrive. Create the subtask again if it is still needed.`;
    case "lost":
      return `ANet Inbox on this computer no longer knows this subtask (it was reinstalled, downgraded or reset), so its result from ${computer} cannot arrive.`;
    default:
      return `${computer} did not take the subtask (${reason}).`;
  }
}

const finalKindOf = (
  state: DelegationState,
): Extract<AgentHostDelegationNoticeKind, "finished" | "failed" | "cancelled" | "not_started"> =>
  state === "done"
    ? "finished"
    : state === "failed"
      ? "failed"
      : state === "cancelled"
        ? "cancelled"
        : "not_started";

export interface AgentHostDelegations {
  /** 子任务（带 computer 的引用）是否仍未结束：工作上限把它算作正在工作的子任务。 */
  isOpen(ref: AgentHostSessionRef): boolean;
  /** 信箱行是子任务的进展：它不唤醒空闲的创建者。 */
  isQuiet(messageId: string): boolean;
  /** 这个创建者已知的子任务（同一请求的重试）：那台电脑的 AID 与名字。 */
  known(
    id: string,
    creator: AgentHostSessionRef,
  ): { readonly aid: string; readonly name: string } | undefined;
  /** 会话从 source 分叉或由它创建：source 运行着委托来的工作时，child 也不能再委托（一跳）。 */
  inherit(source: AgentHostSessionRef, child: AgentHostSessionRef): Promise<void>;
  create(request: AgentHostDelegationRequest): Promise<AgentHostDelegationOutcome>;
  /** Inbox 报告的一次变化。 */
  handle(delegation: AgentHostRemoteDelegation): Promise<void>;
  /** 读一遍仍未结束的子任务（启动后与之后每分钟，直到都结束）。 */
  reconcile(): Promise<void>;
  dispose(): void;
}

/** 结果未知时给模型的一句话：不建议在本机重做。 */
const UNCONFIRMED =
  "ANet Inbox did not answer, so it is not known whether the subtask was sent. Do not start this work on this computer. Retry this exact request with retryOf later; it is sent at most once. If ANet Inbox recorded it, its progress and result arrive as notices.";

export function createAgentHostDelegations(deps: AgentHostDelegationDeps): AgentHostDelegations {
  const { store, inbox } = deps;
  /** 写入创建者的信箱，来源是子任务；queued 在合并窗口后投递，held 等它下次工作。 */
  function post(
    recipient: AgentHostSessionRef,
    from: AgentHostSessionRef,
    text: string,
    key: string,
    state: "queued" | "held",
  ): Promise<AgentHostAdmission> {
    const input: AgentHostMessageInput = {
      recipient,
      sender: { kind: "session", session: from },
      text,
      behaviour: "join",
      ceiling: "unknown",
      key,
    };
    return deps.admitMessage(input, state);
  }
  const open = new Map<string, DelegationRow>();
  /** 进展的信箱行（行 id → 子任务 id）：投递时不唤醒空闲的创建者。 */
  const quiet = new Map<string, string>();
  /** Inbox 连续回答不知道的次数，与从何时起读不到（这次运行中）。 */
  const unknownReads = new Map<string, number>();
  const unreadableSince = new Map<string, number>();
  /** 排队等待上限的子任务（按 id）：同一请求的重试不再排一次。协调器取消排队时删除。 */
  const queued = new Map<string, string>();
  let listening: { dispose(): void } | undefined;
  let timer: unknown;
  let disposed = false;
  try {
    for (const row of store.openDelegations()) open.set(row.id, row);
  } catch (error) {
    deps.warn(`reading subtasks failed: ${error instanceof Error ? error.message : String(error)}`);
  }

  function sync(): void {
    if (disposed) return;
    if (open.size > 0 && !listening && inbox)
      listening = inbox.onDidChange((delegation) => void handle(delegation));
    if (open.size === 0) {
      listening?.dispose();
      listening = undefined;
    }
    if (open.size > 0 && timer === undefined && inbox)
      timer = deps.setTimer(() => {
        timer = undefined;
        void reconcile();
      }, DELEGATION_POLL_MS);
  }

  /** 去掉子任务尚未投递的进展；查信箱，不靠内存，所以重启前留下的也去掉。 */
  function dropProgress(row: DelegationRow): void {
    const author = agentHostSessionKey(delegationRef(row));
    const stale = store
      .pendingMessages(row.creator)
      .filter(
        (message) =>
          (message.state === "queued" || message.state === "held") &&
          message.sender.kind === "session" &&
          agentHostSessionKey(message.sender.session) === author,
      );
    store.deleteMessages(stale.map((message) => message.id));
    for (const [messageId, delegationId] of quiet)
      if (delegationId === row.id) quiet.delete(messageId);
  }

  async function postProgress(row: DelegationRow, kind: "sent" | "accepted" | "progress") {
    if (!row.notify) return;
    dropProgress(row);
    const working = deps.isWorking(row.creator);
    const admission = await post(
      row.creator,
      delegationRef(row),
      formatDelegationNotice({
        kind,
        id: row.id,
        computer: row.computerName,
        title: row.title,
        step: kind === "progress" ? row.step : null,
      }),
      `delegation:${row.id}:${kind}:${kind === "progress" ? (row.step ?? "") : ""}`,
      working ? "queued" : "held",
    );
    if (admission.status !== "accepted") return;
    quiet.set(admission.id, row.id);
    if (working) deps.schedule(row.creator);
  }

  /** 同一个子任务的变化依次处理：进展的替换与结束的认领不交错。 */
  const chains = new Map<string, Promise<void>>();
  function handle(delegation: AgentHostRemoteDelegation): Promise<void> {
    const previous = chains.get(delegation.id) ?? Promise.resolve();
    const next = previous
      .then(() => apply(delegation))
      .catch((error: unknown) =>
        deps.warn(
          `subtask change failed: ${error instanceof Error ? error.message : String(error)}`,
        ),
      );
    chains.set(delegation.id, next);
    void next.then(() => {
      if (chains.get(delegation.id) === next) chains.delete(delegation.id);
    });
    return next;
  }

  /**
   * 结束，恰好通知一次：先写入信箱（held），写入成功后才认领订阅，再改为 queued。信箱已满时子任务保持
   * 未结束，下一次读取再试；同一结束的重复写入被去重键挡住。
   */
  async function end(row: DelegationRow, delegation: AgentHostRemoteDelegation): Promise<void> {
    const kind = finalKindOf(delegation.state);
    const event = kind === "finished" ? "finished" : "failed";
    const subscriptions = store
      .subscriptionsOfTarget(delegationRef(row))
      .filter((subscription) => subscription.events.includes(event))
      .filter((subscription) => subscription.lastNotifiedTurn < FINAL_TURN);
    dropProgress(row);
    if (subscriptions.length > 0) {
      const reason = delegation.reason;
      const explained =
        kind === "not_started" ||
        kind === "cancelled" ||
        reason === "lost" ||
        reason === "inbox_gone";
      const admission = await post(
        row.creator,
        delegationRef(row),
        formatDelegationNotice({
          kind,
          id: row.id,
          computer: row.computerName,
          title: delegation.title || row.title,
          result: delegation.result,
          error: reason && explained ? delegationReasonText(reason, row.computerName) : reason,
        }),
        `delegation:${row.id}:end`,
        "held",
      );
      if (admission.status === "full" || admission.status === "retry") {
        deps.warn(`the end of subtask ${row.id} could not be queued; it is tried again later`);
        return;
      }
      const won = subscriptions.filter((subscription) =>
        store.claimTurn(subscription.id, FINAL_TURN, deps.now()),
      );
      if (admission.status === "accepted" && won.length === 0) store.deleteMessages([admission.id]);
      else if (admission.status === "accepted") {
        store.setMessageState([admission.id], "queued");
        deps.schedule(row.creator);
      }
    }
    open.delete(row.id);
    unknownReads.delete(row.id);
    unreadableSince.delete(row.id);
    const change = { state: delegation.state, remoteTask: delegation.remoteTask };
    store.updateDelegation(row.id, change, deps.now());
    deps.changed(row.creator);
    sync();
  }

  async function apply(delegation: AgentHostRemoteDelegation): Promise<void> {
    if (disposed) return;
    const row = open.get(delegation.id);
    if (!row) return;
    unknownReads.delete(row.id);
    unreadableSince.delete(row.id);
    if (!isOpenDelegationState(delegation.state)) return end(row, delegation);
    const at = deps.now();
    // 写在发出之前的行：Inbox 的事件确认它已记下。
    const confirmed = row.state === "pending";
    const accepted = delegation.state === "accepted" && row.state !== "accepted";
    const step = delegation.step?.trim() || null;
    const stepChanged = step !== null && step !== row.step;
    if (!accepted && !stepChanged && !confirmed) return;
    const next: DelegationRow = {
      ...row,
      state: delegation.state,
      step: step ?? row.step,
      remoteTask: delegation.remoteTask ?? row.remoteTask,
      updated: at,
    };
    open.set(row.id, next);
    store.updateDelegation(
      row.id,
      { state: next.state, step: next.step, remoteTask: next.remoteTask },
      at,
    );
    // 进展不唤醒空闲的创建者：保留到它下次工作，只留最新一条。
    if (accepted || stepChanged) await postProgress(next, stepChanged ? "progress" : "accepted");
    if (accepted || confirmed) deps.changed(row.creator);
  }

  /** 发出之前写下子任务与订阅：Inbox 没有回答时它们留下，之后的事件与读取了结它。 */
  function draftOf(request: AgentHostDelegationRequest): DelegationRow {
    const known = store.delegation(request.id);
    if (known) return known;
    const at = deps.now();
    const draft: DelegationRow = {
      id: request.id,
      creator: request.creator,
      computer: request.computer.aid,
      computerName: request.computer.name,
      title: request.title,
      state: "pending",
      step: null,
      remoteTask: null,
      notify: request.notify,
      created: at,
      updated: at,
    };
    store.insertDelegation(draft);
    deps.subscribe({
      subscriber: request.creator,
      target: delegationRef(draft),
      boundToParent: true,
      events: request.notify ? AGENT_HOST_NOTICE_EVENTS : [],
    });
    return draft;
  }

  /** 发出一个子任务（立即、排队之后，或结果未知后的重试）。 */
  async function send(
    request: AgentHostDelegationRequest,
    fromQueue: boolean,
  ): Promise<AgentHostDelegationOutcome> {
    if (!inbox) return { kind: "unavailable", reason: OTHER_COMPUTERS_NOT_AVAILABLE };
    const draft = draftOf(request);
    let answer: Awaited<ReturnType<AgentHostInboxDelegations["delegate"]>>;
    try {
      answer = await inbox.delegate({
        id: request.id,
        computer: request.computer.aid,
        title: request.title,
        brief: request.brief,
        notify: request.notify,
        session: request.creator,
      });
    } catch (error) {
      deps.warn(`delegation failed: ${error instanceof Error ? error.message : String(error)}`);
      if (!open.has(draft.id)) open.set(draft.id, draft);
      sync();
      deps.changed(request.creator);
      return { kind: "unavailable", reason: UNCONFIRMED };
    }
    if (answer.outcome === "refused") {
      // Inbox 没有记下它（记下过的同一个 id 会回答已有的子任务）。
      open.delete(draft.id);
      store.deleteDelegation(draft.id);
      for (const subscription of store.subscriptionsOfTarget(delegationRef(draft)))
        store.removeSubscription(subscription.id);
      deps.changed(request.creator);
      const text = delegationReasonText(answer.reason, request.computer.name);
      return {
        kind: "refused",
        reason: answer.reason,
        feedback: answer.detail ? `${text} (${answer.detail})` : text,
      };
    }
    if (store.delegation(draft.id)?.state === "pending") {
      const change = { state: "sent" as const, remoteTask: answer.delegation.remoteTask };
      store.updateDelegation(draft.id, change, deps.now());
    }
    const stored = store.delegation(draft.id) ?? draft;
    const row: DelegationRow = { ...stored, title: answer.delegation.title || stored.title };
    if (isOpenDelegationState(row.state)) open.set(row.id, row);
    sync();
    if (fromQueue) await postProgress(row, "sent");
    // Inbox 已经给出的后续状态（重复的 id 回答已有的子任务）。
    if (answer.delegation.state !== "sent") await handle(answer.delegation);
    deps.changed(request.creator);
    const follow = request.notify
      ? "You will be notified of its progress and when it ends."
      : "You asked not to be notified.";
    return {
      kind: "delegated",
      id: row.id,
      computer: row.computerName,
      feedback: `Sent to ${row.computerName} as subtask ${row.id}; ${RUNS_THERE}. ${follow} Do not create it again.`,
    };
  }

  async function reconcile(): Promise<void> {
    if (disposed || !inbox) return;
    for (const row of Array.from(open.values())) {
      const current = await inbox.delegation(row.id).catch(() => null);
      if (current !== null) unreadableSince.delete(row.id);
      if (current && current !== "unknown") {
        await handle(current).catch(() => undefined);
        continue;
      }
      const at = deps.now();
      if (current === null && !unreadableSince.has(row.id)) unreadableSince.set(row.id, at);
      const misses = current === "unknown" ? (unknownReads.get(row.id) ?? 0) + 1 : 0;
      unknownReads.set(row.id, misses);
      const gone =
        current === null && at - unreadableSince.get(row.id)! >= DELEGATION_UNREADABLE_MS;
      if (misses < DELEGATION_UNKNOWN_READS && !gone) continue;
      unreadableSince.delete(row.id);
      // 从未确认的「未能开始」，确认过的「失败」（结果到不了），各通知一次。
      const recorded = open.get(row.id)?.state !== "pending";
      await handle({
        id: row.id,
        title: row.title,
        state: recorded ? "failed" : "unstarted",
        reason: gone ? "inbox_gone" : recorded ? "lost" : "not_recorded",
        remoteTask: row.remoteTask,
        step: row.step,
        result: null,
      });
    }
    sync();
  }

  /** 会话运行着另一台电脑委托来的工作：它自己、它所在任务的根，或继承自这样的会话。 */
  async function runsDelegatedWork(session: AgentHostSessionRef): Promise<boolean> {
    const root = rootOf(store, session);
    const same = agentHostSessionKey(root) === agentHostSessionKey(session);
    for (const candidate of same ? [session] : [session, root]) {
      if (store.isDelegatedSession(candidate)) return true;
      if ((await inbox?.originOf(candidate).catch(() => null)) === "computer") return true;
    }
    return false;
  }

  /** 排队的子任务开始：复验创建者，发出；拒绝或不可用时告诉创建者（结果未知的由读取了结）。 */
  async function startQueued(request: AgentHostDelegationRequest) {
    queued.delete(request.id);
    if (request.stillWanted && !(await request.stillWanted().catch(() => false))) return undefined;
    const outcome = await send(request, true);
    if (outcome.kind === "delegated")
      return delegationRef({ id: outcome.id, computer: request.computer.aid });
    if (store.delegation(request.id)) return undefined;
    const admission = await post(
      request.creator,
      delegationRef({ id: request.id, computer: request.computer.aid }),
      formatDelegationNotice({
        kind: "not_started",
        id: request.id,
        computer: request.computer.name,
        title: request.title,
        error: outcome.kind === "unavailable" ? outcome.reason : outcome.feedback,
      }),
      `delegation:${request.id}:not-started`,
      "queued",
    );
    if (admission.status === "accepted") deps.schedule(request.creator);
    return undefined;
  }

  async function create(request: AgentHostDelegationRequest): Promise<AgentHostDelegationOutcome> {
    if (!inbox) return { kind: "unavailable", reason: OTHER_COMPUTERS_NOT_AVAILABLE };
    // 同一请求的重试：已发出的回答同一个子任务；结果未知的再发一次（Inbox 按 id 只记一次）；
    // 已排队的回答同一个位置。
    const existing = store.delegation(request.id);
    if (
      existing &&
      agentHostSessionKey(existing.creator) === agentHostSessionKey(request.creator)
    ) {
      if (existing.state === "pending") return send(request, false);
      return {
        kind: "delegated",
        id: existing.id,
        computer: existing.computerName,
        feedback: `Already sent to ${existing.computerName} as subtask ${existing.id}; ${RUNS_THERE}. Do not create it again.`,
      };
    }
    const waiting = queued.get(request.id);
    if (waiting) return { kind: "queued", feedback: waiting };
    // 一跳：运行着委托来的工作的会话，或它所在任务的根，或分叉、创建自这样的会话，不再委托。
    if (await runsDelegatedWork(request.creator))
      return {
        kind: "refused",
        reason: "one_hop",
        feedback: delegationReasonText("one_hop", request.computer.name),
      };
    // 工作上限（D5）：子任务算在创建者的任务里；不占这台电脑的 Agent 名额。
    const admission = deps.admitCreation(request.creator);
    if (admission.kind === "refused")
      return { kind: "refused", reason: "limit", feedback: admission.feedback };
    if (admission.kind === "queue") {
      const { feedback } = deps.queue(
        request.creator,
        request.notify,
        () => startQueued(request),
        () => queued.delete(request.id),
      );
      const text = `${feedback} When it starts, it is sent to ${request.computer.name}, where ${RUNS_THERE}.`;
      queued.set(request.id, text);
      return { kind: "queued", feedback: text };
    }
    try {
      return await send(request, false);
    } finally {
      deps.release(admission.reservation);
    }
  }

  sync();
  return {
    isOpen: (ref) => ref.computer !== undefined && open.has(ref.sessionId),
    isQuiet: (messageId) => quiet.has(messageId),
    known(id, creator) {
      const row = store.delegation(id);
      return row && agentHostSessionKey(row.creator) === agentHostSessionKey(creator)
        ? { aid: row.computer, name: row.computerName }
        : undefined;
    },
    async inherit(source, child) {
      if (await runsDelegatedWork(source)) store.markDelegatedSession(child, deps.now());
    },
    create,
    handle,
    reconcile,
    dispose() {
      disposed = true;
      listening?.dispose();
      listening = undefined;
      if (timer !== undefined) deps.clearTimer(timer);
      timer = undefined;
    },
  };
}
