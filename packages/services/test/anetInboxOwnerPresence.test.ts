import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ANetInboxClient } from "../src/anet-inbox/inboxClient.js";
import { createANetInboxService } from "../src/anet-inbox/anetInboxService.js";
import {
  createANetInboxOneLink,
  type ANetInboxOneLink,
  type ANetInboxOneLinkOptions,
} from "../src/anet-inbox/oneLink.js";
import {
  awayAfterOf,
  DEFAULT_AWAY_AFTER_S,
  ownerPresentOf,
  type ANetInboxOwnerActivity,
} from "../src/anet-inbox/ownerPresence.js";
import type { ServiceLogger } from "../src/logger/serviceLogger.js";

/* The owner's presence for ANet Inbox (ANet One 5.0.1): the input idle time and the lock state
   from Main, the Inbox's away threshold, POST /v1/presence, and window presence that counts only
   while the owner is present. Against a fake local interface; nothing connects to a real Inbox. */

const silent: ServiceLogger = {
  debug: () => undefined,
  info: () => undefined,
  warn: () => undefined,
  error: () => undefined,
} as unknown as ServiceLogger;

describe("away threshold and presence rule", () => {
  it("reads away_after_s and falls back to the Inbox's default", () => {
    expect(awayAfterOf({ away_after_s: 300 })).toBe(300);
    expect(awayAfterOf({ away_after_s: 0 })).toBe(0);
    expect(awayAfterOf({})).toBe(DEFAULT_AWAY_AFTER_S);
    expect(awayAfterOf({ away_after_s: "300" })).toBe(120);
    expect(awayAfterOf({ away_after_s: 1.5 })).toBe(120);
    expect(awayAfterOf({ away_after_s: -1 })).toBe(120);
    expect(awayAfterOf({ away_after_s: 86_401 })).toBe(120);
    expect(awayAfterOf(null)).toBe(120);
  });

  it("counts the owner present only unlocked and below the threshold", () => {
    const at = 1_000_000;
    const sample = (idleS: number, locked = false): ANetInboxOwnerActivity => ({
      idleS,
      locked,
      at,
    });
    expect(ownerPresentOf(null, 120, at)).toBe(false);
    expect(ownerPresentOf(sample(5), 120, at)).toBe(true);
    expect(ownerPresentOf(sample(5, true), 120, at)).toBe(false);
    expect(ownerPresentOf(sample(119), 120, at)).toBe(true);
    expect(ownerPresentOf(sample(120), 120, at)).toBe(false);
    // The idle time grows with the age of the sample.
    expect(ownerPresentOf(sample(110), 120, at + 9_999)).toBe(true);
    expect(ownerPresentOf(sample(110), 120, at + 10_000)).toBe(false);
    // An old sample counts by its idle time plus its age only, with no cut-off of its own.
    expect(ownerPresentOf(sample(0), 300, at + 299_999)).toBe(true);
    expect(ownerPresentOf(sample(0), 300, at + 300_000)).toBe(false);
    // A sample from the future tells nothing.
    expect(ownerPresentOf(sample(0), 120, at - 1)).toBe(false);
    // With away_after_s 0 input idle does not count, as for the terminal.
    expect(ownerPresentOf(sample(0), 0, at)).toBe(false);
  });
});

interface Call {
  readonly op: string;
  readonly body?: unknown;
}

class FakeInbox {
  readonly calls: Call[] = [];
  policy: Record<string, unknown> | null = { away_after_s: 300 };
  resetTo: Record<string, unknown> = { away_after_s: 120 };
  presenceFailures = 0;

  ops(op: string): unknown[] {
    return this.calls.filter((call) => call.op === op).map((call) => call.body);
  }

  client(): ANetInboxClient {
    const status = {
      inbox: {
        aid: "inbox-1",
        name: "Studio",
        version: "0.4.1",
        contract: "1.3",
        features: ["live", "presence"],
      },
      registered: true,
      transcripts: false,
      tool_output: false,
    };
    return {
      status: async () => ({
        aid: "inbox-1",
        name: "Studio",
        version: "0.4.1",
        devices: [],
        node_up: true,
        contract: "1.3",
        features: ["live", "presence"],
      }),
      oneStatus: async () => status,
      oneHello: async () => status,
      oneProjects: async () => undefined,
      onePresence: async (body: unknown) => {
        this.calls.push({ op: "onePresence", body });
      },
      routing: async () => {
        this.calls.push({ op: "routing" });
        if (!this.policy) throw new Error("connect ECONNREFUSED");
        return this.policy;
      },
      patchRouting: async (patch: Record<string, unknown>) => {
        this.calls.push({ op: "patchRouting", body: patch });
        this.policy = { ...this.policy, ...patch };
        return this.policy;
      },
      resetRouting: async () => {
        this.calls.push({ op: "resetRouting" });
        this.policy = { ...this.resetTo };
        return this.policy;
      },
      ownerPresence: async (body: { present: boolean }) => {
        this.calls.push({ op: "ownerPresence", body });
        if (this.presenceFailures > 0) {
          this.presenceFailures -= 1;
          throw new Error("connect ECONNREFUSED");
        }
        return { present: body.present };
      },
    } as unknown as ANetInboxClient;
  }
}

async function until(check: () => boolean, ms = 2000): Promise<void> {
  const deadline = Date.now() + ms;
  while (!check()) {
    if (Date.now() > deadline) throw new Error("condition not reached");
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

let inbox: FakeInbox;
let link: ANetInboxOneLink | null;
let clock: number;
let activity: { idleS: number; locked: boolean; at: number } | null;
let settings: { enabled: boolean; locale: string | null };

beforeEach(() => {
  inbox = new FakeInbox();
  link = null;
  clock = 1_800_000_000_000;
  activity = { idleS: 3, locked: false, at: clock };
  settings = { enabled: true, locale: "en" };
});

afterEach(() => {
  link?.dispose();
});

/** A new sample from Main, taken now. */
function sample(idleS: number, locked = false): void {
  activity = { idleS, locked, at: clock };
}

function create(overrides: Partial<ANetInboxOneLinkOptions> = {}): ANetInboxOneLink {
  link = createANetInboxOneLink({
    version: "5.0.1",
    readSettings: async () => settings,
    readProjects: async () => [],
    ensureTasksProject: async () => "tasks-project",
    startSession: async () => ({ workspacePath: "/work/web", sessionId: "s1" }),
    readTail: async () => ({ logEpoch: "log-1", rows: [], firstRowId: null }),
    readRowsBefore: async () => [],
    originsPath: null,
    resolveSocket: () => ({ supported: true, socketPath: "/nonexistent/inbox.sock" }),
    socketExists: async () => true,
    createClient: () => inbox.client(),
    logger: silent,
    now: () => clock,
    statusIntervalMs: 60_000,
    presenceIntervalMs: 60_000,
    ownerActivity: () => activity,
    ownerPresenceCheckMs: 10,
    ...overrides,
  });
  return link;
}

describe("owner presence", () => {
  it("reports presence every 30 seconds while present and its end once", async () => {
    const one = create();
    one.start();
    await one.settled();
    await until(() => inbox.ops("ownerPresence").length === 1);
    expect(inbox.ops("routing")).toHaveLength(1);
    expect(inbox.ops("ownerPresence")).toEqual([{ present: true, ttl_s: 45 }]);
    // Not again before 30 seconds.
    clock += 29_000;
    sample(2);
    await pause(60);
    expect(inbox.ops("ownerPresence")).toHaveLength(1);
    clock += 1_000;
    sample(1);
    await until(() => inbox.ops("ownerPresence").length === 2);
    expect(inbox.ops("ownerPresence")[1]).toEqual({ present: true, ttl_s: 45 });
    // The owner leaves: idle reaches the Inbox's threshold (300 s).
    clock += 10_000;
    sample(300);
    await until(() => inbox.ops("ownerPresence").length === 3);
    expect(inbox.ops("ownerPresence")[2]).toEqual({ present: false });
    clock += 60_000;
    sample(360);
    await pause(60);
    expect(inbox.ops("ownerPresence")).toHaveLength(3);
    // Back at the computer.
    sample(0);
    await until(() => inbox.ops("ownerPresence").length === 4);
    expect(inbox.ops("ownerPresence")[3]).toEqual({ present: true, ttl_s: 45 });
  });

  it("ends presence when the screen locks, and counts the idle time since the sample", async () => {
    inbox.policy = { away_after_s: 120 };
    const one = create();
    one.start();
    await one.settled();
    await until(() => inbox.ops("ownerPresence").length === 1);
    sample(3, true);
    await until(() => inbox.ops("ownerPresence").length === 2);
    expect(inbox.ops("ownerPresence")[1]).toEqual({ present: false });
    sample(100);
    await until(() => inbox.ops("ownerPresence").length === 3);
    expect(inbox.ops("ownerPresence")[2]).toEqual({ present: true, ttl_s: 45 });
    // No new sample: the owner becomes absent once the sample's idle plus its age reaches 120 s.
    clock += 19_000;
    await pause(60);
    expect(inbox.ops("ownerPresence")).toHaveLength(3);
    clock += 1_000;
    await until(() => inbox.ops("ownerPresence").length === 4);
    expect(inbox.ops("ownerPresence")[3]).toEqual({ present: false });
  });

  it("keeps a delayed sample until its idle time plus its age reaches the threshold", async () => {
    // Main's samples may be delayed (a background application); only the threshold counts.
    const one = create();
    one.start();
    await one.settled();
    await until(() => inbox.ops("ownerPresence").length === 1);
    // No sample for 90 seconds: the owner is still present (idle 3 s plus 90 s of age).
    clock += 90_000;
    await until(() => inbox.ops("ownerPresence").length === 2);
    expect(inbox.ops("ownerPresence")).toEqual([
      { present: true, ttl_s: 45 },
      { present: true, ttl_s: 45 },
    ]);
    // Idle 3 s plus 297 s of age reaches the Inbox's 300 s.
    clock += 207_000;
    await until(() => inbox.ops("ownerPresence").length === 3);
    expect(inbox.ops("ownerPresence")[2]).toEqual({ present: false });
  });

  it("uses 120 seconds when the policy cannot be read", async () => {
    inbox.policy = null;
    sample(119);
    const one = create();
    one.start();
    await one.settled();
    await until(() => inbox.ops("ownerPresence").length === 1);
    expect(inbox.ops("ownerPresence")[0]).toEqual({ present: true, ttl_s: 45 });
    sample(120);
    await until(() => inbox.ops("ownerPresence").length === 2);
    expect(inbox.ops("ownerPresence")[1]).toEqual({ present: false });
  });

  it("reads the threshold again after a policy change made in ANet One", async () => {
    sample(100);
    const one = create();
    const service = createANetInboxService({
      resolveSocket: () => ({ supported: true, socketPath: "/nonexistent/inbox.sock" }),
      socketExists: async () => true,
      createClient: () => inbox.client(),
      logger: silent,
      oneLink: one,
    });
    one.start();
    await one.settled();
    await until(() => inbox.ops("ownerPresence").length === 1);
    await until(() => inbox.ops("routing").length === 1);
    // Restore defaults with an away threshold of 60 s: idle 100 s is now away.
    inbox.resetTo = { away_after_s: 60 };
    await service.resetRouting();
    await until(() => inbox.ops("routing").length === 2);
    await until(() => inbox.ops("ownerPresence").length === 2);
    expect(inbox.ops("ownerPresence")[1]).toEqual({ present: false });
  });

  it("tries a failed report again", async () => {
    inbox.presenceFailures = 1;
    const one = create();
    one.start();
    await one.settled();
    await until(() => inbox.ops("ownerPresence").length === 2);
    expect(inbox.ops("ownerPresence")).toEqual([
      { present: true, ttl_s: 45 },
      { present: true, ttl_s: 45 },
    ]);
    await pause(60);
    expect(inbox.ops("ownerPresence")).toHaveLength(2);
  });

  it("tries a failed absent report again", async () => {
    const one = create();
    one.start();
    await one.settled();
    await until(() => inbox.ops("ownerPresence").length === 1);
    inbox.presenceFailures = 1;
    sample(3, true);
    await until(() => inbox.ops("ownerPresence").length === 3);
    expect(inbox.ops("ownerPresence")).toEqual([
      { present: true, ttl_s: 45 },
      { present: false },
      { present: false },
    ]);
    await pause(60);
    expect(inbox.ops("ownerPresence")).toHaveLength(3);
  });

  it("reports presence again when the owner returns before a failed absent report got through", async () => {
    const one = create();
    one.start();
    await one.settled();
    await until(() => inbox.ops("ownerPresence").length === 1);
    // The absent report fails and the owner is back before the next evaluation: the earlier
    // present report is still in force at the Inbox and is renewed on its own schedule.
    inbox.presenceFailures = 1;
    sample(3, true);
    await until(() => inbox.ops("ownerPresence").length === 2);
    sample(0);
    await pause(60);
    expect(inbox.ops("ownerPresence")).toHaveLength(2);
    clock += 30_000;
    sample(0);
    await until(() => inbox.ops("ownerPresence").length === 3);
    expect(inbox.ops("ownerPresence")[2]).toEqual({ present: true, ttl_s: 45 });
  });

  it("reports windows as visible only while the owner is present", async () => {
    const one = create();
    one.start();
    await one.settled();
    one.reportPresence({ window: "w1", visible: true, focused: true });
    await until(() => inbox.ops("onePresence").length >= 1);
    expect(inbox.ops("onePresence").at(-1)).toEqual({ visible: true, focus: "" });
    sample(3, true);
    await until(() =>
      inbox.ops("onePresence").some((body) => (body as { visible: boolean }).visible === false),
    );
    // The window stays open; the owner is away, so it is reported hidden.
    one.reportPresence({ window: "w1", visible: true, focused: true });
    await pause(40);
    expect(inbox.ops("onePresence").at(-1)).toEqual({ visible: false, focus: "" });
    sample(0);
    await until(() => (inbox.ops("onePresence").at(-1) as { visible: boolean }).visible === true);
  });

  it("sends no presence of the owner while routing is off", async () => {
    settings = { enabled: false, locale: "en" };
    const one = create();
    one.start();
    await one.settled();
    await pause(60);
    expect(inbox.ops("ownerPresence")).toEqual([]);
    expect(inbox.ops("routing")).toEqual([]);
  });

  it("keeps the window rule of 5.0.0 without the owner's activity", async () => {
    const one = create({ ownerActivity: undefined });
    one.start();
    await one.settled();
    one.reportPresence({ window: "w1", visible: true, focused: true });
    await until(() => inbox.ops("onePresence").length >= 1);
    expect(inbox.ops("onePresence")[0]).toEqual({ visible: true, focus: "" });
    one.policyChanged();
    await pause(60);
    expect(inbox.ops("ownerPresence")).toEqual([]);
    expect(inbox.ops("routing")).toEqual([]);
  });

  it("keeps the window rule of 5.0.0 while no sample has arrived (Linux)", async () => {
    // The desktop Host injects the resolver on every platform; where Main reads no activity
    // it returns null.
    activity = null;
    const one = create();
    one.start();
    await one.settled();
    one.reportPresence({ window: "w1", visible: true, focused: true });
    await until(() => inbox.ops("onePresence").length >= 1);
    expect(inbox.ops("onePresence")).toEqual([{ visible: true, focus: "" }]);
    one.policyChanged();
    await pause(60);
    expect(inbox.ops("onePresence")).toEqual([{ visible: true, focus: "" }]);
    expect(inbox.ops("ownerPresence")).toEqual([]);
    expect(inbox.ops("routing")).toEqual([]);
    // A first sample (a monitor that starts late) brings the owner's rule.
    sample(3, true);
    await until(() => inbox.ops("routing").length === 1);
    await until(() =>
      inbox.ops("onePresence").some((body) => (body as { visible: boolean }).visible === false),
    );
    sample(0);
    await until(() => inbox.ops("ownerPresence").length === 1);
    expect(inbox.ops("ownerPresence")).toEqual([{ present: true, ttl_s: 45 }]);
  });

  it("stops reporting when the Inbox goes away", async () => {
    let installed = true;
    const one = create({ socketExists: async () => installed, statusIntervalMs: 20 });
    one.start();
    await one.settled();
    await until(() => inbox.ops("ownerPresence").length === 1);
    installed = false;
    await pause(60);
    const count = inbox.ops("ownerPresence").length;
    clock += 31_000;
    sample(0);
    await pause(60);
    expect(inbox.ops("ownerPresence")).toHaveLength(count);
  });
});

describe("the service and the link", () => {
  it("tells the link when the routing policy was saved", async () => {
    const policyChanged = vi.fn();
    const fakeLink = { policyChanged } as unknown as ANetInboxOneLink;
    const service = createANetInboxService({
      resolveSocket: () => ({ supported: true, socketPath: "/nonexistent/inbox.sock" }),
      socketExists: async () => true,
      createClient: () => inbox.client(),
      logger: silent,
      oneLink: fakeLink,
    });
    await service.resetRouting();
    expect(policyChanged).toHaveBeenCalledTimes(1);
  });
});
