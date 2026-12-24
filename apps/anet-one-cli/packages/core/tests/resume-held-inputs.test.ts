import { describe, expect, it } from "vitest";
import {
  createSessionId,
  modelMessageContentToText,
  SessionEventType,
  type ModelInputMessage,
  type SessionInputRecord,
  type SessionStorePort,
} from "@anet-one/contracts";
import { createTestAgentRuntime } from "./test-agent-runtime.js";
import { createTestSessionEventStore } from "./test-event-store.js";
import { createTestModelFactory } from "./test-runtime-model.js";
import { createRecordingMessageStore } from "./runtime-output-token-continuation-test-helpers.js";

// spec-base 5.1「Work survives resume」：重启前已接纳的输入保持 admitted，恢复后以同一 id 回到会话队列，
// 队列暂停（restart），不自动投递；未读的后台通知随下一次投递成批送达后记为 promoted。
const SESSION_ID = createSessionId("resume-held-inputs");

function intent(id: string, seq: number, text: string) {
  return {
    sourceCommandId: `cmd_${id}`,
    queueItemId: id,
    clientId: "desktop",
    kind: "sendText" as const,
    text,
    admissionSeq: seq,
    admittedAt: 1_000 + seq,
    requestedDelivery: "queue" as const,
    admittedDelivery: "queue" as const,
  };
}

function seedStore() {
  const base = createRecordingMessageStore();
  const ledger = new Map<string, SessionInputRecord>();
  let sequence = 0;
  const store = {
    ...base,
    ledger,
    async saveSessionInput(input: Parameters<NonNullable<SessionStorePort["saveSessionInput"]>>[0]) {
      const existing = ledger.get(input.id);
      ledger.set(input.id, {
        ...input,
        admittedSequence: existing?.admittedSequence ?? sequence++,
        status: existing?.status ?? "admitted",
        time: { created: existing?.time.created ?? 1, updated: 2 },
      } as SessionInputRecord);
    },
    async listSessionInputs(input: { sessionID: string; status?: string }) {
      return [...ledger.values()].filter(
        (record) =>
          record.sessionID === input.sessionID && (!input.status || record.status === input.status),
      );
    },
    async settleSessionInput(input: { id: string; status: string; reason?: string }) {
      const record = ledger.get(input.id);
      if (record?.status === "admitted")
        ledger.set(input.id, {
          ...record,
          status: input.status as SessionInputRecord["status"],
          statusReason: input.reason,
        });
    },
    async markSessionInputPromoted(input: { id: string; promotedMessageID: string }) {
      const record = ledger.get(input.id);
      if (record)
        ledger.set(input.id, {
          ...record,
          status: "promoted",
          promotedMessageID: input.promotedMessageID as SessionInputRecord["promotedMessageID"],
        });
    },
  };
  return store;
}

async function seed() {
  const store = seedStore();
  await store.createSession({
    id: SESSION_ID,
    projectID: "project",
    directory: "/workspace",
    title: "held inputs",
    version: "test",
    time: { created: 1, updated: 2 },
  });
  await store.saveMessage({
    id: "user-1",
    sessionID: SESSION_ID,
    role: "user",
    time: { created: 1 },
    agent: "anetone",
  });
  await store.savePart({
    id: "user-1-text",
    sessionID: SESSION_ID,
    messageID: "user-1",
    type: "text",
    text: "Start the report.",
  });
  // 重启前已接纳、尚未投递的两条本人输入，一条维护命令，一条未读的后台通知。
  await store.saveSessionInput({
    id: "queue_a",
    sessionID: SESSION_ID,
    kind: "sendText",
    delivery: "queue",
    payload: { text: "Add the summary table.", intent: intent("queue_a", 0, "Add the summary table.") },
  });
  await store.saveSessionInput({
    id: "queue_b",
    sessionID: SESSION_ID,
    kind: "sendText",
    delivery: "guide",
    payload: { text: "Use the March figures.", intent: intent("queue_b", 1, "Use the March figures.") },
  });
  await store.saveSessionInput({
    id: "compact_c",
    sessionID: SESSION_ID,
    kind: "compact",
    delivery: "queue",
    payload: { text: "" },
  });
  await store.saveSessionInput({
    id: "notice_d",
    sessionID: SESSION_ID,
    kind: "backgroundNotification",
    delivery: "queue",
    payload: {
      text: "<task-notification>\n<task-id>agent_tables</task-id>\n<status>completed</status>\n<summary>Agent \"Build tables\" completed</summary>\n</task-notification>",
    },
  });
  return store;
}

function buildRuntime(store: ReturnType<typeof seedStore>, requests: ModelInputMessage[][]) {
  const eventStore = createTestSessionEventStore();
  const runtime = createTestAgentRuntime(
    SESSION_ID,
    { titleGeneration: { enabled: false } },
    {
      eventStore,
      sessionStore: store as unknown as SessionStorePort,
      modelFactory: createTestModelFactory({
        async generateText(request: { messages: ModelInputMessage[] }) {
          requests.push(structuredClone(request.messages));
          return {
            text: "ok",
            finishReason: "stop",
            usage: { inputTokens: 1, outputTokens: 1, totalTokens: 2 },
          };
        },
      } as never),
    },
  );
  return { runtime, eventStore };
}

describe("admitted inputs survive resume", () => {
  it("keeps queued inputs admitted and returns them to a paused queue in order", async () => {
    const store = await seed();
    const requests: ModelInputMessage[][] = [];
    const { runtime, eventStore } = buildRuntime(store, requests);

    await runtime.resumeFromStore();

    // 重启规则：恢复不开轮，不自动投递。
    expect(requests).toHaveLength(0);
    const events = await eventStore.getEvents(SESSION_ID);
    const pauseIndex = events.findIndex(
      (event) => event.type === SessionEventType.QueueAutoDrainChanged,
    );
    expect(events[pauseIndex]?.payload).toEqual({ autoDrain: false, reason: "restart" });
    const queued = events
      .map((event, index) => ({ event, index }))
      .filter(({ event }) => event.type === SessionEventType.TurnSteerQueued);
    expect(queued.map(({ event }) => (event.payload as { pendingInputId: string }).pendingInputId)).toEqual([
      "queue_a",
      "queue_b",
    ]);
    // 先暂停再入队：Host 的自动续跑读到的已是暂停的队列。
    expect(queued.every(({ index }) => index > pauseIndex)).toBe(true);
    expect(queued[1]?.event.payload).toMatchObject({
      delivery: "queue",
      input: "Use the March figures.",
      intent: { sourceCommandId: "cmd_queue_b", queueItemId: "queue_b", admittedDelivery: "queue" },
    });
    expect((await runtime.getProjection()).pendingSteerInputs.map((item) => item.pendingInputId)).toEqual(
      ["queue_a", "queue_b"],
    );

    // 账本：输入与通知保持 admitted，维护命令照旧收口。
    expect(store.ledger.get("queue_a")?.status).toBe("admitted");
    expect(store.ledger.get("queue_b")?.status).toBe("admitted");
    expect(store.ledger.get("notice_d")?.status).toBe("admitted");
    expect(store.ledger.get("compact_c")).toMatchObject({
      status: "discarded",
      statusReason: "session_resumed",
    });
    // 同 id 重入不改变接纳顺序。
    expect(store.ledger.get("queue_a")?.admittedSequence).toBe(0);
    expect(store.ledger.get("queue_b")?.admittedSequence).toBe(1);
  });

  it("delivers unread background notices with the next turn and marks them promoted", async () => {
    const store = await seed();
    const requests: ModelInputMessage[][] = [];
    const { runtime } = buildRuntime(store, requests);
    await runtime.resumeFromStore();

    await runtime.executeTurn("Continue.");

    const text = requests[0]!.map((message) => modelMessageContentToText(message.content)).join("\n");
    expect(text).toContain("arrived before ANet One restarted and had not been read yet");
    expect(text).toContain("<task-id>agent_tables</task-id>");
    expect(store.ledger.get("notice_d")?.status).toBe("promoted");
    expect(store.ledger.get("notice_d")?.promotedMessageID).toBeTruthy();
  });

  it("does not deliver the restored notices twice after another resume", async () => {
    const store = await seed();
    const requests: ModelInputMessage[][] = [];
    const first = buildRuntime(store, requests);
    await first.runtime.resumeFromStore();
    await first.runtime.executeTurn("Continue.");

    const second = buildRuntime(store, requests);
    await second.runtime.resumeFromStore();
    await second.runtime.executeTurn("And now?");
    const last = requests.at(-1)!;
    const lastUser = last.filter((message) => message.role === "user").at(-1);
    expect(modelMessageContentToText(lastUser!.content)).not.toContain("had not been read yet");
  });
});
