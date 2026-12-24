import type { TaskDelegationPort } from "@/task-screen/contract.js";

/** The service offers the delegation methods; read structurally (lane one-inbox). */
export function taskDelegationPortOf(service: unknown): TaskDelegationPort | null {
  const candidate = service as Partial<TaskDelegationPort> | null | undefined;
  return typeof candidate?.delegateTask === "function" &&
    typeof candidate.listOwnerComputers === "function"
    ? (candidate as TaskDelegationPort)
    : null;
}

/**
 * Whether a status reply allows *Move to another computer…*: the local Inbox serves contract 1.3
 * and reports the feature `delegate` (`GET /v1/one/status`).
 */
export function delegationAllowedByStatus(reply: unknown): boolean {
  const candidate = reply as
    | { state?: unknown; one?: { supported?: unknown; delegate?: unknown } }
    | null
    | undefined;
  return (
    candidate?.state === "connected" &&
    candidate.one?.supported === true &&
    candidate.one.delegate === true
  );
}
