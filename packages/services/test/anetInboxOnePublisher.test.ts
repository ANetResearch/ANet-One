import { describe, expect, it, vi } from "vitest";
import type { ConversationRow, SessionSummary } from "@anet-one/shared/anet-one-protocol-v4";
import type { ANetInboxOneApi } from "../src/anet-inbox/oneClient.js";
import type { WireOneEntries, WireOneSession } from "../src/anet-inbox/oneWire.js";
import {
  createTranscriptPublisher,
  type TranscriptPublisherOptions,
} from "../src/anet-inbox/transcriptPublisher.js";

/* Copies of ANet One's sessions in the Inbox (contract 1.3): deletion only when the persisted
   facts confirm it, Inbox keys that outlive the copies, the task of a copy after its work ends,
   and gaps between two copies of a busy conversation. A fake Inbox client records the calls. */

const workspace = { workspacePath: "/work/web" };
const target = { ...workspace, sessionId: "s1" };

function summary(sessionId: string, value: Partial<SessionSummary> = {}): SessionSummary {
  return {
    sessionId,
    workspaceId: "/work/web",
    title: "Session",
    phase: "running",
    sessionEnded: false,
    hasBackgroundWork: false,
    lastActivityAt: Date.now(),
    createdAt: Date.now() - 1000,
    ...value,
  } as SessionSummary;
}

function textRow(rowId: number, kind = "assistantText"): ConversationRow {
  return {
    rowId,
    turnId: "turn-1",
    createdAt: 1_796_800_000_000 + rowId,
    createdAtSeq: rowId,
    kind,
    text: `row ${rowId}`,
    ...(kind === "userInput" ? { origin: "realUser" } : { state: "complete" }),
  } as unknown as ConversationRow;
}

function rowsFrom(first: number, last: number): ConversationRow[] {
  const rows: ConversationRow[] = [];
  for (let id = first; id <= last; id += 1)
    rows.push(textRow(id, id === 1 ? "userInput" : undefined));
  return rows;
}

class FakeClient {
  readonly sessions: WireOneSession[] = [];
  readonly entries: { key: string; body: WireOneEntries }[] = [];
  readonly deleted: string[] = [];
  transcripts = true;

  api(): ANetInboxOneApi {
    const reply = (key: string) => ({
      session: key,
      ref: `inbox/${key}`,
      epoch: "x",
      rev: 1,
      transcripts: this.transcripts,
      tool_output: false,
      full: false,
      stored: 0,
    });
    return {
      onePublishSession: async (body: WireOneSession) => {
        this.sessions.push(body);
        return reply(`k-${body.session}`);
      },
      onePublishEntries: async (key: string, body: WireOneEntries) => {
        this.entries.push({ key, body });
        return reply(key);
      },
      oneDeleteSession: async (key: string) => {
        this.deleted.push(key);
      },
    } as unknown as ANetInboxOneApi;
  }
}

async function until(check: () => boolean, ms = 2000): Promise<void> {
  const deadline = Date.now() + ms;
  while (!check()) {
    if (Date.now() > deadline) throw new Error("condition not reached");
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 40));

function create(fake: FakeClient, overrides: Partial<TranscriptPublisherOptions> = {}) {
  let rows: ConversationRow[] = [textRow(1, "userInput")];
  const before = vi.fn(async (_target: unknown, beforeRowId: number, limit: number) =>
    rows.filter((row) => row.rowId < beforeRowId).slice(-limit),
  );
  const publisher = createTranscriptPublisher({
    client: () => fake.api(),
    readTail: async () => ({
      logEpoch: "log-1",
      rows: rows.slice(-60),
      firstRowId: rows[0]?.rowId ?? null,
    }),
    readRowsBefore: before,
    intervalMs: 0,
    missingGraceMs: 10,
    retryMs: 10,
    ...overrides,
  });
  publisher.setWanted(true, false);
  return {
    publisher,
    before,
    setRows: (next: ConversationRow[]) => {
      rows = next;
    },
  };
}

describe("deletion of copies", () => {
  it("keeps the copies when the runtime stops and its index empties", async () => {
    const fake = new FakeClient();
    const confirmGone = vi.fn(async () => {
      throw Object.assign(new Error("runtime unavailable"), { code: "runtime_unavailable" });
    });
    const { publisher } = create(fake, { confirmGone });
    publisher.sessionsChanged(workspace, [summary("s1")]);
    await until(() => fake.entries.length === 1);
    // The observer of a runtime that stopped publishes an empty index.
    publisher.sessionsChanged(workspace, []);
    await until(() => confirmGone.mock.calls.length === 1);
    await settle();
    expect(fake.deleted).toEqual([]);
    publisher.dispose();
  });

  it("keeps a session that still exists and does not look it up again", async () => {
    const fake = new FakeClient();
    const confirmGone = vi.fn(async () => new Set<string>());
    const { publisher } = create(fake, { confirmGone });
    publisher.sessionsChanged(workspace, [summary("s1")]);
    await until(() => fake.entries.length === 1);
    publisher.sessionsChanged(workspace, []);
    await until(() => confirmGone.mock.calls.length === 1);
    publisher.sessionsChanged(workspace, []);
    await settle();
    expect(confirmGone).toHaveBeenCalledTimes(1);
    expect(fake.deleted).toEqual([]);
    publisher.dispose();
  });

  it("deletes a copy confirmed deleted, even with a clock that does not move", async () => {
    const fake = new FakeClient();
    const confirmGone = vi.fn(async (_workspace: unknown, ids: readonly string[]) => new Set(ids));
    // A timer may fire before the wall clock says the grace has passed: no second comparison.
    const { publisher } = create(fake, { confirmGone, now: () => 1_000 });
    publisher.sessionsChanged(workspace, [summary("s1", { lastActivityAt: 1_000 })]);
    await until(() => fake.entries.length === 1);
    publisher.sessionsChanged(workspace, []);
    await until(() => fake.deleted.length === 1);
    expect(fake.deleted).toEqual(["k-s1"]);
    expect(confirmGone.mock.calls[0]![1]).toEqual(["s1"]);
    publisher.dispose();
  });

  it("deletes the copy of a session forgotten by a reset", async () => {
    const fake = new FakeClient();
    const confirmGone = vi.fn(async (_workspace: unknown, ids: readonly string[]) => new Set(ids));
    const { publisher } = create(fake, { confirmGone });
    publisher.sessionsChanged(workspace, [summary("s1"), summary("s2")]);
    await until(() => fake.entries.length === 2);
    publisher.reset();
    publisher.setWanted(true, false);
    // s1 is deleted later; the index lists only s2.
    publisher.sessionsChanged(workspace, [summary("s2")]);
    await until(() => fake.deleted.length === 1);
    expect(fake.deleted).toEqual(["k-s1"]);
    expect(confirmGone.mock.calls.at(-1)![1]).toEqual(["s1"]);
    publisher.dispose();
  });

  it("deletes nothing without a way to confirm", async () => {
    const fake = new FakeClient();
    const { publisher } = create(fake);
    publisher.sessionsChanged(workspace, [summary("s1")]);
    await until(() => fake.entries.length === 1);
    publisher.sessionsChanged(workspace, []);
    await settle();
    expect(fake.deleted).toEqual([]);
    publisher.dispose();
  });
});

describe("the task of a copy", () => {
  it("follows the task routing again once the linked work has ended", async () => {
    const fake = new FakeClient();
    let routed: string | null = null;
    const { publisher } = create(fake, { taskOf: () => routed });
    publisher.linkTask(target, "t-work", "k-s1");
    await until(() => fake.sessions.length >= 1);
    expect(fake.sessions.at(-1)!.task).toBe("t-work");
    publisher.unlinkTask(target);
    routed = "t-router";
    publisher.sessionsChanged(workspace, [summary("s1", { lastActivityAt: Date.now() + 10 })]);
    await until(() => fake.sessions.at(-1)!.task === "t-router");
    publisher.dispose();
  });
});

describe("the parent of a copy", () => {
  it("sends a subtask with its parent task and a top-level session without one", async () => {
    const fake = new FakeClient();
    const parentOf = (session: { sessionId: string }) =>
      session.sessionId === "child" ? { ...workspace, sessionId: "s1" } : null;
    const { publisher } = create(fake, { parentOf });
    publisher.sessionsChanged(workspace, [summary("s1"), summary("child")]);
    await until(() => fake.sessions.length >= 2);
    const child = fake.sessions.find(
      (session) =>
        session.session === publisher.tokensOf({ ...workspace, sessionId: "child" }).session,
    );
    const top = fake.sessions.find(
      (session) => session.session === publisher.tokensOf(target).session,
    );
    expect(child?.parent).toEqual(publisher.tokensOf(target));
    expect(top && "parent" in top).toBe(false);
    publisher.dispose();
  });
});

describe("gaps between two copies", () => {
  it("reads back to the last row sent when the tail moved past it", async () => {
    const fake = new FakeClient();
    const { publisher, setRows } = create(fake);
    setRows(rowsFrom(1, 3));
    publisher.sessionsChanged(workspace, [summary("s1")]);
    await until(() => fake.entries.length === 1);
    expect(fake.entries[0]!.body.entries.map((entry) => entry.seq)).toEqual([1, 2, 3]);
    // 120 rows more: the tail of 60 starts at row 64.
    setRows(rowsFrom(1, 123));
    publisher.sessionsChanged(workspace, [summary("s1", { lastActivityAt: Date.now() + 10 })]);
    await until(() => fake.entries.length === 2);
    const second = fake.entries[1]!.body;
    expect(second.full).toBeUndefined();
    const seqs = second.entries.map((entry) => entry.seq);
    expect(seqs[0]).toBe(4);
    expect(seqs.at(-1)).toBe(123);
    expect(seqs).toHaveLength(120);
    expect(second.removed).toBeUndefined();
    publisher.dispose();
  });

  it("copies in full when it is too far behind", async () => {
    const fake = new FakeClient();
    const { publisher, setRows } = create(fake);
    setRows(rowsFrom(1, 3));
    publisher.sessionsChanged(workspace, [summary("s1")]);
    await until(() => fake.entries.length === 1);
    setRows(rowsFrom(1, 1000));
    publisher.sessionsChanged(workspace, [summary("s1", { lastActivityAt: Date.now() + 10 })]);
    await until(() => fake.entries.length >= 2);
    expect(fake.entries[1]!.body.full).toBe(true);
    publisher.dispose();
  });
});
