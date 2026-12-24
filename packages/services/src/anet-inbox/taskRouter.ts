import { Emitter, type Event } from "@anet-one/rpc";
import type { ANetOneUserInputRequestParams } from "@anet-one/shared";
import type { PlanItem, SessionSummary } from "@anet-one/shared/anet-one-protocol-v4";
import { createServiceLogger, type ServiceLogger } from "../logger/serviceLogger.js";
import {
  inboxSupportsTasks,
  type ANetInboxInteractionAnswer,
  type ANetInboxSessionRef,
} from "./contract.js";
import { ANetInboxApiError, createANetInboxClient, type ANetInboxClient } from "./inboxClient.js";
import { resolveANetInboxSocket, type ANetInboxSocketLocation } from "./inboxPaths.js";
import {
  defaultSocketExists,
  delayUnlessAborted,
  failureOf,
  sessionKeyOf,
  workspaceKeyOf,
  type AskEntry,
  type ANetInboxSessionTarget,
  type SessionEntry,
  type TaskEntry,
} from "./routerSupport.js";
import {
  agentTaskOf,
  ANET_ONE_VISIBLE_AFTER_S,
  interactionAnswerOf,
  isTerminal,
  lifecycleOf,
  planItemsOf,
  planSignatureOf,
  taskResultOf,
  textLocaleOf,
  userInputRouteOf,
  type ANetInboxTextLocale,
  type InteractionAnswer,
  type SessionLifecycle,
  type UserInputRoute,
} from "./taskMapping.js";

/**
 * Task routing for ANet One's own sessions (specs/anet-inbox-link.md, "Task routing").
 *
 * - Lifecycle: a session that starts to run becomes a provisional agent task of the local Inbox;
 *   the Inbox shows it on the owner's devices once it has run 60 seconds or asks a decision, and
 *   ends it with the result (done with the preview of the last answer, failed, cancelled). A
 *   shorter run leaves no trace on the devices.
 * - Decisions: questions (AskUserQuestion) and plan approvals are offered as Inbox requests of the
 *   task; the first answer applies through resolveInteraction, as the conversation view's own
 *   answer would. Permission requests stay with the permission bridge, which names the task.
 * - Milestones: while a visible task runs, the session's plan is read every 30 seconds and its item
 *   in progress becomes a milestone (the Inbox routes progress to phones and computers only by
 *   default).
 * - Owner messages and cancellation: a visible task long-polls its inbound messages; a message
 *   enters the session as the owner's input (queued while it runs), a cancellation stops it.
 *
 * The local interface is never delayed: every call runs beside the session, a missing Inbox causes
 * no connection and no log, other failures are logged once per change of reason. An Inbox that
 * does not offer contract 1.1 (0.1.0) receives nothing from the router. Nothing is stored: the
 * state lives in Host memory, and the Inbox keeps only a hash of the session reference.
 */

export type { ANetInboxSessionTarget } from "./routerSupport.js";

export interface ANetInboxTaskRouterOptions {
  /** Settings: "Route this computer's sessions through ANet Inbox" and the interface language. */
  readSettings(): Promise<{ readonly enabled: boolean; readonly locale: string | null }>;
  /** Answers a pending request of the session (v4 resolveInteraction); true when accepted. */
  answerInteraction(
    target: ANetInboxSessionTarget,
    requestId: string,
    answer: InteractionAnswer,
  ): Promise<boolean>;
  /** Delivers the owner's message to the session as input (v4 sendText, queued while running). */
  sendOwnerMessage(
    target: ANetInboxSessionTarget,
    message: { readonly id: string; readonly text: string; readonly from: string | null },
  ): Promise<boolean>;
  /** Stops the session's run (v4 stop). */
  stopSession(target: ANetInboxSessionTarget): Promise<void>;
  /**
   * Drops the owner's messages that wait to be delivered to the session (the coordinator's burst
   * window), called when the owner cancels the task so that they do not start a new turn after it.
   */
  discardPendingMessages?(target: ANetInboxSessionTarget): number;
  /** The session's plan (conversation snapshot), or null when it cannot be read. */
  readPlan?(target: ANetInboxSessionTarget): Promise<readonly PlanItem[] | null>;
  /**
   * Durable store of the task map (the coordinator's task_links): the map is loaded once at start
   * and every task this router creates is saved, so sessionOfTask survives a restart of the Host.
   */
  taskLinks?: {
    load(): readonly { readonly taskId: string; readonly session: ANetInboxSessionRef }[];
    save(taskId: string, session: ANetInboxSessionRef): void;
  };
  /**
   * Contract 1.3: the open task the link took from the Inbox for this session (work started on a
   * device or delegated by another computer). The router uses it as the session's task: no task of
   * its own, shown at once, and finished by the link with the session's result.
   */
  linkedTaskOf?(target: ANetInboxSessionTarget): string | null;
  resolveSocket?: () => ANetInboxSocketLocation;
  createClient?: (socketPath: string) => ANetInboxClient;
  socketExists?: (socketPath: string) => Promise<boolean>;
  logger?: ServiceLogger;
  now?: () => number;
  /** Seconds of each inbound long poll. */
  inboundWaitSeconds?: number;
  /** Seconds of each request long poll. */
  askWaitSeconds?: number;
  /** Milliseconds between two reads of the plan of a visible running task. */
  planIntervalMs?: number;
  /** A session missing from the index for this long ends its task. */
  missingGraceMs?: number;
  /** A request the runtime stopped re-sending for this long is withdrawn. */
  staleAfterMs?: number;
  /** Milliseconds a positive or negative check of the Inbox's contract is kept. */
  contractTtlMs?: number;
  retryDelaysMs?: readonly number[];
}

export interface ANetInboxTaskRouter {
  /** The sessions-index of a workspace changed (Host observer). Returns at once. */
  sessionsChanged(
    workspace: { readonly workspacePath: string; readonly workspaceIdentity?: string },
    sessions: readonly SessionSummary[],
  ): void;
  /** The runtime asks the owner (first request and every re-send). Returns at once. */
  userInputRequested(
    workspace: { readonly workspacePath: string; readonly workspaceIdentity?: string },
    request: ANetOneUserInputRequestParams,
  ): void;
  /** A request of the session no longer waits (answered anywhere, or the runtime ended). */
  settled(target: ANetInboxSessionTarget & { readonly requestId: string }): void;
  /**
   * The task of a running session, created when needed (permission bridge: the request names the
   * task). Null when routing is off, the Inbox is absent or does not offer tasks.
   */
  taskIdFor(target: ANetInboxSessionTarget): Promise<string | null>;
  /** The session behind a task this router created (Tasks destination: open the conversation). */
  sessionOfTask(taskId: string): ANetInboxSessionRef | null;
  /** The task of a session the router knows now, without creating one (presence, copies). */
  currentTaskIdOf(target: ANetInboxSessionTarget): string | null;
  /** A device answered a question or a plan approval of a session. */
  readonly onDidAnswer: Event<ANetInboxInteractionAnswer>;
  /** Stops every poll, withdraws open requests and ends open tasks, on a best-effort basis. */
  dispose(): void;
}

const DEFAULT_INBOUND_WAIT_SECONDS = 50;
const DEFAULT_ASK_WAIT_SECONDS = 25;
const DEFAULT_PLAN_INTERVAL_MS = 30_000;
const DEFAULT_MISSING_GRACE_MS = 30_000;
const DEFAULT_STALE_AFTER_MS = 30_000;
const DEFAULT_CONTRACT_TTL_MS = 30_000;
const DEFAULT_RETRY_DELAYS_MS = [1_000, 2_000, 5_000, 10_000];
const EXPIRY_GRACE_SECONDS = 60;

export function createANetInboxTaskRouter(
  options: ANetInboxTaskRouterOptions,
): ANetInboxTaskRouter {
  const resolveSocket = options.resolveSocket ?? (() => resolveANetInboxSocket());
  const createClient =
    options.createClient ?? ((socketPath: string) => createANetInboxClient({ socketPath }));
  const socketExists = options.socketExists ?? defaultSocketExists;
  const logger = options.logger ?? createServiceLogger("anet-inbox-task-router");
  const now = options.now ?? Date.now;
  const inboundWaitSeconds = options.inboundWaitSeconds ?? DEFAULT_INBOUND_WAIT_SECONDS;
  const askWaitSeconds = options.askWaitSeconds ?? DEFAULT_ASK_WAIT_SECONDS;
  const planIntervalMs = options.planIntervalMs ?? DEFAULT_PLAN_INTERVAL_MS;
  const missingGraceMs = options.missingGraceMs ?? DEFAULT_MISSING_GRACE_MS;
  const staleAfterMs = options.staleAfterMs ?? DEFAULT_STALE_AFTER_MS;
  const contractTtlMs = options.contractTtlMs ?? DEFAULT_CONTRACT_TTL_MS;
  const retryDelaysMs = options.retryDelaysMs?.length
    ? options.retryDelaysMs
    : DEFAULT_RETRY_DELAYS_MS;
  const answered = new Emitter<ANetInboxInteractionAnswer>();
  const sessions = new Map<string, SessionEntry>();
  const asks = new Map<string, AskEntry>();
  const taskSessions = new Map<string, ANetInboxSessionRef>();
  try {
    for (const link of options.taskLinks?.load() ?? []) taskSessions.set(link.taskId, link.session);
  } catch (error) {
    logger.debug(undefined, `ANet Inbox task routing: task map: ${failureOf(error)}`);
  }
  let contractCheck: { readonly at: number; readonly supported: boolean } | null = null;
  let sweepTimer: ReturnType<typeof setInterval> | undefined;
  let disposed = false;
  // The last failure of each kind of call: a failure is logged when its reason changes, and a
  // success of the same kind of call clears it.
  const failures = new Map<string, string>();

  const noteFailure = (what: string, error: unknown) => {
    const failure = failureOf(error);
    if (failures.get(what) !== failure) {
      logger.debug(undefined, `ANet Inbox task routing: ${what}: ${failure}`);
    }
    failures.set(what, failure);
  };
  const noteSuccess = (what: string) => {
    failures.delete(what);
  };

  /** A client of an Inbox that offers contract 1.1, or null (absent, unsupported, routing off). */
  async function inbox(): Promise<{ client: ANetInboxClient; locale: ANetInboxTextLocale } | null> {
    if (disposed) return null;
    let settings: { enabled: boolean; locale: string | null };
    try {
      settings = await options.readSettings();
    } catch (error) {
      noteFailure("settings", error);
      return null;
    }
    if (!settings.enabled) return null;
    const location = resolveSocket();
    // An unsupported system and an absent Inbox are normal states: no connection, no log.
    if (!location.supported || !(await socketExists(location.socketPath))) {
      contractCheck = null;
      return null;
    }
    const client = createClient(location.socketPath);
    if (!contractCheck || now() - contractCheck.at > contractTtlMs) {
      try {
        const status = await client.status();
        contractCheck = {
          at: now(),
          supported: inboxSupportsTasks({
            contract: status.contract ?? null,
            features: status.features ?? [],
          }),
        };
        noteSuccess("status");
      } catch (error) {
        noteFailure("status", error);
        contractCheck = null;
        return null;
      }
    }
    if (!contractCheck.supported) return null;
    return { client, locale: textLocaleOf(settings.locale) };
  }

  /** A client for work on an existing task: no settings or contract check. */
  function existingClient(): ANetInboxClient | null {
    const location = resolveSocket();
    return location.supported ? createClient(location.socketPath) : null;
  }

  function ensureSweep(): void {
    if (sweepTimer || disposed) return;
    sweepTimer = setInterval(
      () => {
        const cutoff = now() - staleAfterMs;
        for (const entry of [...asks.values()]) {
          if (entry.lastSeen >= cutoff) continue;
          settleAsk(entry);
          if (entry.phase === "done") asks.delete(entry.key);
        }
        for (const session of [...sessions.values()]) {
          if (session.missingSince !== null && now() - session.missingSince >= missingGraceMs) {
            endTask(session, "missing");
            sessions.delete(session.key);
          }
        }
        if (asks.size === 0 && ![...sessions.values()].some((s) => s.missingSince !== null)) {
          clearInterval(sweepTimer);
          sweepTimer = undefined;
        }
      },
      Math.max(1_000, Math.floor(Math.min(staleAfterMs, missingGraceMs) / 3)),
    );
    sweepTimer.unref?.();
  }

  // ------------------------------------------------------------------ tasks

  function startTask(session: SessionEntry): Promise<string | null> {
    if (session.task && !session.task.ended) {
      return session.task.creating ?? Promise.resolve(session.task.id);
    }
    const task: TaskEntry = {
      id: null,
      creating: null,
      startedAt: now(),
      visible: false,
      ended: false,
      abort: new AbortController(),
      visibleTimer: null,
      planTimer: null,
      planSignature: null,
      inboundRunning: false,
    };
    session.task = task;
    // Work the link took from the Inbox already has its task, shown on the devices.
    const linked = options.linkedTaskOf?.(session.target) ?? null;
    if (linked) {
      task.id = linked;
      task.linked = true;
      const linkedRef: ANetInboxSessionRef = {
        workspacePath: session.target.workspacePath,
        workspaceIdentity: session.target.workspaceIdentity ?? null,
        sessionId: session.target.sessionId,
      };
      taskSessions.set(linked, linkedRef);
      try {
        options.taskLinks?.save(linked, linkedRef);
      } catch (error) {
        noteFailure("task map", error);
      }
      markVisible(session, task);
      return Promise.resolve(linked);
    }
    task.creating = (async () => {
      const connection = await inbox();
      if (!connection || task.ended) return null;
      try {
        const created = await connection.client.startAgentTask(
          agentTaskOf({ ...session.target, title: session.title, locale: connection.locale }),
        );
        noteSuccess("task");
        task.id = created.id;
        const link: ANetInboxSessionRef = {
          workspacePath: session.target.workspacePath,
          workspaceIdentity: session.target.workspaceIdentity ?? null,
          sessionId: session.target.sessionId,
        };
        taskSessions.set(created.id, link);
        try {
          options.taskLinks?.save(created.id, link);
        } catch (error) {
          noteFailure("task map", error);
        }
        if (created.provisional === false) markVisible(session, task);
        else scheduleVisible(session, task);
        return created.id;
      } catch (error) {
        noteFailure("task", error);
        return null;
      } finally {
        task.creating = null;
      }
    })();
    return task.creating;
  }

  function scheduleVisible(session: SessionEntry, task: TaskEntry): void {
    if (task.visible || task.ended) return;
    const remaining = Math.max(0, task.startedAt + ANET_ONE_VISIBLE_AFTER_S * 1000 - now());
    task.visibleTimer = setTimeout(() => {
      task.visibleTimer = null;
      markVisible(session, task);
    }, remaining);
    task.visibleTimer.unref?.();
  }

  /** The task is shown on the devices: follow the owner's messages and report milestones. */
  function markVisible(session: SessionEntry, task: TaskEntry): void {
    if (task.visible || task.ended || disposed) return;
    task.visible = true;
    if (task.visibleTimer) clearTimeout(task.visibleTimer);
    task.visibleTimer = null;
    void followInbound(session, task);
    if (options.readPlan) schedulePlan(session, task, 0);
  }

  function schedulePlan(session: SessionEntry, task: TaskEntry, delayMs: number): void {
    if (task.ended || disposed || task.planTimer) return;
    task.planTimer = setTimeout(() => {
      task.planTimer = null;
      void reportPlan(session, task).finally(() => {
        if (!task.ended && session.lifecycle === "running")
          schedulePlan(session, task, planIntervalMs);
      });
    }, delayMs);
    task.planTimer.unref?.();
  }

  async function reportPlan(session: SessionEntry, task: TaskEntry): Promise<void> {
    if (!options.readPlan || !task.id || task.ended || session.lifecycle !== "running") return;
    let items: readonly PlanItem[] | null;
    try {
      items = await options.readPlan(session.target);
    } catch (error) {
      noteFailure("plan", error);
      return;
    }
    if (!items || items.length === 0 || task.ended) return;
    const signature = planSignatureOf(items);
    if (signature === task.planSignature) return;
    const client = existingClient();
    if (!client) return;
    try {
      await client.turn({
        event: "plan",
        task_id: task.id,
        plan: { replace: true, items: planItemsOf(items) },
      });
      task.planSignature = signature;
      noteSuccess("milestone");
    } catch (error) {
      noteFailure("milestone", error);
    }
  }

  async function followInbound(session: SessionEntry, task: TaskEntry): Promise<void> {
    if (task.inboundRunning || !task.id) return;
    task.inboundRunning = true;
    let attempts = 0;
    try {
      while (!task.ended && !disposed) {
        const client = existingClient();
        if (!client) return;
        try {
          const inbound = await client.inbound(
            { id: task.id, waitSeconds: inboundWaitSeconds },
            { signal: task.abort.signal },
          );
          attempts = 0;
          noteSuccess("inbound");
          if (task.ended) return;
          for (const input of inbound.inputs) {
            try {
              const delivered = await options.sendOwnerMessage(session.target, {
                id: input.id,
                text: input.text,
                from: input.from?.trim() || null,
              });
              if (!delivered) noteFailure("message", new Error("the session did not accept it"));
            } catch (error) {
              noteFailure("message", error);
            }
          }
          if (inbound.ended) {
            // The owner cancelled the task on a device or in the Tasks destination.
            task.ended = true;
            stopTimers(task);
            try {
              options.discardPendingMessages?.(session.target);
            } catch (error) {
              noteFailure("message", error);
            }
            if (session.lifecycle === "running") {
              await options.stopSession(session.target).catch((error: unknown) => {
                noteFailure("stop", error);
              });
            }
            return;
          }
        } catch (error) {
          if (task.abort.signal.aborted) return;
          noteFailure("inbound", error);
          if (error instanceof ANetInboxApiError) return;
          const wait = retryDelaysMs[Math.min(attempts, retryDelaysMs.length - 1)]!;
          attempts += 1;
          await delayUnlessAborted(wait, task.abort.signal);
        }
      }
    } finally {
      task.inboundRunning = false;
    }
  }

  function stopTimers(task: TaskEntry): void {
    if (task.visibleTimer) clearTimeout(task.visibleTimer);
    if (task.planTimer) clearTimeout(task.planTimer);
    task.visibleTimer = null;
    task.planTimer = null;
    task.abort.abort();
  }

  /** Ends the session's task with the outcome of its run, and withdraws its open requests. */
  function endTask(session: SessionEntry, reason: SessionLifecycle | "missing"): void {
    const task = session.task;
    for (const entry of [...asks.values()]) {
      if (entry.sessionKey === session.key) settleAsk(entry);
    }
    if (!task || task.ended) return;
    task.ended = true;
    stopTimers(task);
    // The link finishes the task it took, with the session's result.
    if (task.linked) return;
    void (async () => {
      const id = task.id ?? (task.creating ? await task.creating : null);
      if (!id) return;
      const client = existingClient();
      if (!client) return;
      let locale: ANetInboxTextLocale = "en";
      try {
        locale = textLocaleOf((await options.readSettings()).locale);
      } catch {
        // English when the settings cannot be read.
      }
      const result = taskResultOf(reason === "missing" ? "idle" : reason, session.preview, locale);
      try {
        await client.finishAgentTask(id, result);
        noteSuccess("finish");
      } catch (error) {
        // A task the owner cancelled has ended already: the Inbox refuses, which is expected.
        if (!(error instanceof ANetInboxApiError)) noteFailure("finish", error);
      }
    })();
  }

  // ---------------------------------------------------------------- requests

  function settleAsk(entry: AskEntry): void {
    entry.localSettled = true;
    if (entry.phase === "deciding" || entry.phase === "done") return;
    const waitingAskId = entry.phase === "waiting" ? entry.askId : null;
    entry.phase = "done";
    entry.abort.abort();
    if (waitingAskId) cancelAsk(waitingAskId);
  }

  function cancelAsk(askId: string): void {
    const client = existingClient();
    if (!client) return;
    void client.cancelAsk({ id: askId }).catch((error: unknown) => {
      // A decided or expired request cannot be withdrawn; that is a normal end.
      if (error instanceof ANetInboxApiError) return;
      noteFailure("cancel", error);
    });
  }

  async function decide(
    entry: AskEntry,
    session: SessionEntry,
    route: Extract<UserInputRoute, { kind: "ask" }>,
    result: Parameters<typeof interactionAnswerOf>[1] & { by?: string },
  ): Promise<void> {
    const decision = interactionAnswerOf(route, result);
    if (!decision) {
      entry.phase = "done";
      return;
    }
    entry.phase = "deciding";
    try {
      const accepted = await options.answerInteraction(
        session.target,
        entry.requestId,
        decision.answer,
      );
      if (!accepted) {
        noteFailure("answer", new Error("the runtime did not accept the answer"));
        return;
      }
      answered.fire({
        workspacePath: session.target.workspacePath,
        workspaceIdentity: session.target.workspaceIdentity ?? null,
        sessionId: session.target.sessionId,
        requestId: entry.requestId,
        kind: route.interaction,
        outcome: decision.outcome,
        device: result.by?.trim() || null,
      });
    } catch (error) {
      noteFailure("answer", error);
    } finally {
      entry.phase = "done";
      entry.abort.abort();
    }
  }

  async function followAsk(
    entry: AskEntry,
    session: SessionEntry,
    route: Extract<UserInputRoute, { kind: "ask" }>,
    client: ANetInboxClient,
  ): Promise<void> {
    const askId = entry.askId!;
    let attempts = 0;
    while (!entry.abort.signal.aborted) {
      try {
        const result = await client.readAsk(
          { id: askId, waitSeconds: askWaitSeconds },
          { signal: entry.abort.signal },
        );
        attempts = 0;
        noteSuccess("read");
        if (entry.abort.signal.aborted) return;
        entry.expires = result.expires || entry.expires;
        if (result.state === "waiting") {
          if (entry.expires > 0 && now() / 1000 > entry.expires + EXPIRY_GRACE_SECONDS) {
            entry.phase = "done";
            return;
          }
          continue;
        }
        await decide(entry, session, route, {
          ...result,
          ...(result.by ? { by: result.by } : {}),
        });
        return;
      } catch (error) {
        if (entry.abort.signal.aborted) return;
        noteFailure("read", error);
        if (error instanceof ANetInboxApiError) {
          entry.phase = "done";
          return;
        }
        if (entry.expires > 0 && now() / 1000 >= entry.expires) {
          entry.phase = "done";
          return;
        }
        const wait = retryDelaysMs[Math.min(attempts, retryDelaysMs.length - 1)]!;
        attempts += 1;
        await delayUnlessAborted(wait, entry.abort.signal);
      }
    }
  }

  async function offer(
    entry: AskEntry,
    session: SessionEntry,
    request: ANetOneUserInputRequestParams,
  ): Promise<void> {
    const connection = await inbox();
    if (!connection || entry.localSettled || disposed) {
      entry.phase = "done";
      return;
    }
    const taskId = await startTask(session);
    if (!taskId || entry.localSettled || disposed) {
      entry.phase = "done";
      return;
    }
    const deadline =
      session.autoDeadline?.interactionId === request.requestId
        ? session.autoDeadline.deadlineAt
        : null;
    const route = userInputRouteOf(request, {
      workspacePath: session.target.workspacePath,
      title: session.title,
      locale: connection.locale,
      deadlineAtMs: deadline,
      nowMs: now(),
    });
    entry.route = route;
    if (route.kind === "attention") {
      entry.phase = "done";
      try {
        await connection.client.turn({ event: "attention", task_id: taskId, text: route.text });
        noteSuccess("attention");
      } catch (error) {
        noteFailure("attention", error);
      }
      return;
    }
    try {
      const created = await connection.client.createAsk({ ...route.ask, task_id: taskId });
      noteSuccess("ask");
      entry.askId = created.id;
      entry.expires = created.expires;
    } catch (error) {
      // no_surface (no device can answer), owner_present, validation: the local dialog is unchanged.
      noteFailure("ask", error);
      entry.phase = "done";
      return;
    }
    // A request that names the task shows it on the devices.
    if (session.task && session.task.id === taskId) markVisible(session, session.task);
    if (entry.localSettled || disposed) {
      cancelAsk(entry.askId!);
      entry.phase = "done";
      return;
    }
    entry.phase = "waiting";
    await followAsk(entry, session, route, connection.client);
  }

  // ---------------------------------------------------------------- sessions

  function sessionEntryOf(target: ANetInboxSessionTarget): SessionEntry {
    const key = sessionKeyOf(target);
    let session = sessions.get(key);
    if (!session) {
      session = {
        key,
        target: {
          workspacePath: target.workspacePath,
          ...(target.workspaceIdentity ? { workspaceIdentity: target.workspaceIdentity } : {}),
          sessionId: target.sessionId,
        },
        title: null,
        preview: null,
        lifecycle: "idle",
        autoDeadline: null,
        missingSince: null,
        task: null,
      };
      sessions.set(key, session);
    }
    return session;
  }

  function applySummary(session: SessionEntry, summary: SessionSummary): void {
    const previous = session.lifecycle;
    const lifecycle = lifecycleOf(summary);
    session.title = summary.title || session.title;
    session.preview = summary.lastAssistantPreview ?? null;
    session.missingSince = null;
    const pending = summary.pendingInteraction;
    session.autoDeadline =
      pending?.autoResolution && "deadlineAt" in pending.autoResolution
        ? { interactionId: pending.interactionId, deadlineAt: pending.autoResolution.deadlineAt }
        : null;
    session.lifecycle = lifecycle;
    if (lifecycle === "running") {
      // A new task only when the session starts to run: a task the owner cancelled stays ended
      // while the run stops.
      if (previous !== "running" || !session.task) void startTask(session);
      return;
    }
    if (isTerminal(lifecycle) && session.task && !session.task.ended) endTask(session, lifecycle);
  }

  return {
    sessionsChanged(workspace, summaries) {
      try {
        if (disposed) return;
        const workspaceKey = workspaceKeyOf(workspace);
        const seen = new Set<string>();
        for (const summary of summaries) {
          const session = sessionEntryOf({ ...workspace, sessionId: summary.sessionId });
          seen.add(session.key);
          applySummary(session, summary);
        }
        for (const session of sessions.values()) {
          if (workspaceKeyOf(session.target) !== workspaceKey || seen.has(session.key)) continue;
          if (session.task && !session.task.ended) {
            // Absent from the index is not deleted: wait before the task ends.
            session.missingSince ??= now();
            ensureSweep();
          } else if (!session.task || session.task.ended) {
            sessions.delete(session.key);
          }
        }
      } catch (error) {
        noteFailure("sessions", error);
      }
    },
    userInputRequested(workspace, request) {
      try {
        if (disposed) return;
        const session = sessionEntryOf({ ...workspace, sessionId: request.sessionId });
        const key = `${session.key}\u0000${request.requestId}`;
        const existing = asks.get(key);
        if (existing) {
          existing.lastSeen = now();
          return;
        }
        const entry: AskEntry = {
          key,
          sessionKey: session.key,
          requestId: request.requestId,
          phase: "creating",
          askId: null,
          expires: 0,
          lastSeen: now(),
          localSettled: false,
          route: null,
          abort: new AbortController(),
        };
        asks.set(key, entry);
        ensureSweep();
        void offer(entry, session, request).catch((error: unknown) => {
          noteFailure("offer", error);
          entry.phase = "done";
        });
      } catch (error) {
        noteFailure("request", error);
      }
    },
    settled(target) {
      try {
        const entry = asks.get(`${sessionKeyOf(target)}\u0000${target.requestId}`);
        if (entry) settleAsk(entry);
      } catch (error) {
        noteFailure("settle", error);
      }
    },
    async taskIdFor(target) {
      try {
        if (disposed) return null;
        const session = sessionEntryOf(target);
        const id = await startTask(session);
        if (id && session.task?.id === id) markVisible(session, session.task);
        return id;
      } catch (error) {
        noteFailure("task", error);
        return null;
      }
    },
    sessionOfTask(taskId) {
      return taskSessions.get(taskId) ?? null;
    },
    currentTaskIdOf(target) {
      const task = sessions.get(sessionKeyOf(target))?.task;
      return task && !task.ended ? task.id : null;
    },
    onDidAnswer: answered.event,
    dispose() {
      if (disposed) return;
      for (const entry of [...asks.values()]) settleAsk(entry);
      for (const session of sessions.values()) endTask(session, "missing");
      disposed = true;
      if (sweepTimer) clearInterval(sweepTimer);
      sweepTimer = undefined;
      asks.clear();
      sessions.clear();
      answered.dispose();
    },
  };
}
