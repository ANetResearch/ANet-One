import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type {
  ANetInboxAsk,
  ANetInboxComputerRef,
  ANetInboxRemoteTask,
  ANetInboxResumeResult,
  ANetInboxSession,
  ANetInboxSessionTurn,
  ANetInboxTask,
  ANetInboxTranscriptEntry,
  ANetInboxTranscriptPage,
} from "@anet-one/services";
import type { ANetTranscriptController } from "@/anet-link/app/useANetTranscript.js";
import { describeAsk } from "@/anet-link/domain/asks.js";
import { answerFormKindOf, offersSessionScope } from "@/anet-link/domain/answerForms.js";
import {
  ANET_TASKS_ALL_COMPUTERS,
  ANET_TASKS_THIS_COMPUTER,
} from "@/anet-link/domain/remoteTasks.js";
import {
  ANET_INBOX_TRANSCRIPTS_COMMAND,
  ANET_REMOTE_SESSIONS_POLL_MS,
  ANET_SESSIONS_POLL_MS,
  ANET_SESSIONS_UNSUPPORTED_RECHECK_MS,
  ANET_TRANSCRIPT_POLL_MS,
  ANET_TRANSCRIPT_REMOTE_POLL_MS,
  EMPTY_TRANSCRIPT,
  applyTranscriptPage,
  diffLinesOf,
  labelOfThread,
  mergeSessionTurns,
  olderTurnsBound,
  resumeFeedbackOf,
  sessionComposerOf,
  sessionDetailPollIntervalOf,
  sessionFromTurns,
  sessionStatusOf,
  sessionsPollIntervalOf,
  taskAreaRowsOf,
  transcriptItemsOf,
  transcriptNoticeOf,
  transcriptPollIntervalOf,
  transcriptQueryOf,
  turnsFromTasks,
  waitingRowCount,
  type ANetTaskAreaRow,
} from "@/anet-link/domain/sessions.js";
import { anetLinkSessionsMessagesEnUS } from "@/anet-link/messages/sessions/en-US.js";
import { anetLinkSessionsMessagesEsES } from "@/anet-link/messages/sessions/es-ES.js";
import { anetLinkSessionsMessagesHiIN } from "@/anet-link/messages/sessions/hi-IN.js";
import { anetLinkSessionsMessagesIdID } from "@/anet-link/messages/sessions/id-ID.js";
import { anetLinkSessionsMessagesJaJP } from "@/anet-link/messages/sessions/ja-JP.js";
import { anetLinkSessionsMessagesKoKR } from "@/anet-link/messages/sessions/ko-KR.js";
import { anetLinkSessionsMessagesPtBR } from "@/anet-link/messages/sessions/pt-BR.js";
import { anetLinkSessionsMessagesRuRU } from "@/anet-link/messages/sessions/ru-RU.js";
import { anetLinkSessionsMessagesTrTR } from "@/anet-link/messages/sessions/tr-TR.js";
import { anetLinkSessionsMessagesZhCN } from "@/anet-link/messages/sessions/zh-CN.js";
import { ANetAnswerForm } from "@/anet-link/ui/ANetAnswerForm.js";
import { ANetSessionRow } from "@/anet-link/ui/ANetSessionRow.js";
import { ANetTranscriptView, EntryDetail } from "@/anet-link/ui/ANetTranscriptView.js";
import { TooltipProvider } from "@/components/ui/tooltip.js";
import { ANetOneIntlProvider } from "@/i18n/IntlProvider.js";

/* Sessions of ANet Inbox contract 1.2 on the ANet page (specs/anet-inbox-link.md, "Sessions"):
   turns grouped by session in the Tasks section, the transcript's pages and polling rules, the
   feedback of continuing a session, "Allow for this session", and the line shown when the
   transcript switch is off. The Inbox is represented by plain objects; nothing connects. */

const NOW = 1_796_800_300;
const SERVER: ANetInboxComputerRef = {
  aid: `bafy${"s".repeat(55)}`,
  name: "Build server",
  peer: false,
};
const ALICE: ANetInboxComputerRef = { aid: `bafy${"a".repeat(55)}`, name: "Alice", peer: true };

function task(overrides: Partial<ANetInboxTask> = {}): ANetInboxTask {
  return {
    id: "t-1",
    thread: "claude:anet-card",
    title: "Fix the flash script",
    text: null,
    state: "claimed",
    app: "claude-code",
    agent: "Claude Code",
    from: null,
    after: null,
    created: NOW - 600,
    updated: NOW - 60,
    progress: null,
    result: null,
    waiting: [],
    held: 0,
    session: null,
    sessionKey: null,
    turn: null,
    prompt: null,
    origin: null,
    ...overrides,
  };
}

function remoteTask(overrides: Partial<ANetInboxRemoteTask> = {}): ANetInboxRemoteTask {
  return { ...task(), computer: SERVER, host: "Build server", ...overrides };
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
    turns: 3,
    task: "t-3",
    waiting: [],
    last: {
      prompt: "Run the tests",
      reply: "All tests pass.",
      step: null,
      tool: "Bash: go test ./...",
      at: NOW - 30,
    },
    transcript: true,
    resumable: false,
    ...overrides,
  };
}

function entry(
  seq: number,
  overrides: Partial<ANetInboxTranscriptEntry> = {},
): ANetInboxTranscriptEntry {
  return {
    seq,
    at: NOW - 100 + seq,
    turn: 1,
    role: "agent",
    text: `entry ${seq}`,
    cut: false,
    tool: null,
    sub: false,
    ...overrides,
  };
}

function page(seqs: number[], more: boolean): ANetInboxTranscriptPage {
  return {
    entries: seqs.map((seq) => entry(seq)),
    first: seqs[0] ?? null,
    last: seqs.at(-1) ?? null,
    more,
  };
}

function ask(overrides: Partial<ANetInboxAsk> = {}): ANetInboxAsk {
  return {
    id: "a-1",
    inbox: "",
    inboxName: "Desk",
    state: "waiting",
    received: NOW - 10,
    text: "Bash: npm test",
    title: null,
    agent: "Claude Code",
    thread: "claude:anet-card",
    type: "approval",
    risk: 1,
    highRisk: false,
    category: null,
    expires: NOW + 600,
    options: ["Allow", "Deny"],
    deny: 1,
    reason: null,
    detail: null,
    preview: null,
    verdict: null,
    scopes: ["once", "task", "session"],
    form: null,
    free: 0,
    multi: null,
    questions: [],
    taskId: "t-3",
    src: "hook:claude",
    ...overrides,
  };
}

const keys = (rows: readonly ANetTaskAreaRow[]) => rows.map((row) => row.key);

describe("grouping turns by session", () => {
  const listed = session({ id: "s-listed", task: "t-3", state: "waiting", waiting: ["a-1"] });

  it("shows the turns of a listed session as one session row, and other tasks as before", () => {
    const rows = taskAreaRowsOf({
      local: [
        task({ id: "t-2", sessionKey: "s-listed", turn: 2, state: "done" }),
        task({ id: "t-3", sessionKey: "s-listed", turn: 3 }),
        task({
          id: "t-mcp",
          app: "mcp",
          thread: "mcp:docs",
          title: "Index the docs",
          sessionKey: null,
        }),
      ],
      remote: [],
      sources: [{ computer: null, sessions: [listed] }],
      filter: ANET_TASKS_ALL_COMPUTERS,
    });
    expect(keys(rows)).toEqual(["this~s-listed", "this:t-mcp"]);
    expect(rows[0]).toMatchObject({ kind: "session", derived: false, computer: null });
    expect(waitingRowCount(rows)).toBe(1);
  });

  it("groups the turns of a session the Inbox has not listed into a session built from them", () => {
    const rows = taskAreaRowsOf({
      local: [
        task({
          id: "t-1",
          sessionKey: "s-new",
          turn: 1,
          state: "done",
          title: "Plan the release",
          created: NOW - 900,
          prompt: "Plan the release",
        }),
        task({
          id: "t-2",
          sessionKey: "s-new",
          turn: 2,
          origin: "system",
          title: "Background task finished",
          created: NOW - 300,
          updated: NOW - 20,
          result: "Built.",
        }),
      ],
      remote: [],
      // The sessions query is not answered (an Inbox of contract 1.1 with session keys in tasks).
      sources: [{ computer: null, sessions: null }],
      filter: ANET_TASKS_ALL_COMPUTERS,
    });
    expect(rows).toHaveLength(1);
    const row = rows[0]!;
    expect(row.kind).toBe("session");
    if (row.kind !== "session") return;
    expect(row.derived).toBe(true);
    expect(row.tasks.map((turn) => turn.id)).toEqual(["t-1", "t-2"]);
    expect(row.session).toMatchObject({
      id: "s-new",
      title: "Plan the release",
      state: "working",
      turns: 2,
      task: "t-2",
      label: "anet-card",
      transcript: false,
      resumable: false,
    });
    expect(row.session.last?.reply).toBe("Built.");
  });

  it("hides another computer's turns of a listed session, also from a mirror without session keys", () => {
    const remoteListed = session({
      id: "s-remote",
      task: "t-r3",
      thread: "claude:firmware",
      state: "idle",
      updated: NOW - 3_000,
    });
    const rows = taskAreaRowsOf({
      local: [],
      remote: [
        remoteTask({ id: "t-r3", thread: "claude:firmware" }),
        remoteTask({ id: "t-r2", thread: "claude:firmware", state: "done" }),
        remoteTask({ id: "t-other", thread: "claude:other", state: "done" }),
        remoteTask({ id: "t-alice", computer: ALICE, thread: "claude:firmware" }),
      ],
      sources: [
        { computer: null, sessions: [] },
        { computer: SERVER, sessions: [remoteListed] },
      ],
      filter: ANET_TASKS_ALL_COMPUTERS,
    });
    expect(keys(rows)).toEqual([
      `${ALICE.aid}:t-alice`,
      `${SERVER.aid}~s-remote`,
      `${SERVER.aid}:t-other`,
    ]);
  });

  it("puts what waits for the owner first, then work in progress, idle sessions and ended work", () => {
    const rows = taskAreaRowsOf({
      local: [
        task({ id: "t-done", app: "cli", thread: "cli", state: "done", updated: NOW - 5 }),
        task({ id: "t-run", app: "cli", thread: "cli", state: "claimed", updated: NOW - 500 }),
      ],
      remote: [],
      sources: [
        {
          computer: null,
          sessions: [
            session({ id: "s-idle", task: "t-i", state: "idle", updated: NOW - 1 }),
            session({ id: "s-wait", task: "t-w", state: "waiting", updated: NOW - 900 }),
            session({ id: "s-ended", task: "t-e", state: "ended", updated: NOW - 2 }),
          ],
        },
      ],
      filter: ANET_TASKS_ALL_COMPUTERS,
    });
    // Ended sessions and ended tasks share a rank: the most recent comes first.
    expect(keys(rows)).toEqual([
      "this~s-wait",
      "this:t-run",
      "this~s-idle",
      "this~s-ended",
      "this:t-done",
    ]);
  });

  it("follows the computer filter", () => {
    const input = {
      local: [task({ id: "t-local", app: "cli", thread: "cli" })],
      remote: [remoteTask({ id: "t-remote", app: "cli", thread: "cli" })],
      sources: [
        { computer: null, sessions: [session({ id: "s-here", task: "t-x" })] },
        { computer: SERVER, sessions: [session({ id: "s-there", task: "t-y" })] },
      ],
    };
    expect(keys(taskAreaRowsOf({ ...input, filter: ANET_TASKS_THIS_COMPUTER })).sort()).toEqual([
      "this:t-local",
      "this~s-here",
    ]);
    expect(keys(taskAreaRowsOf({ ...input, filter: SERVER.aid })).sort()).toEqual([
      `${SERVER.aid}:t-remote`,
      `${SERVER.aid}~s-there`,
    ]);
  });

  it("derives a session's title, state and label from its turns", () => {
    const built = sessionFromTurns("s-1", [
      task({ id: "t-2", turn: 2, waiting: ["a-9"], created: NOW - 100 }),
      task({ id: "t-1", turn: 1, state: "done", title: "First", created: NOW - 500 }),
    ]);
    expect(built).toMatchObject({
      title: "First",
      state: "waiting",
      waiting: ["a-9"],
      task: "t-2",
      started: NOW - 500,
    });
    expect(labelOfThread("claude:anet-card-yaka")).toBe("anet-card-yaka");
    expect(labelOfThread("cli")).toBe("cli");
  });

  it("lists the turns known from tasks newest first", () => {
    const turns = turnsFromTasks([
      task({ id: "t-1", turn: 1, state: "done", result: "Done.", prompt: "Plan" }),
      task({
        id: "t-2",
        turn: 2,
        progress: { state: "running", event: "step", step: "Build", n: 1, of: 3, percent: null },
      }),
    ]);
    expect(turns.map((turn) => turn.n)).toEqual([2, 1]);
    expect(turns[0]!.steps).toEqual([{ text: "Build", at: null, n: 1, of: 3 }]);
    expect(turns[1]).toMatchObject({ prompt: "Plan", result: "Done.", ended: NOW - 60 });
  });
});

describe("status", () => {
  it("uses the owner's vocabulary and reports an unreachable computer", () => {
    expect(sessionStatusOf(session({ state: "waiting" }))).toBe("waiting");
    expect(sessionStatusOf(session({ state: "idle" }), { lastOkAt: NOW - 60, failing: null })).toBe(
      "idle",
    );
    expect(sessionStatusOf(session(), { lastOkAt: NOW - 60, failing: "timeout" })).toBe(
      "unreachable",
    );
    expect(sessionStatusOf(session(), { lastOkAt: null, failing: "unreachable" })).toBe(
      "unreachable",
    );
    // A refusal that is not about reaching the computer does not change the status.
    expect(sessionStatusOf(session(), { lastOkAt: NOW, failing: "not_owner" })).toBe("working");
  });
});

describe("turn paging", () => {
  const turn = (n: number, state = "done"): ANetInboxSessionTurn => ({
    task: `t-${n}`,
    n,
    title: `Turn ${n}`,
    prompt: null,
    origin: "owner",
    state,
    started: NOW - 100 * (10 - n),
    ended: null,
    result: null,
    steps: [],
    waiting: [],
  });

  it("merges the newest page with older pages, newest first, the later read winning", () => {
    const loaded = mergeSessionTurns([], [turn(9), turn(8)]);
    const older = mergeSessionTurns(loaded, [turn(7), turn(6)]);
    expect(older.map((entry) => entry.n)).toEqual([9, 8, 7, 6]);
    expect(olderTurnsBound(older)).toBe(6);
    const refreshed = mergeSessionTurns(older, [turn(10, "claimed"), turn(9, "done")]);
    expect(refreshed.map((entry) => entry.n)).toEqual([10, 9, 8, 7, 6]);
    expect(olderTurnsBound([])).toBeNull();
  });
});

describe("transcript paging", () => {
  it("reads the newest page first, older pages before the first entry, newer after the last", () => {
    expect(transcriptQueryOf(EMPTY_TRANSCRIPT, "newest")).toEqual({});
    expect(transcriptQueryOf(EMPTY_TRANSCRIPT, "older")).toBeNull();
    expect(transcriptQueryOf(EMPTY_TRANSCRIPT, "newer")).toEqual({});
    const state = applyTranscriptPage(EMPTY_TRANSCRIPT, page([101, 102, 105], true), "newest", NOW);
    expect(state).toMatchObject({ first: 101, last: 105, olderMore: true, fetchedAt: NOW });
    expect(transcriptQueryOf(state, "older")).toEqual({ before: 101 });
    expect(transcriptQueryOf(state, "newer")).toEqual({ after: 105 });
  });

  it("puts older pages before and newer pages after, without duplicates", () => {
    let state = applyTranscriptPage(EMPTY_TRANSCRIPT, page([101, 102], true), "newest", NOW);
    state = applyTranscriptPage(state, page([98, 99, 100], false), "older", NOW + 1);
    expect(state.entries.map((item) => item.seq)).toEqual([98, 99, 100, 101, 102]);
    expect(state.olderMore).toBe(false);
    expect(transcriptQueryOf(state, "older")).toBeNull();
    const running = entry(103, {
      role: "tool",
      tool: { id: "toolu_1", name: "Bash", label: "go test", state: "running" },
    });
    state = applyTranscriptPage(
      state,
      { entries: [running], first: 103, last: 103, more: false },
      "newer",
      NOW + 2,
    );
    const done = { ...running, tool: { ...running.tool!, state: "done" as const } };
    state = applyTranscriptPage(
      state,
      { entries: [done, entry(104)], first: 103, last: 104, more: false },
      "newer",
      NOW + 3,
    );
    expect(state.entries.map((item) => item.seq)).toEqual([98, 99, 100, 101, 102, 103, 104]);
    expect(state.entries.find((item) => item.seq === 103)?.tool?.state).toBe("done");
    expect(state).toMatchObject({ first: 98, last: 104, olderMore: false, fetchedAt: NOW + 3 });
  });

  it("replaces what was fetched when the newest page leaves a gap, and merges when they overlap", () => {
    const cached = applyTranscriptPage(EMPTY_TRANSCRIPT, page([10, 11, 12], false), "newest", NOW);
    const gap = applyTranscriptPage(cached, page([300, 301], true), "newest", NOW + 60);
    expect(gap.entries.map((item) => item.seq)).toEqual([300, 301]);
    expect(gap.olderMore).toBe(true);
    const overlap = applyTranscriptPage(cached, page([12, 13, 14], true), "newest", NOW + 60);
    expect(overlap.entries.map((item) => item.seq)).toEqual([10, 11, 12, 13, 14]);
    // The older end is still the cached one, which had no older entries.
    expect(overlap.olderMore).toBe(false);
  });
});

describe("polling rules", () => {
  const base = {
    open: true,
    visible: true,
    status: "working" as const,
    remote: false,
    blocked: false,
  };

  it("asks for newer entries only while the session works and its conversation is on screen", () => {
    expect(transcriptPollIntervalOf(base)).toBe(ANET_TRANSCRIPT_POLL_MS);
    expect(transcriptPollIntervalOf({ ...base, remote: true })).toBe(
      ANET_TRANSCRIPT_REMOTE_POLL_MS,
    );
    expect(transcriptPollIntervalOf({ ...base, open: false })).toBeNull();
    expect(transcriptPollIntervalOf({ ...base, visible: false })).toBeNull();
    expect(transcriptPollIntervalOf({ ...base, blocked: true })).toBeNull();
    for (const status of ["waiting", "idle", "ended", "unreachable"] as const) {
      expect(transcriptPollIntervalOf({ ...base, status })).toBeNull();
    }
  });

  it("reads this computer's sessions often, other computers' rarely, and Inboxes without sessions seldom", () => {
    expect(sessionsPollIntervalOf({ remote: false, supported: true })).toBe(ANET_SESSIONS_POLL_MS);
    expect(sessionsPollIntervalOf({ remote: false, supported: null })).toBe(ANET_SESSIONS_POLL_MS);
    expect(sessionsPollIntervalOf({ remote: true, supported: true })).toBe(
      ANET_REMOTE_SESSIONS_POLL_MS,
    );
    expect(sessionsPollIntervalOf({ remote: true, supported: false })).toBe(
      ANET_SESSIONS_UNSUPPORTED_RECHECK_MS,
    );
    expect(sessionDetailPollIntervalOf({ remote: false })).toBeLessThan(
      sessionDetailPollIntervalOf({ remote: true }),
    );
  });
});

describe("continuing a session", () => {
  const result = (overrides: Partial<ANetInboxResumeResult>): ANetInboxResumeResult => ({
    outcome: "refused",
    id: null,
    turn: null,
    reason: null,
    detail: null,
    ...overrides,
  });

  it("offers Continue only for a resumable session that is not running a turn", () => {
    expect(sessionComposerOf(session({ state: "idle", resumable: true, task: "t-9" }))).toEqual({
      kind: "resume",
      task: "t-9",
    });
    expect(sessionComposerOf(session({ state: "ended", resumable: true, task: "t-9" }))).toEqual({
      kind: "resume",
      task: "t-9",
    });
    expect(sessionComposerOf(session({ state: "working", resumable: true, task: "t-9" }))).toEqual({
      kind: "message",
      task: "t-9",
    });
    expect(sessionComposerOf(session({ state: "idle", resumable: false, task: "t-9" }))).toEqual({
      kind: "message",
      task: "t-9",
    });
    expect(sessionComposerOf(session({ task: null }))).toEqual({ kind: "none" });
  });

  it("explains each refusal of the Inbox", () => {
    expect(resumeFeedbackOf(result({ reason: "resume_off" }), "Build server")).toEqual({
      id: "anetLink.sessions.resume.off",
      values: { computer: "Build server" },
    });
    expect(resumeFeedbackOf(result({ reason: "session_busy" }), "Desk").id).toBe(
      "anetLink.sessions.resume.busy",
    );
    expect(resumeFeedbackOf(result({ reason: "unknown_session" }), "Desk").id).toBe(
      "anetLink.sessions.resume.unknown",
    );
    expect(resumeFeedbackOf(result({ reason: "bad_text" }), "Desk")).toEqual({
      id: "anetLink.sessions.resume.refused",
      values: { reason: "bad_text" },
    });
    expect(resumeFeedbackOf(result({ outcome: "resumed", turn: "t-10" }), "Desk").id).toBe(
      "anetLink.sessions.resume.resumed",
    );
    expect(resumeFeedbackOf(result({ outcome: "input" }), "Desk").id).toBe(
      "anetLink.sessions.resume.input",
    );
    expect(resumeFeedbackOf(result({ outcome: "sent" }), "Build server").id).toBe(
      "anetLink.sessions.resume.sent",
    );
    for (const feedback of [
      resumeFeedbackOf(result({ reason: "resume_off" }), "Desk"),
      resumeFeedbackOf(result({ reason: "session_busy" }), "Desk"),
      resumeFeedbackOf(result({ reason: "unknown_session" }), "Desk"),
      resumeFeedbackOf(result({ reason: "x" }), "Desk"),
      resumeFeedbackOf(result({ outcome: "sent" }), "Desk"),
    ]) {
      expect(anetLinkSessionsMessagesEnUS[feedback.id], feedback.id).toBeTruthy();
    }
  });
});

describe("scope session", () => {
  it("is offered for an approval of medium risk at most that names it, on the computer only", () => {
    const kind = answerFormKindOf(ask());
    expect(offersSessionScope(ask(), kind, { remoteControl: false })).toBe(true);
    expect(offersSessionScope(ask({ risk: 0 }), kind, { remoteControl: false })).toBe(true);
    expect(
      offersSessionScope(ask({ risk: 2, highRisk: true }), kind, { remoteControl: false }),
    ).toBe(false);
    expect(
      offersSessionScope(ask({ scopes: ["once", "task"] }), kind, { remoteControl: false }),
    ).toBe(false);
    expect(offersSessionScope(ask(), kind, { remoteControl: true })).toBe(false);
    expect(offersSessionScope(ask({ form: "plan" }), "plan", { remoteControl: false })).toBe(false);
  });

  const render = (element: ReactElement) =>
    renderToStaticMarkup(
      createElement(ANetOneIntlProvider, {
        initialLocale: "en-US",
        children: createElement(TooltipProvider, { children: element }),
      }),
    );

  it("adds Allow for this session beside Allow, with its explanation behind an (i)", () => {
    const shown = ask();
    const html = render(
      createElement(ANetAnswerForm, {
        ask: shown,
        kind: answerFormKindOf(shown),
        view: describeAsk(shown, NOW),
        remoteControl: false,
        onSubmit: () => {},
      }),
    );
    expect(html).toContain('data-testid="anet-ask-allow-session"');
    expect(html).toContain("Allow for this session");
    expect(html.indexOf('anet-ask-allow"')).toBeLessThan(html.indexOf("anet-ask-allow-session"));
    expect(html.indexOf("anet-ask-allow-session")).toBeLessThan(html.indexOf("anet-ask-deny"));
    expect(html).toContain('data-slot="info-hint"');
    const remote = render(
      createElement(ANetAnswerForm, {
        ask: shown,
        kind: answerFormKindOf(shown),
        view: describeAsk(shown, NOW),
        remoteControl: true,
        onSubmit: () => {},
      }),
    );
    expect(remote).not.toContain("anet-ask-allow-session");
  });
});

describe("the conversation view", () => {
  const render = (element: ReactElement) =>
    renderToStaticMarkup(
      createElement(ANetOneIntlProvider, {
        initialLocale: "en-US",
        children: createElement(TooltipProvider, { children: element }),
      }),
    );
  const controller = (
    entries: ANetInboxTranscriptEntry[],
    olderMore = false,
  ): ANetTranscriptController => ({
    transcript: {
      entries,
      first: entries[0]?.seq ?? null,
      last: entries.at(-1)?.seq ?? null,
      olderMore,
      fetchedAt: NOW,
    },
    loading: false,
    loadingOlder: false,
    reason: null,
    readFailure: null,
    details: new Map(),
    loadOlder: async () => {},
    expand: () => {},
  });

  it("says in one line how to turn the transcript on when the switch is off, and reads nothing", () => {
    expect(transcriptNoticeOf("transcript_off", { transcript: true })).toBe("off");
    expect(transcriptNoticeOf(null, { transcript: false })).toBe("off");
    expect(transcriptNoticeOf(null, { transcript: false, derived: true })).toBe("unsupported");
    expect(transcriptNoticeOf("transcript_gone", { transcript: true })).toBe("gone");
    expect(transcriptNoticeOf("unknown_session", { transcript: true })).toBe("missing");
    expect(transcriptNoticeOf("unsupported", { transcript: true })).toBe("unsupported");
    expect(transcriptNoticeOf(null, { transcript: true })).toBeNull();
    // A failure to reach the computer keeps what was fetched; it is not a notice.
    expect(transcriptNoticeOf("timeout", { transcript: true })).toBeNull();

    const html = render(
      createElement(ANetTranscriptView, {
        controller: controller([]),
        notice: "off",
        computer: "Build server",
        nowSeconds: NOW,
      }),
    );
    expect(html).toContain('data-notice="off"');
    expect(html).toContain("The compact transcript is off in ANet Inbox on Build server.");
    expect(html).toContain(ANET_INBOX_TRANSCRIPTS_COMMAND);
    expect(html).toContain('data-testid="anet-transcript-copy-command"');
    expect(html).not.toContain('data-testid="anet-transcript-entries"');
    expect(
      html.match(/<p[\s\S]*?<\/p>/g)?.filter((p) => p.includes("anet-transcript-notice")),
    ).toHaveLength(1);
  });

  it("shows tool calls collapsed, subagent work folded, and a divider per turn", () => {
    const entries = [
      entry(1, { role: "user", text: "Run the tests", turn: 4 }),
      entry(2, {
        role: "tool",
        text: "",
        turn: 4,
        tool: { id: "toolu_1", name: "Bash", label: "go test ./...", state: "error" },
      }),
      entry(3, {
        role: "tool",
        text: "",
        turn: 4,
        tool: { id: "toolu_2", name: "Task", label: "Review the diff", state: "running" },
      }),
      entry(4, { role: "agent", text: "Reading files", turn: 4, sub: true }),
      entry(5, {
        role: "tool",
        text: "",
        turn: 4,
        sub: true,
        tool: { id: "toolu_3", name: "Read", label: "main.go", state: "done" },
      }),
      entry(6, { role: "agent", text: "One test fails.", turn: 4, cut: true }),
      entry(7, { role: "event", text: "Background task finished", turn: 5 }),
    ];
    const items = transcriptItemsOf(entries);
    expect(items.map((item) => item.kind)).toEqual([
      "turn",
      "entry",
      "entry",
      "entry",
      "entry",
      "turn",
      "entry",
    ]);
    const task = items[3];
    expect(task?.kind === "entry" && task.sub.map((item) => item.seq)).toEqual([4, 5]);

    const html = render(
      createElement(ANetTranscriptView, {
        controller: controller(entries, true),
        notice: null,
        computer: "Desk",
        nowSeconds: NOW,
      }),
    );
    expect(html.match(/data-testid="anet-transcript-tool"/g)).toHaveLength(2);
    expect(html).not.toContain('aria-expanded="true"');
    expect(html).not.toContain("anet-transcript-entry-detail");
    expect(html).toContain('data-testid="anet-transcript-subagent"');
    expect(html).toContain("Subagent work (2 entries)");
    // The folded entries are not rendered until the fold is opened.
    expect(html).not.toContain("Reading files");
    expect(html.match(/data-testid="anet-transcript-turn"/g)).toHaveLength(2);
    expect(html).toContain("Turn 4");
    expect(html).toContain("Shortened");
    expect(html).toContain('data-testid="anet-transcript-older"');
  });

  it("folds subagent entries without their Task entry together", () => {
    const items = transcriptItemsOf([
      entry(1, { sub: true }),
      entry(2, { sub: true }),
      entry(3, { turn: 1 }),
    ]);
    expect(items[0]).toMatchObject({ kind: "sub" });
    expect(items[0]?.kind === "sub" && items[0].entries.map((item) => item.seq)).toEqual([1, 2]);
  });

  it("draws an edit as a diff without file headers", () => {
    expect(
      diffLinesOf("--- a/main.go\n+++ b/main.go\n@@ -1,2 +1,2 @@\n package main\n-old\n+new\n"),
    ).toEqual([" @@ -1,2 +1,2 @@", " package main", "-old", "+new"]);
  });

  it("shows bidirectional and zero-width characters of an edit as codes", () => {
    const hidden = "+if user == \u202Eadmin\u202C {\u200B";
    const base = controller([]);
    const html = render(
      createElement(EntryDetail, {
        controller: {
          ...base,
          details: new Map([
            [
              3,
              {
                loading: false,
                reason: null,
                detail: { diff: `@@ -1 +1 @@\n-if user == admin {\n${hidden}\n` },
              },
            ],
          ]),
        } as ANetTranscriptController,
        seq: 3,
        tool: "Edit",
      }),
    );
    expect(html).toContain('data-testid="anet-transcript-diff"');
    expect(html).toContain("⟨U+202E⟩");
    expect(html).toContain("⟨U+200B⟩");
    expect(html).not.toContain("\u202E");
  });
});

describe("the session row", () => {
  const render = (element: ReactElement) =>
    renderToStaticMarkup(
      createElement(ANetOneIntlProvider, {
        initialLocale: "en-US",
        children: createElement("ul", null, element),
      }),
    );

  it("shows the title, computer and directory, the status, the tool now running and the time", () => {
    const html = render(
      createElement(ANetSessionRow, {
        session: session({ state: "working" }),
        computer: null,
        localName: "Desk",
        status: "working",
        reach: null,
        nowSeconds: NOW,
        onOpen: () => {},
      }),
    );
    expect(html).toContain("Fix the flash script");
    expect(html).toContain("Desk");
    expect(html).toContain('data-testid="anet-session-place"');
    expect(html).toContain("anet-card");
    expect(html).toContain("Working");
    expect(html).toContain("Bash: go test ./...");
    expect(html).not.toContain("All tests pass.");
  });

  it("shows the last reply of an idle session and an unreachable computer with the last sync", () => {
    const html = render(
      createElement(ANetSessionRow, {
        session: session({ state: "idle" }),
        computer: SERVER,
        localName: "Desk",
        status: "unreachable",
        reach: { lastOkAt: NOW - 120, failing: "timeout" },
        nowSeconds: NOW,
        onOpen: () => {},
      }),
    );
    expect(html).toContain('data-status="unreachable"');
    expect(html).toContain("Build server not reachable since");
    expect(html).toContain("All tests pass.");
    expect(html).not.toContain("Bash: go test");
  });

  it("says Waiting for you for a session with an open request", () => {
    const html = render(
      createElement(ANetSessionRow, {
        session: session({ state: "waiting" }),
        computer: null,
        localName: null,
        status: "waiting",
        reach: null,
        nowSeconds: NOW,
        onOpen: () => {},
      }),
    );
    expect(html).toContain("Waiting for you");
    expect(html).toContain("This computer");
  });
});

describe("copy", () => {
  const locales: Record<string, Record<string, string>> = {
    "zh-CN": anetLinkSessionsMessagesZhCN,
    "ja-JP": anetLinkSessionsMessagesJaJP,
    "ko-KR": anetLinkSessionsMessagesKoKR,
    "es-ES": anetLinkSessionsMessagesEsES,
    "pt-BR": anetLinkSessionsMessagesPtBR,
    "ru-RU": anetLinkSessionsMessagesRuRU,
    "tr-TR": anetLinkSessionsMessagesTrTR,
    "id-ID": anetLinkSessionsMessagesIdID,
    "hi-IN": anetLinkSessionsMessagesHiIN,
  };

  it("has every English key in every language, with the same placeholders", () => {
    const keys = Object.keys(anetLinkSessionsMessagesEnUS).sort();
    const placeholders = (text: string) =>
      [...new Set([...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]))].sort();
    for (const [locale, messages] of Object.entries(locales)) {
      expect(Object.keys(messages).sort(), locale).toEqual(keys);
      for (const key of keys) {
        expect(placeholders(messages[key]!), `${locale} ${key}`).toEqual(
          placeholders(anetLinkSessionsMessagesEnUS[key]!),
        );
      }
    }
  });

  it("covers every status, tool state and notice the views ask for", () => {
    for (const status of ["working", "waiting", "idle", "ended"]) {
      expect(anetLinkSessionsMessagesEnUS[`anetLink.sessions.status.${status}`]).toBeTruthy();
    }
    for (const state of ["running", "done", "error", "denied"]) {
      expect(
        anetLinkSessionsMessagesEnUS[`anetLink.sessions.transcript.tool.${state}`],
      ).toBeTruthy();
    }
    for (const notice of ["off", "gone", "missing", "unsupported"]) {
      expect(anetLinkSessionsMessagesEnUS[`anetLink.sessions.transcript.${notice}`]).toBeTruthy();
    }
  });

  it("is formal: no exclamation marks", () => {
    for (const messages of [anetLinkSessionsMessagesEnUS, ...Object.values(locales)]) {
      for (const text of Object.values(messages)) expect(text).not.toMatch(/[!！]/);
    }
  });
});
