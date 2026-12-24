import { useCallback, useEffect, useRef, type ReactNode } from "react";
import { useLocalRequestFocus } from "@/native-surfaces/index.js";
import { useTaskRequestFocus } from "@/task-screen/index.js";

/**
 * Wraps the requests at the end of the conversation (ia-spec 4.1 T3): when a row of Needs you, a
 * notification or an anet-one://request link asked to open one of this task's requests, the
 * requests scroll into view once, and the focus is marked handled. A request that is no longer
 * open is only marked handled. Needs you rows ask through task-screen; notifications and links
 * through native-surfaces.
 */
export function V4RequestFocusAnchor({
  sessionId,
  openRequestIds,
  children,
}: {
  sessionId: string | null;
  openRequestIds: readonly string[];
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [screenRequestId, clearScreen] = useTaskRequestFocus(sessionId);
  const [localFocus, clearLocal] = useLocalRequestFocus(sessionId);
  const requestId = screenRequestId ?? localFocus?.requestId ?? null;
  const localMatched = localFocus !== null;
  const clear = useCallback(() => {
    clearScreen();
    if (localMatched) clearLocal();
  }, [clearLocal, clearScreen, localMatched]);
  const open = requestId !== null && openRequestIds.includes(requestId);
  useEffect(() => {
    if (requestId === null) return;
    // The wrapper takes no box of its own (display: contents); its first child is the request.
    if (open) {
      ref.current?.firstElementChild?.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
    }
    clear();
  }, [clear, open, requestId]);
  return (
    <div
      ref={ref}
      className="contents"
      data-testid="task-requests"
      data-focused-request={open ? requestId : undefined}
    >
      {children}
    </div>
  );
}
