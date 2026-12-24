import type { IANetInboxService } from "@/anet-link/contract.js";
import {
  newRemoteTaskProblemsOf,
  remoteTaskRefusalMessageId,
} from "@/anet-link/domain/remoteTasks.js";

/**
 * The outcome of a new task for another computer's agents (specs/anet-inbox-link.md, "Tasks of
 * other computers"), as both the dialog of the Tasks page and Run on of New task show it.
 */
export type ANetRemoteNewTaskOutcome =
  | { readonly kind: "sent"; readonly id: string | null }
  | {
      readonly kind: "refused";
      readonly reason: string | null;
      /** Message of the refusal (`anetLink.remoteTasks.refusal.*`, value `reason`). */
      readonly messageId: string;
    }
  | { readonly kind: "invalid" }
  | { readonly kind: "offline" }
  | { readonly kind: "failed" };

/** Maps what ANet Inbox answered to a new remote task. */
export function remoteNewTaskOutcomeOf(result: {
  readonly outcome: "sent" | "refused";
  readonly id: string | null;
  readonly reason: string | null;
}): ANetRemoteNewTaskOutcome {
  return result.outcome === "refused"
    ? {
        kind: "refused",
        reason: result.reason,
        messageId: remoteTaskRefusalMessageId(result.reason),
      }
    : { kind: "sent", id: result.id };
}

/**
 * Sends a new task to another computer through today's remote-task path (`submitRemoteTask`): the
 * thread empty for that computer's default thread. The send logic of the New task dialog, used by
 * Run on when the computer does not offer contract 1.3 projects.
 */
export async function sendANetRemoteNewTask(
  service: Pick<IANetInboxService, "submitRemoteTask">,
  request: { readonly computer: string; readonly thread: string; readonly text: string },
): Promise<ANetRemoteNewTaskOutcome> {
  const thread = request.thread.trim();
  const text = request.text.trim();
  if (newRemoteTaskProblemsOf({ thread, text }).length > 0) return { kind: "invalid" };
  try {
    const reply = await service.submitRemoteTask({ computer: request.computer, thread, text });
    if (reply.state !== "connected") return { kind: "offline" };
    return remoteNewTaskOutcomeOf(reply.sent);
  } catch {
    return { kind: "failed" };
  }
}
