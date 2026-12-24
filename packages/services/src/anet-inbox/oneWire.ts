import { z } from "zod";

/**
 * Replies of the ANet Inbox local interface for ANet One, contract 1.3 (Inbox 0.4.0,
 * docs/reference/local-api.rst, sections "ANet One (1.3)" and "Computers and delegations (1.3)").
 * Same rules as inboxWire: only the fields ANet One reads are declared, unknown fields are dropped,
 * malformed list items are skipped, and Go's nil slices (null) read as empty lists.
 */

function listOf<T extends z.ZodType>(item: T) {
  return z
    .array(z.unknown())
    .nullish()
    .transform((entries) =>
      (entries ?? []).flatMap((entry) => {
        const parsed = item.safeParse(entry);
        return parsed.success ? [parsed.data as z.output<T>] : [];
      }),
    );
}

const text = z
  .string()
  .nullish()
  .transform((value) => value ?? "");
const flag = z
  .boolean()
  .nullish()
  .transform((value) => value === true);
const count = z
  .number()
  .nullish()
  .transform((value) => (typeof value === "number" && Number.isFinite(value) ? value : 0));

/** GET /v1/one/status and POST /v1/one/hello. */
export const wireOneStatusSchema = z.object({
  inbox: z.object({
    aid: text,
    name: text,
    version: text,
    contract: text,
    features: z
      .array(z.string())
      .nullish()
      .transform((value) => value ?? []),
  }),
  registered: flag,
  transcripts: flag,
  tool_output: flag,
});
export type WireOneStatus = z.output<typeof wireOneStatusSchema>;

/** POST /v1/one/bye. */
export const wireOneByeSchema = z.object({ ok: z.boolean(), tasks: count });

/** GET /v1/one/work: a task started on a device (new) or delegated by another computer. */
export const wireOneWorkSchema = z.object({
  id: z.string().min(1),
  kind: z.string(),
  title: text,
  text,
  project: text,
  role: text,
  from: text,
  parent_title: text,
  notify: flag,
  thread: text,
  created: count,
});
export type WireOneWork = z.output<typeof wireOneWorkSchema>;

export const wireOneWorkReplySchema = z.object({
  work: wireOneWorkSchema.nullish(),
});

/** The session reply of /v1/one/work/{id}/session, /v1/one/sessions and its entries. */
export const wireOneSessionReplySchema = z.object({
  session: z.string().min(1),
  ref: text,
  epoch: text,
  rev: count,
  transcripts: flag,
  tool_output: flag,
  full: flag,
  stored: count,
});
export type WireOneSessionReply = z.output<typeof wireOneSessionReplySchema>;

/** POST /v1/one/presence. */
export const wireOnePresenceSchema = z.object({ ok: z.boolean(), time: count });

/** POST /v1/presence: whether the Inbox now counts the owner as at this computer. */
export const wireOwnerPresenceSchema = z.object({ present: z.boolean() });
export type WireOwnerPresence = z.output<typeof wireOwnerPresenceSchema>;

/** core.Computer (GET /v1/computers, POST /v1/computers/accept). */
export const wireComputerSchema = z.object({
  aid: z.string().min(1),
  name: text,
  via: text,
  accept: flag,
  takes: flag,
  last_seen: count,
});
export type WireComputer = z.output<typeof wireComputerSchema>;

export const wireComputersSchema = z.object({
  computers: listOf(wireComputerSchema),
});

/** store.Delegation. */
export const wireDelegationSchema = z.object({
  id: z.string().min(1),
  target: text,
  title: text,
  brief_hash: text,
  project: text,
  role: text,
  notify: flag,
  parent_task: text,
  parent_session: text,
  state: z.string(),
  reason: text,
  remote_task: text,
  step: text,
  result: text,
  created: count,
  updated: count,
  rev: count,
});
export type WireDelegation = z.output<typeof wireDelegationSchema>;

/** GET /v1/delegations?since=&limit=&wait=. */
export const wireDelegationsSchema = z.object({
  delegations: listOf(wireDelegationSchema),
  rev: count,
  more: flag,
});
export type WireDelegations = z.output<typeof wireDelegationsSchema>;

/** contract.Project in a computer's projects (POST /v1/computers/projects). */
const wireComputerProjectSchema = z.object({
  id: z.string().min(1),
  name: text,
  opened: count,
  tasks: flag,
});

/** core.ComputerProjects: another computer's projects for Run on (POST /v1/computers/projects). */
export const wireComputerProjectsSchema = z.object({
  computer: wireComputerSchema,
  version: text,
  contract: text,
  features: z
    .array(z.string())
    .nullish()
    .transform((value) => value ?? []),
  app: text,
  projects: listOf(wireComputerProjectSchema),
  roles: listOf(z.object({ id: z.string().min(1), name: text })),
});
export type WireComputerProjects = z.output<typeof wireComputerProjectsSchema>;

/** core.ComputerTask: a task started on another computer (POST /v1/computers/tasks). */
export const wireComputerTaskSchema = z.object({
  id: z.string().min(1),
  state: z.string(),
  reason: text,
  message: text,
});
export type WireComputerTask = z.output<typeof wireComputerTaskSchema>;

/** POST /v1/computers/tasks body. */
export interface WireComputerTaskRequest {
  /** The caller's id for the start (contract.MaxIDLen); a repeat with it starts nothing new. */
  readonly id?: string;
  readonly computer: string;
  readonly text: string;
  readonly project?: string;
  readonly role?: string;
  readonly title?: string;
}

/** POST /v1/one/projects body. */
export interface WireOneProjects {
  readonly projects: readonly {
    readonly id: string;
    readonly name: string;
    readonly opened?: number;
    readonly tasks?: boolean;
  }[];
  readonly roles?: readonly { readonly id: string; readonly name: string }[];
}

/** POST /v1/one/sessions body. */
export interface WireOneSession {
  readonly workspace: string;
  readonly session: string;
  readonly title?: string;
  readonly label?: string;
  readonly state: "working" | "waiting" | "idle" | "ended";
  readonly outcome?: "done" | "failed" | "cancelled";
  readonly agent?: string;
  readonly parent?: { readonly workspace: string; readonly session: string };
  readonly task?: string;
}

/** An entry of contract 1.2 with ANet One's revision and its detail. */
export interface WireOneEntry {
  readonly seq: number;
  readonly at: number;
  readonly turn?: number;
  readonly role: "user" | "agent" | "tool" | "event";
  readonly text?: string;
  readonly cut?: boolean;
  readonly tool?: {
    readonly id: string;
    readonly name: string;
    readonly label: string;
    readonly state: "running" | "done" | "error" | "denied";
  };
  readonly sub?: boolean;
  readonly rev: number;
  readonly input?: string;
  readonly input_cut?: boolean;
  readonly diff?: string;
  readonly diff_cut?: boolean;
  readonly output?: string;
  readonly output_cut?: boolean;
}

/** POST /v1/one/sessions/{key}/entries body. */
export interface WireOneEntries {
  readonly epoch: string;
  readonly full?: boolean;
  readonly entries: readonly WireOneEntry[];
  readonly removed?: readonly number[];
}

/** POST /v1/delegations body. */
export interface WireDelegateRequest {
  readonly id?: string;
  readonly computer: string;
  readonly title?: string;
  readonly brief: string;
  readonly project?: string;
  readonly role?: string;
  readonly notify?: boolean;
  readonly parent?: string;
  readonly session?: { readonly workspace: string; readonly session: string };
}

/** POST /v1/agent/tasks/{id}/status body (contract.Status). */
export interface WireTaskStatus {
  readonly state: "queued" | "running" | "waiting" | "done" | "failed" | "cancelled";
  readonly step?: string;
  readonly ev?: "started" | "step" | "milestone" | "waiting" | "resumed";
}
