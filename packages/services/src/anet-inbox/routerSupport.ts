import { stat } from "node:fs/promises";
import { ANetInboxApiError, ANetInboxTransportError } from "./inboxClient.js";
import type { SessionLifecycle, UserInputRoute } from "./taskMapping.js";

/** The state the task router keeps in Host memory for each session and request (taskRouter.ts). */

export interface ANetInboxSessionTarget {
  readonly workspacePath: string;
  readonly workspaceIdentity?: string;
  readonly sessionId: string;
}

export interface TaskEntry {
  /** Null while the Inbox has not answered the declaration. */
  id: string | null;
  creating: Promise<string | null> | null;
  startedAt: number;
  visible: boolean;
  ended: boolean;
  readonly abort: AbortController;
  visibleTimer: ReturnType<typeof setTimeout> | null;
  planTimer: ReturnType<typeof setTimeout> | null;
  planSignature: string | null;
  inboundRunning: boolean;
  /** Contract 1.3: a task the link took from the Inbox (it finishes it, not the router). */
  linked?: boolean;
}

export interface SessionEntry {
  readonly key: string;
  readonly target: ANetInboxSessionTarget;
  title: string | null;
  preview: string | null;
  lifecycle: SessionLifecycle;
  /** ANet One's own automatic answer of a pending request: interaction id and deadline. */
  autoDeadline: { readonly interactionId: string; readonly deadlineAt: number } | null;
  missingSince: number | null;
  task: TaskEntry | null;
}

export type AskPhase = "creating" | "waiting" | "deciding" | "done";

export interface AskEntry {
  readonly key: string;
  readonly sessionKey: string;
  readonly requestId: string;
  phase: AskPhase;
  askId: string | null;
  expires: number;
  lastSeen: number;
  localSettled: boolean;
  route: UserInputRoute | null;
  readonly abort: AbortController;
}

export function workspaceKeyOf(workspace: {
  workspacePath: string;
  workspaceIdentity?: string;
}): string {
  return workspace.workspaceIdentity?.trim() || workspace.workspacePath;
}

export function sessionKeyOf(target: ANetInboxSessionTarget): string {
  return `${workspaceKeyOf(target)}\u0000${target.sessionId}`;
}

export async function defaultSocketExists(socketPath: string): Promise<boolean> {
  try {
    await stat(socketPath);
    return true;
  } catch {
    return false;
  }
}

export function failureOf(error: unknown): string {
  if (error instanceof ANetInboxApiError) return `refused (${error.code})`;
  if (error instanceof ANetInboxTransportError) return `${error.reason} (${error.message})`;
  return error instanceof Error ? error.message : String(error);
}

/** Waits ms milliseconds, or less when signal aborts; never rejects. */
export function delayUnlessAborted(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve();
      return;
    }
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    timer.unref?.();
    const onAbort = () => {
      clearTimeout(timer);
      resolve();
    };
    signal.addEventListener("abort", onAbort, { once: true });
  });
}
