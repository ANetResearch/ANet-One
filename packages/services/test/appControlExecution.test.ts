import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AppSessionRef, AppTrustedContext } from "@anet-one/session-control/contracts";
import type { ConversationSnapshot, SessionSummary } from "@anet-one/shared/anet-one-protocol-v4";
import { AGENT_HOST_FEEDBACK, MAX_WORKING_SUBTASKS_PER_TASK } from "../src/agent-host/index.js";
import {
  createAgentHostCoordinator,
  createAgentHostStore,
  type AgentHostCoordinator,
  type AgentHostDelivery,
} from "../src/agent-host/node.js";
import { APP_CONTROL_DELIVERY_FEEDBACK } from "../src/app-control/agentHostPort.js";
import { appControlBindingKey } from "../src/app-control/context.js";
import type { AppControlServiceDependencies } from "../src/app-control/contract.js";
import { appControlCommandId, createAppExecutionPorts } from "../src/app-control/execution.js";
import { ceilingOf, ceilingRefusal, joinedDeliveryOf } from "../src/app-control/agentHostRules.js";
import { operationSnapshotFromFacts } from "../src/app-control/observation.js";

/* Session control on the App position with the coordinator of this computer (spec-base 5.3, 5.4):
   the execution ports with a recording agent service, a real coordinator on a temporary SQLite file,
   and conversation facts served from a table instead of the v4 wire. */

const facts = new Map<string, ConversationSnapshot>();
vi.mock("../src/app-control/observation.js", async (importOriginal) => {
  const original = await importOriginal<typeof import("../src/app-control/observation.js")>();
  return {
    ...original,
    observeAppConversation: async (_agent: unknown, operation: { sessionId: string }) => {
      const initial = facts.get(operation.sessionId);
      if (!initial) throw new Error(`no facts for ${operation.sessionId}`);
      return {
        initial,
        takeCurrent: () => ({ snapshot: initial }),
        updates: (async function* () {})(),
        close: async () => {},
      };
    },
  };
});

const workspacePath = "/work/project";
const appRef = (sessionId: string): AppSessionRef => ({
  kind: "app",
  sourceServerId: "local",
  workspacePath,
  sessionId,
});
const hostRef = (sessionId: string) => ({ workspacePath, sessionId });

function snapshot(
  sessionId: string,
  options: {
    mode?: string;
    queue?: { sourceCommandId: string; admitted: "guide" | "queue" }[];
    rows?: unknown[];
  } = {},
): ConversationSnapshot {
  return {
    sessionId,
    logEpoch: "epoch-1",
    seq: 1,
    config: { mode: options.mode ?? "build" },
    queue: {
      items: (options.queue ?? []).map((item, index) => ({
        queueItemId: `q-${index}`,
        sourceCommandId: item.sourceCommandId,
        delivery: { requested: "guide", admitted: item.admitted },
      })),
    },
    rows: { window: options.rows ?? [] },
    control: { activeWorks: [] },
    pendingInteractions: [],
    pendingCommands: [],
  } as unknown as ConversationSnapshot;
}

const summary = (
  sessionId: string,
  phase: SessionSummary["phase"],
  at: number,
): SessionSummary => ({
  sessionId,
  workspaceId: workspacePath,
  title: sessionId,
  phase,
  sessionEnded: false,
  hasBackgroundWork: false,
  lastActivityAt: at,
  createdAt: 1,
});

let dir = "";
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "anet-one-app-control-"));
  facts.clear();
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

function context(callerSessionId: string): AppTrustedContext {
  return {
    caller: "session",
    callerId: `local:${workspacePath}:${callerSessionId}`,
    rootSession: appRef(callerSessionId),
    allowedScopes: [{ kind: "app", scope: "host", sourceServerId: "local" }],
    discoveryScopes: [],
    signal: new AbortController().signal,
    [appControlBindingKey]: {
      connectionId: "conn-1",
      sourceServerId: "local",
      signal: new AbortController().signal,
      assertCurrent: () => {},
      workspacePath,
      callerSessionId,
    },
  } as unknown as AppTrustedContext;
}
const grant = { scope: { kind: "app", scope: "host", sourceServerId: "local" }, fence: "conn-1" };

function setup() {
  const deliveries: { recipient: string; delivery: AgentHostDelivery }[] = [];
  const store = createAgentHostStore(join(dir, "coordinator.sqlite"));
  store.open();
  const coordinator: AgentHostCoordinator = createAgentHostCoordinator({
    store,
    deliver: async (recipient, delivery) => {
      deliveries.push({ recipient: recipient.sessionId, delivery });
      return "accepted";
    },
  });
  const commands: { type: string; sessionId: string | null; payload: unknown }[] = [];
  let nextSession = 0;
  const archived = new Set<string>();
  const deps = {
    sourceServerId: "local",
    projects: {
      readTree: async () => ({
        projects: [],
        tasks: ["parent", "child-0", "child-1", "child-2", "child-3"].map((taskId) => ({
          taskId,
          workspacePath,
          hostId: "local",
          archived: archived.has(taskId),
        })),
      }),
      readProjects: async () => [{ id: "project-1", deleted: false }],
    },
    tasks: {},
    agent: {
      sendConversationCommandV4: vi.fn(async (input: { envelope: Record<string, unknown> }) => {
        const envelope = input.envelope as {
          type: string;
          sessionId: string | null;
          payload: unknown;
        };
        commands.push({
          type: envelope.type,
          sessionId: envelope.sessionId,
          payload: envelope.payload,
        });
        if (
          envelope.type === "sendText" &&
          (envelope.payload as { text?: string }).text === "start"
        )
          return { status: "accepted", result: { type: "inputAccepted", delivery: "startNow" } };
        if (envelope.type === "createSession")
          return {
            status: "accepted",
            result: {
              type: "createSession",
              sessionId: `new-${nextSession++}`,
              input: { delivery: "startNow" },
            },
          };
        return { status: "accepted", result: { type: "inputAccepted", delivery: "queue" } };
      }),
    },
    models: {
      getView: async () => ({
        preferredSelection: { providerId: "p", modelId: "m", options: { reasoningLevel: "high" } },
        providers: [
          {
            providerId: "p",
            config: { visibility: "visible" },
            models: [
              { modelId: "m", config: { optionSpecs: { reasoningLevel: { values: ["high"] } } } },
            ],
          },
        ],
      }),
    },
    prepareCreation: async ({ projectId }: { projectId: string }) => ({
      workspacePath,
      additionalDirectories: [],
      projectId,
    }),
    findCreationReceipts: async () => [],
    agentHost: coordinator,
  } as unknown as AppControlServiceDependencies;
  const ports = createAppExecutionPorts(
    deps,
    async (_context, session) =>
      ({ taskId: session.sessionId, workspacePath, hostId: "local" }) as never,
    (task) => appRef(task.taskId),
  );
  return { coordinator, store, deliveries, commands, ports, archived };
}

describe("SendToSession on the App position", () => {
  it("reports the lane the message actually took and says so in one sentence", async () => {
    const { coordinator, ports, store } = setup();
    coordinator.sessionsChanged({ workspacePath }, [
      summary("parent", "running", 900),
      summary("child-0", "running", 900),
    ]);
    const ctx = context("parent");
    facts.set("parent", snapshot("parent", { mode: "build" }));
    const send = (requestId: string, prompt: string) =>
      ports.sendToSession(
        ctx,
        { session: appRef("child-0"), prompt, requestId } as never,
        grant as never,
      );
    // 提供者能在当前工作中读到它：队列项的车道为 guide。
    const joinedId = appControlCommandId(ctx, "r-1");
    facts.set(
      "child-0",
      snapshot("child-0", { queue: [{ sourceCommandId: joinedId, admitted: "guide" }] }),
    );
    const joined = await send("r-1", "Use the March figures.");
    expect(joined).toMatchObject({ admission: "accepted", delivery: "joined" });
    expect(joined.feedback).toBe(APP_CONTROL_DELIVERY_FEEDBACK.joined);
    expect(joined.operation.commandId).toBe(joinedId);
    // 提供者不能 steer：退回普通队列，不说「已并入」。
    const queuedId = appControlCommandId(ctx, "r-2");
    facts.set(
      "child-0",
      snapshot("child-0", { queue: [{ sourceCommandId: queuedId, admitted: "queue" }] }),
    );
    const queued = await send("r-2", "Also check April.");
    expect(queued).toMatchObject({ admission: "accepted", delivery: "queued" });
    expect(queued.feedback).toBe(APP_CONTROL_DELIVERY_FEEDBACK.after);
    // 收件人空闲：立即开始。
    const started = await send("r-3", "start");
    expect(started).toMatchObject({ delivery: "start_now" });
    expect(started.feedback).toBe(APP_CONTROL_DELIVERY_FEEDBACK.started);
    // 信箱登记在接纳后改为 delivered（去重窗口内保留）；同一句话隔一会儿可以再说。
    expect(store.findMessage(joinedId)?.state).toBe("delivered");
    coordinator.dispose();
  });

  it("says Joined only when the recipient's facts show the guide lane", () => {
    const rows = [{ kind: "userInput", guided: true, sourceCommandId: "cmd-g", turnId: "t1" }];
    expect(
      joinedDeliveryOf(
        snapshot("c", { queue: [{ sourceCommandId: "cmd-g", admitted: "guide" }] }),
        "cmd-g",
      ),
    ).toBe("joined");
    // 提供者不能 steer：退回普通队列。
    expect(
      joinedDeliveryOf(
        snapshot("c", { queue: [{ sourceCommandId: "cmd-g", admitted: "queue" }] }),
        "cmd-g",
      ),
    ).toBe("queued");
    expect(joinedDeliveryOf(snapshot("c", { rows }), "cmd-g")).toBe("joined");
    expect(joinedDeliveryOf(undefined, "cmd-g")).toBe("queued");
  });

  it("refuses a message that would let the recipient work with wider permissions", async () => {
    const { coordinator, ports, commands } = setup();
    facts.set("parent", snapshot("parent", { mode: "plan" }));
    facts.set("child-0", snapshot("child-0", { mode: "build" }));
    const result = await ports.sendToSession(
      context("parent"),
      { session: appRef("child-0"), prompt: "Delete the old files.", requestId: "r-1" } as never,
      grant as never,
    );
    expect(result).toMatchObject({ admission: "rejected", delivery: "none", reason: "ceiling" });
    expect(result.feedback).toContain("plan mode");
    expect(commands).toHaveLength(0);
    expect(ceilingRefusal("yolo", "build")).toBeUndefined();
    expect(ceilingRefusal("build", "build")).toBeUndefined();
    expect(ceilingRefusal("unknown", "plan")).toBe(APP_CONTROL_DELIVERY_FEEDBACK.ceilingUnknown);
    expect(ceilingOf("bypassPermissions")).toBe("yolo");
    coordinator.dispose();
  });

  it("uses the same sentences as the coordinator", () => {
    expect(APP_CONTROL_DELIVERY_FEEDBACK.joined).toBe(AGENT_HOST_FEEDBACK.joined);
    expect(APP_CONTROL_DELIVERY_FEEDBACK.after).toBe(AGENT_HOST_FEEDBACK.after);
    expect(APP_CONTROL_DELIVERY_FEEDBACK.started).toBe(AGENT_HOST_FEEDBACK.started);
    expect(APP_CONTROL_DELIVERY_FEEDBACK.ceilingUnknown).toBe(AGENT_HOST_FEEDBACK.ceilingUnknown);
    expect(APP_CONTROL_DELIVERY_FEEDBACK.ceilingNarrower("plan", "build")).toBe(
      AGENT_HOST_FEEDBACK.ceilingNarrower("plan", "build"),
    );
  });
});

describe("CreateSession above the work limits", () => {
  async function fillTask(coordinator: AgentHostCoordinator) {
    const sessions = [summary("parent", "running", 900)];
    for (let index = 0; index < MAX_WORKING_SUBTASKS_PER_TASK; index += 1) {
      coordinator.subscribe({
        subscriber: hostRef("parent"),
        target: hostRef(`child-${index}`),
        boundToParent: true,
      });
      sessions.push(summary(`child-${index}`, "running", 900));
    }
    coordinator.sessionsChanged({ workspacePath }, sessions);
    return sessions;
  }
  const create = (requestId: string) =>
    ({
      project: { kind: "app", projectId: "project-1" },
      prompt: "Summarise the logs.",
      brief: "The logs are in ./logs.",
      requestId,
    }) as never;

  it("queues the creation, starts it when a subtask finishes, and notifies the creator", async () => {
    const { coordinator, ports, commands, deliveries } = setup();
    const sessions = await fillTask(coordinator);
    const queued = await ports.createSession(context("parent"), create("c-1"), grant as never);
    expect(queued).toMatchObject({ creation: "queued", firstInput: "unknown" });
    expect(queued.feedback).toBe(AGENT_HOST_FEEDBACK.creationQueued(1, "task"));
    // 同一请求的重试不再排一次。
    const retried = await ports.createSession(context("parent"), create("c-1"), grant as never);
    expect(retried.creation).toBe("queued");
    expect((await coordinator.service.getTaskActivity(hostRef("parent"))).queuedCreations).toBe(1);
    expect(commands).toHaveLength(0);

    sessions[1] = summary("child-0", "completedSuccess", 2_000);
    coordinator.sessionsChanged({ workspacePath }, sessions);
    await vi.waitFor(() => expect(commands).toHaveLength(1));
    const payload = commands[0]!.payload as { firstInput: { text: string } };
    expect(payload.firstInput.text).toContain("<handover>\nThe logs are in ./logs.\n</handover>");
    // 新会话成为父任务的子任务，开始的通知随后送达父任务。
    await vi.waitFor(
      () =>
        expect(
          deliveries.some(
            (entry) =>
              entry.recipient === "parent" && entry.delivery.text.includes("Event: started"),
          ),
        ).toBe(true),
      { timeout: 4_000 },
    );
    expect(
      (await coordinator.service.getTaskActivity(hostRef("parent"))).subtasks.map(
        (child) => child.session.sessionId,
      ),
    ).toContain("new-0");
    coordinator.dispose();
  });

  it("does not start a queued creation once its creator was archived", async () => {
    const { coordinator, ports, commands, deliveries, archived } = setup();
    const sessions = await fillTask(coordinator);
    await ports.createSession(context("parent"), create("c-2"), grant as never);
    archived.add("parent");
    sessions[1] = summary("child-0", "completedSuccess", 2_000);
    coordinator.sessionsChanged({ workspacePath }, sessions);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(commands).toHaveLength(0);
    await vi.waitFor(
      () =>
        expect(
          deliveries.some((entry) => entry.delivery.text.includes("could not be started")),
        ).toBe(true),
      { timeout: 4_000 },
    );
    coordinator.dispose();
  });
});

describe("operations of messages that joined the current work", () => {
  const operation = { session: appRef("child"), sessionId: "child", commandId: "cmd-g" };
  const header = (state: string) => ({
    kind: "turnHeader",
    rowId: 1,
    turnId: "t1",
    createdAtSeq: 1,
    sourceCommandId: "cmd-first",
    state,
  });
  const guided = {
    kind: "userInput",
    rowId: 5,
    turnId: "t1",
    createdAtSeq: 5,
    guided: true,
    sourceCommandId: "cmd-g",
  };

  it("follow the turn that read them", () => {
    expect(
      operationSnapshotFromFacts(
        operation,
        snapshot("child", { rows: [header("running"), guided] }),
      ).status,
    ).toBe("running");
    expect(
      operationSnapshotFromFacts(
        operation,
        snapshot("child", { rows: [header("completedSuccess"), guided] }),
      ).status,
    ).toBe("completed");
  });

  it("stay running while their turn runs after its header left the window", () => {
    const facts = snapshot("child", { rows: [guided] });
    (facts.control as { activeWorks: unknown[] }).activeWorks = [
      { kind: "primaryTurn", sourceCommandId: "cmd-first", startedAt: 1 },
    ];
    expect(operationSnapshotFromFacts(operation, facts).status).toBe("running");
  });
});
