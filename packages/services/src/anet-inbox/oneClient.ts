import type { z } from "zod";
import { wireOkSchema } from "./inboxWire.js";
import {
  wireComputerProjectsSchema,
  wireComputerSchema,
  wireComputersSchema,
  wireComputerTaskSchema,
  wireDelegationSchema,
  wireDelegationsSchema,
  wireOneByeSchema,
  wireOnePresenceSchema,
  wireOneSessionReplySchema,
  wireOneStatusSchema,
  wireOneWorkReplySchema,
  wireOwnerPresenceSchema,
  type WireComputer,
  type WireComputerProjects,
  type WireComputerTask,
  type WireComputerTaskRequest,
  type WireDelegateRequest,
  type WireDelegation,
  type WireDelegations,
  type WireOneEntries,
  type WireOneProjects,
  type WireOneSession,
  type WireOneSessionReply,
  type WireOneStatus,
  type WireOneWork,
  type WireOwnerPresence,
  type WireTaskStatus,
} from "./oneWire.js";

/** One call of the local interface (inboxClient.ts supplies it). */
export type ANetInboxCall = <S extends z.ZodType>(
  method: "GET" | "POST",
  path: string,
  body: unknown,
  schema: S,
  options?: { readonly timeoutMs?: number; readonly signal?: AbortSignal },
) => Promise<z.output<S>>;

/**
 * The local interface of contract 1.3 for ANet One (Inbox 0.4.0): registration, projects, work
 * started on devices or delegated by other computers, copies of sessions, desktop presence, the
 * owner's presence at this computer (ANet One 5.0.1), the owner's computers with the switch
 * "accept work from agents on", and delegations.
 */
export interface ANetInboxOneApi {
  /** POST /v1/one/hello */
  oneHello(body: { version: string }): Promise<WireOneStatus>;
  /** GET /v1/one/status */
  oneStatus(): Promise<WireOneStatus>;
  /** POST /v1/one/bye: tasks not taken yet go to the Inbox's other agents. */
  oneBye(): Promise<{ tasks: number }>;
  /** POST /v1/one/projects */
  oneProjects(body: WireOneProjects): Promise<void>;
  /** GET /v1/one/work?wait= (at most 60 s); the signal ends the wait. */
  oneWork(
    query: { waitSeconds: number },
    options?: { signal?: AbortSignal },
  ): Promise<WireOneWork | null>;
  /** POST /v1/one/work/{id}/session */
  oneLinkWork(
    id: string,
    body: { workspace: string; session: string },
  ): Promise<WireOneSessionReply>;
  /** POST /v1/one/sessions */
  onePublishSession(body: WireOneSession): Promise<WireOneSessionReply>;
  /** POST /v1/one/sessions/{key}/entries */
  onePublishEntries(key: string, body: WireOneEntries): Promise<WireOneSessionReply>;
  /** POST /v1/one/sessions/{key}/delete */
  oneDeleteSession(key: string): Promise<void>;
  /** POST /v1/one/presence */
  onePresence(body: { visible: boolean; focus: string }): Promise<void>;
  /**
   * POST /v1/presence: the owner is at this computer for ttl_s seconds (the Inbox takes 60 when
   * absent, at most 600), or no longer. The answer is whether the Inbox now counts the owner as
   * present.
   */
  ownerPresence(
    body: { present: true; ttl_s: number } | { present: false },
  ): Promise<WireOwnerPresence>;
  /** GET /v1/computers */
  computers(): Promise<WireComputer[]>;
  /** POST /v1/computers/accept */
  acceptWork(body: { computer: string; accept: boolean }): Promise<WireComputer>;
  /** POST /v1/computers/projects: answered by that computer (Run on), within the remote deadline. */
  computerProjects(body: { computer: string }): Promise<WireComputerProjects>;
  /** POST /v1/computers/tasks: task.op "new" on that computer (Run on), within the remote deadline. */
  startComputerTask(body: WireComputerTaskRequest): Promise<WireComputerTask>;
  /** POST /v1/delegations */
  delegate(body: WireDelegateRequest): Promise<WireDelegation>;
  /** GET /v1/delegations?since=&limit=&wait= (at most 60 s). */
  delegations(
    query: { since: number; limit?: number; waitSeconds?: number },
    options?: { signal?: AbortSignal },
  ): Promise<WireDelegations>;
  /** GET /v1/delegations/{id} */
  delegation(id: string): Promise<WireDelegation>;
  /** POST /v1/delegations/{id}/cancel */
  cancelDelegation(id: string): Promise<WireDelegation>;
  /** POST /v1/agent/tasks/{id}/status */
  agentTaskStatus(id: string, body: WireTaskStatus): Promise<void>;
}

/** Bodies of entries may be large (up to 16 MiB): a longer deadline for them. */
const ENTRIES_TIMEOUT_MS = 15_000;

export function createANetInboxOneApi(
  call: ANetInboxCall,
  timeoutMs: number,
  /** Requests another computer answers (the Inbox waits for it up to 20 s). */
  remoteTimeoutMs: number = timeoutMs,
): ANetInboxOneApi {
  const waitOptions = (waitSeconds: number, signal: AbortSignal | undefined) => ({
    timeoutMs: timeoutMs + waitSeconds * 1000,
    ...(signal ? { signal } : {}),
  });
  const seconds = (value: number | undefined) => Math.max(0, Math.min(60, Math.trunc(value ?? 0)));
  return {
    oneHello: (body) => call("POST", "/v1/one/hello", body, wireOneStatusSchema),
    oneStatus: () => call("GET", "/v1/one/status", undefined, wireOneStatusSchema),
    oneBye: async () => ({
      tasks: (await call("POST", "/v1/one/bye", {}, wireOneByeSchema)).tasks,
    }),
    oneProjects: async (body) => {
      await call("POST", "/v1/one/projects", body, wireOkSchema);
    },
    oneWork: async (query, options = {}) => {
      const waitSeconds = seconds(query.waitSeconds);
      const path = waitSeconds > 0 ? `/v1/one/work?wait=${waitSeconds}` : "/v1/one/work";
      const reply = await call(
        "GET",
        path,
        undefined,
        wireOneWorkReplySchema,
        waitOptions(waitSeconds, options.signal),
      );
      return reply.work ?? null;
    },
    oneLinkWork: (id, body) =>
      call(
        "POST",
        `/v1/one/work/${encodeURIComponent(id)}/session`,
        body,
        wireOneSessionReplySchema,
      ),
    onePublishSession: (body) => call("POST", "/v1/one/sessions", body, wireOneSessionReplySchema),
    onePublishEntries: (key, body) =>
      call(
        "POST",
        `/v1/one/sessions/${encodeURIComponent(key)}/entries`,
        body,
        wireOneSessionReplySchema,
        { timeoutMs: Math.max(timeoutMs, ENTRIES_TIMEOUT_MS) },
      ),
    oneDeleteSession: async (key) => {
      await call("POST", `/v1/one/sessions/${encodeURIComponent(key)}/delete`, {}, wireOkSchema);
    },
    onePresence: async (body) => {
      await call("POST", "/v1/one/presence", body, wireOnePresenceSchema);
    },
    ownerPresence: (body) => call("POST", "/v1/presence", body, wireOwnerPresenceSchema),
    computers: async () =>
      (await call("GET", "/v1/computers", undefined, wireComputersSchema)).computers,
    acceptWork: (body) => call("POST", "/v1/computers/accept", body, wireComputerSchema),
    computerProjects: (body) =>
      call("POST", "/v1/computers/projects", body, wireComputerProjectsSchema, {
        timeoutMs: remoteTimeoutMs,
      }),
    startComputerTask: (body) =>
      call("POST", "/v1/computers/tasks", body, wireComputerTaskSchema, {
        timeoutMs: remoteTimeoutMs,
      }),
    delegate: (body) => call("POST", "/v1/delegations", body, wireDelegationSchema),
    delegations: (query, options = {}) => {
      const waitSeconds = seconds(query.waitSeconds);
      const params = new URLSearchParams({
        since: String(Math.max(0, Math.trunc(query.since))),
      });
      if (query.limit !== undefined) params.set("limit", String(Math.trunc(query.limit)));
      if (waitSeconds > 0) params.set("wait", String(waitSeconds));
      return call(
        "GET",
        `/v1/delegations?${params.toString()}`,
        undefined,
        wireDelegationsSchema,
        waitOptions(waitSeconds, options.signal),
      );
    },
    delegation: (id) =>
      call("GET", `/v1/delegations/${encodeURIComponent(id)}`, undefined, wireDelegationSchema),
    cancelDelegation: (id) =>
      call("POST", `/v1/delegations/${encodeURIComponent(id)}/cancel`, {}, wireDelegationSchema),
    agentTaskStatus: async (id, body) => {
      await call("POST", `/v1/agent/tasks/${encodeURIComponent(id)}/status`, body, wireOkSchema);
    },
  };
}
