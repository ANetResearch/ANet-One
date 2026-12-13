import { readFileSync, statSync } from "node:fs";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { createRequire } from "node:module";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createANetInboxService } from "../src/anet-inbox/anetInboxService.js";
import type { IANetInboxService } from "../src/anet-inbox/contract.js";
import type { ANetInboxClient } from "../src/anet-inbox/inboxClient.js";
import { createANetInboxLogStore } from "../src/anet-inbox/logStore.js";
import {
  createLogStoreOperations,
  recordingSessionOperations,
  type ANetInboxLogStore,
} from "../src/anet-inbox/logStoreOperations.js";
import {
  ANET_LOG_SYNC_CHANGED_MS,
  ANET_LOG_SYNC_OPEN_MS,
  ANET_LOG_SYNC_REMOTE_OPEN_MS,
  createANetInboxLogSync,
  type ANetInboxLogSyncOptions,
} from "../src/anet-inbox/logSync.js";
import { logStoreLimitMbOf } from "../src/anet-inbox/logStoreContract.js";
import { scopeANetInboxServiceForRemoteControl } from "../src/anet-inbox/remoteControl.js";
import { getConversationLogStorePath, isConversationLogStoreFile } from "../src/paths.js";
import type {
  ANetInboxSession,
  ANetInboxSessionTurn,
  ANetInboxTranscriptEntry,
  ANetInboxTranscriptPage,
  IANetInboxSessionOperations,
} from "../src/anet-inbox/sessionContract.js";
import type { ServiceLogger } from "../src/logger/serviceLogger.js";

/* The conversation log store (specs/anet-inbox-link.md, "Conversation log store"): an SQLite file
   in a temporary directory holding sessions, turns, transcript entries and expanded tool entries of
   this computer and the owner's other computers; the sync cursor, eviction of the oldest data at the
   limit (measured on disk, with the WAL), deleted text gone from the files, owner-only permissions,
   deletion on transcript_off, sessions_off and computer removal, the limit 0 that turns everything
   off, and the background schedule and its lease against plain fake Inbox operations. No real Inbox
   is contacted. */

const NOW = 1_796_800_300;
const SERVER = `bafy${"s".repeat(55)}`;
const OTHER = `bafy${"o".repeat(55)}`;
const MB = 1024 * 1024;

function fakeLogger(): ServiceLogger {
  return { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() };
}

function session(overrides: Partial<ANetInboxSession> = {}): ANetInboxSession {
  return {
    id: "s-aaaaaaaaaaaaaaaa",
    thread: "claude:anet-card",
    app: "claude-code",
    agent: "Claude Code",
    host: "Claude Code (Linux)",
    label: "anet-card",
    title: "Fix the flash script",
    state: "working",
    started: NOW - 3_600,
    updated: NOW - 30,
    turns: 2,
    task: "t-2",
    waiting: [],
    last: null,
    transcript: true,
    resumable: false,
    ...overrides,
  };
}

function turn(n: number, overrides: Partial<ANetInboxSessionTurn> = {}): ANetInboxSessionTurn {
  return {
    task: `t-${n}`,
    n,
    title: `Turn ${n}`,
    prompt: `Prompt ${n}`,
    origin: "owner",
    state: "done",
    started: NOW - 1_000 + n,
    ended: NOW - 900 + n,
    result: `Result ${n}`,
    steps: [],
    waiting: [],
    ...overrides,
  };
}

function entry(seq: number, text = `Entry ${seq}`): ANetInboxTranscriptEntry {
  return {
    seq,
    at: NOW - 100 + seq,
    turn: 1,
    role: "agent",
    text,
    cut: false,
    tool: null,
    sub: false,
  };
}

function page(
  seqs: number[],
  more = false,
  text?: (seq: number) => string,
): ANetInboxTranscriptPage {
  const entries = seqs.map((seq) => entry(seq, text?.(seq)));
  return { entries, first: seqs[0] ?? null, last: seqs.at(-1) ?? null, more };
}

let dir: string;
const stores: ANetInboxLogStore[] = [];

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "anet-inbox-log-store-"));
});

afterEach(async () => {
  for (const store of stores.splice(0)) store.close();
  await rm(dir, { recursive: true, force: true });
});

function openStore(
  limitBytes = 100 * MB,
  name = "logs.sqlite",
  now: () => number = () => NOW,
): ANetInboxLogStore {
  const store = createANetInboxLogStore({
    path: join(dir, "anet-inbox", name),
    limitBytes,
    logger: fakeLogger(),
    now,
  });
  stores.push(store);
  return store;
}

/** The database file and its WAL and shared-memory files, as bytes. */
function filesOf(name = "logs.sqlite"): Buffer {
  const path = join(dir, "anet-inbox", name);
  return Buffer.concat(
    ["", "-wal", "-shm"].map((suffix) => {
      try {
        return readFileSync(`${path}${suffix}`);
      } catch {
        return Buffer.alloc(0);
      }
    }),
  );
}

/** Bytes on disk: the database file, its WAL and shared-memory file. */
function diskBytes(name = "logs.sqlite"): number {
  return filesOf(name).length;
}

describe("the store", () => {
  it("keeps sessions, turns and entries per computer and reads them back, newest first", () => {
    const store = openStore();
    store.putSessions("", [session(), session({ id: "s-old", updated: NOW - 9_000 })], NOW - 5);
    store.putSessions(SERVER, [session({ id: "s-server", title: "On the server" })], NOW - 50);
    store.putSessionDetail(
      "",
      { session: session(), turns: [turn(2), turn(1)], more: false },
      null,
      NOW - 4,
    );
    store.putTranscriptPage(
      "",
      session().id,
      page([10, 11, 12]),
      { before: null, after: null },
      NOW - 3,
    );

    const local = store.readSessions("");
    expect(local.sessions.map((item) => item.id)).toEqual(["s-aaaaaaaaaaaaaaaa", "s-old"]);
    expect(local.syncedAt).toBe(NOW - 5);
    expect(store.readSessions(SERVER).sessions.map((item) => item.title)).toEqual([
      "On the server",
    ]);
    expect(store.readSessions(OTHER)).toEqual({ sessions: [], syncedAt: null });

    const detail = store.readSession("", session().id, null, 20);
    expect(detail?.turns.map((item) => item.n)).toEqual([2, 1]);
    expect(detail?.more).toBe(false);
    const transcript = store.readTranscript("", session().id, null, 200);
    expect(transcript?.page).toMatchObject({ first: 10, last: 12, more: false });
    expect(transcript?.syncedAt).toBe(NOW - 3);
    expect(store.storedInboxes().sort()).toEqual(["", SERVER].sort());
    expect(store.status()).toMatchObject({
      enabled: true,
      sessions: 3,
      computers: 2,
      failure: null,
    });
    expect(store.status().usedBytes).toBeGreaterThan(0);
  });

  it("advances the sync cursor with after pages and never leaves a gap", () => {
    const store = openStore();
    const id = session().id;
    store.putTranscriptPage("", id, page([10, 11, 12], true), { before: null, after: null }, NOW);
    expect(store.syncStateOf("", id).transcriptLast).toBe(12);
    store.putTranscriptPage("", id, page([13, 14]), { before: null, after: 12 }, NOW);
    expect(store.syncStateOf("", id).transcriptLast).toBe(14);
    // Older entries that touch the stored ones are kept, and say whether still older ones exist.
    store.putTranscriptPage("", id, page([7, 8, 9], false), { before: 10, after: null }, NOW);
    const all = store.readTranscript("", id, null, 200)!.page;
    expect(all.entries.map((item) => item.seq)).toEqual([7, 8, 9, 10, 11, 12, 13, 14]);
    expect(all.more).toBe(false);
    // A page that would leave a hole below the stored entries is not kept.
    store.putTranscriptPage("", id, page([1, 2], true), { before: 3, after: null }, NOW);
    expect(store.readTranscript("", id, null, 200)!.page.first).toBe(7);
    // A newest page that does not overlap replaces the stored entries.
    store.putTranscriptPage("", id, page([40, 41], true), { before: null, after: null }, NOW);
    const replaced = store.readTranscript("", id, null, 200)!.page;
    expect(replaced.entries.map((item) => item.seq)).toEqual([40, 41]);
    expect(replaced.more).toBe(true);
    // An after page beyond the stored range replaces as well.
    store.putTranscriptPage("", id, page([90]), { before: null, after: 80 }, NOW);
    expect(store.readTranscript("", id, null, 200)!.page.entries.map((item) => item.seq)).toEqual([
      90,
    ]);
    // Reads page backwards with before.
    store.putTranscriptPage("", id, page([91, 92, 93]), { before: null, after: 90 }, NOW);
    const older = store.readTranscript("", id, 92, 1)!.page;
    expect(older.entries.map((item) => item.seq)).toEqual([91]);
    expect(older.more).toBe(true);
  });

  it("keeps the tool entries the owner expanded", () => {
    const store = openStore();
    const detail = { seq: 11, input: "go test ./...", inputCut: false, diff: null, output: null };
    store.putEntryDetail("", session().id, detail);
    expect(store.readEntryDetail("", session().id, 11)).toEqual(detail);
    expect(store.readEntryDetail("", session().id, 12)).toBeNull();
  });

  it("removes the oldest sessions first, then the oldest entries of the last one, within the limit on disk", () => {
    const store = openStore(MB);
    const big = (seq: number) => `${seq}:${"x".repeat(3_900)}`;
    const seqs = (count: number) => Array.from({ length: count }, (_, offset) => offset + 1);
    const ids = ["s-1", "s-2", "s-3"];
    ids.forEach((id, index) => {
      store.putSessions("", [session({ id, updated: NOW - 1_000 + index })], NOW);
      store.putTranscriptPage(
        "",
        id,
        page(seqs(100), false, big),
        { before: null, after: null },
        NOW,
      );
    });
    store.settle();
    // The limit bounds the real files (database, WAL, shared memory), and Settings shows them.
    expect(diskBytes()).toBeLessThanOrEqual(MB);
    expect(store.status().usedBytes).toBe(diskBytes());
    // The session updated longest ago went first.
    const left = store.readSessions("").sessions.map((item) => item.id);
    expect(left).not.toContain("s-1");
    expect(left).toContain("s-3");

    // One session alone over the limit loses its oldest entries and keeps the newest.
    const single = openStore(512 * 1024, "single.sqlite");
    single.putSessions("", [session({ id: "s-only" })], NOW);
    single.putTranscriptPage(
      "",
      "s-only",
      page(seqs(200), false, big),
      { before: null, after: null },
      NOW,
    );
    single.settle();
    const kept = single.readTranscript("", "s-only", null, 200)!.page;
    expect(diskBytes("single.sqlite")).toBeLessThanOrEqual(512 * 1024);
    expect(kept.last).toBe(200);
    expect(kept.first).toBeGreaterThan(1);
    // Older entries exist again (in the Inbox), so the view can page back live.
    expect(kept.more).toBe(true);
  });

  it("remembers evicted sessions, and syncs them again only when they change", async () => {
    let clock = NOW * 1000;
    const store = openStore(512 * 1024);
    const big = (seq: number) => `${seq}:${"x".repeat(3_900)}`;
    const old = session({ id: "s-old", state: "idle", updated: NOW - 9_000 });
    const recent = session({ id: "s-new", state: "idle", updated: NOW - 10 });
    store.putSessions("", [old, recent], NOW);
    const entries = Array.from({ length: 80 }, (_, offset) => offset + 1);
    store.putTranscriptPage(
      "",
      old.id,
      page(entries, false, big),
      { before: null, after: null },
      NOW,
    );
    store.putTranscriptPage(
      "",
      recent.id,
      page(entries, false, big),
      { before: null, after: null },
      NOW,
    );
    store.settle();
    expect(store.syncStateOf("", old.id)).toMatchObject({ evicted: true, final: true });
    expect(store.readSessions("").sessions.map((item) => item.id)).toEqual([recent.id]);
    expect(store.readTranscript("", old.id, null, 200)).toBeNull();
    // Listing it again unchanged does not bring it back.
    store.putSessions("", [old, recent], NOW);
    expect(store.readSessions("").sessions.map((item) => item.id)).toEqual([recent.id]);

    const calls: string[] = [];
    const listed = { sessions: [old, recent] };
    const inbox: ANetInboxLogSyncOptions["inbox"] = {
      ...recordingSessionOperations(
        fakeSessionOperations({
          listSessions: async () => {
            calls.push("sessions");
            return {
              state: "connected",
              supported: true,
              sessions: listed.sessions,
              more: false,
              reason: null,
              explanation: null,
            };
          },
          getSession: async (request) => {
            calls.push(`session ${request.id}`);
            const found = listed.sessions.find((item) => item.id === request.id)!;
            return {
              state: "connected",
              detail: { session: found, turns: [turn(1)], more: false },
              reason: null,
              explanation: null,
            };
          },
          getTranscript: async (request) => {
            calls.push(`transcript ${request.session}`);
            return { state: "connected", page: page([1]), reason: null, explanation: null };
          },
        }),
        store,
      ),
      listComputers: async () => ({ state: "connected", supported: true, computers: [] }),
    };
    const sync = createANetInboxLogSync({ store, inbox, now: () => clock });
    await sync.tick();
    expect(calls.some((call) => call.includes(old.id))).toBe(false);
    // It changes: it is read and kept again.
    listed.sessions = [{ ...old, updated: NOW + 5 }, recent];
    clock += ANET_LOG_SYNC_CHANGED_MS;
    calls.length = 0;
    await sync.tick();
    expect(calls).toContain(`session ${old.id}`);
    expect(store.syncStateOf("", old.id).evicted).toBe(false);
  });

  it("restores an evicted session without the rows its batched deletion had not reached", () => {
    const store = openStore();
    const stale = session({ id: "s-stale", state: "idle", updated: NOW - 9_000 });
    store.putSessions("", [stale], NOW);
    store.putTranscriptPage(
      "",
      stale.id,
      page([1, 2, 3, 4, 5, 6]),
      { before: null, after: null },
      NOW,
    );
    // The store evicted the session and its batched deletion has removed only some rows so far.
    const { DatabaseSync } = createRequire(import.meta.url)(
      "node:sqlite",
    ) as typeof import("node:sqlite");
    const raw = new DatabaseSync(join(dir, "anet-inbox", "logs.sqlite"));
    try {
      raw.prepare("UPDATE sessions SET evicted = 1, data = NULL WHERE id = ?").run(stale.id);
      raw.prepare("DELETE FROM entries WHERE session = ? AND seq IN (1, 2, 3)").run(stale.id);
    } finally {
      raw.close();
    }
    // A changed listing restores it: the leftover entries 4–6 are gone, not shown as a transcript.
    store.putSessions("", [{ ...stale, updated: NOW + 5 }], NOW);
    expect(store.syncStateOf("", stale.id).evicted).toBe(false);
    expect(store.readTranscript("", stale.id, null, 200)?.page.entries ?? []).toEqual([]);

    // The same when new transcript entries arrive for an evicted session.
    const raw2 = new DatabaseSync(join(dir, "anet-inbox", "logs.sqlite"));
    try {
      raw2.prepare("UPDATE sessions SET evicted = 1, data = NULL WHERE id = ?").run(stale.id);
      raw2
        .prepare("INSERT INTO entries (inbox, session, seq, data) VALUES ('', ?, 9, ?)")
        .run(stale.id, JSON.stringify(entry(9)));
    } finally {
      raw2.close();
    }
    store.putTranscriptPage("", stale.id, page([20, 21]), { before: null, after: null }, NOW);
    expect(
      store.readTranscript("", stale.id, null, 200)?.page.entries.map((item) => item.seq),
    ).toEqual([20, 21]);
  });

  it("leaves no deleted text in the database or its WAL", () => {
    const marker = "MARKER-7f3a9c41-conversation";
    const store = openStore();
    const secret = (seq: number) => `${marker} ${seq} ${"y".repeat(2_000)}`;
    const many = Array.from({ length: 60 }, (_, offset) => offset + 1);
    store.putSessions(SERVER, [session()], NOW);
    store.putTranscriptPage(
      SERVER,
      session().id,
      page(many, false, secret),
      { before: null, after: null },
      NOW,
    );
    store.putEntryDetail(SERVER, session().id, {
      seq: 3,
      input: `${marker} input`,
      inputCut: false,
      diff: null,
      output: `${marker} output`,
    });
    store.putSessions("", [session({ id: "s-local" })], NOW);
    store.putTranscriptPage("", "s-local", page([1, 2]), { before: null, after: null }, NOW);
    expect(filesOf().includes(marker)).toBe(true);
    // transcript_off on that computer.
    store.purgeTranscripts(SERVER);
    store.settle();
    expect(filesOf().includes(marker)).toBe(false);
    expect(store.readTranscript("", "s-local", null, 200)?.page.last).toBe(2);

    // The computer is removed.
    store.putTranscriptPage(
      SERVER,
      session().id,
      page(many, false, secret),
      { before: null, after: null },
      NOW,
    );
    expect(filesOf().includes(marker)).toBe(true);
    store.purgeComputer(SERVER);
    store.settle();
    expect(filesOf().includes(marker)).toBe(false);

    // Clear.
    store.putTranscriptPage(
      "",
      "s-local",
      page(many, false, secret),
      { before: null, after: null },
      NOW,
    );
    expect(filesOf().includes(marker)).toBe(true);
    store.clear();
    store.settle();
    expect(filesOf().includes(marker)).toBe(false);
    expect(store.readSessions("").sessions).toEqual([]);
  });

  it("is readable by the owner only", () => {
    if (process.platform === "win32") return;
    const store = openStore();
    store.putSessions("", [session()], NOW);
    const path = join(dir, "anet-inbox", "logs.sqlite");
    expect(statSync(path).mode & 0o777).toBe(0o600);
    expect(statSync(`${path}-wal`).mode & 0o777).toBe(0o600);
    expect(statSync(join(dir, "anet-inbox")).mode & 0o777).toBe(0o700);
    expect(store.status().failure).toBeNull();
  });

  it("is not copied when the data directory moves", () => {
    expect(
      getConversationLogStorePath().endsWith(join("anet-inbox", "conversation-logs.sqlite")),
    ).toBe(true);
    for (const suffix of ["", "-wal", "-shm", "-journal"]) {
      expect(isConversationLogStoreFile(`anet-inbox/conversation-logs.sqlite${suffix}`)).toBe(true);
    }
    expect(isConversationLogStoreFile("anet-inbox/other.json")).toBe(false);
    expect(isConversationLogStoreFile("tasks-index.sqlite")).toBe(false);
  });

  it("turns off at limit 0: stored data is deleted, nothing is kept or read", () => {
    const store = openStore();
    store.putSessions("", [session()], NOW);
    store.putTranscriptPage("", session().id, page([1, 2]), { before: null, after: null }, NOW);
    store.setLimit(0);
    expect(store.isEnabled()).toBe(false);
    expect(store.readSessions("")).toEqual({ sessions: [], syncedAt: null });
    store.putSessions("", [session()], NOW);
    expect(store.status()).toMatchObject({ enabled: false, usedBytes: 0, sessions: 0 });
    store.setLimit(MB);
    expect(store.readSessions("").sessions).toEqual([]);
    expect(store.readTranscript("", session().id, null, 200)).toBeNull();
  });

  it("opens again after a failed open, without a restart", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    try {
      const path = join(dir, "anet-inbox", "retry.sqlite");
      // A directory where the database belongs: the open fails.
      await mkdir(path, { recursive: true });
      const store = openStore(MB, "retry.sqlite");
      store.putSessions("", [session()], NOW);
      expect(store.status().failure).toBe("failed");
      await rm(path, { recursive: true });
      store.putSessions("", [session()], NOW);
      expect(store.status().failure).toBe("failed");
      vi.setSystemTime(Date.now() + 61_000);
      store.putSessions("", [session()], NOW);
      expect(store.status()).toMatchObject({ failure: null, sessions: 1 });
    } finally {
      vi.useRealTimers();
    }
  });

  it("never waits for another Host while reclaiming: it backs off and truncates the WAL later", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      const marker = "MARKER-busy-reader";
      const store = openStore();
      const text = (seq: number) => `${marker} ${seq} ${"z".repeat(2_000)}`;
      const many = Array.from({ length: 40 }, (_, offset) => offset + 1);
      store.putSessions(SERVER, [session()], NOW);
      store.putTranscriptPage(
        SERVER,
        session().id,
        page(many, false, text),
        { before: null, after: null },
        NOW,
      );
      store.putSessions("", [session({ id: "s-local" })], NOW);
      // Another Host reads inside a transaction: a TRUNCATE checkpoint cannot complete.
      const { DatabaseSync } = createRequire(import.meta.url)(
        "node:sqlite",
      ) as typeof import("node:sqlite");
      const other = new DatabaseSync(join(dir, "anet-inbox", "logs.sqlite"));
      other.exec("BEGIN");
      other.prepare("SELECT COUNT(*) FROM entries").get();
      const started = performance.now();
      store.purgeTranscripts(SERVER);
      store.settle();
      // Bounded: no wait on the other Host's busy handler (formerly about 3 seconds).
      expect(performance.now() - started).toBeLessThan(1_500);
      expect(statSync(join(dir, "anet-inbox", "logs.sqlite-wal")).size).toBeGreaterThan(0);
      other.exec("COMMIT");
      other.close();
      // The next attempt waits at least a second (doubling while the other Host stays busy), not
      // 20 ms, and then truncates the WAL.
      vi.advanceTimersByTime(500);
      expect(statSync(join(dir, "anet-inbox", "logs.sqlite-wal")).size).toBeGreaterThan(0);
      vi.advanceTimersByTime(2_000);
      expect(statSync(join(dir, "anet-inbox", "logs.sqlite-wal")).size).toBe(0);
      expect(filesOf().includes(marker)).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it("reads the limit setting in MB with the default of 100", () => {
    expect(logStoreLimitMbOf(undefined)).toBe(100);
    expect(logStoreLimitMbOf(0)).toBe(0);
    expect(logStoreLimitMbOf(250)).toBe(250);
    expect(logStoreLimitMbOf(-1)).toBe(100);
    expect(logStoreLimitMbOf(1.5)).toBe(100);
  });
});

/** Session operations answering from scripted values. */
function fakeSessionOperations(
  script: Partial<IANetInboxSessionOperations>,
): IANetInboxSessionOperations {
  const missing = async () => {
    throw new Error("not scripted");
  };
  return {
    listSessions: missing,
    getSession: missing,
    getTranscript: missing,
    getTranscriptEntry: missing,
    resumeSession: missing,
    ...script,
  } as IANetInboxSessionOperations;
}

describe("live reads", () => {
  it("are kept as they are read, and the store answers when the Inbox is not reachable", async () => {
    const store = openStore();
    const operations = recordingSessionOperations(
      fakeSessionOperations({
        listSessions: async () => ({
          state: "connected",
          supported: true,
          sessions: [session()],
          more: false,
          reason: null,
          explanation: null,
        }),
        getTranscript: async () => ({
          state: "connected",
          page: page([1, 2, 3]),
          reason: null,
          explanation: null,
        }),
        getTranscriptEntry: async () => ({
          state: "connected",
          entry: { seq: 2, input: "ls", inputCut: false, diff: null, output: "a\nb" },
          reason: null,
          explanation: null,
        }),
      }),
      store,
    );
    await operations.listSessions({ state: "recent" });
    await operations.getTranscript({ session: session().id });
    await operations.getTranscriptEntry({ session: session().id, seq: 2 });
    const stored = createLogStoreOperations(store);
    expect((await stored.readStoredSessions({})).sessions.map((item) => item.id)).toEqual([
      session().id,
    ]);
    expect(
      (await stored.readStoredTranscript({ session: session().id })).transcript?.page.last,
    ).toBe(3);
    expect(
      (await stored.readStoredTranscriptEntry({ session: session().id, seq: 2 })).entry?.output,
    ).toBe("a\nb");
  });

  it("delete a computer's transcripts on transcript_off and all its data on sessions_off", async () => {
    const store = openStore();
    store.putSessions(SERVER, [session()], NOW);
    store.putTranscriptPage(SERVER, session().id, page([1, 2]), { before: null, after: null }, NOW);
    store.putSessions("", [session({ id: "s-local" })], NOW);
    store.putTranscriptPage("", "s-local", page([1]), { before: null, after: null }, NOW);
    let refusal = "transcript_off";
    const operations = recordingSessionOperations(
      fakeSessionOperations({
        getTranscript: async () => ({
          state: "connected",
          page: null,
          reason: refusal,
          explanation: null,
        }),
        listSessions: async () => ({
          state: "connected",
          supported: true,
          sessions: [],
          more: false,
          reason: refusal,
          explanation: null,
        }),
      }),
      store,
    );
    await operations.getTranscript({ computer: SERVER, session: session().id });
    expect(store.readTranscript(SERVER, session().id, null, 200)).toBeNull();
    // The sessions and this computer's transcripts stay.
    expect(store.readSessions(SERVER).sessions).toHaveLength(1);
    expect(store.readTranscript("", "s-local", null, 200)?.page.last).toBe(1);

    refusal = "sessions_off";
    await operations.listSessions({ computer: SERVER, state: "recent" });
    expect(store.readSessions(SERVER).sessions).toEqual([]);
    expect(store.readSessions("").sessions).toHaveLength(1);
  });

  it("delete only a session's transcript when that session is not readable, and the computer's on transcript_off", async () => {
    const store = openStore();
    // ANet Inbox sets transcript per session: false also when that session's file is gone.
    store.putTranscriptPage("", session().id, page([1, 2]), { before: null, after: null }, NOW);
    store.putTranscriptPage("", "s-kept", page([3, 4]), { before: null, after: null }, NOW);
    store.putSessions("", [session({ id: "s-older", updated: NOW - 30 * 86_400 })], NOW);
    store.putTranscriptPage("", "s-older", page([5]), { before: null, after: null }, NOW);
    store.putTranscriptPage(SERVER, "s-server", page([7]), { before: null, after: null }, NOW);
    let detailTranscript = false;
    let transcriptReason: string | null = null;
    const operations = recordingSessionOperations(
      fakeSessionOperations({
        listSessions: async () => ({
          state: "connected",
          supported: true,
          sessions: [session({ transcript: false }), session({ id: "s-kept" })],
          more: false,
          reason: null,
          explanation: null,
        }),
        getSession: async () => ({
          state: "connected",
          detail: {
            session: session({ id: "s-kept", transcript: detailTranscript }),
            turns: [],
            more: false,
          },
          reason: null,
          explanation: null,
        }),
        getTranscript: async () => ({
          state: "connected",
          page: null,
          reason: transcriptReason,
          explanation: null,
        }),
      }),
      store,
    );
    await operations.listSessions({ state: "recent" });
    expect(store.readTranscript("", session().id, null, 200)).toBeNull();
    expect(store.readTranscript("", "s-kept", null, 200)?.page.last).toBe(4);
    expect(store.readTranscript("", "s-older", null, 200)?.page.last).toBe(5);
    expect(store.readTranscript(SERVER, "s-server", null, 200)?.page.last).toBe(7);
    // The same holds for one session read in full.
    detailTranscript = false;
    await operations.getSession({ id: "s-kept" });
    expect(store.readTranscript("", "s-kept", null, 200)).toBeNull();
    expect(store.readTranscript("", "s-older", null, 200)?.page.last).toBe(5);
    // transcript_off: the switch is off for this computer, so all its transcripts go.
    transcriptReason = "transcript_off";
    await operations.getTranscript({ session: "s-older" });
    expect(store.readTranscript("", "s-older", null, 200)).toBeNull();
    expect(store.readTranscript(SERVER, "s-server", null, 200)?.page.last).toBe(7);
    expect(store.readSessions("").sessions.length).toBeGreaterThan(0);
  });

  it("does not reclaim or truncate when a purge deletes nothing", () => {
    const store = openStore();
    store.putSessions("", [session()], NOW);
    store.putTranscriptPage("", session().id, page([1, 2]), { before: null, after: null }, NOW);
    store.settle();
    const wal = statSync(join(dir, "anet-inbox", "logs.sqlite-wal")).size;
    expect(wal).toBeGreaterThan(0);
    store.purgeTranscripts("", "s-without-entries");
    store.purgeTranscripts(OTHER);
    store.purgeComputer(OTHER);
    store.stripToolOutput("");
    expect(statSync(join(dir, "anet-inbox", "logs.sqlite-wal")).size).toBe(wal);
  });

  it("delete stored tool output once the Inbox no longer shares it", async () => {
    const store = openStore();
    const id = session().id;
    store.putEntryDetail(SERVER, id, {
      seq: 2,
      input: "ls",
      inputCut: false,
      diff: null,
      output: "a\nb",
    });
    store.putEntryDetail(SERVER, id, {
      seq: 9,
      input: "pwd",
      inputCut: false,
      diff: null,
      output: "/srv",
    });
    store.putEntryDetail("", id, {
      seq: 2,
      input: "ls",
      inputCut: false,
      diff: null,
      output: "here",
    });
    const operations = recordingSessionOperations(
      fakeSessionOperations({
        getTranscriptEntry: async () => ({
          state: "connected",
          entry: { seq: 2, input: "ls", inputCut: false, diff: null, output: null },
          reason: null,
          explanation: null,
        }),
      }),
      store,
    );
    await operations.getTranscriptEntry({ computer: SERVER, session: id, seq: 2 });
    expect(store.readEntryDetail(SERVER, id, 2)).toMatchObject({ input: "ls", output: null });
    expect(store.readEntryDetail(SERVER, id, 9)).toMatchObject({ input: "pwd", output: null });
    expect(store.readEntryDetail("", id, 2)?.output).toBe("here");
  });

  it("delete a computer's data when it is removed, and the phone may not clear the store", async () => {
    const store = openStore();
    store.putSessions(SERVER, [session()], NOW);
    const client = {
      removeUpstream: async () => ({}),
    } as unknown as ANetInboxClient;
    const service: IANetInboxService = createANetInboxService({
      resolveSocket: () => ({ supported: true, socketPath: join(dir, "inbox.sock") }),
      socketExists: async () => true,
      createClient: () => client,
      logger: fakeLogger(),
      logStore: store,
    });
    const phone = scopeANetInboxServiceForRemoteControl(service);
    expect((await phone.readStoredSessions({ computer: SERVER })).sessions).toHaveLength(1);
    expect(await phone.clearLogStore()).toMatchObject({
      outcome: "refused",
      reason: "remote_read_only",
    });
    // The phone shows the store's state only; the desktop may change it.
    expect((await phone.getLogStoreStatus()).readOnly).toBe(true);
    expect((await service.getLogStoreStatus()).readOnly).toBe(false);
    expect((await service.removeComputer({ aid: SERVER })).state).toBe("connected");
    expect((await service.readStoredSessions({ computer: SERVER })).sessions).toEqual([]);
    expect(await service.clearLogStore()).toMatchObject({ outcome: "cleared" });
  });
});

describe("background sync", () => {
  interface Script {
    sessions: Record<string, ANetInboxSession[]>;
    reachable: boolean;
    computers: { aid: string; peer: boolean }[] | null;
    /** Refusals of transcript reads, by session. */
    transcriptRefusal?: Record<string, string>;
  }

  function fakeInbox(
    store: ANetInboxLogStore,
    script: Script,
    onCall?: (call: string) => Promise<void> | void,
  ) {
    const calls: string[] = [];
    const note = async (call: string) => {
      calls.push(call);
      await onCall?.(call);
    };
    const pages = new Map<string, number[]>();
    const plain = fakeSessionOperations({
      listSessions: async (request) => {
        await note(`sessions ${request.computer ?? "this"}`);
        if (!script.reachable && request.computer) {
          return {
            state: "connected",
            supported: true,
            sessions: [],
            more: false,
            reason: "unreachable",
            explanation: null,
          };
        }
        return {
          state: "connected",
          supported: true,
          sessions: script.sessions[request.computer ?? ""] ?? [],
          more: false,
          reason: null,
          explanation: null,
        };
      },
      getSession: async (request) => {
        await note(`session ${request.id}`);
        const found = (script.sessions[request.computer ?? ""] ?? []).find(
          (item) => item.id === request.id,
        )!;
        return {
          state: "connected",
          detail: { session: found, turns: [turn(1)], more: false },
          reason: null,
          explanation: null,
        };
      },
      getTranscript: async (request) => {
        await note(`transcript ${request.session} after=${request.after ?? "-"}`);
        const refusal = script.transcriptRefusal?.[request.session];
        if (refusal) return { state: "connected", page: null, reason: refusal, explanation: null };
        const all = pages.get(request.session) ?? [];
        const after = request.after ?? null;
        const entries =
          after === null ? all.slice(-3) : all.filter((seq) => seq > after).slice(0, 2);
        const more = after !== null && all.filter((seq) => seq > after).length > 2;
        return {
          state: "connected",
          page: page(entries, after === null ? all.length > 3 : more),
          reason: null,
          explanation: null,
        };
      },
    });
    const inbox: ANetInboxLogSyncOptions["inbox"] = {
      ...recordingSessionOperations(plain, store),
      listComputers: async () => {
        await note("computers");
        return script.computers === null
          ? { state: "unavailable", reason: "timeout", detail: "" }
          : {
              state: "connected",
              supported: true,
              computers: script.computers.map((computer) => ({
                ...computer,
                name: computer.aid.slice(0, 8),
                added: NOW,
                openTasks: 0,
                waiting: 0,
              })),
            };
      },
    };
    return { inbox, calls, pages };
  }

  it("reads open sessions often, changed ones less often and ended ones once more", async () => {
    const store = openStore();
    let clock = NOW * 1000;
    const script: Script = {
      sessions: {
        "": [
          session({ id: "s-open", state: "working" }),
          session({ id: "s-ended", state: "ended", updated: NOW - 500 }),
        ],
      },
      reachable: true,
      computers: [],
    };
    const fake = fakeInbox(store, script);
    fake.pages.set("s-open", [1, 2, 3, 4]);
    fake.pages.set("s-ended", [1]);
    const sync = createANetInboxLogSync({ store, inbox: fake.inbox, now: () => clock, owner: "a" });

    await sync.tick();
    expect(fake.calls).toContain("transcript s-open after=-");
    expect(fake.calls).toContain("session s-ended");
    expect(store.syncStateOf("", "s-open").transcriptLast).toBe(4);
    expect(store.syncStateOf("", "s-ended").final).toBe(true);

    // Ten seconds later the open session is read again from the cursor; the ended one is done.
    fake.calls.length = 0;
    fake.pages.set("s-open", [1, 2, 3, 4, 5, 6, 7]);
    clock += ANET_LOG_SYNC_OPEN_MS;
    await sync.tick();
    expect(fake.calls).toContain("transcript s-open after=4");
    expect(fake.calls).toContain("transcript s-open after=6");
    expect(fake.calls.some((call) => call.includes("s-ended"))).toBe(false);
    expect(store.syncStateOf("", "s-open").transcriptLast).toBe(7);
    expect(store.readTranscript("", "s-open", null, 200)!.page.entries).toHaveLength(6);

    // The session goes idle: read once for the change, then not again while it does not change.
    script.sessions[""] = [session({ id: "s-open", state: "idle", updated: NOW + 5 })];
    clock += ANET_LOG_SYNC_CHANGED_MS;
    fake.calls.length = 0;
    await sync.tick();
    expect(fake.calls).toContain("session s-open");
    clock += ANET_LOG_SYNC_CHANGED_MS;
    fake.calls.length = 0;
    await sync.tick();
    expect(fake.calls.filter((call) => call !== "computers")).toEqual(["sessions this"]);
  });

  it("does not read a transcript the Inbox does not let this computer read", async () => {
    const store = openStore();
    const fake = fakeInbox(store, {
      sessions: { "": [session({ id: "s-closed", transcript: false })] },
      reachable: true,
      computers: [],
    });
    await createANetInboxLogSync({ store, inbox: fake.inbox, now: () => NOW * 1000 }).tick();
    expect(fake.calls).toContain("session s-closed");
    expect(fake.calls.some((call) => call.startsWith("transcript"))).toBe(false);
  });

  it("probes the switch when sessions are not readable: transcript_off deletes older transcripts, a read keeps them", async () => {
    const off = openStore(100 * MB, "off.sqlite");
    off.putTranscriptPage("", "s-older", page([5]), { before: null, after: null }, NOW);
    const listed = { "": [session({ id: "s-new", state: "idle", transcript: false })] };
    const refused = fakeInbox(off, {
      sessions: listed,
      reachable: true,
      computers: [],
      transcriptRefusal: { "s-older": "transcript_off" },
    });
    await createANetInboxLogSync({
      store: off,
      inbox: refused.inbox,
      now: () => NOW * 1000,
    }).tick();
    expect(refused.calls).toContain("transcript s-older after=5");
    expect(off.readTranscript("", "s-older", null, 200)).toBeNull();

    // The switch is on (only s-new's file is unreadable): the stored transcript stays, and the
    // probe is not repeated within ten minutes.
    let clock = NOW * 1000;
    const on = openStore(100 * MB, "on.sqlite");
    on.putTranscriptPage("", "s-older", page([5]), { before: null, after: null }, NOW);
    const readable = fakeInbox(on, { sessions: listed, reachable: true, computers: [] });
    readable.pages.set("s-older", [5, 6]);
    const sync = createANetInboxLogSync({ store: on, inbox: readable.inbox, now: () => clock });
    await sync.tick();
    expect(readable.calls).toContain("transcript s-older after=5");
    expect(on.readTranscript("", "s-older", null, 200)?.page.last).toBe(6);
    readable.calls.length = 0;
    clock += ANET_LOG_SYNC_CHANGED_MS;
    await sync.tick();
    expect(readable.calls.some((call) => call.startsWith("transcript s-older"))).toBe(false);
  });

  it("backs off from a computer that does not answer and drops removed computers", async () => {
    const store = openStore();
    store.putSessions(OTHER, [session({ id: "s-gone" })], NOW);
    let clock = NOW * 1000;
    const script: Script = {
      sessions: { [SERVER]: [session({ id: "s-server", state: "working" })] },
      reachable: false,
      computers: [
        { aid: SERVER, peer: false },
        { aid: `bafy${"p".repeat(55)}`, peer: true },
      ],
    };
    const fake = fakeInbox(store, script);
    const sync = createANetInboxLogSync({ store, inbox: fake.inbox, now: () => clock });
    await sync.tick();
    // The computer no longer joined lost its data; another person's computer is never asked.
    expect(store.readSessions(OTHER).sessions).toEqual([]);
    expect(fake.calls.filter((call) => call === `sessions ${SERVER}`)).toHaveLength(1);
    expect(fake.calls.some((call) => call.includes("pppp"))).toBe(false);
    // Not reachable: the next read waits twice the interval, then four times.
    fake.calls.length = 0;
    clock += ANET_LOG_SYNC_REMOTE_OPEN_MS;
    await sync.tick();
    expect(fake.calls).not.toContain(`sessions ${SERVER}`);
    clock += ANET_LOG_SYNC_REMOTE_OPEN_MS;
    await sync.tick();
    expect(fake.calls).toContain(`sessions ${SERVER}`);
    // A list that cannot be read deletes nothing.
    script.computers = null;
    script.reachable = true;
    store.putSessions(SERVER, [session({ id: "s-server" })], NOW);
    clock += 10 * 60_000;
    await sync.tick();
    expect(store.readSessions(SERVER).sessions).toHaveLength(1);
  });

  it("finishes an ended session only after its transcript is read or definitely refused", async () => {
    const store = openStore();
    let clock = NOW * 1000;
    const script: Script = {
      sessions: { "": [session({ id: "s-ended", state: "ended", updated: NOW - 500 })] },
      reachable: true,
      computers: [],
      transcriptRefusal: { "s-ended": "timeout" },
    };
    const fake = fakeInbox(store, script);
    const sync = createANetInboxLogSync({ store, inbox: fake.inbox, now: () => clock });
    await sync.tick();
    expect(store.syncStateOf("", "s-ended").final).toBe(false);
    script.transcriptRefusal = { "s-ended": "transcript_gone" };
    clock += ANET_LOG_SYNC_CHANGED_MS;
    await sync.tick();
    expect(store.syncStateOf("", "s-ended").final).toBe(true);
  });

  it("does not open the store while ANet Inbox is not installed", async () => {
    const store = openStore();
    const fake = fakeInbox(store, { sessions: {}, reachable: true, computers: [] });
    await createANetInboxLogSync({
      store,
      inbox: fake.inbox,
      available: async () => false,
    }).tick();
    expect(fake.calls).toEqual([]);
    expect(() => statSync(join(dir, "anet-inbox", "logs.sqlite"))).toThrow();
  });

  it("never lets two Hosts sync at once: the lease is renewed during a pass and handed over when it lapses", async () => {
    let clock = NOW * 1000;
    const seconds = () => Math.floor(clock / 1000);
    const first = openStore(100 * MB, "logs.sqlite", seconds);
    const second = openStore(100 * MB, "logs.sqlite", seconds);
    const sessions = {
      "": ["s-1", "s-2", "s-3", "s-4"].map((id) => session({ id, state: "working" })),
    };
    const log: string[] = [];
    let stall: { at: string; ms: number } | null = null;
    let otherHost: (() => Promise<number>) | null = null;
    const a = fakeInbox(first, { sessions, reachable: true, computers: [] }, async (call) => {
      log.push(`a ${call}`);
      // Every read of the slow computer takes 30 seconds; the whole pass well over the lease's 90.
      clock += 30_000;
      if (stall?.at === call) {
        clock += stall.ms;
        stall = null;
      }
      // Meanwhile the other Host tries to sync the same data directory.
      await otherHost?.();
    });
    const b = fakeInbox(second, { sessions, reachable: true, computers: [] }, (call) => {
      log.push(`b ${call}`);
    });
    const syncA = createANetInboxLogSync({
      store: first,
      inbox: a.inbox,
      now: () => clock,
      owner: "a",
    });
    const syncB = createANetInboxLogSync({
      store: second,
      inbox: b.inbox,
      now: () => clock,
      owner: "b",
    });
    otherHost = () => syncB.tick();
    const start = clock;
    await syncA.tick();
    expect(clock - start).toBeGreaterThan(3 * 90_000);
    expect(log.filter((entry) => entry.startsWith("b "))).toEqual([]);
    expect(log).toContain("a transcript s-4 after=-");

    // A read that stalls past the lease: the other Host takes over, and this one stops at once.
    log.length = 0;
    stall = { at: "session s-2", ms: 200_000 };
    clock += ANET_LOG_SYNC_OPEN_MS;
    await syncA.tick();
    const handover = log.findIndex((entry) => entry.startsWith("b "));
    expect(handover).toBeGreaterThan(0);
    expect(log[handover - 1]).toBe("a session s-2");
    expect(log.slice(handover).filter((entry) => entry.startsWith("a "))).toEqual([]);

    // A Host that exits gives the lease up: the other one syncs at once.
    otherHost = null;
    syncB.dispose();
    log.length = 0;
    clock += ANET_LOG_SYNC_OPEN_MS;
    await syncA.tick();
    expect(log.some((entry) => entry.startsWith("a "))).toBe(true);
  });

  it("does nothing at limit 0, and only one Host syncs a data directory", async () => {
    const store = openStore();
    const fake = fakeInbox(store, { sessions: {}, reachable: true, computers: [] });
    store.setLimit(0);
    await createANetInboxLogSync({ store, inbox: fake.inbox, owner: "a" }).tick();
    expect(fake.calls).toEqual([]);

    store.setLimit(MB);
    const second = openStore(MB);
    const other = fakeInbox(second, { sessions: {}, reachable: true, computers: [] });
    await createANetInboxLogSync({ store, inbox: fake.inbox, owner: "a" }).tick();
    await createANetInboxLogSync({ store: second, inbox: other.inbox, owner: "b" }).tick();
    expect(fake.calls).toContain("sessions this");
    expect(other.calls).toEqual([]);
  });
});
