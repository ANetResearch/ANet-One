import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { appCreateSessionInputSchema } from "@anet-one/session-control/contracts";
import { MAX_WORKING_AGENTS_PER_COMPUTER } from "../src/agent-host/index.js";
import {
  DELEGATION_POLL_MS,
  DELEGATION_UNKNOWN_READS,
  DELEGATION_UNREADABLE_MS,
  OTHER_COMPUTERS_LINK_INACTIVE,
  OTHER_COMPUTERS_NEED_NEWER_INBOX,
  OTHER_COMPUTERS_NO_DELEGATE,
  OTHER_COMPUTERS_UNSUPPORTED_PLATFORM,
  delegationRef,
  listOwnerComputers,
  resolveTargetComputer,
  type AgentHostDelegationReadiness,
} from "../src/agent-host/node.js";
import type { ANetInboxDelegation, IANetInboxService } from "../src/anet-inbox/index.js";
import {
  createHostAgentCoordinator,
  forEachSessionsListener,
  inboxDelegations,
} from "../src/agentHostWiring.js";
import { appControlCommandId } from "../src/app-control/execution.js";
import { delegationIdOf } from "../src/app-control/remoteCreation.js";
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

/* Follow-up rules of CreateSession on another computer: the project is not used there, this
   computer's own conditions are named, unknown send outcomes and forgotten subtasks end once, the
   queue and the one-hop rule hold, and the Host adapters map the Inbox service's replies. */

let dir = "";
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "anet-one-delegation-rules-"));
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});
const harness = (
  inbox = fakeInbox(),
  options: Parameters<typeof createDelegationHarness>[2] = {},
) => createDelegationHarness(dir, inbox, options);

/** Four open subtasks of the parent's task: the task limit (D5) is reached. */
async function fillTask(coordinator: ReturnType<typeof harness>["coordinator"]) {
  for (const id of ["d-1", "d-2", "d-3", "d-4"])
    expect(await coordinator.delegateCreation(request("parent", id))).toMatchObject({
      kind: "delegated",
    });
}

describe("what the model is told about the other computer", () => {
  it("says the project is not used there and does not drop a queued subtask for the local project", async () => {
    const description = JSON.stringify(appCreateSessionInputSchema.shape.computer.description);
    expect(description).toContain("ANet Tasks folder");
    expect(description).toContain("`project` is not used there");
    const { coordinator, inbox, observe, settle } = harness();
    await observe([summary("parent", "running", 900)]);
    const delegated = await coordinator.delegateCreation(request("parent", "d-0"));
    expect(delegated.kind === "delegated" && delegated.feedback).toContain(
      "in that computer's ANet Tasks folder, without this project",
    );
    inbox.change("d-0", { state: "done", result: "Done." });
    await settle();
    await fillTask(coordinator);
    // The local project was deleted; the queued subtask does not depend on it.
    const { execution } = appPorts(coordinator, [{ id: "project-1", deleted: true }]);
    const queued = await execution.createSession(
      appContext(),
      appInput("Laptop", { requestId: "r-q" }),
      appGrant as never,
    );
    expect(queued).toMatchObject({ creation: "queued" });
    expect(queued.feedback).toContain("ANet Tasks folder");
    inbox.change("d-1", { state: "done", result: "First." });
    await settle();
    const id = delegationIdOf(appControlCommandId(appContext(), "r-q"));
    expect(inbox.sent.map((entry) => entry.id)).toContain(id);
    coordinator.dispose();
  });
});

describe("this computer's own conditions", () => {
  it("names this computer's link or Inbox, not the other computer, and reports acceptsWork from it", async () => {
    let readiness: AgentHostDelegationReadiness = "link_inactive";
    const port = computersPort(true, () => readiness);
    expect(await resolveTargetComputer("Laptop", port)).toEqual({
      kind: "unavailable",
      reason: OTHER_COMPUTERS_LINK_INACTIVE,
    });
    expect((await listOwnerComputers(port))[1]).toMatchObject({
      name: "Laptop",
      acceptsWork: false,
    });
    readiness = "no_delegate";
    expect(await resolveTargetComputer("Laptop", port)).toEqual({
      kind: "unavailable",
      reason: OTHER_COMPUTERS_NO_DELEGATE,
    });
    readiness = "ready";
    expect(await resolveTargetComputer("Laptop", port)).toMatchObject({ kind: "remote" });
    expect((await listOwnerComputers(port))[1]).toMatchObject({ acceptsWork: true });
    // Windows: ANet Inbox does not run on this operating system.
    readiness = "unsupported";
    expect(
      await resolveTargetComputer("Laptop", { ...port, thisComputer: async () => null }),
    ).toEqual({ kind: "unavailable", reason: OTHER_COMPUTERS_UNSUPPORTED_PLATFORM });
  });

  it("explains a refusal of this computer's link without blaming the other computer", async () => {
    const { coordinator, inbox } = harness();
    inbox.refuseWith("link_inactive");
    const refused = await coordinator.delegateCreation(request("parent", "d-1"));
    expect(refused).toMatchObject({ kind: "refused", reason: "link_inactive" });
    if (refused.kind === "refused") {
      expect(refused.feedback).toBe(OTHER_COMPUTERS_LINK_INACTIVE);
      expect(refused.feedback).not.toContain("0.4");
    }
    // A refused subtask leaves nothing behind.
    expect((await coordinator.service.getTaskActivity(ref("parent"))).subtasks).toEqual([]);
    coordinator.dispose();
  });
});

describe("unknown outcomes and subtasks the Inbox does not know", () => {
  it("keeps a subtask whose send outcome is unknown and answers a retry without suggesting this computer", async () => {
    const inbox = fakeInbox();
    let inboxUp = true;
    const computers = {
      ...computersPort(),
      thisComputer: async () => (inboxUp ? { aid: "aid-this", name: "Studio" } : null),
    };
    const { coordinator, deliveries, observe, settle, advance } = harness(inbox, { computers });
    await observe([summary("parent", "running", 900)]);
    const { execution } = appPorts(coordinator);
    // The Inbox records the delegation, then stops before it answers.
    inbox.dropAnswers();
    await expect(
      execution.createSession(appContext(), appInput("Laptop"), appGrant as never),
    ).rejects.toMatchObject({
      code: "unavailable",
      message: expect.stringContaining("Do not start this work on this computer"),
    });
    expect((await coordinator.service.getTaskActivity(ref("parent"))).workingSubtasks).toBe(1);
    // The retry while the Inbox is down finds the same subtask, not "leave computer out".
    inboxUp = false;
    inbox.goOffline();
    const retry = execution.createSession(appContext(), appInput("Laptop"), appGrant as never);
    await expect(retry).rejects.toMatchObject({ message: expect.stringContaining("retryOf") });
    await expect(
      execution.createSession(appContext(), appInput("Laptop"), appGrant as never),
    ).rejects.not.toMatchObject({ message: expect.stringContaining("Leave `computer` out") });
    // The Inbox is back: the retry confirms the same subtask and nothing is sent twice.
    inboxUp = true;
    inbox.comeBack();
    inbox.dropAnswers(false);
    const confirmed = await execution.createSession(
      appContext(),
      appInput("Laptop"),
      appGrant as never,
    );
    const id = delegationIdOf(appControlCommandId(appContext(), "r-1"));
    expect(confirmed).toMatchObject({ creation: "delegated", delegation: { id } });
    expect(inbox.sent).toHaveLength(1);
    inbox.change(id, { state: "done", result: "Checked." });
    await settle();
    await advance(2_000);
    const end = noticesTo(deliveries, "parent");
    expect(end).toHaveLength(1);
    expect(end[0]!.delivery.text).toContain("Checked.");
    coordinator.dispose();
  });

  it("ends a subtask the Inbox never recorded as not started, once", async () => {
    const inbox = fakeInbox();
    const { coordinator, deliveries, observe, advance } = harness(inbox);
    await observe([summary("parent", "running", 900)]);
    inbox.goOffline();
    expect((await coordinator.delegateCreation(request("parent", "d-1"))).kind).toBe("unavailable");
    // The Inbox comes back without the delegation.
    inbox.comeBack();
    for (let read = 0; read < DELEGATION_UNKNOWN_READS + 2; read += 1)
      await advance(DELEGATION_POLL_MS);
    const notices = noticesTo(deliveries, "parent");
    expect(notices).toHaveLength(1);
    expect(notices[0]!.delivery.text).toContain("did not record the subtask");
    expect((await coordinator.service.getTaskActivity(ref("parent"))).workingSubtasks).toBe(0);
    coordinator.dispose();
  });

  it("frees the task's slots when the Inbox no longer knows its open subtasks", async () => {
    const inbox = fakeInbox();
    const { coordinator, deliveries, observe, advance } = harness(inbox);
    await observe([summary("parent", "running", 900)]);
    await fillTask(coordinator);
    expect(coordinator.admitCreation(ref("parent"))).toMatchObject({ kind: "queue" });
    for (const id of ["d-1", "d-2", "d-3", "d-4"]) inbox.forget(id);
    for (let read = 0; read < DELEGATION_UNKNOWN_READS; read += 1)
      await advance(DELEGATION_POLL_MS);
    await advance(2_000);
    const notices = noticesTo(deliveries, "parent").map((entry) => entry.delivery.text);
    expect(notices).toHaveLength(4);
    expect(notices.every((text) => text.includes("no longer knows this subtask"))).toBe(true);
    expect((await coordinator.service.getTaskActivity(ref("parent"))).workingSubtasks).toBe(0);
    expect(coordinator.admitCreation(ref("parent"))).toMatchObject({ kind: "start" });
    await advance(DELEGATION_POLL_MS * 3);
    expect(noticesTo(deliveries, "parent")).toHaveLength(4);
    coordinator.dispose();
  });

  it("ends an open subtask after 24 hours without a readable Inbox, and not before", async () => {
    const inbox = fakeInbox();
    const { coordinator, deliveries, observe, advance } = harness(inbox);
    await observe([summary("parent", "running", 900)]);
    await coordinator.delegateCreation(request("parent", "d-1"));
    inbox.goOffline();
    await advance(DELEGATION_POLL_MS);
    await advance(DELEGATION_POLL_MS * 10);
    expect(noticesTo(deliveries, "parent")).toHaveLength(0);
    await advance(DELEGATION_UNREADABLE_MS);
    await advance(2_000);
    const notices = noticesTo(deliveries, "parent");
    expect(notices).toHaveLength(1);
    expect(notices[0]!.delivery.text).toContain("has not been reachable for 24 hours");
    coordinator.dispose();
  });
});

describe("the queue and the one-hop rule", () => {
  it("does not queue a subtask behind a creation held only by this computer's limit", async () => {
    const { coordinator, inbox, observe } = harness();
    await observe(
      Array.from({ length: MAX_WORKING_AGENTS_PER_COMPUTER }, (_, index) =>
        summary(`s-${index}`, "running", 900),
      ),
    );
    expect(coordinator.admitCreation(ref("s-0"))).toMatchObject({
      kind: "queue",
      reason: "computer",
    });
    coordinator.queueCreation({
      creator: ref("s-0"),
      reason: "computer",
      notify: true,
      start: async () => undefined,
    });
    expect(await coordinator.delegateCreation(request("s-0", "d-1"))).toMatchObject({
      kind: "delegated",
    });
    expect(inbox.sent).toHaveLength(1);
    coordinator.dispose();
  });

  it("forgets a queued subtask the coordinator cancelled, so a retry is queued again", async () => {
    const { coordinator, observe } = harness();
    await observe([summary("parent", "running", 900)]);
    await fillTask(coordinator);
    expect(await coordinator.delegateCreation(request("parent", "d-5"))).toMatchObject({
      kind: "queued",
    });
    expect((await coordinator.service.getComputerLoad()).queuedCreations).toBe(1);
    // The owner stops the creator: its queued creations are cancelled.
    await observe([summary("parent", "completedInterrupted", 1_000)]);
    expect((await coordinator.service.getComputerLoad()).queuedCreations).toBe(0);
    expect(await coordinator.delegateCreation(request("parent", "d-5"))).toMatchObject({
      kind: "queued",
    });
    expect((await coordinator.service.getComputerLoad()).queuedCreations).toBe(1);
    coordinator.dispose();
  });

  it("refuses a second hop from a fork or a child of delegated work", async () => {
    const { coordinator, inbox } = harness();
    inbox.origins.set("delegated", "computer");
    await coordinator.inheritOrigin(ref("delegated"), ref("fork"));
    await coordinator.inheritOrigin(ref("fork"), ref("child-of-fork"));
    await coordinator.inheritOrigin(ref("plain"), ref("plain-fork"));
    for (const session of ["fork", "child-of-fork"])
      expect(await coordinator.delegateCreation(request(session, `d-${session}`))).toMatchObject({
        kind: "refused",
        reason: "one_hop",
      });
    expect(await coordinator.delegateCreation(request("plain-fork", "d-plain"))).toMatchObject({
      kind: "delegated",
    });
    coordinator.dispose();
  });
});

describe("exactly once and latest only", () => {
  it("keeps the subtask open while the creator's mailbox is full and notifies its end once later", async () => {
    const inbox = fakeInbox();
    const { coordinator, store, deliveries, observe, advance, settle } = harness(inbox);
    await observe([summary("parent", "completedSuccess", 900)]);
    await coordinator.delegateCreation(request("parent", "d-1"));
    const filler = Array.from({ length: 100 }, (_, index) =>
      store.insertMessage({
        id: `fill-${index}`,
        recipient: ref("parent"),
        sender: { kind: "host" },
        text: `Note ${index}`,
        attachments: [],
        behaviour: "join",
        ceiling: "unknown",
        fingerprint: `fill-${index}`,
        state: "held",
        at: 1_000,
      }),
    );
    inbox.change("d-1", { state: "done", result: "Done late." });
    await settle();
    expect((await coordinator.service.getTaskActivity(ref("parent"))).workingSubtasks).toBe(1);
    store.deleteMessages(filler.map((row) => row.id));
    await advance(DELEGATION_POLL_MS);
    await advance(2_000);
    await advance(DELEGATION_POLL_MS);
    const end = noticesTo(deliveries, "parent").filter((entry) =>
      entry.delivery.text.includes("Done late."),
    );
    expect(end).toHaveLength(1);
    expect((await coordinator.service.getTaskActivity(ref("parent"))).workingSubtasks).toBe(0);
    coordinator.dispose();
  });

  it("removes progress held from an earlier run when the subtask ends", async () => {
    const inbox = fakeInbox();
    const path = join(dir, "restart.sqlite");
    const first = harness(inbox, { path });
    await first.observe([summary("parent", "completedSuccess", 900)]);
    await first.coordinator.delegateCreation(request("parent", "d-1"));
    inbox.change("d-1", { state: "accepted" });
    inbox.change("d-1", { step: "Step three" });
    await first.settle();
    expect(
      first.store
        .pendingMessages(ref("parent"))
        .map((row) => row.text)
        .join(),
    ).toContain("Step three");
    first.coordinator.dispose();
    const second = harness(inbox, { path });
    inbox.change("d-1", { state: "done", result: "All steps done." }, true);
    await second.advance(DELEGATION_POLL_MS);
    await second.advance(2_000);
    const texts = noticesTo(second.deliveries, "parent").map((entry) => entry.delivery.text);
    expect(texts).toHaveLength(1);
    expect(texts[0]).toContain("All steps done.");
    expect(texts[0]).not.toContain("Step three");
    expect(second.store.pendingMessages(ref("parent"))).toHaveLength(0);
    second.coordinator.dispose();
  });

  it("does not wake a creator that stopped within the coalescing window with progress", async () => {
    const inbox = fakeInbox();
    const { coordinator, store, deliveries, observe, settle, advance } = harness(inbox);
    await observe([summary("parent", "running", 900)]);
    await coordinator.delegateCreation(request("parent", "d-1"));
    inbox.change("d-1", { state: "accepted", step: "Reading" });
    await settle();
    await observe([summary("parent", "completedSuccess", 1_000)]);
    await advance(10_000);
    expect(noticesTo(deliveries, "parent")).toHaveLength(0);
    expect(store.pendingMessages(ref("parent")).map((row) => row.state)).toEqual(["held"]);
    expect((await coordinator.service.getTaskActivity(ref("parent"))).subtasks[0]!.session).toEqual(
      delegationRef({ id: "d-1", computer: "aid-laptop" }),
    );
    coordinator.dispose();
  });
});

describe("Host adapters", () => {
  it("isolates the listeners of one sessions change from each other", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const seen: string[] = [];
    forEachSessionsListener(["router", "coordinator", "link"], (name) => {
      if (name === "coordinator") throw new Error("SQLITE_BUSY");
      seen.push(name);
    });
    expect(seen).toEqual(["router", "link"]);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  const wire = (state: ANetInboxDelegation["state"]): ANetInboxDelegation => ({
    id: "d-1",
    target: "aid-laptop",
    title: "Check",
    state,
    reason: null,
    remoteTask: "t-9",
    step: null,
    result: null,
    notify: true,
    parentTask: null,
    parentSession: null,
    created: 1,
    updated: 1,
  });
  function fakeService(overrides: Partial<Record<keyof IANetInboxService, unknown>> = {}) {
    const listeners: ((delegation: ANetInboxDelegation) => void)[] = [];
    const service = {
      getStatus: async () => ({
        state: "connected",
        inbox: { aid: "aid-this", name: "Studio" },
      }),
      listComputers: async () => ({ state: "connected", computers: [] }),
      listOwnerComputers: async () => ({
        state: "connected",
        supported: true,
        computers: [{ aid: "aid-laptop", name: "Laptop", takesWork: true }],
      }),
      getOneStatus: async () => ({ state: "connected", one: { active: true, delegate: true } }),
      delegateTask: async () => ({
        state: "connected",
        result: { outcome: "sent", delegation: wire("sent") },
      }),
      getDelegation: async () => ({ state: "connected", delegation: null }),
      getWorkOrigin: async () => ({ origin: { kind: "computer", name: "Studio" } }),
      onDidChangeDelegation: (listener: (delegation: ANetInboxDelegation) => void) => {
        listeners.push(listener);
        return { dispose: () => listeners.splice(listeners.indexOf(listener), 1) };
      },
      ...overrides,
    } as unknown as IANetInboxService;
    return { service, listeners };
  }

  it("maps the Inbox service's delegation replies", async () => {
    const { service, listeners } = fakeService();
    let present: IANetInboxService | undefined = service;
    const port = inboxDelegations(() => present);
    const session = ref("parent");
    const sent = await port.delegate({
      id: "d-1",
      computer: "aid-laptop",
      title: "Check",
      brief: "Brief",
      notify: true,
      session,
    });
    expect(sent).toEqual({
      outcome: "sent",
      delegation: {
        id: "d-1",
        title: "Check",
        state: "sent",
        reason: null,
        remoteTask: "t-9",
        step: null,
        result: null,
      },
    });
    // Connected, but the Inbox does not know the delegation: unknown, not unreadable.
    expect(await port.delegation("d-1")).toBe("unknown");
    expect(await port.originOf(session)).toBe("computer");
    const changes: string[] = [];
    const subscription = port.onDidChange((delegation) => changes.push(delegation.state));
    listeners[0]!(wire("done"));
    expect(changes).toEqual(["done"]);
    subscription?.dispose();
    // The Inbox service is not ready yet: no subscription (tried again later), nothing readable.
    present = undefined;
    expect(port.onDidChange(() => {})).toBeUndefined();
    expect(await port.delegation("d-1")).toBeNull();
    expect(await port.originOf(session)).toBeNull();
    await expect(
      port.delegate({
        id: "d-2",
        computer: "aid-laptop",
        title: "Check",
        brief: "Brief",
        notify: true,
        session,
      }),
    ).rejects.toThrow();
    // Not installed or stopped: unreadable, and a send has an unknown outcome.
    present = fakeService({
      getDelegation: async () => ({ state: "not-installed" }),
      delegateTask: async () => ({ state: "not-installed" }),
    }).service;
    expect(await port.delegation("d-1")).toBeNull();
    await expect(
      port.delegate({
        id: "d-3",
        computer: "aid-laptop",
        title: "Check",
        brief: "Brief",
        notify: true,
        session,
      }),
    ).rejects.toThrow("not connected");
    // not_supported from this computer's own link is reported as this computer's condition.
    present = fakeService({
      getOneStatus: async () => ({ state: "connected", one: { active: false, delegate: true } }),
      delegateTask: async () => ({
        state: "connected",
        result: { outcome: "refused", reason: "not_supported", detail: null },
      }),
    }).service;
    expect(
      await port.delegate({
        id: "d-4",
        computer: "aid-laptop",
        title: "Check",
        brief: "Brief",
        notify: true,
        session,
      }),
    ).toEqual({ outcome: "refused", reason: "link_inactive", detail: null });
  });

  it("resolves computers through the Host coordinator for each state of the Inbox", async () => {
    let service = fakeService().service;
    const coordinator = createHostAgentCoordinator({
      agent: () => ({}) as never,
      inbox: () => service,
      path: join(dir, "host.sqlite"),
    })!;
    expect(await coordinator.resolveComputer("Laptop")).toMatchObject({ kind: "remote" });
    service = fakeService({
      getOneStatus: async () => ({ state: "connected", one: { active: false, delegate: true } }),
    }).service;
    expect(await coordinator.resolveComputer("Laptop")).toEqual({
      kind: "unavailable",
      reason: OTHER_COMPUTERS_LINK_INACTIVE,
    });
    service = fakeService({
      listOwnerComputers: async () => ({ state: "connected", supported: false, computers: [] }),
    }).service;
    expect(await coordinator.resolveComputer("Laptop")).toEqual({
      kind: "unavailable",
      reason: OTHER_COMPUTERS_NEED_NEWER_INBOX,
    });
    service = fakeService({
      getStatus: async () => ({ state: "unsupported" }),
      getOneStatus: async () => ({ state: "unsupported" }),
    }).service;
    expect(await coordinator.resolveComputer("Laptop")).toEqual({
      kind: "unavailable",
      reason: OTHER_COMPUTERS_UNSUPPORTED_PLATFORM,
    });
    expect(await coordinator.listComputers()).toEqual([]);
    coordinator.dispose();
  });
});
