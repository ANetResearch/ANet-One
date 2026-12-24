import { useEffect, useRef, type ReactNode } from "react";
import { useTaskRequestFocus } from "@/task-screen/index.js";

/**
 * Wraps the requests at the end of the conversation (ia-spec 4.1 T3): when a row of Needs you or a
 * notification asked to open one of this task's requests, the requests scroll into view once, and
 * the focus is marked handled. A request that is no longer open is only marked handled.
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
  const [requestId, clear] = useTaskRequestFocus(sessionId);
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
