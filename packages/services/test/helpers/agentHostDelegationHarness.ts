import { join } from "node:path";
import { vi } from "vitest";
import type { AppSessionRef, AppTrustedContext } from "@anet-one/session-control/contracts";
import type { SessionSummary } from "@anet-one/shared/anet-one-protocol-v4";
import type { AgentHostSessionRef } from "../../src/agent-host/index.js";
import {
  createAgentHostCoordinator,
  createAgentHostStore,
  type AgentHostDelegationReadiness,
  type AgentHostDelivery,
  type AgentHostInboxComputers,
  type AgentHostInboxDelegations,
  type AgentHostRemoteDelegation,
} from "../../src/agent-host/node.js";
import { appControlBindingKey } from "../../src/app-control/context.js";
import type { AppControlServiceDependencies } from "../../src/app-control/contract.js";
import { createAppExecutionPorts } from "../../src/app-control/execution.js";

/* Shared test support for CreateSession on another of the owner's computers (spec-base 5.4, 6.6):
   the coordinator on a temporary SQLite file, a manual clock and timers, a recording delivery port,
   a fake Inbox that answers delegations and reports their changes, and the App position's ports.
   No runtime, no real Inbox. */

export const workspace = { workspacePath: "/work/project" };
export const ref = (sessionId: string): AgentHostSessionRef => ({ ...workspace, sessionId });
export const summary = (
  sessionId: string,
  phase: SessionSummary["phase"],
  lastActivityAt: number,
): SessionSummary => ({
  sessionId,
  workspaceId: workspace.workspacePath,
  title: `Title ${sessionId}`,
  phase,
  sessionEnded: false,
  hasBackgroundWork: false,
  lastActivityAt,
  createdAt: 1,
});
export const laptop = { aid: "aid-laptop", name: "Laptop" };

/** A fake Inbox 0.4: delegations by id, refusals on demand, origins of work, change listeners. */
export function fakeInbox() {
  const delegations = new Map<string, AgentHostRemoteDelegation>();
  const listeners = new Set<(delegation: AgentHostRemoteDelegation) => void>();
  const sent: { id: string; computer: string; title: string; brief: string; notify: boolean }[] =
    [];
  const origins = new Map<string, "device" | "computer">();
  let refuse: { reason: string; detail: string | null } | null = null;
  let offline = false;
  /** The Inbox records the delegation, then stops before it answers. */
  let dropAnswer = false;
  const port: AgentHostInboxDelegations = {
    async delegate(request) {
      if (offline) throw new Error("socket closed");
      if (refuse) return { outcome: "refused", ...refuse };
      const existing = delegations.get(request.id);
      if (existing) return { outcome: "sent", delegation: existing };
      sent.push({
        id: request.id,
        computer: request.computer,
        title: request.title,
        brief: request.brief,
        notify: request.notify,
      });
      const delegation: AgentHostRemoteDelegation = {
        id: request.id,
        title: request.title,
        state: "sent",
        reason: null,
        remoteTask: null,
        step: null,
        result: null,
      };
      delegations.set(request.id, delegation);
      if (dropAnswer) throw new Error("connection reset after the request was written");
      return { outcome: "sent", delegation };
    },
    async delegation(id) {
      if (offline) return null;
      return delegations.get(id) ?? "unknown";
    },
    onDidChange(listener) {
      listeners.add(listener);
      return { dispose: () => listeners.delete(listener) };
    },
    async originOf(session) {
      return origins.get(session.sessionId) ?? null;
    },
  };
  return {
    port,
    sent,
    origins,
    listeners,
    delegations,
    refuseWith: (reason: string, detail: string | null = null) => (refuse = { reason, detail }),
    goOffline: () => (offline = true),
    comeBack: () => (offline = false),
    dropAnswers: (value = true) => (dropAnswer = value),
    /** The Inbox no longer knows the delegation (reinstalled, downgraded or reset). */
    forget: (id: string) => delegations.delete(id),
    /** The other computer changed the delegation; quiet means the Inbox's event is lost. */
    change(id: string, change: Partial<AgentHostRemoteDelegation>, quiet = false) {
      const next = { ...delegations.get(id)!, ...change };
      delegations.set(id, next);
      if (!quiet) for (const listener of listeners) listener(next);
    },
  };
}
export type FakeInbox = ReturnType<typeof fakeInbox>;

export const computersPort = (
  owned = true,
  readiness?: () => AgentHostDelegationReadiness,
): AgentHostInboxComputers => ({
  thisComputer: async () => ({ aid: "aid-this", name: "Studio" }),
  joinedComputers: async () => [{ aid: "aid-laptop", name: "Laptop", peer: false }],
  ...(owned
    ? {
        ownerComputers: async () => ({
          supported: true,
          computers: [
            { aid: "aid-laptop", name: "Laptop", takesWork: true },
            { aid: "aid-old", name: "Old Mac", takesWork: false },
          ],
        }),
      }
    : {}),
  ...(readiness ? { delegationReadiness: async () => readiness() } : {}),
});

export function createDelegationHarness(
  dir: string,
  inbox: FakeInbox = fakeInbox(),
  options: { path?: string; computers?: AgentHostInboxComputers } = {},
) {
  let clock = 1_000;
  const timers: { at: number; run: () => void; cancelled: boolean }[] = [];
  const deliveries: { recipient: AgentHostSessionRef; delivery: AgentHostDelivery }[] = [];
  const store = createAgentHostStore(options.path ?? join(dir, "coordinator.sqlite"));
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
      return "accepted";
    },
    inbox: options.computers ?? computersPort(),
    delegations: inbox.port,
  });
  const settle = async () => {
    for (let round = 0; round < 6; round += 1)
      await new Promise((resolve) => setTimeout(resolve, 0));
  };
  const advance = async (ms: number) => {
    clock += ms;
    for (const timer of timers.filter(
      (candidate) => !candidate.cancelled && candidate.at <= clock,
    )) {
      timer.cancelled = true;
      timer.run();
    }
    await settle();
  };
  const observe = async (sessions: SessionSummary[]) => {
    coordinator.sessionsChanged(workspace, sessions);
    await settle();
  };
  return { coordinator, store, inbox, deliveries, advance, settle, observe };
}

export const request = (creator: string, id: string, notify = true) => ({
  creator: ref(creator),
  computer: laptop,
  id,
  title: "Check the figures",
  brief: "Compare the figures with last quarter.",
  notify,
});
export const noticesTo = (
  deliveries: { recipient: AgentHostSessionRef; delivery: AgentHostDelivery }[],
  sessionId: string,
) => deliveries.filter((entry) => entry.recipient.sessionId === sessionId);

/* ── The App position (CreateSession with a computer) ── */

export const appRef = (sessionId: string): AppSessionRef => ({
  kind: "app",
  sourceServerId: "local",
  workspacePath: workspace.workspacePath,
  sessionId,
});
export function appContext(caller: "session" | "client" = "session"): AppTrustedContext {
  return {
    caller,
    callerId: `local:${workspace.workspacePath}:parent`,
    rootSession: appRef("parent"),
    allowedScopes: [{ kind: "app", scope: "host", sourceServerId: "local" }],
    discoveryScopes: [],
    signal: new AbortController().signal,
    [appControlBindingKey]: {
      connectionId: "conn-1",
      sourceServerId: "local",
      signal: new AbortController().signal,
      assertCurrent: () => {},
      workspacePath: workspace.workspacePath,
      callerSessionId: "parent",
    },
  } as unknown as AppTrustedContext;
}
export const appGrant = {
  scope: { kind: "app", scope: "host", sourceServerId: "local" },
  fence: "conn-1",
};
export function appPorts(
  agentHost: AppControlServiceDependencies["agentHost"],
  projects: readonly { id: string; deleted: boolean }[] = [{ id: "project-1", deleted: false }],
) {
  const sendConversationCommandV4 = vi.fn(async () => ({ status: "accepted" }));
  const deps = {
    sourceServerId: "local",
    projects: {
      readTree: async () => ({
        projects: [],
        tasks: [{ taskId: "parent", hostId: "local", archived: false }],
      }),
      readProjects: async () => projects,
    },
    agent: { sendConversationCommandV4 },
    prepareCreation: async () => {
      throw new Error("a delegated creation prepares nothing on this computer");
    },
    agentHost,
  } as unknown as AppControlServiceDependencies;
  const execution = createAppExecutionPorts(
    deps,
    async () => ({ taskId: "parent", hostId: "local" }) as never,
    (task) => appRef(task.taskId),
  );
  return { execution, sendConversationCommandV4 };
}
export const appInput = (computer: string, extra: Record<string, unknown> = {}) =>
  ({
    project: { kind: "app", projectId: "project-1" },
    prompt: "Check the figures\nCompare them with last quarter.",
    brief: "The figures are in the shared folder.",
    computer,
    requestId: "r-1",
    ...extra,
  }) as never;
