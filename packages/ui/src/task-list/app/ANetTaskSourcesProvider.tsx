import {
  createContext,
  memo,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { ANetInboxAsk, ANetInboxComputerRef, IANetInboxService } from "@anet-one/services";
import { useOptionalBaseWorkspaceServices } from "@/hooks/useWorkspaceServices.js";
import { logger } from "@/logger.js";
import {
  taskAreaRowsOf,
  useANetInbox,
  useANetRemoteTasks,
  useANetSessions,
  useANetTasks,
  useDocumentVisible,
  type ANetInboxController,
  type ANetRemoteTasksController,
  type ANetSessionSource,
  type ANetSessionsController,
  type ANetTaskAreaRow,
  type ANetTasksController,
} from "@/anet-link/sources.js";

/** While the window is hidden, the panel is read again this often (and on every attention event). */
export const HIDDEN_PANEL_READ_MS = 60_000;
/** At most one hidden read this often after events. */
const HIDDEN_PANEL_MIN_GAP_MS = 2_000;
const EMPTY_ASKS: readonly ANetInboxAsk[] = [];
const EMPTY_ROWS: readonly ANetTaskAreaRow[] = [];

/** The connection of this computer's Inbox, as the sidebar's ANet entry describes it. */
export type ANetInboxReach =
  | "absent"
  | "checking"
  | "connected"
  | "not-installed"
  | "unsupported"
  | "unavailable";

/**
 * The Inbox sources of the window (2.4.3): the panel (requests), this computer's Inbox tasks, the
 * tasks of the owner's other computers and the sessions of every computer, each read once for the
 * window. The sidebar, the Needs you view and the task view of another computer read them here
 * instead of starting their own pollers.
 */
export interface ANetTaskSources {
  readonly service: IANetInboxService;
  readonly inbox: ANetInboxController;
  readonly tasks: ANetTasksController;
  readonly remote: ANetRemoteTasksController;
  readonly sessions: ANetSessionsController;
  /** The open and recent requests: from the visible window's panel, or the last hidden read. */
  readonly asks: readonly ANetInboxAsk[];
  /** The owner's other computers (peers included), from the remote task list. */
  readonly computers: readonly ANetInboxComputerRef[];
  /** The sessions and tasks of every computer, merged into rows (anet-link taskAreaRowsOf). */
  readonly rows: readonly ANetTaskAreaRow[];
  readonly reach: ANetInboxReach;
  readonly visible: boolean;
}

const SourcesContext = createContext<ANetTaskSources | null>(null);

/** The Inbox sources of the window; null without an Inbox service (no Inbox on this Host). */
export function useANetTaskSources(): ANetTaskSources | null {
  return useContext(SourcesContext);
}

/**
 * Holds the Inbox sources once for the window. Mounted in Root beside the project directory, which
 * never unmounts. The owner of the pollers is a sibling of the children, so a service that comes
 * or goes never remounts the application.
 */
export function ANetTaskSourcesProvider({ children }: { children: ReactNode }) {
  const service = useOptionalBaseWorkspaceServices()?.anetInboxService ?? null;
  const [sources, setSources] = useState<ANetTaskSources | null>(null);
  return (
    <SourcesContext.Provider value={service ? sources : null}>
      {service ? <SourcesOwner key="sources" service={service} onSources={setSources} /> : null}
      {children}
    </SourcesContext.Provider>
  );
}

const SourcesOwner = memo(function SourcesOwner({
  service,
  onSources,
}: {
  service: IANetInboxService;
  onSources(sources: ANetTaskSources | null): void;
}) {
  const visible = useDocumentVisible();
  // The devices are not shown by any consumer of the window's sources (the ANet page reads its own).
  const inbox = useANetInbox(service, true, { devices: false });
  const connected = inbox.state.connection === "connected";
  const tasks = useANetTasks(service, visible && connected);
  const remote = useANetRemoteTasks(service, visible && connected);
  const computers = remote.state.computers;
  // Without an Inbox (not installed, or Windows) the sessions are not asked for; an installed
  // Inbox that does not answer still shows the stored sessions and is asked again.
  const sessions = useANetSessions(
    service,
    visible && (connected || inbox.state.connection === "unavailable"),
    computers,
  );
  const hiddenAsks = useHiddenPanelAsks(service, !visible);
  const panelAsks = inbox.state.panel?.asks ?? null;
  // While hidden, the hidden reads are newer than the last visible panel.
  const asks = (visible ? panelAsks : (hiddenAsks ?? panelAsks)) ?? EMPTY_ASKS;
  const sessionSources = useMemo(
    (): ANetSessionSource[] => [
      { computer: null, sessions: sessions.sources.get("")?.sessions ?? null },
      ...computers
        .filter((computer) => !computer.peer)
        .map((computer) => ({
          computer,
          sessions: sessions.sources.get(computer.aid)?.sessions ?? null,
        })),
    ],
    [computers, sessions.sources],
  );
  const localTasks = tasks.state.tasks;
  const remoteTasks = remote.state.tasks;
  const rows = useMemo(
    () =>
      localTasks === null && remoteTasks === null && sessionSources.every((s) => !s.sessions)
        ? EMPTY_ROWS
        : taskAreaRowsOf({
            local: localTasks ?? [],
            remote: remoteTasks ?? [],
            sources: sessionSources,
            filter: "all",
          }),
    [localTasks, remoteTasks, sessionSources],
  );
  const value = useMemo(
    (): ANetTaskSources => ({
      service,
      inbox,
      tasks,
      remote,
      sessions,
      asks,
      computers,
      rows,
      reach: inbox.state.connection,
      visible,
    }),
    [service, inbox, tasks, remote, sessions, asks, computers, rows, visible],
  );
  useEffect(() => {
    onSources(value);
  }, [onSources, value]);
  useEffect(() => () => onSources(null), [onSources]);
  return null;
});

/**
 * The panel's requests read while the window is hidden: on every attention or panel change event
 * of the service and every 60 seconds, so that the Dock badge follows requests answered on another
 * device. Returns null until the first hidden read.
 */
function useHiddenPanelAsks(
  service: IANetInboxService,
  hidden: boolean,
): readonly ANetInboxAsk[] | null {
  const [asks, setAsks] = useState<readonly ANetInboxAsk[] | null>(null);
  const failing = useRef(false);
  useEffect(() => {
    if (!hidden) {
      setAsks(null);
      return;
    }
    let disposed = false;
    let reading = false;
    let lastRead = 0;
    let pending: ReturnType<typeof setTimeout> | null = null;
    const read = async () => {
      if (disposed || reading) return;
      reading = true;
      lastRead = Date.now();
      try {
        const reply = await service.getPanel();
        failing.current = false;
        if (!disposed) setAsks(reply.state === "connected" ? reply.panel.asks : EMPTY_ASKS);
      } catch (error) {
        if (!failing.current) {
          logger.debug("[ANet] panel not read while hidden", {
            error: error instanceof Error ? error.message : String(error),
          });
        }
        failing.current = true;
      } finally {
        reading = false;
      }
    };
    const soon = () => {
      if (pending) return;
      const wait = Math.max(0, lastRead + HIDDEN_PANEL_MIN_GAP_MS - Date.now());
      pending = setTimeout(() => {
        pending = null;
        void read();
      }, wait);
    };
    const timer = setInterval(() => void read(), HIDDEN_PANEL_READ_MS);
    const subscriptions: { dispose(): void }[] = [];
    for (const subscribe of [
      () => service.onDidRequestAttention(() => soon()),
      () => service.onDidChangePanel(() => soon()),
    ]) {
      try {
        subscriptions.push(subscribe());
      } catch {
        // The phone's restricted service may not carry the event; the interval still reads.
      }
    }
    return () => {
      disposed = true;
      clearInterval(timer);
      if (pending) clearTimeout(pending);
      for (const subscription of subscriptions) subscription.dispose();
    };
  }, [service, hidden]);
  return asks;
}
