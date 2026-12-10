// 闲时任务下线后，旧会话里的 OffPeakCreate / OffPeakList 调用、闲时 Provider 身份与
// off_peak_request_replaced 结束原因只作为普通历史保留：冷恢复照常投影，续跑照常发送。
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createSqliteSessionStore } from "@anet-one/adapters/storage";
import {
  createMessageId,
  createPartId,
  type MessageId,
  type MessagePart,
  type MessageWithParts,
  type ModelId,
  type ModelProviderId,
  type SessionId,
} from "@anet-one/contracts";
import { ProductProjection } from "../src/anet-one-protocol-v4/index.js";
import { synthesizeEventsFromMessages } from "../src/anet-one-protocol-v4/transcript-hydration.js";
import {
  createRegistryBackedTestApp,
  createTestProviderRegistry,
} from "./helpers/registry-backed-test-app.js";

const RETIRED_PROVIDER_ID = "account:retired-offpeak-plan";
const CREATE_OUTPUT = JSON.stringify({
  task: { offPeakTaskId: "offpeak-legacy-1", title: "Refactor utils", status: "queued" },
  message: "Idle-time task queued.",
});
const LIST_OUTPUT = JSON.stringify({ tasks: [] });

function retiredToolParts(sessionID: SessionId, messageID: MessageId): MessagePart[] {
  return [
    {
      id: createPartId("legacy-offpeak-create"),
      sessionID,
      messageID,
      type: "tool",
      callID: "call-legacy-offpeak-create",
      tool: "OffPeakCreate",
      state: {
        status: "completed",
        input: { title: "Refactor utils", prompt: "Refactor the utils directory." },
        output: CREATE_OUTPUT,
        title: "OffPeakCreate",
        metadata: {},
        time: { start: 21, end: 22 },
      },
    },
    {
      id: createPartId("legacy-offpeak-list"),
      sessionID,
      messageID,
      type: "tool",
      callID: "call-legacy-offpeak-list",
      tool: "OffPeakList",
      state: {
        status: "completed",
        input: {},
        output: LIST_OUTPUT,
        title: "OffPeakList",
        metadata: {},
        time: { start: 23, end: 24 },
      },
    },
  ] as MessagePart[];
}

function retiredAssistant(
  sessionID: SessionId,
  id: MessageId,
  parentID: MessageId,
  created: number,
): MessageWithParts["info"] {
  return {
    id,
    sessionID,
    role: "assistant",
    parentID,
    agent: "anet-one-agent",
    time: { created, completed: created + 5 },
    providerId: RETIRED_PROVIDER_ID as ModelProviderId,
    modelId: "model-retired" as ModelId,
    finish: "off_peak_request_replaced",
    mode: "build",
    path: { cwd: "/", root: "/" },
    cost: 0,
    tokens: { input: 1, output: 1, reasoning: 0, cache: { read: 0, write: 0 } },
  } as MessageWithParts["info"];
}

describe("已下线闲时任务的会话历史", () => {
  it("冷恢复把 OffPeakCreate / OffPeakList 记录投影为普通工具调用", () => {
    const sessionID = "s1" as SessionId;
    const userId = "u-legacy" as MessageId;
    const assistantId = "a-legacy" as MessageId;
    const messages: MessageWithParts[] = [
      {
        info: {
          id: userId,
          sessionID,
          role: "user",
          agent: "anet-one-agent",
          time: { created: 10 },
          modelSelection: {
            providerId: RETIRED_PROVIDER_ID as ModelProviderId,
            modelId: "model-retired" as ModelId,
          },
        },
        parts: [
          {
            id: createPartId("legacy-user-text"),
            sessionID,
            messageID: userId,
            type: "text",
            text: "Queue the refactor for tonight.",
          },
        ],
      },
      {
        info: retiredAssistant(sessionID, assistantId, userId, 20),
        parts: retiredToolParts(sessionID, assistantId),
      },
    ];

    const projection = new ProductProjection("s1", "epoch");
    for (const event of synthesizeEventsFromMessages(messages, { sessionId: "s1" })) {
      projection.applyEvent(event);
    }
    const rows = projection.getSnapshot().rows.window;

    expect(
      rows.find(
        (row) => row.kind === "toolCall" && row.toolCallId === "call-legacy-offpeak-create",
      ),
    ).toMatchObject({
      toolName: "OffPeakCreate",
      status: "success",
      input: { title: "Refactor utils", prompt: "Refactor the utils directory." },
    });
    expect(
      rows.find((row) => row.kind === "toolCall" && row.toolCallId === "call-legacy-offpeak-list"),
    ).toMatchObject({ toolName: "OffPeakList", status: "success" });
  });

  it("SQLite 中含闲时工具调用的会话可以恢复并继续发送，且不再暴露闲时工具", async () => {
    const root = await mkdtemp(join(tmpdir(), "retired-off-peak-history-"));
    const selection = {
      providerId: "provider-a",
      modelId: "model-a",
      options: { reasoningLevel: "low" },
    };
    const requests: Array<{ messages: string; tools: string[] }> = [];
    const common = {
      env: { ANET_ONE_HOME: root },
      skipUserConfig: true,
      providerRegistry: createTestProviderRegistry([selection]),
      configuredDefaultModelSelection: selection,
      runtimeConfig: { workingDirectory: root, mcp: { enabled: false }, modelSelection: selection },
      modelExecutor: {
        async generateText(request: { messages: unknown; tools?: readonly { name: string }[] }) {
          requests.push({
            messages: JSON.stringify(request.messages),
            tools: (request.tools ?? []).map((tool) => tool.name),
          });
          return {
            finishReason: "stop" as const,
            text: "continued",
            usage: { inputTokens: 1, outputTokens: 1, totalTokens: 2 },
          };
        },
      },
    };
    let store = await createSqliteSessionStore({ dbPath: join(root, "sessions.sqlite") });
    let app = await createRegistryBackedTestApp({ ...common, sessionStore: store });
    try {
      await app.submitPrompt("Create session");
      const sessionID = app.sessionId as SessionId;
      const history = await store.messages({ sessionID });
      const lastCreated = Math.max(...history.map((message) => message.info.time.created));
      const userId = createMessageId();
      await store.saveMessage({
        id: userId,
        sessionID,
        role: "user",
        agent: "anet-one-agent",
        time: { created: lastCreated + 10 },
        modelSelection: {
          providerId: RETIRED_PROVIDER_ID as ModelProviderId,
          modelId: "model-retired" as ModelId,
        },
      });
      await store.savePart({
        id: createPartId(),
        sessionID,
        messageID: userId,
        type: "text",
        text: "Queue the refactor for tonight.",
      });
      const assistantId = createMessageId();
      await store.saveMessage(retiredAssistant(sessionID, assistantId, userId, lastCreated + 20));
      for (const part of retiredToolParts(sessionID, assistantId)) await store.savePart(part);
      await app.close?.();
      store.close();

      store = await createSqliteSessionStore({ dbPath: join(root, "sessions.sqlite") });
      app = await createRegistryBackedTestApp({
        ...common,
        sessionStore: store,
        sessionId: sessionID,
        resume: true,
      });
      await app.resume();
      await app.submitPrompt("Continue after the upgrade");

      const last = requests.at(-1)!;
      expect(last.messages).toContain("Continue after the upgrade");
      expect(last.messages).toContain("Queue the refactor for tonight.");
      expect(last.tools).not.toContain("OffPeakCreate");
      expect(last.tools).not.toContain("OffPeakList");
      expect(app.runtime.getSessionModelSelection()).toMatchObject({
        providerId: "provider-a",
        modelId: "model-a",
      });
    } finally {
      await app.close?.();
      store.close();
      await rm(root, { recursive: true, force: true });
    }
  });
});
