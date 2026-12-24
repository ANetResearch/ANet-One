import { mkdtemp, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { SessionSummary } from "@anet-one/shared/anet-one-protocol-v4";
import {
  AGENT_HOST_FEEDBACK,
  MAX_AGENT_QUEUE_DEPTH,
  MAX_WORKING_AGENTS_PER_COMPUTER,
  MAX_WORKING_SUBTASKS_PER_TASK,
  type AgentHostSessionRef,
} from "../src/agent-host/index.js";
import {
  createAgentHostCoordinator,
  createAgentHostStore,
  resolveTargetComputer,
  listOwnerComputers,
  type AgentHostCoordinator,
  type AgentHostDelivery,
  type AgentHostDeliveryOutcome,
} from "../src/agent-host/node.js";

/* The coordinator of this computer (spec-base 5.3, decisions D3 and D5): an SQLite file in a temporary
   directory, a manual clock and manual timers, and a recording delivery port. No runtime, no Inbox. */

const workspace = { workspacePath: "/work/project" };
const ref = (sessionId: string): AgentHostSessionRef => ({ ...workspace, sessionId });
const summary = (
  sessionId: string,
  phase: SessionSummary["phase"],
  lastActivityAt: number,
  title = `Title ${sessionId}`,
): SessionSummary => ({
  sessionId,
  workspaceId: workspace.workspacePath,
  title,
  phase,
  sessionEnded: false,
  hasBackgroundWork: false,
  lastActivityAt,
  createdAt: 1,
});

let dir = "";
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "anet-one-agent-host-"));
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

function harness(
  options: {
    outcome?: AgentHostDeliveryOutcome;
    queueLength?: number;
    /** Decides per delivery (for example: a paused queue rejects all but the owner's input). */
    decide?: (delivery: AgentHostDelivery) => AgentHostDeliveryOutcome;
    taskState?: (session: AgentHostSessionRef) => "active" | "archived" | "deleted" | "unknown";
    clock?: number;
  } = {},
) {
  let clock = options.clock ?? 1_000;
  const timers: { at: number; run: () => void; cancelled: boolean }[] = [];
  const deliveries: { recipient: AgentHostSessionRef; delivery: AgentHostDelivery }[] = [];
  const store = createAgentHostStore(join(dir, "agent-host", "coordinator.sqlite"));
  store.open();
  const coordinator = createAgentHostCoordinator({
    store,
    now: () => clock,
    setTimer: (run, ms) => {
      const timer = { at: clock + ms, run, cancelled: false };
      timers.push(timer);
      return timer;
    },
    clearTimer: (handle) => {
      (handle as { cancelled: boolean }).cancelled = true;
    },
    deliver: async (recipient, delivery) => {
      deliveries.push({ recipient, delivery });
      return options.decide?.(delivery) ?? options.outcome ?? "accepted";
    },
    ...(options.taskState
      ? { readTaskState: async (session: AgentHostSessionRef) => options.taskState!(session) }
      : {}),
    readSessionDetail: async (session) => ({
      title: `Title ${session.sessionId}`,
      lastReply: "x".repeat(5_000),
      error: "provider returned 500",
    }),
    readQueueLength: async () => options.queueLength ?? 0,
  });
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
  const advance = async (ms: number) => {
    clock += ms;
    for (const timer of timers.filter(
      (candidate) => !candidate.cancelled && candidate.at <= clock,
    )) {
      timer.cancelled = true;
      timer.run();
    }
    await settle();
    await settle();
  };
  return {
    coordinator,
    store,
    deliveries,
    advance,
    settle,
    setClock: (value: number) => (clock = value),
  };
}

async function observe(coordinator: AgentHostCoordinator, sessions: SessionSummary[]) {
  coordinator.sessionsChanged(workspace, sessions);
  await new Promise((resolve) => setTimeout(resolve, 0));
  await new Promise((resolve) => setTimeout(resolve, 0));
}

describe("agent host coordinator", () => {
  it("keeps its database owner-only under the configured path", async () => {
    const { coordinator } = harness();
    const file = await stat(join(dir, "agent-host", "coordinator.sqlite"));
    if (process.platform !== "win32") expect(file.mode & 0o777).toBe(0o600);
    coordinator.dispose();
  });

  it("notifies a subscriber exactly once when the followed session finishes", async () => {
    const { coordinator, deliveries, advance } = harness();
    await observe(coordinator, [
      summary("parent", "running", 900),
      summary("child", "running", 900),
    ]);
    expect(
      coordinator.subscribe({
        subscriber: ref("parent"),
        target: ref("child"),
        boundToParent: true,
      }),
    ).toEqual({ status: "subscribed", feedback: AGENT_HOST_FEEDBACK.subscribed });

    await observe(coordinator, [
      summary("parent", "running", 900),
      summary("child", "completedSuccess", 2_000),
    ]);
    // 一阵消息：安静 2 秒后才投递。
    expect(deliveries).toHaveLength(0);
    await advance(2_000);
    expect(deliveries).toHaveLength(1);
    const [{ recipient, delivery }] = deliveries;
    expect(recipient.sessionId).toBe("parent");
    expect(delivery).toMatchObject({
      behaviour: "join",
      source: { kind: "session", sessionId: "child" },
      ownerInput: false,
    });
    expect(delivery.text).toContain("<session-notice>");
    expect(delivery.text).toContain("Event: finished");
    // 最后回复至多 4,000 字符；完成时不附错误。
    expect(delivery.text).toContain(`${"x".repeat(4_000)}\n[truncated]`);
    expect(delivery.text).not.toContain("Error:");

    // 同一回合再观察到一次（或 Host 重启后第一次观察）不再通知。
    await observe(coordinator, [
      summary("parent", "running", 900),
      summary("child", "running", 2_100),
    ]);
    await observe(coordinator, [
      summary("parent", "running", 900),
      summary("child", "completedSuccess", 2_000),
    ]);
    await advance(10_000);
    expect(deliveries).toHaveLength(1);
    coordinator.dispose();
  });

  it("reports a failure with the error, and never merges notices of different sessions into one input", async () => {
    const { coordinator, deliveries, advance } = harness();
    await observe(coordinator, [
      summary("parent", "completedSuccess", 900),
      summary("a", "running", 900),
      summary("b", "running", 900),
    ]);
    coordinator.subscribe({ subscriber: ref("parent"), target: ref("a"), boundToParent: true });
    coordinator.subscribe({ subscriber: ref("parent"), target: ref("b"), boundToParent: true });
    await observe(coordinator, [
      summary("parent", "completedSuccess", 900),
      summary("a", "error", 2_000),
      summary("b", "running", 900),
    ]);
    await advance(1_500);
    await observe(coordinator, [
      summary("parent", "completedSuccess", 900),
      summary("a", "error", 2_000),
      summary("b", "completedSuccess", 3_000),
    ]);
    await advance(1_500);
    expect(deliveries).toHaveLength(0);
    await advance(600);
    // 同一阵到达，但两个作者：各自一次输入，各带自己的来源，不当作本人的输入。
    expect(deliveries).toHaveLength(2);
    expect(deliveries.map((entry) => entry.delivery.source)).toEqual([
      { kind: "session", sessionId: "a" },
      { kind: "session", sessionId: "b" },
    ]);
    expect(deliveries.every((entry) => entry.delivery.ownerInput === false)).toBe(true);
    expect(deliveries[0]!.delivery.text).toContain("Event: failed");
    expect(deliveries[0]!.delivery.text).toContain("Error: provider returned 500");
    expect(deliveries[1]!.delivery.text).toContain("Event: finished");
    coordinator.dispose();
  });

  it("coalesces a burst of one author into one prompt that lists each message", async () => {
    const { coordinator, deliveries, advance } = harness();
    for (const text of ["First.", "Second."])
      await coordinator.enqueueMessage({
        recipient: ref("target"),
        sender: { kind: "device", deviceId: "phone", name: "Phone" },
        text,
        behaviour: "join",
        ceiling: "unknown",
      });
    await advance(2_000);
    expect(deliveries).toHaveLength(1);
    expect(deliveries[0]!.delivery.text).toContain("2 messages arrived together");
    expect(deliveries[0]!.delivery.text).toContain("[2] From the owner's device Phone");
    expect(deliveries[0]!.delivery).toMatchObject({ ownerInput: true });
    expect(deliveries[0]!.delivery.source).toBeUndefined();
    coordinator.dispose();
  });

  it("delivers the owner's message on its own when a session notice is held for a paused queue", async () => {
    // 收件人的队列因重启暂停：只有本人的输入（keepQueueAndSend）被接受。
    const { coordinator, deliveries, advance, store } = harness({
      decide: (delivery) => (delivery.ownerInput ? "accepted" : "rejected"),
    });
    await observe(coordinator, [
      summary("parent", "completedSuccess", 900),
      summary("child", "running", 900),
    ]);
    coordinator.subscribe({ subscriber: ref("parent"), target: ref("child"), boundToParent: true });
    await observe(coordinator, [
      summary("parent", "completedSuccess", 900),
      summary("child", "completedSuccess", 2_000),
    ]);
    await advance(2_000);
    expect(deliveries).toHaveLength(1);
    expect(store.pendingMessages(ref("parent")).map((row) => row.state)).toEqual(["held"]);
    await coordinator.enqueueMessage({
      recipient: ref("parent"),
      sender: { kind: "device", deviceId: "phone" },
      text: "continue",
      key: "inbox:m1",
      behaviour: "join",
      ceiling: "unknown",
    });
    await advance(2_000);
    expect(deliveries).toHaveLength(2);
    expect(deliveries[1]!.delivery).toMatchObject({ text: "continue", ownerInput: true });
    expect(deliveries[1]!.delivery.source).toBeUndefined();
    // 本人的消息已投递；通知仍保留，等收件人运行时并入。
    expect(store.pendingMessages(ref("parent")).map((row) => row.sender.kind)).toEqual(["session"]);
    coordinator.dispose();
  });

  it("does not infer a finished turn from the first snapshot after a start", async () => {
    const first = harness();
    first.coordinator.subscribe({
      subscriber: ref("parent"),
      target: ref("child"),
      boundToParent: true,
    });
    first.coordinator.dispose();
    // 崩溃后：存储的摘要给出旧结果和较新的时间。第一份快照只是基线。
    const second = harness({ clock: 5_000 });
    await observe(second.coordinator, [
      summary("parent", "completedSuccess", 900),
      summary("child", "completedSuccess", 4_000),
    ]);
    await second.advance(10_000);
    expect(second.deliveries).toHaveLength(0);
    // 之后真正结束的回合照常通知。
    await observe(second.coordinator, [
      summary("parent", "completedSuccess", 900),
      summary("child", "running", 16_000),
    ]);
    await observe(second.coordinator, [
      summary("parent", "completedSuccess", 900),
      summary("child", "completedSuccess", 17_000),
    ]);
    await second.advance(2_000);
    expect(second.deliveries).toHaveLength(1);
    second.coordinator.dispose();
  });

  it("holds notices for a stopped task and cancels its queued creations until it works again", async () => {
    const { coordinator, deliveries, advance, store } = harness();
    const sessions = [summary("parent", "running", 900)];
    for (let index = 0; index < MAX_WORKING_SUBTASKS_PER_TASK; index += 1) {
      coordinator.subscribe({
        subscriber: ref("parent"),
        target: ref(`child-${index}`),
        boundToParent: true,
      });
      sessions.push(summary(`child-${index}`, "running", 900));
    }
    await observe(coordinator, sessions);
    const started: string[] = [];
    coordinator.queueCreation({
      creator: ref("parent"),
      reason: "task",
      notify: true,
      start: async () => {
        started.push("late");
        return ref("late");
      },
    });
    // 本人停止父任务。
    sessions[0] = summary("parent", "completedInterrupted", 2_000);
    await observe(coordinator, sessions);
    expect((await coordinator.service.getTaskActivity(ref("parent"))).queuedCreations).toBe(0);
    // 子任务结束：通知保留，不替本人重新开始父任务；排队的创建不再开始。
    sessions[1] = summary("child-0", "completedSuccess", 3_000);
    await observe(coordinator, sessions);
    await advance(10_000);
    expect(deliveries).toHaveLength(0);
    expect(started).toEqual([]);
    expect(store.pendingMessages(ref("parent")).every((row) => row.state === "held")).toBe(true);
    // 本人继续：父任务再次工作，保留的通知与取消说明按来源分别并入。
    sessions[0] = summary("parent", "running", 20_000);
    await observe(coordinator, sessions);
    await advance(0);
    const texts = deliveries.map((entry) => entry.delivery.text);
    expect(texts.some((text) => text.includes("cancelled because this task was stopped"))).toBe(
      true,
    );
    expect(texts.some((text) => text.includes("Event: finished"))).toBe(true);
    const cancelled = deliveries.find((entry) => entry.delivery.text.includes("cancelled"))!;
    expect(cancelled.delivery).toMatchObject({ ownerInput: false });
    expect(cancelled.delivery.source).toBeUndefined();
    coordinator.dispose();
  });

  it("tells the creator about queued creations that a restart dropped", async () => {
    const first = harness();
    first.coordinator.queueCreation({
      creator: ref("parent"),
      reason: "computer",
      notify: true,
      start: async () => ref("never"),
    });
    first.coordinator.dispose();
    const second = harness();
    await second.settle();
    await second.advance(20_000);
    // 重启规则：不重放，也不替创建者开一轮；它下次工作时读到。
    expect(second.deliveries).toHaveLength(0);
    await observe(second.coordinator, [summary("parent", "running", 30_000)]);
    await second.advance(0);
    expect(second.deliveries).toHaveLength(1);
    expect(second.deliveries[0]!.delivery.text).toContain("lost when ANet One restarted");
    second.coordinator.dispose();
    // 只告诉一次。
    const third = harness();
    await third.settle();
    await observe(third.coordinator, [summary("parent", "running", 40_000)]);
    await third.advance(0);
    expect(third.deliveries).toHaveLength(0);
    third.coordinator.dispose();
  });

  it("drops the owner's pending messages when the owner cancels the task", async () => {
    const { coordinator, deliveries, advance } = harness();
    await coordinator.enqueueMessage({
      recipient: ref("target"),
      sender: { kind: "device", deviceId: "phone" },
      text: "never mind",
      key: "inbox:m2",
      behaviour: "join",
      ceiling: "unknown",
    });
    expect(coordinator.discardOwnerMessages(ref("target"))).toBe(1);
    await advance(10_000);
    expect(deliveries).toHaveLength(0);
    coordinator.dispose();
  });

  it("keeps notices for an archived task and drops them for a deleted one", async () => {
    let state: "archived" | "deleted" = "archived";
    const { coordinator, deliveries, advance, store } = harness({ taskState: () => state });
    await observe(coordinator, [summary("parent", "running", 900)]);
    await coordinator.enqueueMessage({
      recipient: ref("parent"),
      sender: { kind: "session", session: ref("child") },
      text: "<session-notice>one</session-notice>",
      key: "notice:1",
      behaviour: "join",
      ceiling: "unknown",
    });
    await advance(2_000);
    expect(deliveries).toHaveLength(0);
    expect(store.pendingMessages(ref("parent")).map((row) => row.state)).toEqual(["held"]);
    state = "deleted";
    await coordinator.enqueueMessage({
      recipient: ref("parent"),
      sender: { kind: "session", session: ref("child") },
      text: "<session-notice>two</session-notice>",
      key: "notice:2",
      behaviour: "join",
      ceiling: "unknown",
    });
    await advance(2_000);
    expect(deliveries).toHaveLength(0);
    expect(store.pendingMessages(ref("parent"))).toHaveLength(0);
    coordinator.dispose();
  });

  it("prunes held rows, idle subscriptions and old task links", async () => {
    const first = harness({ outcome: "unavailable" });
    await first.coordinator.enqueueMessage({
      recipient: ref("target"),
      sender: { kind: "device", deviceId: "phone" },
      text: "old",
      behaviour: "join",
      ceiling: "unknown",
    });
    first.coordinator.subscribe({ subscriber: ref("p"), target: ref("c"), boundToParent: true });
    first.coordinator.taskLinks.save("task-old", ref("c"));
    first.coordinator.dispose();
    // 31 天后：held 行（7 天）、订阅与任务映射（30 天）都已过期。
    const later = harness({ clock: 1_000 + 31 * 24 * 60 * 60_000 });
    expect((await later.coordinator.service.getTaskActivity(ref("target"))).mailbox).toEqual({
      queued: 0,
      held: 0,
    });
    expect(later.store.subscriptionsOfSubscriber(ref("p"))).toHaveLength(0);
    expect(later.coordinator.taskLinks.load()).toEqual([]);
    later.coordinator.dispose();
  });

  it("delivers a burst after at most 10 seconds even when messages keep arriving", async () => {
    const { coordinator, deliveries, advance } = harness();
    for (let index = 0; index < 8; index += 1) {
      await coordinator.enqueueMessage({
        recipient: ref("target"),
        sender: { kind: "device", deviceId: "phone", name: "Phone" },
        text: `message ${index}`,
        behaviour: "join",
        ceiling: "unknown",
      });
      await advance(1_500);
    }
    expect(deliveries.length).toBeGreaterThanOrEqual(1);
    expect(deliveries[0]!.delivery.ownerInput).toBe(true);
    expect(deliveries[0]!.delivery.text).toContain("From the owner's device Phone");
    coordinator.dispose();
  });

  it("notifies each new turn even when the notice text repeats", async () => {
    const { coordinator, deliveries, advance } = harness();
    await observe(coordinator, [
      summary("parent", "running", 900),
      summary("child", "running", 900),
    ]);
    coordinator.subscribe({ subscriber: ref("parent"), target: ref("child"), boundToParent: true });
    await observe(coordinator, [
      summary("parent", "running", 900),
      summary("child", "completedSuccess", 2_000),
    ]);
    await advance(2_000);
    await observe(coordinator, [
      summary("parent", "running", 900),
      summary("child", "running", 3_000),
    ]);
    await observe(coordinator, [
      summary("parent", "running", 900),
      summary("child", "completedSuccess", 4_000),
    ]);
    await advance(2_000);
    expect(deliveries).toHaveLength(2);
    expect(deliveries[1]!.delivery.text).toBe(deliveries[0]!.delivery.text);
    coordinator.dispose();
  });

  it("refuses subscriptions to itself or an ancestor", () => {
    const { coordinator } = harness();
    coordinator.subscribe({ subscriber: ref("root"), target: ref("child"), boundToParent: true });
    coordinator.subscribe({
      subscriber: ref("child"),
      target: ref("grandchild"),
      boundToParent: true,
    });
    expect(
      coordinator.subscribe({ subscriber: ref("root"), target: ref("root"), boundToParent: false }),
    ).toEqual({ status: "refused", feedback: AGENT_HOST_FEEDBACK.subscriptionRefused });
    expect(
      coordinator.subscribe({
        subscriber: ref("grandchild"),
        target: ref("root"),
        boundToParent: false,
      }),
    ).toMatchObject({ status: "refused" });
    coordinator.dispose();
  });

  it("does not notify back the subscriber whose own notice started the turn", async () => {
    const { coordinator, deliveries, advance } = harness();
    await observe(coordinator, [
      summary("a", "completedSuccess", 900),
      summary("b", "running", 900),
    ]);
    // a 跟随 b，b 也跟随 a（两个平级会话）。
    coordinator.subscribe({ subscriber: ref("a"), target: ref("b"), boundToParent: false });
    coordinator.subscribe({ subscriber: ref("b"), target: ref("a"), boundToParent: false });
    await observe(coordinator, [
      summary("a", "completedSuccess", 900),
      summary("b", "completedSuccess", 2_000),
    ]);
    await advance(2_000);
    expect(deliveries.map((entry) => entry.recipient.sessionId)).toEqual(["a"]);
    // b 的通知启动了 a 的回合；a 结束时不再通知 b。
    await observe(coordinator, [
      summary("a", "running", 4_000),
      summary("b", "completedSuccess", 2_000),
    ]);
    await observe(coordinator, [
      summary("a", "completedSuccess", 5_000),
      summary("b", "completedSuccess", 2_000),
    ]);
    await advance(10_000);
    expect(deliveries.map((entry) => entry.recipient.sessionId)).toEqual(["a"]);
    coordinator.dispose();
  });

  it("notifies a needs-you request once and says not to answer it", async () => {
    const { coordinator, deliveries, advance } = harness();
    coordinator.subscribe({ subscriber: ref("parent"), target: ref("child"), boundToParent: true });
    coordinator.needsYou(ref("child"), { requestId: "req-1", kind: "a question" });
    coordinator.needsYou(ref("child"), { requestId: "req-1", kind: "a question" });
    await advance(0);
    await advance(2_000);
    expect(deliveries).toHaveLength(1);
    expect(deliveries[0]!.delivery.text).toContain("Event: needs the owner");
    expect(deliveries[0]!.delivery.text).toContain("Do not answer it");
    coordinator.dispose();
  });

  it("checks direct messages for duplicates and depth, and keeps a retry on its own id", async () => {
    const { coordinator, setClock } = harness();
    await observe(coordinator, [summary("target", "running", 900)]);
    const message = {
      recipient: ref("target"),
      sender: { kind: "session" as const, session: ref("sender") },
      text: "Use the March figures.",
      behaviour: "join" as const,
      ceiling: "build" as const,
    };
    const first = await coordinator.admitMessage({ ...message, id: "cmd-1" });
    expect(first).toMatchObject({
      status: "accepted",
      recipientWorking: true,
      feedback: AGENT_HOST_FEEDBACK.joined,
    });
    coordinator.settleMessage("cmd-1", true);
    expect(await coordinator.admitMessage({ ...message, id: "cmd-1" })).toMatchObject({
      status: "retry",
      id: "cmd-1",
    });
    expect(await coordinator.admitMessage({ ...message, id: "cmd-2" })).toEqual({
      status: "duplicate",
      feedback: AGENT_HOST_FEEDBACK.duplicate,
    });
    // 隔一会儿再说同一句话是新的指示（例如每一步之后的「继续」）。
    setClock(61_000);
    expect(await coordinator.admitMessage({ ...message, id: "cmd-5" })).toMatchObject({
      status: "accepted",
    });
    coordinator.settleMessage("cmd-5", true);
    expect(
      await coordinator.admitMessage({
        ...message,
        id: "cmd-3",
        text: "Other text.",
        behaviour: "after",
      }),
    ).toMatchObject({ status: "accepted", feedback: AGENT_HOST_FEEDBACK.after });
    coordinator.dispose();

    const full = harness({ queueLength: MAX_AGENT_QUEUE_DEPTH });
    expect(
      await full.coordinator.admitMessage({ ...message, id: "cmd-4", text: "A third text." }),
    ).toEqual({
      status: "full",
      feedback: AGENT_HOST_FEEDBACK.full,
    });
    full.coordinator.dispose();
  });

  it("holds undelivered rows across a restart and delivers them when the recipient next runs", async () => {
    const first = harness({ outcome: "unavailable" });
    await first.coordinator.enqueueMessage({
      recipient: ref("target"),
      sender: { kind: "device", deviceId: "phone" },
      text: "Continue with the summary.",
      behaviour: "join",
      ceiling: "unknown",
    });
    first.coordinator.dispose();

    // 重启：打开数据库时 queued 改为 held；不自动投递。
    const second = harness();
    await second.advance(20_000);
    expect(second.deliveries).toHaveLength(0);
    expect((await second.coordinator.service.getTaskActivity(ref("target"))).mailbox).toEqual({
      queued: 0,
      held: 1,
    });
    await observe(second.coordinator, [summary("target", "running", 30_000)]);
    await second.advance(0);
    expect(second.deliveries).toHaveLength(1);
    expect(second.deliveries[0]!.delivery.text).toBe("Continue with the summary.");
    second.coordinator.dispose();
  });

  it("queues creations above four working subtasks per task and starts them when one finishes", async () => {
    const { coordinator, deliveries, advance } = harness();
    const sessions = [summary("root", "running", 900)];
    for (let index = 0; index < MAX_WORKING_SUBTASKS_PER_TASK; index += 1) {
      const admission = coordinator.admitCreation(ref("root"));
      expect(admission.kind).toBe("start");
      if (admission.kind !== "start") throw new Error("unexpected");
      coordinator.bindReservation(admission.reservation, ref(`child-${index}`));
      coordinator.subscribe({
        subscriber: ref("root"),
        target: ref(`child-${index}`),
        boundToParent: true,
      });
      sessions.push(summary(`child-${index}`, "running", 900));
    }
    await observe(coordinator, sessions);
    // 子任务的子任务也算在同一个任务里。
    expect(coordinator.admitCreation(ref("child-0"))).toEqual({ kind: "queue", reason: "task" });
    const started: string[] = [];
    const queued = coordinator.queueCreation({
      creator: ref("child-0"),
      reason: "task",
      notify: true,
      start: async () => {
        started.push("child-4");
        return ref("child-4");
      },
    });
    expect(queued).toEqual({
      position: 1,
      feedback: AGENT_HOST_FEEDBACK.creationQueued(1, "task"),
    });
    // 先到先得：已有排队时同一任务的新创建也排队。
    expect(coordinator.admitCreation(ref("root"))).toEqual({ kind: "queue", reason: "task" });
    expect((await coordinator.service.getTaskActivity(ref("root"))).queuedCreations).toBe(1);

    sessions[1] = summary("child-0", "completedSuccess", 2_000);
    await observe(coordinator, sessions);
    expect(started).toEqual(["child-4"]);
    await advance(2_000);
    // 创建者得到开始的通知（child-0 自己结束的通知给 root）。
    expect(deliveries.some((entry) => entry.delivery.text.includes("Event: started"))).toBe(true);
    coordinator.dispose();
  });

  it("queues creations above eight working agents on this computer", async () => {
    const { coordinator } = harness();
    await observe(
      coordinator,
      Array.from({ length: MAX_WORKING_AGENTS_PER_COMPUTER }, (_, index) =>
        summary(`s-${index}`, "running", 900),
      ),
    );
    expect(coordinator.admitCreation(ref("other"))).toEqual({ kind: "queue", reason: "computer" });
    expect((await coordinator.service.getComputerLoad()).workingAgents).toBe(
      MAX_WORKING_AGENTS_PER_COMPUTER,
    );
    coordinator.dispose();
  });

  it("keeps the Inbox task map across a restart", () => {
    const first = harness();
    first.coordinator.taskLinks.save("task-1", ref("session-1"));
    first.coordinator.dispose();
    const second = harness();
    expect(second.coordinator.taskLinks.load()).toEqual([
      { taskId: "task-1", session: ref("session-1") },
    ]);
    second.coordinator.dispose();
  });
});

describe("computers", () => {
  const inbox = {
    thisComputer: async () => ({ aid: "aid-this", name: "Studio" }),
    joinedComputers: async () => [
      { aid: "aid-this", name: "Studio", peer: false },
      { aid: "aid-laptop", name: "Laptop", peer: false },
      { aid: "aid-colleague", name: "Colleague", peer: true },
    ],
  };

  it("accepts this computer and says why another computer cannot be used with an older Inbox", async () => {
    expect(await resolveTargetComputer(undefined, inbox)).toEqual({ kind: "local" });
    expect(await resolveTargetComputer("studio", inbox)).toEqual({ kind: "local" });
    expect(await resolveTargetComputer("aid-this", inbox)).toEqual({ kind: "local" });
    const other = await resolveTargetComputer("Laptop", inbox);
    expect(other.kind).toBe("unavailable");
    // 没有合同 1.3 的电脑列表（Inbox 0.3）：说明需要 ANet Inbox 0.4。
    if (other.kind === "unavailable") expect(other.reason).toContain("ANet Inbox 0.4");
  });

  it("lists this computer and the owner's computers, and nothing without the Inbox", async () => {
    expect(await listOwnerComputers(inbox)).toEqual([
      { aid: "aid-this", name: "Studio", thisComputer: true, available: true, acceptsWork: true },
      {
        aid: "aid-laptop",
        name: "Laptop",
        thisComputer: false,
        available: null,
        acceptsWork: false,
      },
    ]);
    expect(await listOwnerComputers(undefined)).toEqual([]);
  });
});
