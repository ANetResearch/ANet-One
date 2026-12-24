import { useEffect, useRef } from "react";
import type { IANetInboxService } from "@anet-one/services";

/** The Host repeats the presence every 60 seconds; the window reports at the same pace. */
const REPORT_INTERVAL_MS = 60_000;

/** A token of this window, stable while it lives. */
const WINDOW_TOKEN = `w-${Math.random().toString(36).slice(2, 12)}`;

export interface ANetInboxPresenceSession {
  readonly workspacePath: string;
  readonly workspaceIdentity?: string | null;
  readonly sessionId: string;
}

function readVisible(): boolean {
  return typeof document === "undefined" ? true : document.visibilityState !== "hidden";
}

/** Reports never fail the window: a Host without contract 1.3 support simply ignores them. */
function send(
  service: IANetInboxService,
  report: Parameters<IANetInboxService["reportPresence"]>[0],
): void {
  try {
    void service.reportPresence(report).catch(() => undefined);
  } catch {
    // A service without the operation (an older Host).
  }
}

function readFocused(): boolean {
  return typeof document === "undefined" ? false : document.hasFocus();
}

/**
 * Desktop presence for ANet Inbox (contract 1.3, spec-base 6.3): whether this window is shown and
 * focused, and the task it shows. The Inbox then does not alert a device about a task the owner
 * is looking at on the computer. Reported when the visibility, focus or task changes, and every
 * 60 seconds while visible. Nothing is reported without the service (remote Host) or in the
 * phone's remote control.
 */
export function useANetInboxPresence(
  service: IANetInboxService | null,
  session: ANetInboxPresenceSession | null,
  enabled: boolean,
): void {
  const sessionKey = session
    ? `${session.workspaceIdentity ?? ""}\u0000${session.workspacePath}\u0000${session.sessionId}`
    : "";
  const sessionRef = useRef(session);
  sessionRef.current = session;

  useEffect(() => {
    if (!service || !enabled || typeof window === "undefined") return;
    const report = () => {
      const current = sessionRef.current;
      send(service, {
        window: WINDOW_TOKEN,
        visible: readVisible(),
        focused: readFocused(),
        session: current
          ? {
              workspacePath: current.workspacePath,
              ...(current.workspaceIdentity
                ? { workspaceIdentity: current.workspaceIdentity }
                : {}),
              sessionId: current.sessionId,
            }
          : null,
      });
    };
    report();
    const timer = window.setInterval(() => {
      if (readVisible()) report();
    }, REPORT_INTERVAL_MS);
    document.addEventListener("visibilitychange", report);
    window.addEventListener("focus", report);
    window.addEventListener("blur", report);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", report);
      window.removeEventListener("focus", report);
      window.removeEventListener("blur", report);
    };
  }, [service, enabled, sessionKey]);

  // The window is going away: it is no longer shown.
  useEffect(() => {
    if (!service || !enabled || typeof window === "undefined") return;
    const leave = () => {
      send(service, {
        window: WINDOW_TOKEN,
        visible: false,
        focused: false,
        session: null,
      });
    };
    window.addEventListener("pagehide", leave);
    return () => window.removeEventListener("pagehide", leave);
  }, [service, enabled]);
}
