/**
 * Whether a local task was started on this computer (ia-spec 2.12.1: Done notifies only for tasks
 * started here; work from a phone or another computer reports back to the device that started it).
 *
 * The origin comes from svc:anet-inbox `getWorkOrigin` (lane one-inbox, contract 1.3). The service
 * proxy answers every method name, so the method itself is no capability signal. The signal is
 * `getOneStatus()`: a connected reply with `one.supported` means the Host has the contract 1.3
 * operations and the Inbox serves them. The answer is cached per service. Every read has a time
 * limit; when the Host has no such operations, or a read fails or is late, the task counts as
 * started here, so the notification is never lost.
 */

export interface WorkOriginSessionRef {
  readonly workspacePath: string;
  readonly workspaceIdentity?: string;
  readonly sessionId: string;
}

interface WorkOriginService {
  getOneStatus?: () => Promise<unknown>;
  getWorkOrigin?: (session: WorkOriginSessionRef) => Promise<unknown>;
}

interface Probe {
  readonly available: boolean;
  /** When the probe is read again. */
  readonly until: number;
}

export const WORK_ORIGIN_READ_TIMEOUT_MS = 1_500;
/** A Host that answered: the status is read again after this long (an Inbox may be updated). */
const ANSWERED_PROBE_TTL_MS = 60_000;
/** A Host that refused or did not answer: asked again only after this long. */
const FAILED_PROBE_TTL_MS = 10 * 60_000;

const probes = new WeakMap<object, Probe>();
const pendingProbes = new WeakMap<object, Promise<boolean>>();
let now: () => number = () => Date.now();

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), timeoutMs);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error instanceof Error ? error : new Error(String(error)));
      },
    );
  });
}

function call<T>(read: () => Promise<T>, timeoutMs: number): Promise<T> {
  try {
    return withTimeout(Promise.resolve(read()), timeoutMs);
  } catch (error) {
    return Promise.reject(error instanceof Error ? error : new Error(String(error)));
  }
}

function supportsWorkOrigins(reply: unknown): boolean {
  if (typeof reply !== "object" || reply === null) return false;
  const { state, one } = reply as { state?: unknown; one?: { supported?: unknown } | null };
  return state === "connected" && one?.supported === true;
}

async function probe(service: WorkOriginService & object, timeoutMs: number): Promise<boolean> {
  const cached = probes.get(service);
  if (cached && now() < cached.until) return cached.available;
  const pending = pendingProbes.get(service);
  if (pending) return pending;
  const getOneStatus = service.getOneStatus;
  if (typeof getOneStatus !== "function") return false;
  const started = call(() => getOneStatus.call(service), timeoutMs).then(
    (reply) => {
      const available = supportsWorkOrigins(reply);
      probes.set(service, { available, until: now() + ANSWERED_PROBE_TTL_MS });
      return available;
    },
    () => {
      // A Host without the operations (the call is refused) or a Host that does not answer.
      probes.set(service, { available: false, until: now() + FAILED_PROBE_TTL_MS });
      return false;
    },
  );
  pendingProbes.set(service, started);
  try {
    return await started;
  } finally {
    pendingProbes.delete(service);
  }
}

/** True unless the Host reports that the task came from a device or another computer. */
export async function isTaskStartedHere(
  service: unknown,
  session: WorkOriginSessionRef,
  timeoutMs = WORK_ORIGIN_READ_TIMEOUT_MS,
): Promise<boolean> {
  if (typeof service !== "object" || service === null) return true;
  const candidate = service as WorkOriginService & object;
  if (!(await probe(candidate, timeoutMs))) return true;
  const getWorkOrigin = candidate.getWorkOrigin;
  if (typeof getWorkOrigin !== "function") return true;
  try {
    const reply = await call(() => getWorkOrigin.call(candidate, session), timeoutMs);
    const origin =
      typeof reply === "object" && reply !== null ? (reply as { origin?: unknown }).origin : null;
    return origin == null;
  } catch {
    return true;
  }
}

/** Tests only. */
export function resetWorkOriginsForTest(clock?: () => number): void {
  now = clock ?? (() => Date.now());
}
