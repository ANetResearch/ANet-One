import type { Event } from "@anet-one/rpc";
import type { ANetInboxReply } from "./types.js";

/**
 * Contract 1.3 operations of the ANet Inbox service (Inbox 0.4.0; spec-base 5.5, 6.3, 6.5, 6.6,
 * decisions D2, D4, D8). With an older Inbox (0.3.x, contract 1.2) `oneStatus.active` is false,
 * nothing of this is sent, and ANet One behaves as 4.9.1.
 */

/** What the local Inbox offers ANet One, and what the link does with it. */
export interface ANetInboxOneStatus {
  /** The Inbox serves contract 1.3 to ANet One (version 0.4.0 or later). */
  readonly supported: boolean;
  /** The link runs: supported, and task routing is switched on in ANet One's settings. */
  readonly active: boolean;
  /** The Inbox's contract version, as it reports it. */
  readonly contract: string | null;
  /** A device may read transcripts: ANet One supplies copies of its sessions. */
  readonly transcripts: boolean;
  /** A device may read tools' output: the copies include it. */
  readonly toolOutput: boolean;
  /** Devices may start tasks here (feature start). */
  readonly start: boolean;
  /** Subtasks may be delegated to and from the owner's other computers (feature delegate). */
  readonly delegate: boolean;
}

/** Where a task that ANet One took from the Inbox came from (shown in the task, and used by the
 * notification rule "Done notifies the device that started it"). */
export type ANetInboxWorkOrigin =
  | {
      readonly kind: "device";
      /** The device's name. */
      readonly name: string;
      /** The Inbox task. */
      readonly taskId: string;
      readonly at: number;
    }
  | {
      readonly kind: "computer";
      /** The name of the computer whose agent delegated the subtask. */
      readonly name: string;
      /** The title of the delegating task on that computer. */
      readonly parentTitle: string | null;
      /** The delegating agent wants the result (the result is returned in any case). */
      readonly notify: boolean;
      readonly taskId: string;
      readonly at: number;
    };

/** A session of this computer. */
export interface ANetInboxOneSessionRef {
  readonly workspacePath: string;
  readonly workspaceIdentity?: string | null;
  readonly sessionId: string;
}

/** One of the owner's other computers, as the Inbox knows it (GET /v1/computers). */
export interface ANetInboxOwnerComputer {
  readonly aid: string;
  readonly name: string;
  /** upstream: an Inbox this one joined as a desktop; device: a desktop of this Inbox's group. */
  readonly via: "upstream" | "device" | "other";
  /** This computer accepts work from agents on that computer. Off by default. */
  readonly acceptsWork: boolean;
  /** That computer takes subtasks from this one. */
  readonly takesWork: boolean;
  /** Unix seconds, or null. */
  readonly lastSeen: number | null;
}

export type ANetInboxDelegationState =
  | "sent"
  | "accepted"
  | "refused"
  | "done"
  | "failed"
  | "cancelled"
  | "unstarted";

/** A subtask delegated to another computer (store.Delegation). */
export interface ANetInboxDelegation {
  readonly id: string;
  /** The other computer's Inbox AID. */
  readonly target: string;
  readonly title: string;
  readonly state: ANetInboxDelegationState;
  /** For refused and unstarted: the other computer's reason, or unreachable. */
  readonly reason: string | null;
  readonly remoteTask: string | null;
  /** The latest progress. */
  readonly step: string | null;
  /** The result text. */
  readonly result: string | null;
  readonly notify: boolean;
  /** The delegating task of this Inbox, and the delegating session's Inbox key. */
  readonly parentTask: string | null;
  readonly parentSession: string | null;
  readonly created: number;
  readonly updated: number;
}

/** The brief of a subtask for another computer (spec-base 6.6). */
export interface ANetInboxDelegateRequest {
  /** The computer's name or AID (ListComputers). */
  readonly computer: string;
  /** The handover text, at most 12 KiB. */
  readonly brief: string;
  readonly title?: string;
  /** A project key of the other computer's projects list. */
  readonly project?: string;
  readonly role?: string;
  /** Wake the delegating agent with the result (default true). */
  readonly notify?: boolean;
  /** The delegating session of this computer; it is published to the Inbox first. */
  readonly session: ANetInboxOneSessionRef;
  /** The caller's id for the delegation (1–23 of [A-Za-z0-9._:-]); a repetition sends nothing. */
  readonly id?: string;
}

export type ANetInboxDelegateResult =
  | { readonly outcome: "sent"; readonly delegation: ANetInboxDelegation }
  | {
      readonly outcome: "refused";
      /** The Inbox's code (unknown_computer, not_supported, bad_brief, too_large, bad_session,
       * one_hop, unknown_task, ...), or not_supported when the Inbox predates contract 1.3. */
      readonly reason: string;
      readonly detail: string | null;
    };

export type ANetInboxAcceptWorkResult =
  | { readonly outcome: "done"; readonly computer: ANetInboxOwnerComputer }
  | {
      readonly outcome: "refused";
      readonly reason: string;
      readonly detail: string | null;
    };

/** The presence of one ANet One window (spec-base 6.3). */
export interface ANetInboxPresenceReport {
  /** A token of the window, stable while it lives. */
  readonly window: string;
  /** The window is shown (not minimised or hidden). */
  readonly visible: boolean;
  /** The window has the keyboard focus. */
  readonly focused: boolean;
  /** The task the window shows, when it shows one. */
  readonly session?: ANetInboxOneSessionRef | null;
}

export interface IANetInboxOneOperations {
  /** Contract 1.3 status of the local Inbox and of the link. */
  getOneStatus(): Promise<ANetInboxReply<{ readonly one: ANetInboxOneStatus }>>;
  /** The owner's other computers with the switch "Accept work from agents on <computer>". */
  listOwnerComputers(): Promise<
    ANetInboxReply<{
      readonly supported: boolean;
      readonly computers: readonly ANetInboxOwnerComputer[];
    }>
  >;
  /**
   * The switch "Accept work from agents on <computer>" (decision D4, off by default). Refused on
   * the phone's restricted instance (remote_read_only).
   */
  setAcceptWork(request: {
    readonly computer: string;
    readonly accept: boolean;
  }): Promise<ANetInboxReply<{ readonly result: ANetInboxAcceptWorkResult }>>;
  /**
   * Delegates a subtask to another of the owner's computers (spec-base 6.6). For the runtime's
   * CreateSession with a computer: the result arrives as onDidChangeDelegation with a final state.
   * Refused on the phone's restricted instance.
   */
  delegateTask(
    request: ANetInboxDelegateRequest,
  ): Promise<ANetInboxReply<{ readonly result: ANetInboxDelegateResult }>>;
  getDelegation(request: {
    readonly id: string;
  }): Promise<ANetInboxReply<{ readonly delegation: ANetInboxDelegation | null }>>;
  cancelDelegation(request: {
    readonly id: string;
  }): Promise<ANetInboxReply<{ readonly delegation: ANetInboxDelegation | null }>>;
  /** A window's presence; the Host repeats it every 60 s while a window is visible. */
  reportPresence(report: ANetInboxPresenceReport): Promise<{ readonly ok: boolean }>;
  /** Where a session's task came from, when ANet One took it from the Inbox. */
  getWorkOrigin(
    session: ANetInboxOneSessionRef,
  ): Promise<{ readonly origin: ANetInboxWorkOrigin | null }>;
  /** A delegation sent from this computer changed (progress, acceptance, result). */
  readonly onDidChangeDelegation: Event<ANetInboxDelegation>;
}
