import { describe, expect, it } from "vitest";
import type { ConversationRow } from "@anet-one/shared/anet-one-protocol-v4";
import { oneCapabilityOf } from "../src/anet-inbox/oneCapability.js";
import {
  publishedProjectsOf,
  TASKS_PROJECT_ID,
  tasksFolderPath,
} from "../src/anet-inbox/oneProjects.js";
import { workOriginOf, workTextOf } from "../src/anet-inbox/oneLink.js";
import {
  clipBytes,
  copyEpochOf,
  ENTRY_DETAIL_BYTES,
  ENTRY_TEXT_CHARACTERS,
  entryFingerprint,
  entryOfRow,
  tokenOf,
  toolLabelOf,
  TurnOrdinals,
} from "../src/anet-inbox/transcriptMapping.js";

/* Pure mapping of contract 1.3 for ANet One: capability by contract and features, conversation
   rows to compact entries (contract 1.2 entries with the Inbox's limits), the projects list of
   decision D8, and the first message and origin of work taken from the Inbox. */

const base = {
  turnId: "turn-1",
  createdAt: 1_796_800_000_000,
  createdAtSeq: 1,
};

function row(value: Record<string, unknown>): ConversationRow {
  return { ...base, ...value } as unknown as ConversationRow;
}

describe("capability", () => {
  it("is off for contract 1.2 and before", () => {
    expect(oneCapabilityOf({ contract: "1.2", features: ["live", "start"] }).one).toBe(false);
    expect(oneCapabilityOf({ contract: null, features: null }).one).toBe(false);
    expect(oneCapabilityOf({ contract: "x.y", features: [] }).one).toBe(false);
  });
  it("names the features of contract 1.3 and later", () => {
    expect(oneCapabilityOf({ contract: "1.3", features: ["live", "delegate"] })).toEqual({
      one: true,
      live: true,
      presence: false,
      start: false,
      delegate: true,
    });
    expect(oneCapabilityOf({ contract: "2.0", features: ["start"] }).start).toBe(true);
  });
});

describe("entries of conversation rows", () => {
  it("maps user input, replies, tools, subagents and files", () => {
    const turns = new TurnOrdinals();
    expect(
      entryOfRow(
        row({
          rowId: 1,
          kind: "userInput",
          text: "Fix it",
          origin: "realUser",
        }),
        turns,
        false,
      ),
    ).toEqual({
      seq: 1,
      at: 1_796_800_000,
      turn: 1,
      role: "user",
      text: "Fix it",
    });
    expect(
      entryOfRow(
        row({
          rowId: 2,
          kind: "userInput",
          text: "Resumed",
          origin: "synthetic",
        }),
        turns,
        false,
      )?.role,
    ).toBe("event");
    expect(
      entryOfRow(
        row({
          rowId: 3,
          kind: "assistantText",
          text: "Done.",
          state: "complete",
          turnId: "turn-2",
        }),
        turns,
        false,
      ),
    ).toMatchObject({ role: "agent", text: "Done.", turn: 2 });
    const tool = row({
      rowId: 4,
      kind: "toolCall",
      toolCallId: "c7",
      toolName: "Bash",
      status: "success",
      inputText: '{"command":"make check"}',
      output: { text: "ok" },
    });
    expect(entryOfRow(tool, turns, false)).toEqual({
      seq: 4,
      at: 1_796_800_000,
      turn: 1,
      role: "tool",
      tool: { id: "c7", name: "Bash", label: "make check", state: "done" },
      input: '{"command":"make check"}',
    });
    expect(entryOfRow(tool, turns, true)?.output).toBe("ok");
    expect(
      entryOfRow(
        row({
          rowId: 5,
          kind: "toolCall",
          toolCallId: "c8",
          toolName: "Write",
          status: "error",
          inputText: "{}",
          error: { code: "permission_denied", message: "Denied by the owner" },
        }),
        turns,
        false,
      )?.tool?.state,
    ).toBe("denied");
    expect(
      entryOfRow(
        row({
          rowId: 6,
          kind: "toolCall",
          toolCallId: "c9",
          toolName: "Read",
          status: "running",
          inputText: "",
        }),
        turns,
        false,
      ),
    ).toMatchObject({ tool: { state: "running", label: "" } });
    expect(
      entryOfRow(
        row({
          rowId: 7,
          kind: "subagent",
          subagentType: "explore",
          status: "running",
          summaryText: "Reading the tests",
        }),
        turns,
        false,
      ),
    ).toMatchObject({
      role: "tool",
      tool: { name: "Agent", label: "Reading the tests", state: "running" },
    });
    expect(
      entryOfRow(row({ rowId: 8, kind: "artifact", displayName: "report.pdf" }), turns, false),
    ).toMatchObject({ role: "event", text: "report.pdf" });
  });

  it("marks input the owner did not write as an event with its origin", () => {
    const turns = new TurnOrdinals();
    // A message from another session: an event naming its sender, never the owner's message.
    expect(
      entryOfRow(
        row({
          rowId: 1,
          kind: "userInput",
          text: "The build is green.",
          origin: "mailbox",
          originMeta: { senderSessionId: "s-9", senderLabel: "Release check" },
        }),
        turns,
        { toolOutput: false },
      ),
    ).toMatchObject({
      role: "event",
      text: "Message from Release check\n\nThe build is green.",
    });
    expect(
      entryOfRow(row({ rowId: 2, kind: "userInput", text: "Hi", origin: "mailbox" }), turns, {
        toolOutput: false,
        locale: "zh",
      }),
    ).toMatchObject({ role: "event", text: "来自 另一个会话 的消息\n\nHi" });
    // The brief of a delegated subtask is an agent's text: an event as well.
    expect(
      entryOfRow(
        row({ rowId: 3, kind: "userInput", text: "Subtask from Mac mini", origin: "realUser" }),
        turns,
        { toolOutput: false, agentInputRowId: 3 },
      ),
    ).toMatchObject({ role: "event", text: "Subtask from Mac mini" });
    // The owner's later messages in that session stay the owner's.
    expect(
      entryOfRow(row({ rowId: 4, kind: "userInput", text: "Thanks", origin: "realUser" }), turns, {
        toolOutput: false,
        agentInputRowId: 3,
      }),
    ).toMatchObject({ role: "user", text: "Thanks" });
  });

  it("keeps reasoning, hooks, markers and unreadable rows on the computer", () => {
    const turns = new TurnOrdinals();
    for (const kind of [
      "reasoning",
      "hookInvocation",
      "timelineMarker",
      "turnHeader",
      "unreadable",
    ]) {
      expect(entryOfRow(row({ rowId: 9, kind, text: "x" }), turns, true)).toBeNull();
    }
    expect(
      entryOfRow(row({ rowId: 10, kind: "assistantText", text: "  " }), turns, true),
    ).toBeNull();
  });

  it("applies the Inbox's limits", () => {
    const turns = new TurnOrdinals();
    const long = entryOfRow(
      row({
        rowId: 1,
        kind: "assistantText",
        text: "字".repeat(ENTRY_TEXT_CHARACTERS + 10),
        state: "complete",
      }),
      turns,
      false,
    )!;
    expect([...long.text!].length).toBe(ENTRY_TEXT_CHARACTERS);
    expect(long.cut).toBe(true);
    const big = entryOfRow(
      row({
        rowId: 2,
        kind: "toolCall",
        toolCallId: "c1",
        toolName: "Write",
        status: "success",
        inputText: "é".repeat(ENTRY_DETAIL_BYTES),
        output: { text: "x".repeat(ENTRY_DETAIL_BYTES + 1) },
      }),
      turns,
      true,
    )!;
    expect(Buffer.byteLength(big.input!, "utf8")).toBeLessThanOrEqual(ENTRY_DETAIL_BYTES);
    expect(big.input_cut).toBe(true);
    expect(big.output_cut).toBe(true);
    expect(clipBytes("aé", 2)).toEqual({ text: "a", cut: true });
  });

  it("labels tool calls by their most telling input", () => {
    expect(toolLabelOf({ file_path: "/src/a.ts", content: "x" }, "")).toBe("/src/a.ts");
    expect(toolLabelOf(undefined, '{"pattern":"TODO"}')).toBe("TODO");
    expect(toolLabelOf(undefined, "not json")).toBe("");
  });

  it("fingerprints content and makes tokens and epochs", () => {
    const turns = new TurnOrdinals();
    const a = entryOfRow(
      row({ rowId: 1, kind: "assistantText", text: "A", state: "streaming" }),
      turns,
      false,
    )!;
    const b = entryOfRow(
      row({ rowId: 1, kind: "assistantText", text: "AB", state: "complete" }),
      turns,
      false,
    )!;
    expect(entryFingerprint(a)).not.toBe(entryFingerprint(b));
    expect(entryFingerprint(a)).toBe(entryFingerprint({ ...a }));
    expect(tokenOf("sess_123", 128, "s")).toBe("sess_123");
    const hashed = tokenOf("/Users/me/Projects/web site", 128, "w");
    expect(hashed).toMatch(/^w[0-9a-f]+$/u);
    expect(copyEpochOf("log-1", "a")).toMatch(/^e[0-9a-f]{24}$/u);
    expect(copyEpochOf("log-1", "a")).not.toBe(copyEpochOf("log-2", "a"));
  });
});

describe("projects of decision D8", () => {
  const day = 24 * 60 * 60 * 1000;
  const nowMs = 1_796_800_000_000;
  it("lists ANet Tasks first and projects opened within 30 days, newest first", () => {
    const tasksPath = tasksFolderPath("/home/me/Documents");
    const { body, projectOf } = publishedProjectsOf(
      [
        {
          id: "old",
          name: "Archive",
          openedAt: nowMs - 31 * day,
          rootPath: "/a",
        },
        {
          id: "web",
          name: "Website",
          openedAt: nowMs - 2 * day,
          rootPath: "/w",
        },
        {
          id: "ops/x",
          name: "  Operations   team ",
          openedAt: nowMs - day,
          rootPath: "/o",
        },
        {
          id: "tasks",
          name: "ANet Tasks",
          openedAt: nowMs,
          rootPath: tasksPath,
        },
      ],
      { nowMs, locale: "zh", tasksPath },
    );
    expect(body.projects[0]).toEqual({
      id: TASKS_PROJECT_ID,
      name: "ANet 任务",
      tasks: true,
    });
    expect(body.projects.map((project) => project.name)).toEqual([
      "ANet 任务",
      "Operations team",
      "Website",
    ]);
    const ops = body.projects[1]!;
    expect(ops.id).toMatch(/^p[0-9a-f]+$/u);
    expect(projectOf.get(ops.id)).toBe("ops/x");
    expect(projectOf.get("web")).toBe("web");
    expect(body.projects[2]!.opened).toBe(Math.floor((nowMs - 2 * day) / 1000));
    expect(tasksPath).toBe("/home/me/Documents/ANet Tasks");
  });
});

describe("work taken from the Inbox", () => {
  const work = {
    id: "t-1",
    kind: "delegate",
    title: "Check the figures",
    text: "Compare the figures with last quarter.",
    project: "",
    role: "",
    from: "Mac mini",
    parent_title: "Quarterly report",
    notify: true,
    thread: "anet-one",
    created: 1,
  };
  it("marks a delegated brief with its origin", () => {
    expect(workTextOf(work, "en")).toBe(
      "Subtask from Mac mini\nPart of the task: Quarterly report\n\nCompare the figures with last quarter.",
    );
    expect(workOriginOf(work, 5)).toEqual({
      kind: "computer",
      name: "Mac mini",
      parentTitle: "Quarterly report",
      notify: true,
      taskId: "t-1",
      at: 5,
    });
  });
  it("keeps the owner's text from a device as it is", () => {
    const fromDevice = {
      ...work,
      kind: "new",
      from: "iPhone",
      parent_title: "",
    };
    expect(workTextOf(fromDevice, "zh")).toBe("Compare the figures with last quarter.");
    expect(workOriginOf(fromDevice, 5)).toEqual({
      kind: "device",
      name: "iPhone",
      taskId: "t-1",
      at: 5,
    });
  });
});
