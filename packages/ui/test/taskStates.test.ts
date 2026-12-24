import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { isOwnInboxAsk } from "@/anet-link/domain/taskList.js";
import {
  deriveTaskState,
  isOwnInboxRequest,
  localRequestCountOf,
  needsYouCount,
  type InboxAskRef,
  type LocalRequestCounts,
  type TaskStateInput,
  type TaskStateView,
} from "@/task-list/index.js";

// The same file is the test input of ANet Hi (HiCoreTests/Fixtures/task-states.json); a change to
// the rules changes both files in the same release.
const FIXTURE = path.join(__dirname, "fixtures/task-states.json");

interface TaskStatesFixture {
  readonly version: number;
  readonly states: readonly {
    readonly name: string;
    readonly input: TaskStateInput;
    readonly expect: TaskStateView;
  }[];
  readonly desktopCount: readonly {
    readonly name: string;
    readonly local: readonly LocalRequestCounts[];
    readonly asks: readonly InboxAskRef[];
    readonly expect: number;
  }[];
  readonly phoneCount: readonly unknown[];
}

const fixture = JSON.parse(fs.readFileSync(FIXTURE, "utf8")) as TaskStatesFixture;

describe("task states fixture", () => {
  it("is version 1 and has every section", () => {
    expect(fixture.version).toBe(1);
    expect(fixture.states.length).toBeGreaterThan(0);
    expect(fixture.desktopCount.length).toBeGreaterThan(0);
    expect(fixture.phoneCount.length).toBeGreaterThan(0);
  });

  for (const row of fixture.states) {
    it(`state: ${row.name}`, () => {
      expect(deriveTaskState(row.input)).toEqual(row.expect);
    });
  }

  for (const row of fixture.desktopCount) {
    it(`desktop count: ${row.name}`, () => {
      expect(needsYouCount(row.local, row.asks).count).toBe(row.expect);
    });
  }

  it("splits the desktop count into its local and Inbox parts", () => {
    const [row] = fixture.desktopCount;
    expect(needsYouCount(row.local, row.asks)).toEqual({ count: 5, localCount: 3, inboxCount: 2 });
  });
});

describe("deriveTaskState", () => {
  it("lets an open request win over every other fact", () => {
    for (const outcome of ["ok", "error", "stopped", "interrupted", null] as const) {
      expect(
        deriveTaskState({ openRequests: 3, running: true, outcome, canContinue: true }),
      ).toEqual({ state: "needs-you", canContinue: false });
    }
  });

  it("reports Working while a turn runs, whatever the last outcome", () => {
    expect(
      deriveTaskState({ openRequests: 0, running: true, outcome: "error", canContinue: true }),
    ).toEqual({ state: "working", canContinue: false });
  });

  it("reports Failed without Can continue when the work cannot resume", () => {
    expect(
      deriveTaskState({ openRequests: 0, running: false, outcome: "stopped", canContinue: false }),
    ).toEqual({ state: "failed", canContinue: false });
  });
});

describe("needsYouCount", () => {
  const ask = (overrides: Partial<InboxAskRef>): InboxAskRef => ({
    id: "a",
    open: true,
    expired: false,
    inbox: "aid1",
    thread: null,
    ...overrides,
  });

  it("is zero without tasks or requests", () => {
    expect(needsYouCount([], [])).toEqual({ count: 0, localCount: 0, inboxCount: 0 });
  });

  it("uses the summary counts when present and the pending interactions otherwise", () => {
    expect(
      localRequestCountOf({
        archived: false,
        permissionCount: 2,
        userInputCount: 0,
        pendingInteractions: 7,
      }),
    ).toBe(2);
    expect(
      localRequestCountOf({
        archived: false,
        permissionCount: null,
        userInputCount: null,
        pendingInteractions: 2,
      }),
    ).toBe(2);
    expect(
      localRequestCountOf({
        archived: false,
        permissionCount: 1,
        userInputCount: null,
        pendingInteractions: 4,
      }),
    ).toBe(1);
  });

  it("never counts archived tasks or negative values", () => {
    expect(
      localRequestCountOf({
        archived: true,
        permissionCount: 1,
        userInputCount: 1,
        pendingInteractions: 1,
      }),
    ).toBe(0);
    expect(
      localRequestCountOf({
        archived: false,
        permissionCount: -1,
        userInputCount: Number.NaN,
        pendingInteractions: 3,
      }),
    ).toBe(0);
  });

  it("counts a bridged permission once, as the local request", () => {
    const local: LocalRequestCounts[] = [
      { archived: false, permissionCount: 1, userInputCount: 0, pendingInteractions: 0 },
    ];
    // With the bridge on, the Inbox holds a copy in the thread of the local task.
    expect(needsYouCount(local, [ask({ inbox: "", thread: "anet-one:s1" })]).count).toBe(1);
    // With the bridge off, there is no copy.
    expect(needsYouCount(local, []).count).toBe(1);
  });

  it("counts requests of this computer's Inbox that belong to other agents", () => {
    expect(needsYouCount([], [ask({ inbox: "", thread: "agent-x" })]).inboxCount).toBe(1);
    expect(needsYouCount([], [ask({ inbox: "", thread: null })]).inboxCount).toBe(1);
    expect(needsYouCount([], [ask({ inbox: "", thread: "anet-one-other" })]).inboxCount).toBe(1);
  });
});

describe("own Inbox copies", () => {
  const cases: { inbox: string; thread: string | null }[] = [
    { inbox: "", thread: "anet-one" },
    { inbox: "", thread: "anet-one:s1" },
    { inbox: "", thread: "anet-one-other" },
    { inbox: "", thread: "agent-x" },
    { inbox: "", thread: null },
    { inbox: "aid9", thread: "anet-one" },
    { inbox: "aid9", thread: "anet-one:s1" },
    { inbox: "aid9", thread: null },
  ];

  it("follows the same rule in task-list and anet-link", () => {
    for (const item of cases) {
      expect(isOwnInboxRequest(item)).toBe(isOwnInboxAsk(item));
    }
    expect(cases.filter((item) => isOwnInboxRequest(item))).toEqual([
      { inbox: "", thread: "anet-one" },
      { inbox: "", thread: "anet-one:s1" },
    ]);
  });
});
