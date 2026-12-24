import type { ANetInboxClient } from "./inboxClient.js";

/**
 * The owner's presence at this computer for ANet Inbox (ANet One 5.0.1).
 *
 * Main reads the system input idle time every 15 seconds and follows the lock-screen,
 * unlock-screen, suspend and resume events; the Host keeps the latest sample with the time it
 * arrived. The owner is present while the screen is not locked, the computer is not suspended and
 * the input idle time is below the Inbox's `away_after_s` (`GET /v1/routing`; 120 seconds when it
 * cannot be read). While present, `POST /v1/presence {"present":true,"ttl_s":45}` is sent every
 * 30 seconds; on the change to absent, `{"present":false}` is sent once. The link reports its
 * windows as visible only while the owner is present, so that an open window no longer keeps the
 * owner's phones silent after the owner has left.
 *
 * Until a first sample has arrived (Linux, where Main reads none, or a monitor that has not
 * delivered one yet) the owner's presence is unknown: nothing is reported, the policy is not read,
 * and windows report their visibility as in ANet One 5.0.0.
 */

export interface ANetInboxOwnerActivity {
  /** Seconds since the last keyboard or pointer input, when the sample was taken. */
  readonly idleS: number;
  /** The screen is locked, or the computer is suspended. */
  readonly locked: boolean;
  /** When the sample arrived (milliseconds, the clock of `now`). */
  readonly at: number;
}

/** The Inbox's default of `away_after_s`, used while the policy cannot be read. */
export const DEFAULT_AWAY_AFTER_S = 120;
/** How long one report of presence lasts at the Inbox. */
export const OWNER_PRESENCE_TTL_S = 45;
/** How often presence is reported again while the owner is present. */
export const OWNER_PRESENCE_REPEAT_MS = 30_000;
const DEFAULT_CHECK_MS = 5_000;
const MAX_AWAY_AFTER_S = 86_400;

/** `away_after_s` of a routing policy; the default when it is missing or out of range. */
export function awayAfterOf(policy: unknown): number {
  const value =
    policy && typeof policy === "object"
      ? (policy as Record<string, unknown>)["away_after_s"]
      : undefined;
  return typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= MAX_AWAY_AFTER_S
    ? value
    : DEFAULT_AWAY_AFTER_S;
}

/**
 * Whether a sample shows the owner present at `nowMs`: not locked, and idle (the sample's idle
 * time plus the seconds since it arrived) below `awayAfterS`. A sample that is no longer renewed
 * therefore turns absent at the threshold. With `away_after_s` 0 input idle does not count, as
 * for the terminal, and the owner is never present.
 */
export function ownerPresentOf(
  activity: ANetInboxOwnerActivity | null,
  awayAfterS: number,
  nowMs: number,
): boolean {
  if (!activity || activity.locked) return false;
  const age = nowMs - activity.at;
  if (!Number.isFinite(age) || age < 0) return false;
  return activity.idleS + Math.floor(age / 1000) < awayAfterS;
}

export interface OwnerPresenceReporter {
  /** The link became active with this client: read the policy and report from now on. */
  start(client: Pick<ANetInboxClient, "routing" | "ownerPresence">): void;
  /** The link is no longer active: stop reporting (a report in force ends with its TTL). */
  stop(): void;
  /** The routing policy may have changed: read `away_after_s` again. */
  policyChanged(): void;
  /**
   * Whether the owner is present now; null while it is unknown (no sample has arrived), when
   * windows keep the rule of ANet One 5.0.0.
   */
  present(): boolean | null;
  dispose(): void;
}

export function createOwnerPresenceReporter(options: {
  /** The latest sample of the owner's activity. */
  readonly activity: () => ANetInboxOwnerActivity | null;
  readonly now: () => number;
  /** The evaluated presence changed (the link re-sends its window presence). */
  readonly onChange: (present: boolean) => void;
  readonly onFailure: (what: string, error: unknown) => void;
  readonly onSuccess: (what: string) => void;
  /** How often the sample is evaluated (default 5 seconds). */
  readonly checkMs?: number;
  readonly repeatMs?: number;
}): OwnerPresenceReporter {
  const checkMs = options.checkMs ?? DEFAULT_CHECK_MS;
  const repeatMs = options.repeatMs ?? OWNER_PRESENCE_REPEAT_MS;
  let client: Pick<ANetInboxClient, "routing" | "ownerPresence"> | null = null;
  let awayAfterS: number | null = null;
  let timer: ReturnType<typeof setInterval> | undefined;
  // The presence last evaluated; null until a sample has been evaluated (unknown).
  let evaluated: boolean | null = null;
  // The latest report sent, with the time it was sent; null when none is in force.
  let reported: { present: boolean; at: number } | null = null;
  let reading: Promise<void> | null = null;
  // The policy is to be read (again) once a sample is there: after a new client or a change.
  let policyDue = false;
  let disposed = false;

  const presentNow = () =>
    ownerPresentOf(options.activity(), awayAfterS ?? DEFAULT_AWAY_AFTER_S, options.now());

  function send(present: boolean): void {
    const target = client;
    if (!target) return;
    const report = { present, at: options.now() };
    // On failure the report before stays in force at the Inbox: restoring it lets the next
    // evaluation try again, a present report as well as an absent one.
    const previous = reported;
    reported = report;
    void target
      .ownerPresence(present ? { present: true, ttl_s: OWNER_PRESENCE_TTL_S } : { present: false })
      .then(() => options.onSuccess("owner presence"))
      .catch((error: unknown) => {
        options.onFailure("owner presence", error);
        if (reported === report) reported = previous;
      });
  }

  function evaluate(): void {
    if (!client || disposed) return;
    // Without a sample nothing is known: no report, no policy read.
    if (!options.activity()) return;
    if (policyDue) {
      policyDue = false;
      void readPolicy();
      return;
    }
    const present = presentNow();
    if (present !== evaluated) {
      evaluated = present;
      options.onChange(present);
    }
    if (present) {
      if (!reported?.present || options.now() - reported.at >= repeatMs) send(true);
    } else if (reported?.present) {
      send(false);
    }
  }

  function readPolicy(): Promise<void> {
    const target = client;
    if (!target) return Promise.resolve();
    reading ??= target
      .routing()
      .then((policy) => {
        awayAfterS = awayAfterOf(policy);
        options.onSuccess("routing");
      })
      .catch((error: unknown) => {
        // The value read before stays; before any read the Inbox's default applies.
        options.onFailure("routing", error);
      })
      .finally(() => {
        reading = null;
        evaluate();
      });
    return reading;
  }

  function requestPolicy(): void {
    policyDue = true;
    evaluate();
  }

  return {
    start(next) {
      if (disposed) return;
      const fresh = client !== next;
      client = next;
      if (fresh) requestPolicy();
      if (!timer) {
        timer = setInterval(evaluate, checkMs);
        timer.unref?.();
      }
    },
    stop() {
      if (timer) clearInterval(timer);
      timer = undefined;
      client = null;
      reported = null;
      policyDue = false;
      const was = evaluated;
      evaluated = null;
      if (was) options.onChange(false);
    },
    policyChanged() {
      if (client && !disposed) requestPolicy();
    },
    present: () => (options.activity() === null ? null : client !== null && presentNow()),
    dispose() {
      disposed = true;
      if (timer) clearInterval(timer);
      timer = undefined;
      client = null;
    },
  };
}
