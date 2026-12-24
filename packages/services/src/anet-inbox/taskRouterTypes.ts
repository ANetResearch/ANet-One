import type { Event } from "@anet-one/rpc";
import type { ANetOneUserInputRequestParams } from "@anet-one/shared";
import type { PlanItem, SessionSummary } from "@anet-one/shared/anet-one-protocol-v4";
import type { ServiceLogger } from "../logger/serviceLogger.js";
import type { ANetInboxInteractionAnswer, ANetInboxSessionRef } from "./contract.js";
import type { ANetInboxClient } from "./inboxClient.js";
import type { ANetInboxSocketLocation } from "./inboxPaths.js";
import type { ANetInboxSessionTarget } from "./routerSupport.js";
import type { InteractionAnswer } from "./taskMapping.js";

/* The options and the interface of the task router (taskRouter.ts). */

export interface ANetInboxTaskRouterOptions {
  /** Settings: "Route this computer's sessions through ANet Inbox" and the interface language. */
  readSettings(): Promise<{ readonly enabled: boolean; readonly locale: string | null }>;
  /** Answers a pending request of the session (v4 resolveInteraction); true when accepted. */
  answerInteraction(
    target: ANetInboxSessionTarget,
    requestId: string,
    answer: InteractionAnswer,
  ): Promise<boolean>;
  /** Delivers the owner's message to the session as input (v4 sendText, queued while running). */
  sendOwnerMessage(
    target: ANetInboxSessionTarget,
    message: { readonly id: string; readonly text: string; readonly from: string | null },
  ): Promise<boolean>;
  /** Stops the session's run (v4 stop). */
  stopSession(target: ANetInboxSessionTarget): Promise<void>;
  /**
   * Drops the owner's messages that wait to be delivered to the session (the coordinator's burst
   * window), called when the owner cancels the task so that they do not start a new turn after it.
   */
  discardPendingMessages?(target: ANetInboxSessionTarget): number;
  /** The session's plan (conversation snapshot), or null when it cannot be read. */
  readPlan?(target: ANetInboxSessionTarget): Promise<readonly PlanItem[] | null>;
  /**
   * Durable store of the task map (the coordinator's task_links): the map is loaded once at start
   * and every task this router creates is saved, so sessionOfTask survives a restart of the Host.
   */
  taskLinks?: {
    load(): readonly { readonly taskId: string; readonly session: ANetInboxSessionRef }[];
    save(taskId: string, session: ANetInboxSessionRef): void;
  };
  /**
   * Contract 1.3: the open task the link took from the Inbox for this session (work started on a
   * device or delegated by another computer). The router uses it as the session's task: no task of
   * its own, shown at once, and finished by the link with the session's result.
   */
  linkedTaskOf?(target: ANetInboxSessionTarget): string | null;
  resolveSocket?: () => ANetInboxSocketLocation;
  createClient?: (socketPath: string) => ANetInboxClient;
  socketExists?: (socketPath: string) => Promise<boolean>;
  logger?: ServiceLogger;
  now?: () => number;
  /** Seconds of each inbound long poll. */
  inboundWaitSeconds?: number;
  /** Seconds of each request long poll. */
  askWaitSeconds?: number;
  /** Milliseconds between two reads of the plan of a visible running task. */
  planIntervalMs?: number;
  /** A session missing from the index for this long ends its task. */
  missingGraceMs?: number;
  /** A request the runtime stopped re-sending for this long is withdrawn. */
  staleAfterMs?: number;
  /** Milliseconds a positive or negative check of the Inbox's contract is kept. */
  contractTtlMs?: number;
  retryDelaysMs?: readonly number[];
}

export interface ANetInboxTaskRouter {
  /** The sessions-index of a workspace changed (Host observer). Returns at once. */
  sessionsChanged(
    workspace: { readonly workspacePath: string; readonly workspaceIdentity?: string },
    sessions: readonly SessionSummary[],
  ): void;
  /** The runtime asks the owner (first request and every re-send). Returns at once. */
  userInputRequested(
    workspace: { readonly workspacePath: string; readonly workspaceIdentity?: string },
    request: ANetOneUserInputRequestParams,
  ): void;
  /** A request of the session no longer waits (answered anywhere, or the runtime ended). */
  settled(target: ANetInboxSessionTarget & { readonly requestId: string }): void;
  /**
   * The task of a running session, created when needed (permission bridge: the request names the
   * task). Null when routing is off, the Inbox is absent or does not offer tasks.
   */
  taskIdFor(target: ANetInboxSessionTarget): Promise<string | null>;
  /** The session behind a task this router created (Tasks destination: open the conversation). */
  sessionOfTask(taskId: string): ANetInboxSessionRef | null;
  /** The task of a session the router knows now, without creating one (presence, copies). */
  currentTaskIdOf(target: ANetInboxSessionTarget): string | null;
  /** A device answered a question or a plan approval of a session. */
  readonly onDidAnswer: Event<ANetInboxInteractionAnswer>;
  /** Stops every poll, withdraws open requests and ends open tasks, on a best-effort basis. */
  dispose(): void;
}
