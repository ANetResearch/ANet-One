/**
 * Which local sessions are subtasks (ia-spec 2.12.1: subtasks never notify).
 *
 * A subtask is a session another task started through the agent tools; the coordinator of this
 * computer (svc:agent-host, `getTaskActivity(session).subtasks`) is the only source of that link.
 * The fork lineage of the sessions-index (`parentSessionId`) is not used: a fork the owner opened is
 * a task like any other. Without the coordinator nothing counts as a subtask.
 *
 * The coordinator answers from the creator's side, so the window learns the subtasks of a task:
 * - when the coordinator reports a change of that task (`onDidChange`, fired when a subtask is
 *   linked or a queued creation starts);
 * - when a new session appears in a sessions-index: the tasks working at that moment are asked;
 * - once per project when its sessions-index first goes live: the most recent tasks are asked.
 * Only session ids are kept, for the life of the window.
 */

export interface SubtaskSessionRef {
  readonly workspacePath: string;
  readonly workspaceIdentity?: string;
  readonly sessionId: string;
}

/** The read side of svc:agent-host that subtask detection needs (`IAgentHostService`). */
export interface SubtaskActivitySource {
  getTaskActivity(session: SubtaskSessionRef): Promise<{
    readonly subtasks: readonly { readonly session: { readonly sessionId: string } }[];
  }>;
  readonly onDidChange: (listener: (change: { readonly session?: SubtaskSessionRef }) => void) => {
    dispose(): void;
  };
}

/** A sessions-index row, reduced to what the seeding needs. */
export interface SubtaskIndexRow {
  readonly sessionId: string;
  readonly phase: string;
  readonly lastActivityAt?: number;
}

const MAX_KNOWN_SUBTASKS = 2_000;
const MAX_SEEDED_TASKS = 40;
const SEED_WINDOW_MS = 7 * 24 * 60 * 60_000;
const MAX_CONCURRENT_READS = 4;
/** After a failed read the coordinator is not asked again for this long. */
const FAILURE_BACKOFF_MS = 10 * 60_000;
/** How long a notification waits for reads in flight before it decides. */
export const SUBTASK_SETTLE_TIMEOUT_MS = 1_500;

/**
 * The coordinator, when the window's services carry it. The service is created only for the local
 * desktop Host after integration with lane runtime (`agentHostService`); until then this is null.
 */
export function subtaskActivitySourceOf(services: unknown): SubtaskActivitySource | null {
  if (typeof services !== "object" || services === null) return null;
  const candidate = (services as { agentHostService?: unknown }).agentHostService;
  if (typeof candidate !== "object" || candidate === null) return null;
  const { getTaskActivity, onDidChange } = candidate as Partial<SubtaskActivitySource>;
  if (typeof getTaskActivity !== "function" || typeof onDidChange !== "function") return null;
  return candidate as SubtaskActivitySource;
}

interface Attachment {
  readonly source: SubtaskActivitySource;
  refCount: number;
  dispose: () => void;
  failedAt: number | null;
  readonly seededWorkspaces: Set<string>;
}

const knownSubtasks = new Set<string>();
const attachments = new Map<SubtaskActivitySource, Attachment>();
const queue: { readonly attachment: Attachment; readonly ref: SubtaskSessionRef }[] = [];
const queuedKeys = new Set<string>();
let running = 0;
let idleWaiters: (() => void)[] = [];
let now: () => number = () => Date.now();

function refKey(ref: SubtaskSessionRef): string {
  return `${ref.workspaceIdentity ?? ref.workspacePath}\u0000${ref.sessionId}`;
}

function rememberSubtask(sessionId: string): void {
  if (!sessionId) return;
  knownSubtasks.delete(sessionId);
  knownSubtasks.add(sessionId);
  while (knownSubtasks.size > MAX_KNOWN_SUBTASKS) {
    const oldest = knownSubtasks.values().next().value;
    if (oldest === undefined) break;
    knownSubtasks.delete(oldest);
  }
}

function isIdle(): boolean {
  return running === 0 && queue.length === 0;
}

function notifyIdle(): void {
  if (!isIdle()) return;
  const waiters = idleWaiters;
  idleWaiters = [];
  for (const resolve of waiters) resolve();
}

function available(attachment: Attachment): boolean {
  if (attachment.failedAt === null) return true;
  if (now() - attachment.failedAt >= FAILURE_BACKOFF_MS) {
    attachment.failedAt = null;
    return true;
  }
  return false;
}

function pump(): void {
  while (running < MAX_CONCURRENT_READS && queue.length > 0) {
    const next = queue.shift();
    if (!next) break;
    const key = refKey(next.ref);
    queuedKeys.delete(key);
    if (!available(next.attachment)) continue;
    running += 1;
    let read: Promise<Awaited<ReturnType<SubtaskActivitySource["getTaskActivity"]>>>;
    try {
      read = next.attachment.source.getTaskActivity(next.ref);
    } catch (error) {
      read = Promise.reject(error);
    }
    void read
      .then(
        (activity) => {
          for (const subtask of activity?.subtasks ?? [])
            rememberSubtask(subtask.session.sessionId);
        },
        () => {
          next.attachment.failedAt = now();
        },
      )
      .finally(() => {
        running -= 1;
        pump();
        notifyIdle();
      });
  }
  notifyIdle();
}

function enqueue(attachment: Attachment, ref: SubtaskSessionRef): void {
  if (!available(attachment)) return;
  const key = refKey(ref);
  if (queuedKeys.has(key)) return;
  queuedKeys.add(key);
  queue.push({ attachment, ref });
  pump();
}

/** Starts listening to the coordinator; returns the release. */
export function attachSubtaskSource(source: SubtaskActivitySource): () => void {
  let attachment = attachments.get(source);
  if (attachment) {
    attachment.refCount += 1;
  } else {
    const created: Attachment = {
      source,
      refCount: 1,
      dispose: () => {},
      failedAt: null,
      seededWorkspaces: new Set(),
    };
    try {
      const subscription = source.onDidChange((change) => {
        if (change?.session?.sessionId) enqueue(created, change.session);
      });
      created.dispose = () => subscription?.dispose?.();
    } catch {
      created.failedAt = now();
    }
    attachments.set(source, created);
    attachment = created;
  }
  const current = attachment;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    current.refCount -= 1;
    if (current.refCount > 0) return;
    current.dispose();
    attachments.delete(source);
  };
}

/**
 * Tells the detection about a sessions-index update of a project. `previous` is null for the first
 * live snapshot, which seeds the most recent tasks; afterwards, a new session makes the tasks
 * working at that moment be asked (one of them created it).
 */
export function noteSubtaskIndex(
  source: SubtaskActivitySource,
  workspace: { readonly workspacePath: string; readonly workspaceIdentity?: string },
  rows: readonly SubtaskIndexRow[],
  previous: ReadonlySet<string> | null,
): void {
  const attachment = attachments.get(source);
  if (!attachment) return;
  const workspaceKey = workspace.workspaceIdentity ?? workspace.workspacePath;
  const refOf = (sessionId: string): SubtaskSessionRef => ({
    workspacePath: workspace.workspacePath,
    ...(workspace.workspaceIdentity ? { workspaceIdentity: workspace.workspaceIdentity } : {}),
    sessionId,
  });
  if (!attachment.seededWorkspaces.has(workspaceKey)) {
    attachment.seededWorkspaces.add(workspaceKey);
    const since = now() - SEED_WINDOW_MS;
    const recent = rows
      .filter((row) => (row.lastActivityAt ?? 0) >= since || isWorkingPhase(row.phase))
      .sort((left, right) => (right.lastActivityAt ?? 0) - (left.lastActivityAt ?? 0))
      .slice(0, MAX_SEEDED_TASKS);
    for (const row of recent) enqueue(attachment, refOf(row.sessionId));
    return;
  }
  if (!previous) return;
  if (!rows.some((row) => !previous.has(row.sessionId))) return;
  for (const row of rows) {
    if (isWorkingPhase(row.phase) && previous.has(row.sessionId)) {
      enqueue(attachment, refOf(row.sessionId));
    }
  }
}

function isWorkingPhase(phase: string): boolean {
  return phase === "running" || phase === "prewarming";
}

/** Whether the coordinator reported the session as a task's subtask. */
export function isKnownSubtask(sessionId: string): boolean {
  return knownSubtasks.has(sessionId);
}

/** Whether a coordinator is attached (otherwise nothing is a subtask and nothing needs waiting). */
export function hasSubtaskSource(): boolean {
  return attachments.size > 0;
}

/** Resolves when the reads in flight have finished, or after `timeoutMs`. */
export function whenSubtasksSettled(timeoutMs = SUBTASK_SETTLE_TIMEOUT_MS): Promise<void> {
  if (isIdle()) return Promise.resolve();
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, timeoutMs);
    idleWaiters.push(() => {
      clearTimeout(timer);
      resolve();
    });
  });
}

/** Tests only. */
export function resetSubtasksForTest(clock?: () => number): void {
  for (const attachment of attachments.values()) attachment.dispose();
  attachments.clear();
  knownSubtasks.clear();
  queue.length = 0;
  queuedKeys.clear();
  running = 0;
  const waiters = idleWaiters;
  idleWaiters = [];
  for (const resolve of waiters) resolve();
  now = clock ?? (() => Date.now());
}
