import { describe, expect, it, vi } from "vitest";
import {
  PROTOCOL_HOUSEKEEPING_INTERVAL_MS,
  startProtocolHousekeeping,
  type ProtocolHousekeepingTimer,
} from "../src/anet-one-protocol/protocol-housekeeping.js";

function createManualTimer() {
  const unref = vi.fn();
  const handle = { unref };
  let callback: (() => void) | undefined;
  let intervalMs: number | undefined;
  const timer: ProtocolHousekeepingTimer = {
    setInterval: (nextCallback, nextIntervalMs) => {
      callback = nextCallback;
      intervalMs = nextIntervalMs;
      return handle;
    },
    clearInterval: vi.fn(),
  };
  return {
    timer,
    handle,
    unref,
    tick: () => callback?.(),
    intervalMs: () => intervalMs,
  };
}

function createServer() {
  return {
    rebalanceResidentSessions: vi.fn(),
    pruneSessionEventStores: vi.fn(),
    pruneDetachedChildPublishers: vi.fn(),
  };
}

describe("protocol housekeeping", () => {
  it("runs the three housekeeping passes on an unref'd 60-second interval", () => {
    const manual = createManualTimer();
    const server = createServer();

    startProtocolHousekeeping(server, manual.timer);

    expect(manual.intervalMs()).toBe(PROTOCOL_HOUSEKEEPING_INTERVAL_MS);
    expect(PROTOCOL_HOUSEKEEPING_INTERVAL_MS).toBe(60_000);
    expect(manual.unref).toHaveBeenCalledOnce();
    expect(server.rebalanceResidentSessions).not.toHaveBeenCalled();

    manual.tick();
    manual.tick();

    expect(server.rebalanceResidentSessions).toHaveBeenCalledTimes(2);
    expect(server.pruneSessionEventStores).toHaveBeenCalledTimes(2);
    expect(server.pruneDetachedChildPublishers).toHaveBeenCalledTimes(2);
  });

  it("continues with pruning when rebalancing throws", () => {
    const manual = createManualTimer();
    const server = createServer();
    server.rebalanceResidentSessions.mockImplementation(() => {
      throw new Error("rebalance failed");
    });

    startProtocolHousekeeping(server, manual.timer);

    expect(() => manual.tick()).not.toThrow();
    expect(server.pruneSessionEventStores).toHaveBeenCalledOnce();
    expect(server.pruneDetachedChildPublishers).toHaveBeenCalledOnce();
  });

  it("clears the interval once when stopped", () => {
    const manual = createManualTimer();
    const housekeeping = startProtocolHousekeeping(createServer(), manual.timer);

    housekeeping.stop();
    housekeeping.stop();

    expect(manual.timer.clearInterval).toHaveBeenCalledOnce();
    expect(manual.timer.clearInterval).toHaveBeenCalledWith(manual.handle);
  });
});
