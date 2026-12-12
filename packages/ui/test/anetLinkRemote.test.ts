import { describe, expect, it } from "vitest";
import type {
  ANetInboxAsk,
  ANetInboxComputer,
  ANetInboxGrant,
  ANetInboxRemoteTask,
  ANetInboxRemoteTaskDetail,
  ANetInboxTask,
} from "@anet-one/services";
import { describeAsk } from "@/anet-link/domain/asks.js";
import {
  ANET_GRANT_DURATIONS,
  ANET_INBOX_PEER_MAYS,
  EMPTY_GRANT_FORM,
  collaboratorCommandOf,
  grantFormProblemsOf,
  grantProblemFieldOf,
  grantProblemMessageId,
  grantRefusalMessageId,
  grantRequestOf,
  mayMessageId,
  sortGrantsForDisplay,
  threadListOf,
} from "@/anet-link/domain/collaborators.js";
import {
  ANET_TASKS_ALL_COMPUTERS,
  ANET_TASKS_THIS_COMPUTER,
  newRemoteTaskProblemsOf,
  normalizeComputerFilter,
  remoteAskOutcomeOf,
  remoteTaskKey,
  remoteTaskRefusalMessageId,
  remoteTaskTimelineOf,
  sentStateMessageId,
  taskRowsOf,
} from "@/anet-link/domain/remoteTasks.js";
import { taskStatusOf } from "@/anet-link/domain/tasks.js";
import {
  ANET_INBOX_DOWNLOAD_COMMANDS,
  ANET_INBOX_PAIR_COMMAND,
  ANET_INBOX_REMOTE_RELEASE,
  ANET_INBOX_SETUP_COMMANDS,
  computerRefusalMessageId,
  joinTextViewOf,
  sortComputersForDisplay,
} from "@/anet-link/domain/computers.js";
import { anetLinkRemoteMessagesEnUS } from "@/anet-link/messages/remote/en-US.js";
import { anetLinkRemoteMessagesEsES } from "@/anet-link/messages/remote/es-ES.js";
import { anetLinkRemoteMessagesHiIN } from "@/anet-link/messages/remote/hi-IN.js";
import { anetLinkRemoteMessagesIdID } from "@/anet-link/messages/remote/id-ID.js";
import { anetLinkRemoteMessagesJaJP } from "@/anet-link/messages/remote/ja-JP.js";
import { anetLinkRemoteMessagesKoKR } from "@/anet-link/messages/remote/ko-KR.js";
import { anetLinkRemoteMessagesPtBR } from "@/anet-link/messages/remote/pt-BR.js";
import { anetLinkRemoteMessagesRuRU } from "@/anet-link/messages/remote/ru-RU.js";
import { anetLinkRemoteMessagesTrTR } from "@/anet-link/messages/remote/tr-TR.js";
import { anetLinkRemoteMessagesZhCN } from "@/anet-link/messages/remote/zh-CN.js";

/* The ANet page's other computers (specs/anet-inbox-link.md, "Other computers"): the installation
   instructions for another computer, the pairing text check before joining, and the list. */

const NOW = 1_796_800_300;
const aidOf = (seed: string) => `bafy${seed}${"q".repeat(55)}`.slice(0, 59);
const SELF_AID = aidOf("desk");
const SERVER_AID = aidOf("buildserver");

function computer(overrides: Partial<ANetInboxComputer> = {}): ANetInboxComputer {
  return {
    aid: SERVER_AID,
    name: "Build server",
    added: NOW - 3_600,
    peer: false,
    openTasks: 0,
    waiting: 0,
    ...overrides,
  };
}

const pairingText = (aid: string, exp: number) =>
  `anet-inbox:1;aid=${aid};code=ABCDEFGHIJ;name=Build server;exp=${exp}`;

describe("installing ANet Inbox on another computer", () => {
  it("downloads the script with the release's checksums, checks and shows it before running it", () => {
    expect(ANET_INBOX_REMOTE_RELEASE).toBe("0.3.1");
    expect(ANET_INBOX_DOWNLOAD_COMMANDS).toEqual([
      "curl -fLO https://github.com/ANetResearch/ANet-Inbox/releases/download/v0.3.1/install.sh",
      "curl -fLO https://github.com/ANetResearch/ANet-Inbox/releases/download/v0.3.1/SHA256SUMS",
      "sha256sum --check --ignore-missing SHA256SUMS",
      "less install.sh",
      "sh install.sh",
    ]);
    // Nothing is piped into a shell.
    expect(ANET_INBOX_DOWNLOAD_COMMANDS.some((command) => command.includes("|"))).toBe(false);
    expect(ANET_INBOX_SETUP_COMMANDS[0]).toBe("anet-inbox install");
    expect(ANET_INBOX_PAIR_COMMAND).toBe("anet-inbox pair");
  });
});

describe("the pairing text before joining", () => {
  const context = { nowSeconds: NOW, ownAid: SELF_AID, computers: [] };

  it("shows the computer's name and AID and the time left", () => {
    expect(joinTextViewOf("  ", context)).toEqual({ kind: "empty" });
    expect(joinTextViewOf(pairingText(SERVER_AID, NOW + 150), context)).toEqual({
      kind: "ready",
      aid: SERVER_AID,
      name: "Build server",
      remainingSeconds: 150,
      already: null,
    });
  });

  it("names the problem of a text that cannot be joined", () => {
    expect(joinTextViewOf("anet-inbox:1;name=x", context)).toEqual({
      kind: "problem",
      problem: "format",
    });
    expect(joinTextViewOf(pairingText(SERVER_AID, NOW - 1), context)).toEqual({
      kind: "problem",
      problem: "expired",
    });
    expect(joinTextViewOf(pairingText(SELF_AID, NOW + 60), context)).toEqual({
      kind: "problem",
      problem: "own",
    });
  });

  it("states that this computer already belongs to that computer", () => {
    const view = joinTextViewOf(pairingText(SERVER_AID, NOW + 60), {
      ...context,
      computers: [computer()],
    });
    expect(view.kind === "ready" && view.already?.name).toBe("Build server");
  });
});

describe("the list of computers", () => {
  it("shows the owner's computers before other people's, by name", () => {
    const sorted = sortComputersForDisplay([
      computer({ aid: aidOf("zed"), name: "Zed", peer: true }),
      computer({ aid: aidOf("rack"), name: "Rack" }),
      computer({ aid: aidOf("alice"), name: "Alice", peer: true }),
      computer({ aid: aidOf("attic"), name: "Attic" }),
    ]);
    expect(sorted.map((entry) => entry.name)).toEqual(["Attic", "Rack", "Alice", "Zed"]);
  });

  it("explains every refusal reason in words and others by code", () => {
    for (const reason of [
      "bad_pair",
      "bad_aid",
      "no_window",
      "node_unavailable",
      "node_refused",
      "timeout",
      "unreachable",
      "refused",
      "unknown_request",
      "unsupported",
      "remote_read_only",
    ]) {
      const id = computerRefusalMessageId(reason);
      expect(id).toBe(`anetLink.computers.refusal.${reason}`);
      expect(anetLinkRemoteMessagesEnUS[id]).toBeTruthy();
    }
    expect(computerRefusalMessageId("bad_op")).toBe("anetLink.computers.refusal.other");
    expect(computerRefusalMessageId(null)).toBe("anetLink.computers.refusal.other");
  });
});

const SERVER = { aid: SERVER_AID, name: "Build server", peer: false };
const ALICE = { aid: aidOf("alice"), name: "Alice's server", peer: true };

function task(overrides: Partial<ANetInboxTask> = {}): ANetInboxTask {
  return {
    id: "t-1",
    thread: "claude:anet-card",
    title: "Run the firmware tests",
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
    ...overrides,
  };
}

function remoteTask(overrides: Partial<ANetInboxRemoteTask> = {}): ANetInboxRemoteTask {
  return { ...task({ state: "running" }), computer: SERVER, host: "Build server", ...overrides };
}

function ask(overrides: Partial<ANetInboxAsk> = {}): ANetInboxAsk {
  return {
    id: "a-1",
    inbox: SERVER_AID,
    inboxName: "Build server",
    state: "waiting",
    received: NOW - 30,
    text: "Flash the board?",
    title: null,
    agent: "Claude Code",
    thread: "claude:anet-card",
    type: "approval",
    risk: 0,
    highRisk: false,
    category: null,
    expires: NOW + 600,
    options: ["Allow", "Deny"],
    deny: 1,
    reason: null,
    detail: null,
    preview: null,
    verdict: null,
    scopes: ["once", "task"],
    form: null,
    free: 0,
    multi: null,
    questions: [],
    taskId: "t-1",
    src: null,
    ...overrides,
  };
}

describe("tasks of other computers", () => {
  it("reads the mirror's states as this computer's", () => {
    expect(taskStatusOf(remoteTask({ state: "queued" }))).toBe("queued");
    expect(taskStatusOf(remoteTask({ state: "running" }))).toBe("running");
    // Waiting with no request left open is running.
    expect(taskStatusOf(remoteTask({ state: "waiting", waiting: [] }))).toBe("running");
    expect(taskStatusOf(remoteTask({ state: "waiting", waiting: ["a-1"] }))).toBe("waiting");
    expect(taskStatusOf(task({ state: "open" }))).toBe("queued");
  });

  it("merges this computer's tasks with others', filtered by computer", () => {
    const local = [task({ id: "t-local", updated: NOW - 10 })];
    const remote = [
      remoteTask({ id: "t-1", waiting: ["a-1"], state: "waiting", updated: NOW - 300 }),
      remoteTask({ id: "t-1", computer: ALICE, updated: NOW - 5 }),
    ];
    const keys = (filter: string) => taskRowsOf(local, remote, filter).map((row) => row.key);
    // Waiting first, then by recency; the same id on two computers stays two rows.
    expect(keys(ANET_TASKS_ALL_COMPUTERS)).toEqual([
      `${SERVER_AID}:t-1`,
      `${ALICE.aid}:t-1`,
      "this:t-local",
    ]);
    expect(keys(ANET_TASKS_THIS_COMPUTER)).toEqual(["this:t-local"]);
    expect(keys(ALICE.aid)).toEqual([`${ALICE.aid}:t-1`]);
    expect(taskRowsOf(local, remote, SERVER_AID)[0]?.computer).toEqual(SERVER);
    expect(remoteTaskKey(remote[1]!)).toBe(`${ALICE.aid}:t-1`);
    // A computer that was removed no longer filters the list.
    expect(normalizeComputerFilter(ALICE.aid, [SERVER])).toBe(ANET_TASKS_ALL_COMPUTERS);
    expect(normalizeComputerFilter(SERVER_AID, [SERVER])).toBe(SERVER_AID);
    expect(normalizeComputerFilter(ANET_TASKS_THIS_COMPUTER, [])).toBe(ANET_TASKS_THIS_COMPUTER);
  });

  it("tells a request's outcome as the mirror records it", () => {
    expect(remoteAskOutcomeOf(ask(), NOW)).toEqual({ kind: "open" });
    expect(remoteAskOutcomeOf(ask({ expires: NOW - 1 }), NOW)).toEqual({ kind: "expired" });
    expect(remoteAskOutcomeOf(ask({ state: "answering" }), NOW)).toEqual({ kind: "answering" });
    expect(remoteAskOutcomeOf(ask({ state: "answered" }), NOW)).toEqual({ kind: "answered" });
    expect(
      remoteAskOutcomeOf(
        ask({
          state: "closed",
          verdict: { accepted: null, reason: "closed", by: "Phone", choice: null, error: null },
        }),
        NOW,
      ),
    ).toEqual({ kind: "closed", by: "Phone" });
    expect(
      remoteAskOutcomeOf(
        ask({
          state: "refused",
          verdict: { accepted: false, reason: "not_owner", by: null, choice: null, error: null },
        }),
        NOW,
      ),
    ).toEqual({ kind: "refused", reason: "not_owner" });
  });

  it("shows the conversation oldest first, with the owner's words and their delivery", () => {
    const detail: ANetInboxRemoteTaskDetail = {
      task: remoteTask(),
      messages: [
        {
          id: "n-1",
          kind: "notice",
          direction: "out",
          peer: null,
          inbox: SERVER_AID,
          inboxName: "Build server",
          at: NOW - 300,
          received: NOW - 300,
          text: "Flashing",
          title: null,
          agent: "Claude Code",
          thread: null,
          replyTo: "t-1",
          progress: null,
          priority: null,
        },
        {
          id: "m-phone",
          kind: "text",
          direction: "in",
          peer: null,
          inbox: SERVER_AID,
          inboxName: "Build server",
          at: NOW - 200,
          received: NOW - 200,
          text: "Use the spare board",
          title: null,
          agent: null,
          thread: null,
          replyTo: "t-1",
          progress: null,
          priority: null,
        },
      ],
      asks: [{ ask: ask({ received: NOW - 250 }) }],
      sent: [
        { id: "o-1", kind: "text", text: "Stop", at: NOW - 100, state: "delivered", reason: null },
        { id: "x-1", kind: "cancel", text: "", at: NOW - 50, state: "sent", reason: null },
        { id: "m-4", kind: "task", text: "New", at: NOW - 40, state: "sent", reason: null },
      ],
    };
    expect(remoteTaskTimelineOf(detail).map((entry) => [entry.kind, entry.key])).toEqual([
      ["agent", "m:n-1"],
      ["ask", "a:a-1"],
      ["owner", "m:m-phone"],
      ["sent", "s:o-1"],
      ["sent", "s:x-1"],
    ]);
    expect(sentStateMessageId({ state: "delivered" })).toBe("anetLink.remoteTasks.sent.delivered");
    expect(sentStateMessageId({ state: "queued" })).toBe("anetLink.remoteTasks.sent.sent");
  });

  it("checks a new task as ANet Inbox does", () => {
    expect(newRemoteTaskProblemsOf({ thread: "", text: "Check the logs" })).toEqual([]);
    expect(newRemoteTaskProblemsOf({ thread: " claude:docs ", text: "Run" })).toEqual([]);
    expect(newRemoteTaskProblemsOf({ thread: "claude docs", text: " " })).toEqual([
      "thread",
      "text",
    ]);
    expect(newRemoteTaskProblemsOf({ thread: "x".repeat(33), text: "Run" })).toEqual(["thread"]);
    expect(newRemoteTaskProblemsOf({ thread: "", text: "x".repeat(4001) })).toEqual(["text"]);
  });

  it("explains each refusal of a message, cancellation or new task", () => {
    for (const reason of [
      "unknown_request",
      "not_owner",
      "task_ended",
      "timeout",
      "unreachable",
      "refused",
      "node_unavailable",
      "bad_text",
      "unsupported",
    ]) {
      const id = remoteTaskRefusalMessageId(reason);
      expect(id).toBe(`anetLink.remoteTasks.refusal.${reason}`);
      expect(anetLinkRemoteMessagesEnUS[id]).toBeTruthy();
    }
    expect(remoteTaskRefusalMessageId("bad_op")).toBe("anetLink.remoteTasks.refusal.other");
  });
});

describe("requests of another person's computer", () => {
  const PEER = { canAllowHighRisk: true, peer: true } as const;

  it("can allow a low-risk request once", () => {
    const view = describeAsk(ask({ risk: 0 }), NOW, PEER);
    expect(view).toMatchObject({ lowRiskOnly: false, peer: true });
    expect(view.actions.map((action) => action.kind)).toEqual(["allow", "deny"]);
  });

  it("can only decline a request of medium or high risk, and says why", () => {
    for (const overrides of [{ risk: 1 }, { risk: 2, highRisk: true }]) {
      const view = describeAsk(ask(overrides), NOW, PEER);
      expect(view.lowRiskOnly).toBe(true);
      expect(view.actions).toEqual([{ kind: "deny", choice: 1 }]);
    }
    // This computer's own other computers keep every option.
    expect(describeAsk(ask({ risk: 1 }), NOW, { peer: false }).actions).toHaveLength(2);
    // On the phone a high-risk request is declined there for the phone's own reason.
    const phone = describeAsk(ask({ risk: 2, highRisk: true }), NOW, {
      canAllowHighRisk: false,
      peer: true,
    });
    expect(phone).toMatchObject({ allowElsewhere: true, lowRiskOnly: false });
  });
});

describe("collaborators", () => {
  const context = { nowSeconds: NOW, ownAid: SELF_AID, deviceAids: [aidOf("phone")] };
  const form = {
    ...EMPTY_GRANT_FORM,
    aid: ` ${aidOf("bob")} `,
    label: "Bob",
    threads: "claude:docs, anet-one:firmware\nclaude:docs",
    may: ["submit", "view"] as const,
  };

  it("reads the threads as typed and sends the permissions in a fixed order", () => {
    expect(threadListOf(" a, b  c\n,d ")).toEqual(["a", "b", "c", "d"]);
    expect(grantRequestOf({ ...form, may: ["submit", "view"] })).toEqual({
      aid: aidOf("bob"),
      label: "Bob",
      threads: ["claude:docs", "anet-one:firmware", "claude:docs"],
      may: ["view", "submit"],
      days: 7,
    });
    expect(grantFormProblemsOf({ ...form, may: ["submit", "view"] }, context)).toEqual([]);
  });

  it("applies ANet Inbox's rules as the owner fills in the form", () => {
    const problems = (change: Partial<typeof form>) =>
      grantFormProblemsOf({ ...form, may: ["view"], ...change }, context).map((problem) => [
        problem.kind,
        grantProblemFieldOf(problem),
      ]);
    expect(problems({ aid: "bafy" })).toEqual([["aid", "aid"]]);
    expect(problems({ aid: SELF_AID })).toEqual([["aid_own", "aid"]]);
    expect(problems({ aid: aidOf("phone") })).toEqual([["aid_device", "aid"]]);
    expect(problems({ label: "  " })).toEqual([["label", "label"]]);
    expect(problems({ threads: "" })).toEqual([["threads", "threads"]]);
    expect(problems({ threads: "claude:docs claude:*" })).toEqual([["thread", "threads"]]);
    expect(
      problems({ threads: Array.from({ length: 17 }, (_, index) => `t${index}`).join(" ") }),
    ).toEqual([["threads", "threads"]]);
    expect(problems({ may: [] })).toEqual([["may", "may"]]);
    expect(problems({ days: 31 })).toEqual([["duration", "days"]]);
    for (const days of ANET_GRANT_DURATIONS) expect(problems({ days })).toEqual([]);
  });

  it("gives the collaborator a command that names this computer safely", () => {
    expect(collaboratorCommandOf(SELF_AID, "Desk")).toBe(
      `anet-inbox upstreams add ${SELF_AID} --name 'Desk' --peer`,
    );
    expect(collaboratorCommandOf(SELF_AID, "Ink's $HOME `desk`")).toBe(
      `anet-inbox upstreams add ${SELF_AID} --name 'Ink'\\''s $HOME \`desk\`' --peer`,
    );
  });

  it("lists grants in force first, newest first", () => {
    const grant = (
      id: string,
      state: ANetInboxGrant["state"],
      created: number,
    ): ANetInboxGrant => ({
      id,
      aid: aidOf("bob"),
      label: "Bob",
      threads: ["claude:docs"],
      may: ["view"],
      until: NOW + 86_400,
      created,
      revoked: state === "revoked" ? NOW - 1 : null,
      state,
    });
    expect(
      sortGrantsForDisplay([
        grant("g-r", "revoked", NOW - 10),
        grant("g-old", "active", NOW - 100),
        grant("g-x", "expired", NOW - 5),
        grant("g-new", "active", NOW - 1),
      ]).map((entry) => entry.id),
    ).toEqual(["g-new", "g-old", "g-x", "g-r"]);
  });

  it("has words for every problem, permission, duration and refusal", () => {
    const ids = [
      ...["aid", "aid_own", "aid_device", "label", "threads", "may", "duration"].map((kind) =>
        grantProblemMessageId({ kind } as never),
      ),
      grantProblemMessageId({ kind: "thread", thread: "x" }),
      ...ANET_INBOX_PEER_MAYS.map(mayMessageId),
      ...ANET_INBOX_PEER_MAYS.map((may) => `anetLink.collaborators.mayHint.${may}`),
      ...ANET_GRANT_DURATIONS.map((days) => `anetLink.collaborators.form.duration.${days}`),
      ...[
        "bad_grant",
        "node_unavailable",
        "node_refused",
        "unknown_request",
        "unsupported",
        "remote_read_only",
      ].map(grantRefusalMessageId),
    ];
    for (const id of ids) expect(anetLinkRemoteMessagesEnUS[id], id).toBeTruthy();
    expect(grantRefusalMessageId("bad_request")).toBe("anetLink.collaborators.refusal.other");
    expect(mayMessageId("admin")).toBe("anetLink.collaborators.may.other");
  });
});

describe("copy", () => {
  const locales: Record<string, Record<string, string>> = {
    "zh-CN": anetLinkRemoteMessagesZhCN,
    "ja-JP": anetLinkRemoteMessagesJaJP,
    "ko-KR": anetLinkRemoteMessagesKoKR,
    "es-ES": anetLinkRemoteMessagesEsES,
    "pt-BR": anetLinkRemoteMessagesPtBR,
    "ru-RU": anetLinkRemoteMessagesRuRU,
    "tr-TR": anetLinkRemoteMessagesTrTR,
    "id-ID": anetLinkRemoteMessagesIdID,
    "hi-IN": anetLinkRemoteMessagesHiIN,
  };

  it("has every English key in every language, with the same placeholders", () => {
    const keys = Object.keys(anetLinkRemoteMessagesEnUS).sort();
    const placeholders = (text: string) =>
      [...new Set([...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]))].sort();
    for (const [locale, messages] of Object.entries(locales)) {
      expect(Object.keys(messages).sort(), locale).toEqual(keys);
      for (const key of keys) {
        expect(placeholders(messages[key]!), `${locale} ${key}`).toEqual(
          placeholders(anetLinkRemoteMessagesEnUS[key]!),
        );
      }
    }
  });

  it("is formal: no exclamation marks", () => {
    for (const messages of [anetLinkRemoteMessagesEnUS, ...Object.values(locales)]) {
      for (const text of Object.values(messages)) expect(text).not.toMatch(/[!！]/);
    }
  });
});
