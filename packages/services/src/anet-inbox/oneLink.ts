import { Emitter, type Event } from "@anet-one/rpc";
import type { ConversationRow, SessionSummary } from "@anet-one/shared/anet-one-protocol-v4";
import { createServiceLogger, type ServiceLogger } from "../logger/serviceLogger.js";
import { ANetInboxApiError, createANetInboxClient, type ANetInboxClient } from "./inboxClient.js";
import { resolveANetInboxSocket, type ANetInboxSocketLocation } from "./inboxPaths.js";
import {
  NO_ONE_CAPABILITY,
  oneCapabilityOf,
  type ANetInboxOneCapability,
} from "./oneCapability.js";
import type {
  ANetInboxDelegateRequest,
  ANetInboxDelegateResult,
  ANetInboxDelegation,
  ANetInboxOneStatus,
  ANetInboxPresenceReport,
  ANetInboxWorkOrigin,
} from "./oneContract.js";
import {
  ensureTasksFolder,
  publishedProjectsOf,
  tasksFolderNameOf,
  tasksFolderPath,
  TASKS_PROJECT_ID,
  type ANetOneLocalProject,
  type ANetOnePublishedProjects,
} from "./oneProjects.js";
import { isOpenDelegation, mapDelegation, shownWindowOf, type WindowPresence } from "./oneWork.js";
import { createOwnerPresenceReporter, type ANetInboxOwnerActivity } from "./ownerPresence.js";
import {
  createWorkRunner,
  type ANetInboxStartSessionRequest,
  type ANetInboxWorkFact,
  type WorkRunner,
} from "./oneWorkRunner.js";
import {
  defaultSocketExists,
  delayUnlessAborted,
  failureOf,
  sessionKeyOf,
  type ANetInboxSessionTarget,
} from "./routerSupport.js";
import { textLocaleOf, type ANetInboxTextLocale } from "./taskMapping.js";
import {
  createTranscriptPublisher,
  type ANetInboxConversationTail,
  type TranscriptPublisher,
} from "./transcriptPublisher.js";
import { createWorkOrigins, type WorkOrigins } from "./workOrigins.js";

export { mapDelegation, mapOwnerComputer, workOriginOf, workTextOf } from "./oneWork.js";
export type { ANetInboxStartSessionRequest, ANetInboxWorkFact } from "./oneWorkRunner.js";

/**
 * ANet One's side of contract 1.3 (Inbox 0.4.0; spec-base 5.5, 6.3, 6.5, 6.6).
 *
 * - Capability: the Inbox's status names contract 1.3 and its features; with an older Inbox, or
 *   with task routing switched off in the settings, the link sends nothing (with routing off it
 *   unregisters once, so that tasks started on devices go to the Inbox's other agents).
 * - Registration: `POST /v1/one/hello` at start and whenever the Inbox forgot it.
 * - Projects (D8): the projects opened within 30 days and the folder ANet Tasks, published at
 *   start and every 10 minutes when the list changed.
 * - Work (6.5, 6.6): tasks started on devices and subtasks delegated by the owner's other
 *   computers become new sessions in the requested project (or ANet Tasks), linked to the task in
 *   the Inbox and marked with their origin; the session's end finishes the task with its result.
 *   Questions, plan approvals and the owner's messages of that task follow the task routing.
 * - Copies of sessions (5.5, D2): transcriptPublisher.ts, while a device may read transcripts.
 * - Presence (6.3): the windows' visibility and shown task, every 60 seconds while visible.
 *   With the owner's activity (ANet One 5.0.1, ownerPresence.ts) the owner's presence at this
 *   computer is reported as well, and windows count as visible only while the owner is present.
 * - Delegation (6.6, sending side): delegate() for the runtime's CreateSession with a computer;
 *   changes of the delegations sent are followed with a waiting read while anyone listens or a
 *   delegation is open.
 *
 * A missing Inbox causes no connection and no log; other failures are logged once per change of
 * reason.
 */

export interface ANetInboxOneLinkOptions {
  /** ANet One's version, sent with the registration. */
  readonly version: string;
  /** Settings: "Route this computer's sessions through ANet Inbox", and the interface language. */
  readSettings(): Promise<{
    readonly enabled: boolean;
    readonly locale: string | null;
  }>;
  /** The local projects with the time they were last opened or worked in. */
  readProjects(): Promise<readonly ANetOneLocalProject[]>;
  /** The project whose folder is ANet Tasks, created when needed; its id. */
  ensureTasksProject(folderPath: string, displayName: string): Promise<string>;
  /** Creates a session in a project with its first message; the new session. */
  startSession(request: ANetInboxStartSessionRequest): Promise<ANetInboxSessionTarget>;
  /** The tail of a conversation (conversation topic snapshot). */
  readTail(target: ANetInboxSessionTarget): Promise<ANetInboxConversationTail>;
  /** Rows before a row id (rows/range), ascending. */
  readRowsBefore(
    target: ANetInboxSessionTarget,
    beforeRowId: number,
    limit: number,
  ): Promise<readonly ConversationRow[]>;
  /** The session's final reply, for the result of a task. */
  readFinalReply?(target: ANetInboxSessionTarget): Promise<string | null>;
  /**
   * The sessions of a workspace confirmed deleted by their persisted facts (sessions reconcile);
   * throws without a runtime. Without it no copy is ever deleted.
   */
  confirmGone?(
    workspace: { readonly workspacePath: string; readonly workspaceIdentity?: string },
    sessionIds: readonly string[],
  ): Promise<ReadonlySet<string> | null>;
  /** The persisted state of sessions whose work was open when ANet One stopped (by session key). */
  readWorkFacts?(
    targets: readonly ANetInboxSessionTarget[],
  ): Promise<ReadonlyMap<string, ANetInboxWorkFact>>;
  /** The project name of a session (shown on devices instead of a folder). */
  labelOf?(target: ANetInboxSessionTarget): string | null;
  /** The task routing's current task of a session. */
  taskOf?(target: ANetInboxSessionTarget): string | null;
  /** The parent task of a subtask session on this computer; null for a top-level session. */
  parentOf?(target: ANetInboxSessionTarget): ANetInboxSessionTarget | null;
  /**
   * The owner's activity at this computer (input idle time and lock state, from Main). Without it,
   * or while it returns null (no sample has arrived), no owner presence is reported and windows
   * report their visibility as in ANet One 5.0.0.
   */
  ownerActivity?(): ANetInboxOwnerActivity | null;
  /** How often the owner's activity is evaluated (tests; default 5 seconds). */
  readonly ownerPresenceCheckMs?: number;
  /** The file that keeps work origins; null keeps them in memory. */
  readonly originsPath?: string | null;
  /** The Documents folder (default ~/Documents). */
  readonly documentsDir?: string;
  resolveSocket?: () => ANetInboxSocketLocation;
  createClient?: (socketPath: string) => ANetInboxClient;
  socketExists?: (socketPath: string) => Promise<boolean>;
  logger?: ServiceLogger;
  now?: () => number;
  readonly workWaitSeconds?: number;
  readonly statusIntervalMs?: number;
  readonly projectsIntervalMs?: number;
  readonly presenceIntervalMs?: number;
  readonly delegationWaitSeconds?: number;
  readonly retryDelaysMs?: readonly number[];
  /** Options of the session copies (tests). */
  readonly publisher?: {
    readonly intervalMs?: number;
    readonly missingGraceMs?: number;
  };
}

export interface ANetInboxOneLink {
  /** Checks the Inbox now and every minute after. */
  start(): void;
  /** Settings changed: check again now. */
  refresh(): void;
  /** The sessions index of a workspace changed. */
  sessionsChanged(
    workspace: {
      readonly workspacePath: string;
      readonly workspaceIdentity?: string;
    },
    sessions: readonly SessionSummary[],
  ): void;
  /** The open task the link took for a session (task routing uses it as the session's task). */
  linkedTaskOf(target: ANetInboxSessionTarget): string | null;
  /** Where a session's task came from. */
  originOf(target: ANetInboxSessionTarget): ANetInboxWorkOrigin | null;
  /** The status for the service, read through the given client. */
  statusOf(client: ANetInboxClient): Promise<ANetInboxOneStatus>;
  /** A window's presence. */
  reportPresence(report: ANetInboxPresenceReport): void;
  /** The Inbox's routing policy changed here: its away threshold is read again. */
  policyChanged(): void;
  /** Delegates a subtask; the client is the service's. */
  delegate(
    client: ANetInboxClient,
    request: ANetInboxDelegateRequest,
  ): Promise<ANetInboxDelegateResult>;
  /** A delegation sent from this computer changed. */
  readonly onDidChangeDelegation: Event<ANetInboxDelegation>;
  /** Completes when the first check has run (tests). */
  settled(): Promise<void>;
  dispose(): void;
}

const DEFAULT_WORK_WAIT_SECONDS = 50;
const DEFAULT_STATUS_INTERVAL_MS = 60_000;
const DEFAULT_PROJECTS_INTERVAL_MS = 10 * 60_000;
const DEFAULT_PRESENCE_INTERVAL_MS = 60_000;
const DEFAULT_DELEGATION_WAIT_SECONDS = 50;
const DEFAULT_RETRY_DELAYS_MS = [1_000, 2_000, 5_000, 15_000, 60_000];
export function createANetInboxOneLink(options: ANetInboxOneLinkOptions): ANetInboxOneLink {
  const resolveSocket = options.resolveSocket ?? (() => resolveANetInboxSocket());
  const createClient =
    options.createClient ?? ((socketPath: string) => createANetInboxClient({ socketPath }));
  const socketExists = options.socketExists ?? defaultSocketExists;
  const logger = options.logger ?? createServiceLogger("anet-inbox-one");
  const now = options.now ?? Date.now;
  const workWaitSeconds = options.workWaitSeconds ?? DEFAULT_WORK_WAIT_SECONDS;
  const statusIntervalMs = options.statusIntervalMs ?? DEFAULT_STATUS_INTERVAL_MS;
  const projectsIntervalMs = options.projectsIntervalMs ?? DEFAULT_PROJECTS_INTERVAL_MS;
  const presenceIntervalMs = options.presenceIntervalMs ?? DEFAULT_PRESENCE_INTERVAL_MS;
  const delegationWaitSeconds = options.delegationWaitSeconds ?? DEFAULT_DELEGATION_WAIT_SECONDS;
  const retryDelaysMs = options.retryDelaysMs?.length
    ? options.retryDelaysMs
    : DEFAULT_RETRY_DELAYS_MS;
  const origins: WorkOrigins = createWorkOrigins(options.originsPath ?? null);

  let disposed = false;
  let started = false;
  let active: {
    client: ANetInboxClient;
    capability: ANetInboxOneCapability;
  } | null = null;
  let capability: ANetInboxOneCapability = NO_ONE_CAPABILITY;
  let contract: string | null = null;
  let wanted = { transcripts: false, toolOutput: false };
  let unregistered = false;
  let locale: ANetInboxTextLocale = "en";
  let checking: Promise<void> | null = null;
  // The Inbox's client while it speaks contract 1.3, also with routing off (finishing taken work).
  let reachable: ANetInboxClient | null = null;
  let statusFailures = 0;
  let firstCheck: Promise<void> | null = null;
  let statusTimer: ReturnType<typeof setInterval> | undefined;
  let workAbort: AbortController | null = null;
  let published: ANetOnePublishedProjects | null = null;
  let publishedSignature: string | null = null;
  let projectsAt = 0;
  const failures = new Map<string, string>();

  const noteFailure = (what: string, error: unknown) => {
    const failure = failureOf(error);
    if (failures.get(what) !== failure) {
      logger.debug(undefined, `ANet Inbox (contract 1.3): ${what}: ${failure}`);
    }
    failures.set(what, failure);
  };
  const noteSuccess = (what: string) => failures.delete(what);

  const publisher: TranscriptPublisher = createTranscriptPublisher({
    client: () => (active?.capability.one ? active.client : null),
    readTail: options.readTail,
    readRowsBefore: options.readRowsBefore,
    ...(options.labelOf ? { labelOf: options.labelOf } : {}),
    ...(options.parentOf ? { parentOf: options.parentOf } : {}),
    taskOf: (target) =>
      origins.openTaskOf(sessionKeyOf(target)) ?? options.taskOf?.(target) ?? null,
    ...(options.confirmGone ? { confirmGone: options.confirmGone } : {}),
    delegatedOf: (target) => origins.get(sessionKeyOf(target))?.kind === "computer",
    localeOf: () => locale,
    onWanted: (transcripts, toolOutput) => {
      wanted = { transcripts, toolOutput };
      publisher.setWanted(transcripts, toolOutput);
    },
    onFailure: noteFailure,
    now,
    ...(options.publisher?.intervalMs !== undefined
      ? { intervalMs: options.publisher.intervalMs }
      : {}),
    ...(options.publisher?.missingGraceMs !== undefined
      ? { missingGraceMs: options.publisher.missingGraceMs }
      : {}),
  });

  const ownerPresence = options.ownerActivity
    ? createOwnerPresenceReporter({
        activity: options.ownerActivity,
        now,
        onChange: () => sendPresence(false),
        onFailure: noteFailure,
        onSuccess: noteSuccess,
        ...(options.ownerPresenceCheckMs !== undefined
          ? { checkMs: options.ownerPresenceCheckMs }
          : {}),
      })
    : null;

  const work: WorkRunner = createWorkRunner({
    origins,
    publisher,
    startSession: options.startSession,
    ...(options.readFinalReply ? { readFinalReply: options.readFinalReply } : {}),
    ...(options.readWorkFacts ? { readWorkFacts: options.readWorkFacts } : {}),
    projectIdOf: (key) => projectIdOf(key),
    client: () => active?.client ?? reachable,
    locale: () => locale,
    now,
    retryDelaysMs,
    noteFailure: (what, error) => noteFailure(what, error),
    noteSuccess: (what) => noteSuccess(what),
  });

  // ------------------------------------------------------------------ status

  function deactivate(): void {
    if (!active) return;
    active = null;
    workAbort?.abort();
    workAbort = null;
    publisher.reset();
    wanted = { transcripts: false, toolOutput: false };
    published = null;
    publishedSignature = null;
    ownerPresence?.stop();
    stopPresence();
    syncDelegationFollow();
  }

  async function check(): Promise<void> {
    if (disposed) return;
    let settings: { enabled: boolean; locale: string | null };
    try {
      settings = await options.readSettings();
    } catch (error) {
      noteFailure("settings", error);
      return;
    }
    locale = textLocaleOf(settings.locale);
    const location = resolveSocket();
    if (!location.supported || !(await socketExists(location.socketPath))) {
      capability = NO_ONE_CAPABILITY;
      contract = null;
      reachable = null;
      deactivate();
      return;
    }
    const client = createClient(location.socketPath);
    try {
      const status = await client.status();
      contract = status.contract ?? null;
      capability = oneCapabilityOf({
        contract: status.contract ?? null,
        features: status.features ?? [],
      });
      noteSuccess("status");
      statusFailures = 0;
    } catch (error) {
      noteFailure("status", error);
      // One failed read (the Inbox restarting) keeps the link and its copies; two end it.
      statusFailures += 1;
      if (statusFailures >= 2) {
        reachable = null;
        deactivate();
      }
      return;
    }
    if (!capability.one) {
      reachable = null;
      deactivate();
      return;
    }
    reachable = client;
    // Finishes the Inbox did not record are tried again, also while routing is off.
    work.flush();
    if (!settings.enabled) {
      deactivate();
      if (!unregistered) {
        try {
          if ((await client.oneStatus()).registered) await client.oneBye();
          unregistered = true;
          noteSuccess("bye");
        } catch (error) {
          noteFailure("bye", error);
        }
      }
      return;
    }
    unregistered = false;
    try {
      let one = await client.oneStatus();
      if (!one.registered || !active) one = await client.oneHello({ version: options.version });
      noteSuccess("hello");
      const wasActive = active !== null;
      active = { client, capability };
      // Each check reads the away threshold again (a policy changed elsewhere).
      ownerPresence?.start(client);
      if (one.transcripts !== wanted.transcripts || one.tool_output !== wanted.toolOutput) {
        wanted = { transcripts: one.transcripts, toolOutput: one.tool_output };
        publisher.setWanted(one.transcripts, one.tool_output);
      }
      if (!wasActive) {
        void origins.ready
          .then(() => work.resume())
          .catch((error: unknown) => noteFailure("resume", error));
        if (capability.start || capability.delegate) startWorkLoop();
        syncDelegationFollow();
        sendPresence(true);
      }
      if (!wasActive || now() - projectsAt >= projectsIntervalMs) await publishProjects();
    } catch (error) {
      noteFailure("hello", error);
      deactivate();
    }
  }

  function runCheck(): Promise<void> {
    checking ??= check().finally(() => {
      checking = null;
    });
    return checking;
  }

  // ---------------------------------------------------------------- projects

  async function publishProjects(): Promise<ANetOnePublishedProjects | null> {
    const link = active;
    if (!link) return null;
    projectsAt = now();
    try {
      const list = publishedProjectsOf(await options.readProjects(), {
        nowMs: now(),
        locale,
        tasksPath: tasksFolderPath(options.documentsDir),
      });
      published = list;
      const signature = JSON.stringify(list.body);
      if (signature !== publishedSignature) {
        await link.client.oneProjects(list.body);
        publishedSignature = signature;
      }
      noteSuccess("projects");
      return list;
    } catch (error) {
      noteFailure("projects", error);
      return published;
    }
  }

  async function projectIdOf(key: string): Promise<string | null> {
    if (!key || key === TASKS_PROJECT_ID) {
      const folder = await ensureTasksFolder(options.documentsDir);
      return options.ensureTasksProject(folder, tasksFolderNameOf(locale));
    }
    const known = published?.projectOf.get(key);
    if (known) return known;
    return (await publishProjects())?.projectOf.get(key) ?? null;
  }

  // -------------------------------------------------------------------- work

  function startWorkLoop(): void {
    if (workAbort || disposed) return;
    const abort = new AbortController();
    workAbort = abort;
    void (async () => {
      let attempts = 0;
      while (!abort.signal.aborted && active && !disposed) {
        const client = active.client;
        try {
          const taken = await client.oneWork(
            { waitSeconds: workWaitSeconds },
            { signal: abort.signal },
          );
          attempts = 0;
          noteSuccess("work");
          if (taken) await work.take(client, taken);
        } catch (error) {
          if (abort.signal.aborted) return;
          noteFailure("work", error);
          if (error instanceof ANetInboxApiError && error.httpStatus === 404) return;
          const wait = retryDelaysMs[Math.min(attempts, retryDelaysMs.length - 1)]!;
          attempts += 1;
          await delayUnlessAborted(wait, abort.signal);
        }
      }
    })().finally(() => {
      if (workAbort === abort) workAbort = null;
    });
  }

  // ---------------------------------------------------------------- presence

  const windows = new Map<string, WindowPresence>();
  let presenceTimer: ReturnType<typeof setInterval> | undefined;
  let lastPresence: { visible: boolean; focus: string; at: number } | null = null;

  function stopPresence(): void {
    if (presenceTimer) clearInterval(presenceTimer);
    presenceTimer = undefined;
    lastPresence = null;
  }

  function focusTokenOf(target: ANetInboxSessionTarget | null): string {
    if (!target) return "";
    const token =
      publisher.inboxKeyOf(target) ??
      origins.openTaskOf(sessionKeyOf(target)) ??
      options.taskOf?.(target) ??
      "";
    return /^[A-Za-z0-9._:-]{1,23}$/u.test(token) ? token : "";
  }

  function aggregatePresence(): { visible: boolean; focus: string } {
    const shownWindow = shownWindowOf(windows, now());
    // With the owner's activity, a window counts as visible only while the owner is present;
    // while that is unknown (no sample yet, as on Linux) the rule of 5.0.0 applies.
    const visible = shownWindow.visible && (ownerPresence?.present() ?? true);
    return { visible, focus: visible ? focusTokenOf(shownWindow.shown?.target ?? null) : "" };
  }

  function sendPresence(force: boolean): void {
    const link = active;
    if (!link || !link.capability.presence || windows.size === 0) return;
    const presence = aggregatePresence();
    const due = !lastPresence || now() - lastPresence.at >= presenceIntervalMs;
    const changed =
      !lastPresence ||
      lastPresence.visible !== presence.visible ||
      lastPresence.focus !== presence.focus;
    if (!force && !changed && !(presence.visible && due)) return;
    lastPresence = { ...presence, at: now() };
    void link.client
      .onePresence(presence)
      .then(() => noteSuccess("presence"))
      .catch((error: unknown) => noteFailure("presence", error));
    if (presence.visible && !presenceTimer) {
      presenceTimer = setInterval(() => sendPresence(false), presenceIntervalMs);
      presenceTimer.unref?.();
    } else if (!presence.visible && presenceTimer) {
      clearInterval(presenceTimer);
      presenceTimer = undefined;
    }
  }

  // -------------------------------------------------------------- delegation

  let delegationListening = false;
  let delegationAbort: AbortController | null = null;
  let delegationCursor: number | null = null;
  const openDelegations = new Set<string>();
  const delegationChanges = new Emitter<ANetInboxDelegation>({
    onWillAddFirstListener: () => {
      delegationListening = true;
      syncDelegationFollow();
    },
    onDidRemoveLastListener: () => {
      delegationListening = false;
      syncDelegationFollow();
    },
  });

  function syncDelegationFollow(): void {
    const wantFollow =
      !disposed &&
      active?.capability.delegate === true &&
      (delegationListening || openDelegations.size > 0);
    if (!wantFollow) {
      delegationAbort?.abort();
      delegationAbort = null;
      return;
    }
    if (delegationAbort) return;
    const abort = new AbortController();
    delegationAbort = abort;
    void followDelegations(abort).finally(() => {
      if (delegationAbort === abort) delegationAbort = null;
    });
  }

  /**
   * The first read only finds the cursor: earlier changes are not announced again, except the
   * final state of a delegation sent by this start (it may have ended before this read).
   */
  async function readDelegationCursor(client: ANetInboxClient, signal: AbortSignal): Promise<void> {
    let since = 0;
    for (;;) {
      const page = await client.delegations({ since, limit: 200, waitSeconds: 0 }, { signal });
      for (const wire of page.delegations) {
        const delegation = mapDelegation(wire);
        if (isOpenDelegation(delegation.state)) continue;
        if (openDelegations.delete(delegation.id)) delegationChanges.fire(delegation);
      }
      const last = page.delegations.at(-1)?.rev ?? page.rev;
      if (!page.more || last <= since) {
        delegationCursor = Math.max(since, page.rev);
        noteSuccess("delegations");
        return;
      }
      since = last;
    }
  }

  async function followDelegations(abort: AbortController): Promise<void> {
    let attempts = 0;
    // A page with more after it is followed at once, without waiting.
    let more = false;
    const waitOf = () => (more ? 0 : delegationWaitSeconds);
    while (!abort.signal.aborted && active) {
      const client = active.client;
      try {
        if (delegationCursor === null) {
          await readDelegationCursor(client, abort.signal);
          attempts = 0;
          if (!delegationListening && openDelegations.size === 0) return;
          continue;
        }
        const page = await client.delegations(
          { since: delegationCursor, limit: 200, waitSeconds: waitOf() },
          { signal: abort.signal },
        );
        attempts = 0;
        noteSuccess("delegations");
        delegationCursor = Math.max(delegationCursor, page.rev);
        more = page.more;
        for (const wire of page.delegations) {
          const delegation = mapDelegation(wire);
          if (isOpenDelegation(delegation.state)) openDelegations.add(delegation.id);
          else openDelegations.delete(delegation.id);
          delegationChanges.fire(delegation);
        }
        if (!delegationListening && openDelegations.size === 0) return;
      } catch (error) {
        if (abort.signal.aborted) return;
        noteFailure("delegations", error);
        if (error instanceof ANetInboxApiError && error.httpStatus === 404) return;
        const wait = retryDelaysMs[Math.min(attempts, retryDelaysMs.length - 1)]!;
        attempts += 1;
        await delayUnlessAborted(wait, abort.signal);
      }
    }
  }

  // ------------------------------------------------------------------ public

  return {
    start() {
      if (started || disposed) return;
      started = true;
      firstCheck = runCheck();
      statusTimer = setInterval(() => void runCheck(), statusIntervalMs);
      statusTimer.unref?.();
    },
    refresh() {
      if (!started || disposed) return;
      void runCheck();
    },
    sessionsChanged(workspace, sessions) {
      if (disposed) return;
      for (const summary of sessions) {
        try {
          work.sessionChanged({ ...workspace, sessionId: summary.sessionId }, summary);
        } catch (error) {
          noteFailure("work session", error);
        }
      }
      if (active) publisher.sessionsChanged(workspace, sessions);
    },
    linkedTaskOf(target) {
      return origins.openTaskOf(sessionKeyOf(target));
    },
    originOf(target) {
      return origins.get(sessionKeyOf(target));
    },
    async statusOf(client) {
      // Before the first check the link is not active yet: report it once that check has run.
      await firstCheck?.catch(() => undefined);
      const status = await client.status();
      const cap = oneCapabilityOf({
        contract: status.contract ?? null,
        features: status.features ?? [],
      });
      return {
        supported: cap.one,
        active: active !== null,
        contract: status.contract ?? null,
        transcripts: cap.one && wanted.transcripts,
        toolOutput: cap.one && wanted.toolOutput,
        start: cap.start,
        delegate: cap.delegate,
      };
    },
    reportPresence(report) {
      if (disposed || typeof report?.window !== "string" || !report.window) return;
      const session = report.session;
      const target =
        session && typeof session.sessionId === "string" && session.sessionId
          ? {
              workspacePath: session.workspacePath,
              ...(session.workspaceIdentity
                ? { workspaceIdentity: session.workspaceIdentity }
                : {}),
              sessionId: session.sessionId,
            }
          : null;
      windows.set(report.window, {
        visible: report.visible === true,
        focused: report.focused === true,
        target,
        at: now(),
      });
      sendPresence(false);
    },
    policyChanged() {
      if (!disposed) ownerPresence?.policyChanged();
    },
    async delegate(client, request) {
      await firstCheck?.catch(() => undefined);
      const status = await client.status();
      const cap = oneCapabilityOf({
        contract: status.contract ?? null,
        features: status.features ?? [],
      });
      if (!cap.delegate || !active) {
        return { outcome: "refused", reason: "not_supported", detail: null };
      }
      const target: ANetInboxSessionTarget = {
        workspacePath: request.session.workspacePath,
        ...(request.session.workspaceIdentity
          ? { workspaceIdentity: request.session.workspaceIdentity }
          : {}),
        sessionId: request.session.sessionId,
      };
      // One hop: a session that runs a subtask from another computer does not delegate again.
      if (origins.get(sessionKeyOf(target))?.kind === "computer") {
        return { outcome: "refused", reason: "one_hop", detail: null };
      }
      if (!(await publisher.ensurePublished(target))) {
        return { outcome: "refused", reason: "bad_session", detail: null };
      }
      const parent =
        origins.openTaskOf(sessionKeyOf(target)) ?? options.taskOf?.(target) ?? undefined;
      try {
        const wire = await client.delegate({
          ...(request.id ? { id: request.id } : {}),
          computer: request.computer,
          brief: request.brief,
          ...(request.title ? { title: request.title } : {}),
          ...(request.project ? { project: request.project } : {}),
          ...(request.role ? { role: request.role } : {}),
          notify: request.notify !== false,
          ...(parent ? { parent } : {}),
          session: publisher.tokensOf(target),
        });
        const delegation = mapDelegation(wire);
        if (isOpenDelegation(delegation.state)) {
          openDelegations.add(delegation.id);
          syncDelegationFollow();
        }
        return { outcome: "sent", delegation };
      } catch (error) {
        if (
          error instanceof ANetInboxApiError &&
          error.httpStatus >= 400 &&
          error.httpStatus < 500
        ) {
          return {
            outcome: "refused",
            reason: error.code,
            detail: error.detail || null,
          };
        }
        throw error;
      }
    },
    onDidChangeDelegation: delegationChanges.event,
    async settled() {
      await firstCheck;
      await checking;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      if (statusTimer) clearInterval(statusTimer);
      workAbort?.abort();
      delegationAbort?.abort();
      stopPresence();
      ownerPresence?.dispose();
      work.dispose();
      publisher.dispose();
      delegationChanges.dispose();
      active = null;
    },
  };
}

export type { ANetInboxConversationTail } from "./transcriptPublisher.js";
export type { ANetOneLocalProject } from "./oneProjects.js";
