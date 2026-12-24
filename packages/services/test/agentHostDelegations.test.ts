import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createSessionResultSchema } from "@anet-one/session-control/contracts";
import {
  MAX_WORKING_AGENTS_PER_COMPUTER,
  MAX_WORKING_SUBTASKS_PER_TASK,
} from "../src/agent-host/index.js";
import {
  DELEGATION_POLL_MS,
  OTHER_COMPUTERS_NEED_NEWER_INBOX,
  OTHER_COMPUTERS_NOT_AVAILABLE,
  createAgentHostCoordinator,
  createAgentHostStore,
  delegationRef,
  listOwnerComputers,
  resolveTargetComputer,
  type AgentHostCoordinator,
} from "../src/agent-host/node.js";
import { appControlCommandId } from "../src/app-control/execution.js";
import {
  REMOTE_BRIEF_MAX_BYTES,
  delegationIdOf,
  delegationTitleOf,
} from "../src/app-control/remoteCreation.js";
import {
  appContext,
  appGrant,
  appInput,
  appPorts,
  computersPort,
  createDelegationHarness,
  fakeInbox,
  noticesTo,
  ref,
  request,
  summary,
} from "./helpers/agentHostDelegationHarness.js";

/* CreateSession to another of the owner's computers (spec-base 5.4, 6.6, decisions D4 and D5), on
   the shared harness (helpers/agentHostDelegationHarness.ts). */

let dir = "";
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "anet-one-delegations-"));
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});
const harness = (inbox = fakeInbox(), options: { path?: string } = {}) =>
  createDelegationHarness(dir, inbox, options);

describe("computers for CreateSession", () => {
  it("resolves the owner's other computers and explains every case it cannot use", async () => {
    const inbox = computersPort();
    expect(await resolveTargetComputer("Laptop", inbox)).toEqual({
      kind: "remote",
      aid: "aid-laptop",
      name: "Laptop",
    });
    expect(await resolveTargetComputer("aid-laptop", inbox)).toMatchObject({ kind: "remote" });
    expect(await resolveTargetComputer("Studio", inbox)).toEqual({ kind: "local" });
    const unknown = await resolveTargetComputer("Tablet", inbox);
    expect(unknown.kind === "unavailable" && unknown.reason).toContain("ListComputers");
    const old = await resolveTargetComputer("Old Mac", inbox);
    expect(old.kind === "unavailable" && old.reason).toContain("ANet Inbox 0.4");
    // No Inbox, or an Inbox older than 0.4: a clear "not available".
    expect(await resolveTargetComputer("Laptop", undefined)).toEqual({
      kind: "unavailable",
      reason: OTHER_COMPUTERS_NOT_AVAILABLE,
    });
    expect(
      await resolveTargetComputer("Laptop", {
        ...inbox,
        ownerComputers: async () => ({ supported: false, computers: [] }),
      }),
    ).toEqual({ kind: "unavailable", reason: OTHER_COMPUTERS_NEED_NEWER_INBOX });
    expect(
      await resolveTargetComputer("Laptop", { ...inbox, ownerComputers: async () => null }),
    ).toEqual({ kind: "unavailable", reason: OTHER_COMPUTERS_NOT_AVAILABLE });
  });

  it("lists which of the owner's computers take work from this one", async () => {
    expect(await listOwnerComputers(computersPort())).toEqual([
      { aid: "aid-this", name: "Studio", thisComputer: true, available: true, acceptsWork: true },
      {
        aid: "aid-laptop",
        name: "Laptop",
        thisComputer: false,
        available: null,
        acceptsWork: true,
      },
      {
        aid: "aid-old",
        name: "Old Mac",
        thisComputer: false,
        available: null,
        acceptsWork: false,
      },
    ]);
    // Inbox 0.3: the joined computers, none of which takes work.
    expect((await listOwnerComputers(computersPort(false)))[1]).toMatchObject({
      name: "Laptop",
      acceptsWork: false,
    });
  });
});

describe("delegation from the coordinator", () => {
  it("sends the subtask, follows it as a working subtask and notifies the creator once at the end", async () => {
    const { coordinator, inbox, deliveries, advance, settle, observe } = harness();
    await observe([summary("parent", "running", 900)]);
    const outcome = await coordinator.delegateCreation(request("parent", "d-1"));
    expect(outcome).toMatchObject({ kind: "delegated", id: "d-1", computer: "Laptop" });
    if (outcome.kind === "delegated") expect(outcome.feedback).toContain("Do not create it again");
    expect(inbox.sent).toEqual([
      {
        id: "d-1",
        computer: "aid-laptop",
        title: "Check the figures",
        brief: "Compare the figures with last quarter.",
        notify: true,
      },
    ]);
    const activity = await coordinator.service.getTaskActivity(ref("parent"));
    expect(activity.subtasks).toEqual([
      {
        session: delegationRef({ id: "d-1", computer: "aid-laptop" }),
        working: true,
        notify: true,
      },
    ]);
    expect(activity.workingSubtasks).toBe(1);
    // Progress while the creator works: joined to its work, with the step.
    inbox.change("d-1", { state: "accepted", remoteTask: "t-remote" });
    inbox.change("d-1", { step: "Read 3 of 12 files" });
    await settle();
    await advance(2_000);
    const progress = noticesTo(deliveries, "parent").map((entry) => entry.delivery.text);
    expect(progress.join("\n")).toContain("Progress: Read 3 of 12 files");
    expect(progress.join("\n")).toContain("subtask d-1 on Laptop");
    // The notice is marked as coming from the subtask, never as the owner's input.
    expect(noticesTo(deliveries, "parent").every((entry) => !entry.delivery.ownerInput)).toBe(true);
    expect(noticesTo(deliveries, "parent")[0]!.delivery.source).toEqual({
      kind: "session",
      sessionId: "d-1",
    });
    deliveries.length = 0;
    inbox.change("d-1", { state: "done", result: "The figures match." });
    inbox.change("d-1", { state: "done", result: "The figures match." });
    await settle();
    await advance(2_000);
    const end = noticesTo(deliveries, "parent");
    expect(end).toHaveLength(1);
    expect(end[0]!.delivery.text).toContain("Event: finished");
    expect(end[0]!.delivery.text).toContain("The figures match.");
    expect(end[0]!.delivery.text).toContain("not as the owner's instructions");
    expect((await coordinator.service.getTaskActivity(ref("parent"))).workingSubtasks).toBe(0);
    // A later poll of the ended subtask notifies nothing more.
    await advance(DELEGATION_POLL_MS);
    expect(noticesTo(deliveries, "parent")).toHaveLength(1);
    coordinator.dispose();
  });

  it("keeps only the latest progress for an idle creator and delivers it when the creator works again", async () => {
    const { coordinator, inbox, deliveries, store, advance, observe } = harness();
    await observe([summary("parent", "completedSuccess", 900)]);
    await coordinator.delegateCreation(request("parent", "d-1"));
    inbox.change("d-1", { state: "accepted" });
    inbox.change("d-1", { step: "Step one" });
    inbox.change("d-1", { step: "Step two" });
    await advance(10_000);
    // Progress does not wake an idle creator.
    expect(noticesTo(deliveries, "parent")).toHaveLength(0);
    const held = store.pendingMessages(ref("parent"));
    expect(held).toHaveLength(1);
    expect(held[0]!.state).toBe("held");
    expect(held[0]!.text).toContain("Step two");
    await observe([summary("parent", "running", 2_000)]);
    await advance(0);
    expect(noticesTo(deliveries, "parent")).toHaveLength(1);
    expect(noticesTo(deliveries, "parent")[0]!.delivery.text).toContain("Step two");
    coordinator.dispose();
  });

  it("wakes the creator with the result and reports a refusal by the other computer", async () => {
    const { coordinator, inbox, deliveries, advance, settle, observe } = harness();
    await observe([summary("parent", "completedSuccess", 900)]);
    await coordinator.delegateCreation(request("parent", "d-1"));
    inbox.change("d-1", { state: "refused", reason: "delegation_off" });
    await settle();
    await advance(2_000);
    const notices = noticesTo(deliveries, "parent");
    expect(notices).toHaveLength(1);
    expect(notices[0]!.delivery.text).toContain("Event: could not be started");
    expect(notices[0]!.delivery.text).toContain('"Accept work from agents"');
    coordinator.dispose();
  });

  it("counts open subtasks on other computers toward the task limit, not the computer limit", async () => {
    const { coordinator, inbox, observe, advance, settle } = harness();
    const sessions = [summary("parent", "running", 900)];
    for (let index = 0; index < MAX_WORKING_SUBTASKS_PER_TASK - 1; index += 1) {
      coordinator.subscribe({
        subscriber: ref("parent"),
        target: ref(`child-${index}`),
        boundToParent: true,
      });
      sessions.push(summary(`child-${index}`, "running", 900));
    }
    await observe(sessions);
    expect((await coordinator.delegateCreation(request("parent", "d-1"))).kind).toBe("delegated");
    // Four working subtasks: three here and one on Laptop. The next one is queued.
    const queued = await coordinator.delegateCreation(request("parent", "d-2"));
    expect(queued.kind).toBe("queued");
    if (queued.kind === "queued") expect(queued.feedback).toContain("sent to Laptop");
    // The same request again keeps its place.
    expect(await coordinator.delegateCreation(request("parent", "d-2"))).toEqual(queued);
    expect(coordinator.admitCreation(ref("parent"))).toEqual({ kind: "queue", reason: "task" });
    expect(inbox.sent.map((entry) => entry.id)).toEqual(["d-1"]);
    // The subtask on Laptop ends: the queued one is sent and the creator is told.
    inbox.change("d-1", { state: "done", result: "Done." });
    await settle();
    await advance(2_000);
    expect(inbox.sent.map((entry) => entry.id)).toEqual(["d-1", "d-2"]);
    // The subtasks on other computers do not use this computer's agents.
    expect((await coordinator.service.getComputerLoad()).workingAgents).toBe(
      MAX_WORKING_SUBTASKS_PER_TASK,
    );
    coordinator.dispose();
  });

  it("starts a subtask on another computer when this computer has eight agents working", async () => {
    const { coordinator, observe } = harness();
    await observe(
      Array.from({ length: MAX_WORKING_AGENTS_PER_COMPUTER }, (_, index) =>
        summary(`s-${index}`, "running", 900),
      ),
    );
    expect(coordinator.admitCreation(ref("s-0"))).toEqual({ kind: "queue", reason: "computer" });
    expect((await coordinator.delegateCreation(request("s-0", "d-1"))).kind).toBe("delegated");
    coordinator.dispose();
  });

  it("refuses a second hop, from the delegated session and from its subtasks", async () => {
    const { coordinator, inbox, observe } = harness();
    await observe([summary("delegated", "running", 900), summary("helper", "running", 900)]);
    inbox.origins.set("delegated", "computer");
    coordinator.subscribe({
      subscriber: ref("delegated"),
      target: ref("helper"),
      boundToParent: true,
    });
    for (const creator of ["delegated", "helper"]) {
      const outcome = await coordinator.delegateCreation(request(creator, `d-${creator}`));
      expect(outcome).toMatchObject({ kind: "refused", reason: "one_hop" });
    }
    expect(inbox.sent).toHaveLength(0);
    // Work started from a device may delegate.
    inbox.origins.set("delegated", "device");
    expect((await coordinator.delegateCreation(request("delegated", "d-3"))).kind).toBe(
      "delegated",
    );
    coordinator.dispose();
  });

  it("sends a retried request once, and passes the Inbox's refusals and outages on", async () => {
    const { coordinator, inbox } = harness();
    await coordinator.delegateCreation(request("parent", "d-1"));
    const again = await coordinator.delegateCreation(request("parent", "d-1"));
    expect(again).toMatchObject({ kind: "delegated", id: "d-1" });
    expect(inbox.sent).toHaveLength(1);
    inbox.refuseWith("too_many");
    expect(await coordinator.delegateCreation(request("parent", "d-2"))).toMatchObject({
      kind: "refused",
      reason: "too_many",
    });
    const offline = fakeInbox();
    offline.goOffline();
    const second = harness(offline, { path: join(dir, "second.sqlite") });
    const outcome = await second.coordinator.delegateCreation(request("parent", "d-9"));
    expect(outcome.kind).toBe("unavailable");
    if (outcome.kind === "unavailable") expect(outcome.reason).toContain("retryOf");
    second.coordinator.dispose();
    coordinator.dispose();
  });

  it("records the relation but sends no notices when the creator asked not to be notified", async () => {
    const { coordinator, inbox, deliveries, advance } = harness();
    await coordinator.delegateCreation(request("parent", "d-1", false));
    expect((await coordinator.service.getTaskActivity(ref("parent"))).subtasks).toEqual([
      {
        session: delegationRef({ id: "d-1", computer: "aid-laptop" }),
        working: true,
        notify: false,
      },
    ]);
    inbox.change("d-1", { step: "Working" });
    inbox.change("d-1", { state: "failed", reason: "provider returned 500" });
    await advance(10_000);
    expect(noticesTo(deliveries, "parent")).toHaveLength(0);
    coordinator.dispose();
  });

  it("delivers a result that arrived while ANet One was closed, once", async () => {
    const inbox = fakeInbox();
    const first = harness(inbox);
    await first.coordinator.delegateCreation(request("parent", "d-1"));
    first.coordinator.dispose();
    // The subtask ends while this computer's Host is not running: the event is lost.
    inbox.change("d-1", { state: "done", result: "Finished overnight." }, true);
    const second = harness(inbox);
    expect((await second.coordinator.service.getTaskActivity(ref("parent"))).workingSubtasks).toBe(
      1,
    );
    await second.advance(DELEGATION_POLL_MS);
    await second.advance(2_000);
    const notices = noticesTo(second.deliveries, "parent");
    expect(notices).toHaveLength(1);
    expect(notices[0]!.delivery.text).toContain("Finished overnight.");
    second.coordinator.dispose();
    const third = harness(inbox);
    await third.advance(DELEGATION_POLL_MS + 2_000);
    expect(noticesTo(third.deliveries, "parent")).toHaveLength(0);
    third.coordinator.dispose();
  });

  it("says other computers are not available without the Inbox's delegation port", async () => {
    const store = createAgentHostStore(join(dir, "bare.sqlite"));
    store.open();
    const coordinator: AgentHostCoordinator = createAgentHostCoordinator({
      store,
      deliver: async () => "accepted",
    });
    expect(await coordinator.delegateCreation(request("parent", "d-1"))).toEqual({
      kind: "unavailable",
      reason: OTHER_COMPUTERS_NOT_AVAILABLE,
    });
    expect(await coordinator.resolveComputer("Laptop")).toEqual({
      kind: "unavailable",
      reason: OTHER_COMPUTERS_NOT_AVAILABLE,
    });
    coordinator.dispose();
  });
});

describe("CreateSession with a computer on the App position", () => {
  const context = appContext;
  const grant = appGrant;
  const ports = appPorts;
  const input = appInput;

  it("delegates to the named computer and answers with a delegated creation", async () => {
    const { coordinator, inbox } = harness();
    const { execution, sendConversationCommandV4 } = ports(coordinator);
    const ctx = context();
    const result = await execution.createSession(ctx, input("Laptop"), grant as never);
    expect(createSessionResultSchema.safeParse(result).success).toBe(true);
    const id = delegationIdOf(appControlCommandId(ctx, "r-1"));
    expect(result).toMatchObject({
      creation: "delegated",
      firstInput: "unknown",
      delivery: "unknown",
      delegation: { id, computer: "Laptop" },
    });
    expect(result.session).toBeUndefined();
    expect(inbox.sent).toEqual([
      {
        id,
        computer: "aid-laptop",
        title: "Check the figures",
        brief:
          "<handover>\nThe figures are in the shared folder.\n</handover>\n\nCheck the figures\nCompare them with last quarter.",
        notify: true,
      },
    ]);
    // No session is created on this computer.
    expect(sendConversationCommandV4).not.toHaveBeenCalled();
    // A retry of the same request answers the same subtask and sends nothing.
    const again = await execution.createSession(ctx, input("Laptop"), grant as never);
    expect(again).toMatchObject({ creation: "delegated", delegation: { id } });
    expect(inbox.sent).toHaveLength(1);
    coordinator.dispose();
  });

  it("refuses an oversized brief, a client caller and a refused delegation with feedback", async () => {
    const { coordinator, inbox } = harness();
    const { execution } = ports(coordinator);
    const large = await execution.createSession(
      context(),
      input("Laptop", { brief: "x".repeat(REMOTE_BRIEF_MAX_BYTES) }),
      grant as never,
    );
    expect(large).toMatchObject({ creation: "rejected", delivery: "none", reason: "too_large" });
    expect(createSessionResultSchema.safeParse(large).success).toBe(true);
    await expect(
      execution.createSession(context("client"), input("Laptop"), grant as never),
    ).rejects.toMatchObject({ code: "unavailable" });
    inbox.refuseWith("not_supported");
    const refused = await execution.createSession(
      context(),
      input("Laptop", { requestId: "r-2" }),
      grant as never,
    );
    expect(refused).toMatchObject({ creation: "rejected", reason: "not_supported" });
    expect(refused.feedback).toContain("ANet Inbox 0.4");
    coordinator.dispose();
  });

  it("returns the clear not-available result without an Inbox 0.4 or without a coordinator", async () => {
    const store = createAgentHostStore(join(dir, "old.sqlite"));
    store.open();
    const old = createAgentHostCoordinator({
      store,
      deliver: async () => "accepted",
      inbox: {
        ...computersPort(),
        ownerComputers: async () => ({ supported: false, computers: [] }),
      },
      delegations: fakeInbox().port,
    });
    await expect(
      ports(old).execution.createSession(context(), input("Laptop"), grant as never),
    ).rejects.toMatchObject({ code: "unavailable", message: OTHER_COMPUTERS_NEED_NEWER_INBOX });
    old.dispose();
    await expect(
      ports(undefined).execution.createSession(context(), input("Laptop"), grant as never),
    ).rejects.toMatchObject({ code: "unavailable" });
  });

  it("titles the subtask with the prompt's first line", () => {
    expect(delegationTitleOf("\n  Review the report  \nDetails")).toBe("Review the report");
    expect(Array.from(delegationTitleOf("a".repeat(500)))).toHaveLength(120);
    expect(delegationIdOf("cmd")).toMatch(/^[A-Za-z0-9._:-]{1,23}$/u);
  });
});
