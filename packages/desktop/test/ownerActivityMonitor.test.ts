import { HostMessageTypes, hostIncomingMessageSchema } from "@anet-one/shared";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createOwnerActivityMonitor,
  ownerActivitySupported,
  postOwnerActivity,
  type OwnerActivity,
  type OwnerActivityMonitor,
  type OwnerActivitySource,
} from "../src/main/ownerActivityMonitor.js";

/* The owner's activity in Main (ANet One 5.0.1): the input idle time every interval and the
   lock-screen, unlock-screen, suspend and resume events, sent to the Hosts as
   owner-activity-changed. A fake source stands in for Electron's powerMonitor. */

type PowerEvent = "lock-screen" | "unlock-screen" | "suspend" | "resume";

class FakeSource implements OwnerActivitySource {
  idle = 7;
  // macOS and Windows, where the monitor runs, report "active" or "locked".
  state: "active" | "idle" | "locked" | "unknown" = "active";
  readonly listeners = new Map<PowerEvent, Set<() => void>>();
  getSystemIdleTime(): number {
    return this.idle;
  }
  getSystemIdleState(): "active" | "idle" | "locked" | "unknown" {
    return this.state;
  }
  on(event: PowerEvent, listener: () => void): this {
    const set = this.listeners.get(event) ?? new Set();
    set.add(listener);
    this.listeners.set(event, set);
    return this;
  }
  removeListener(event: PowerEvent, listener: () => void): this {
    this.listeners.get(event)?.delete(listener);
    return this;
  }
  emit(event: PowerEvent): void {
    for (const listener of this.listeners.get(event) ?? []) listener();
  }
  count(): number {
    return [...this.listeners.values()].reduce((total, set) => total + set.size, 0);
  }
}

let monitor: OwnerActivityMonitor | null = null;

afterEach(() => {
  monitor?.dispose();
  monitor = null;
  vi.useRealTimers();
});

function start(source: FakeSource, intervalMs = 60_000): OwnerActivity[] {
  const seen: OwnerActivity[] = [];
  monitor = createOwnerActivityMonitor({
    source,
    publish: (activity) => seen.push(activity),
    intervalMs,
  });
  return seen;
}

describe("owner activity in Main", () => {
  it("samples at start and on every interval", async () => {
    const source = new FakeSource();
    const seen = start(source, 10);
    expect(seen[0]).toEqual({ idleS: 7, locked: false });
    source.idle = 12.7;
    await new Promise((resolve) => setTimeout(resolve, 40));
    expect(seen.length).toBeGreaterThan(1);
    expect(seen.at(-1)).toEqual({ idleS: 12, locked: false });
    expect(monitor!.current()).toEqual({ idleS: 12, locked: false });
  });

  it("follows the lock, unlock, suspend and resume events at once", () => {
    // The system's idle state still reads "active" when the events arrive.
    const source = new FakeSource();
    const seen = start(source);
    source.emit("lock-screen");
    expect(seen.at(-1)).toEqual({ idleS: 7, locked: true });
    source.emit("unlock-screen");
    expect(seen.at(-1)).toEqual({ idleS: 7, locked: false });
    source.emit("suspend");
    expect(seen.at(-1)?.locked).toBe(true);
    // A lock during the suspension keeps it locked after the resume.
    source.emit("lock-screen");
    source.emit("resume");
    expect(seen.at(-1)?.locked).toBe(true);
    source.idle = 0;
    source.emit("unlock-screen");
    expect(seen.at(-1)).toEqual({ idleS: 0, locked: false });
  });

  it("takes the lock state from the system where it reports one", () => {
    vi.useFakeTimers();
    const source = new FakeSource();
    source.state = "locked";
    const seen = start(source, 1_000);
    expect(seen[0]?.locked).toBe(true);
    // A missed unlock event is corrected by the next interval sample.
    source.state = "active";
    vi.advanceTimersByTime(1_000);
    expect(seen.at(-1)?.locked).toBe(false);
    // A missed lock event as well.
    source.state = "locked";
    vi.advanceTimersByTime(1_000);
    expect(seen.at(-1)?.locked).toBe(true);
  });

  it("keeps a lock event although the system still reads the state before it", () => {
    vi.useFakeTimers();
    const source = new FakeSource();
    const seen = start(source, 1_000);
    expect(seen[0]?.locked).toBe(false);
    source.emit("lock-screen");
    expect(seen.at(-1)?.locked).toBe(true);
    // The first interval sample after the event still trusts the event.
    vi.advanceTimersByTime(1_000);
    expect(seen.at(-1)?.locked).toBe(true);
    source.state = "locked";
    vi.advanceTimersByTime(1_000);
    expect(seen.at(-1)?.locked).toBe(true);
  });

  it("keeps an unlock event although the system still reads locked", () => {
    vi.useFakeTimers();
    const source = new FakeSource();
    source.state = "locked";
    const seen = start(source, 1_000);
    expect(seen[0]?.locked).toBe(true);
    source.emit("unlock-screen");
    expect(seen.at(-1)?.locked).toBe(false);
    vi.advanceTimersByTime(1_000);
    expect(seen.at(-1)?.locked).toBe(false);
    source.state = "active";
    vi.advanceTimersByTime(1_000);
    expect(seen.at(-1)?.locked).toBe(false);
  });

  it("lets the system correct an event only from the second interval sample on", () => {
    vi.useFakeTimers();
    const source = new FakeSource();
    const seen = start(source, 1_000);
    source.emit("lock-screen");
    vi.advanceTimersByTime(1_000);
    expect(seen.at(-1)?.locked).toBe(true);
    // The system still reads "active" one interval later: it is taken as the state.
    vi.advanceTimersByTime(1_000);
    expect(seen.at(-1)?.locked).toBe(false);
  });

  it("removes its listeners when disposed", () => {
    const source = new FakeSource();
    const seen = start(source);
    expect(source.count()).toBe(4);
    monitor!.dispose();
    expect(source.count()).toBe(0);
    const count = seen.length;
    source.emit("lock-screen");
    expect(seen).toHaveLength(count);
  });

  it("survives a failing source", () => {
    const source = new FakeSource();
    source.getSystemIdleTime = () => {
      throw new Error("no idle time");
    };
    const errors: unknown[] = [];
    const seen: OwnerActivity[] = [];
    monitor = createOwnerActivityMonitor({
      source,
      publish: (activity) => seen.push(activity),
      onError: (error) => errors.push(error),
    });
    expect(seen[0]).toEqual({ idleS: 0, locked: false });
    expect(errors).toHaveLength(1);
  });

  it("sends a message the Host accepts, and skips a Host that has exited", () => {
    const sent: unknown[] = [];
    postOwnerActivity({ postMessage: (message) => sent.push(message) }, { idleS: 4, locked: true });
    expect(sent).toEqual([
      { type: HostMessageTypes.OwnerActivityChanged, activity: { idleS: 4, locked: true } },
    ]);
    expect(hostIncomingMessageSchema.safeParse(sent[0]).success).toBe(true);
    expect(
      hostIncomingMessageSchema.safeParse({
        type: HostMessageTypes.OwnerActivityChanged,
        activity: { idleS: -1, locked: false },
      }).success,
    ).toBe(false);
    expect(() =>
      postOwnerActivity(
        {
          postMessage: () => {
            throw new Error("exited");
          },
        },
        { idleS: 0, locked: false },
      ),
    ).not.toThrow();
  });

  it("reads activity on macOS and Windows only", () => {
    expect(ownerActivitySupported("darwin")).toBe(true);
    expect(ownerActivitySupported("win32")).toBe(true);
    expect(ownerActivitySupported("linux")).toBe(false);
  });
});
