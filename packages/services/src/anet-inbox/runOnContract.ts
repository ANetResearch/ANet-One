import type { ANetInboxRemoteSendResult } from "./remoteContract.js";
import type { ANetInboxReply } from "./types.js";

/**
 * Run on, contract 1.3 (Inbox 0.4.0; docs/reference/local-api.rst "Computers and delegations",
 * docs/topics/tasks.rst "Starting work on another of the owner's computers"): the projects of a
 * computer this Inbox joined, and a task started there in one of them. That computer's Inbox
 * answers from its own registration of ANet One (the projects opened within 30 days and the
 * folder ANet Tasks) with the query `projects`, and decides on `task.op:"new"` as for any desktop
 * of its group. IANetInboxService extends IANetInboxRunOnOperations; exported only through
 * contract.ts.
 *
 * Without contract 1.3 on that computer (or on this one), `supported` is false and a task goes
 * through submitRemoteTask (the task of a thread) instead.
 *
 * Run on is the owner's own action: the other computer takes the task as one the owner started at
 * one of its desktops. startComputerTask is called only for the owner's action in the interface;
 * it is never offered to agents as a tool and never used for work an agent asks for
 * (CreateSession, subtasks), which goes through delegation (`task.op:"delegate"`), with the switch
 * "accept work from agents on" and the rule of one hop.
 */

/**
 * The reason for a computer that did not answer (this Inbox's `timeout` and `unreachable`):
 * nothing was sent, and the interface shows the computer as not responding rather than as
 * refusing the task.
 */
export const ANET_INBOX_RUN_ON_NOT_RESPONDING = "not_responding";

/** A project of another computer, as its Inbox lists it. */
export interface ANetInboxComputerProject {
  /** The project's key on that computer (task.project). */
  readonly id: string;
  readonly name: string;
  /** When the project was last opened there, Unix seconds; null for the folder ANet Tasks. */
  readonly opened: number | null;
  /** The folder ANet Tasks, where work without a project runs. */
  readonly tasks: boolean;
}

export interface ANetInboxComputerProjects {
  /**
   * The computer starts tasks in projects (contract 1.3 with feature `start`, answered now). False
   * when this Inbox predates 0.4, when that computer's Inbox does, when it did not answer, or when
   * it cannot be reached this way (a computer that joined this Inbox, another person's computer).
   */
  readonly supported: boolean;
  /** The features that computer's Inbox declares (from its answer to hello); absent when unknown. */
  readonly features?: readonly string[];
  /** Its projects, the folder ANet Tasks first; empty when ANet One does not take tasks there. */
  readonly projects: readonly ANetInboxComputerProject[];
  /**
   * Why supported is false: the Inbox's code (not_supported, unknown_computer, not_owner,
   * ambiguous_computer, refused, ...), or not_responding for a computer that did not answer; null
   * otherwise.
   */
  readonly reason?: string | null;
  /** The Inbox's explanation of reason (English), for display only. */
  readonly detail?: string | null;
}

export interface IANetInboxRunOnOperations {
  /** The projects of another of the owner's computers (POST /v1/computers/projects, up to ~20 s). */
  listComputerProjects(request: {
    /** The computer's AID (ANetInboxComputer.aid) or name. */
    readonly computer: string;
  }): Promise<ANetInboxReply<ANetInboxComputerProjects>>;
  /**
   * Starts a task on that computer (POST /v1/computers/tasks, task.op "new", up to ~20 s). `sent`
   * when the computer accepted it, or did not answer in time (the Inbox then delivers it later and
   * records the answer with that computer's tasks); `refused` with that computer's code
   * (unknown_project, unknown_role, not_owner) or this Inbox's (not_supported, unknown_computer,
   * bad_text, ...), or not_responding when nothing was sent because the computer did not answer.
   * An answer in a state this service does not know is `refused` with bad_reply. `id` is the
   * task's id on that computer and in listRemoteTasks, also for a refusal made there; null for a
   * refusal made here. The owner's own action only (see above).
   */
  startComputerTask(request: {
    /**
     * The caller's id for this start (1–23 characters of [A-Za-z0-9._:-]); a repeat with it
     * starts nothing new and reads the outcome. Absent: the service makes one, and uses it again
     * for its own repeat when the connection to the Inbox breaks during the call.
     */
    readonly id?: string;
    readonly computer: string;
    readonly text: string;
    /** A project id of listComputerProjects; absent for the folder ANet Tasks. */
    readonly project?: string;
    /** Defaults to the text's first line. */
    readonly title?: string;
  }): Promise<ANetInboxReply<{ readonly sent: ANetInboxRemoteSendResult }>>;
}
