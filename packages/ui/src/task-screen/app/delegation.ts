import { useEffect, useState } from "react";
import type { TaskDelegationPort } from "@/task-screen/contract.js";
import {
  delegationAllowedByStatus,
  taskDelegationPortOf,
} from "@/task-screen/domain/delegation.js";

/** The part of the contract 1.3 status that the delegation gate reads (lane one-inbox). */
interface OneStatusPort {
  getOneStatus(): Promise<
    | {
        readonly state: "connected";
        readonly one: { readonly supported: boolean; readonly delegate: boolean };
      }
    | { readonly state: string }
  >;
}

/**
 * The delegation port for *Move to another computer…* (ia-spec 0.2): present only when the service
 * offers the delegation methods, the local Inbox reports contract 1.3 with feature `delegate`, and
 * the window is not the phone's remote control (whose instance refuses delegation). Otherwise null,
 * and the item is absent.
 */
export function useTaskDelegationPort(
  service: unknown,
  options: { readonly enabled: boolean },
): TaskDelegationPort | null {
  const port = options.enabled ? taskDelegationPortOf(service) : null;
  const statusPort =
    port && typeof (service as Partial<OneStatusPort>).getOneStatus === "function"
      ? (service as OneStatusPort)
      : null;
  const [allowedFor, setAllowedFor] = useState<unknown>(null);

  useEffect(() => {
    if (!statusPort) return;
    let cancelled = false;
    void statusPort
      .getOneStatus()
      .then((reply) => {
        if (!cancelled) setAllowedFor(delegationAllowedByStatus(reply) ? statusPort : null);
      })
      .catch(() => {
        if (!cancelled) setAllowedFor(null);
      });
    return () => {
      cancelled = true;
    };
  }, [statusPort]);

  return port && statusPort && allowedFor === statusPort ? port : null;
}
