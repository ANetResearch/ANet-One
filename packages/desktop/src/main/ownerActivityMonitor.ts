/**
 * The owner's activity at this computer, for the ANet Inbox link of every Host
 * (docs/anet/fork/services.rst, "Agents, ANet Inbox and other computers").
 *
 * Main reads the system input idle time every 15 seconds and follows the lock-screen,
 * unlock-screen, suspend and resume events; each sample `{idleS, locked}` goes to the Hosts.
 * `locked` is true while the screen is locked or the computer is suspended. Nothing leaves the
 * computer: the Host's link turns the samples into presence reports to the local ANet Inbox.
 */

import { HostMessageTypes } from "@anet-one/shared";

export interface OwnerActivity {
  /** Seconds since the last keyboard or pointer input. */
  readonly idleS: number;
  /** The screen is locked, or the computer is suspended. */
  readonly locked: boolean;
}

/** The part of Electron's powerMonitor the monitor uses. */
export interface OwnerActivitySource {
  getSystemIdleTime(): number;
  getSystemIdleState(idleThreshold: number): "active" | "idle" | "locked" | "unknown";
  on(event: "lock-screen" | "unlock-screen" | "suspend" | "resume", listener: () => void): unknown;
  removeListener(
    event: "lock-screen" | "unlock-screen" | "suspend" | "resume",
    listener: () => void,
  ): unknown;
}

export interface OwnerActivityMonitor {
  /** The latest sample, or null before the first one. */
  current(): OwnerActivity | null;
  dispose(): void;
}

export const OWNER_ACTIVITY_INTERVAL_MS = 15_000;

/** A threshold the idle state never reaches in practice: the state is then "active" or "locked". */
const LOCK_PROBE_THRESHOLD_S = 7 * 24 * 3600;

export function createOwnerActivityMonitor(options: {
  readonly source: OwnerActivitySource;
  /** Called with every sample: at start, every interval and on each event. */
  publish(activity: OwnerActivity): void;
  readonly intervalMs?: number;
  readonly onError?: (error: unknown) => void;
}): OwnerActivityMonitor {
  const { source } = options;
  let screenLocked = false;
  let suspended = false;
  let latest: OwnerActivity | null = null;
  let disposed = false;
  // A lock or unlock event decides the lock state until the second interval sample after it:
  // when the event arrives, the system's idle state may still read the state before it.
  let eventHold = false;

  /**
   * One sample. `probe`: whether the system's idle state may set the lock state (the first
   * sample and the interval samples); the samples of the events take the event's state.
   */
  const sample = (probe: boolean) => {
    if (disposed) return;
    let idleS = 0;
    try {
      idleS = Math.max(0, Math.trunc(source.getSystemIdleTime()));
      // Where the system reports it (macOS, Windows), the idle state also tells a locked screen;
      // it corrects a lock or unlock event that was missed.
      if (probe && eventHold) {
        eventHold = false;
      } else if (probe) {
        const state = source.getSystemIdleState(LOCK_PROBE_THRESHOLD_S);
        if (state === "locked") screenLocked = true;
        else if (state === "active") screenLocked = false;
      }
    } catch (error) {
      options.onError?.(error);
    }
    latest = { idleS: Number.isSafeInteger(idleS) ? idleS : 0, locked: screenLocked || suspended };
    try {
      options.publish(latest);
    } catch (error) {
      options.onError?.(error);
    }
  };

  const onLock = () => {
    screenLocked = true;
    eventHold = true;
    sample(false);
  };
  const onUnlock = () => {
    screenLocked = false;
    eventHold = true;
    sample(false);
  };
  const onSuspend = () => {
    suspended = true;
    sample(false);
  };
  const onResume = () => {
    suspended = false;
    sample(false);
  };
  source.on("lock-screen", onLock);
  source.on("unlock-screen", onUnlock);
  source.on("suspend", onSuspend);
  source.on("resume", onResume);
  const timer = setInterval(() => sample(true), options.intervalMs ?? OWNER_ACTIVITY_INTERVAL_MS);
  timer.unref?.();
  sample(true);

  return {
    current: () => latest,
    dispose() {
      if (disposed) return;
      disposed = true;
      clearInterval(timer);
      source.removeListener("lock-screen", onLock);
      source.removeListener("unlock-screen", onUnlock);
      source.removeListener("suspend", onSuspend);
      source.removeListener("resume", onResume);
    },
  };
}

/** Sends a sample to one Host; a Host that has exited is skipped. */
export function postOwnerActivity(
  child: { postMessage(message: unknown): void },
  activity: OwnerActivity,
): void {
  try {
    child.postMessage({
      type: HostMessageTypes.OwnerActivityChanged,
      activity: { idleS: activity.idleS, locked: activity.locked },
    });
  } catch {
    /* The Host has exited. */
  }
}

/**
 * Owner activity is read where the system reports both the input idle time and the lock state
 * reliably (macOS and Windows). Elsewhere the Hosts receive nothing and the ANet Inbox link keeps
 * the window rule of ANet One 5.0.0.
 */
export function ownerActivitySupported(platform: NodeJS.Platform = process.platform): boolean {
  return platform === "darwin" || platform === "win32";
}
