import { ArrowLeft, Inbox, Plus } from "lucide-react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import type {
  ANetInboxAsk,
  ANetInboxComputerRef,
  ANetTasksPageProps,
} from "@/anet-link/contract.js";
import { TitleWithHint } from "@/components/InfoHint.js";
import { cn } from "@/components/lib/utils.js";
import { Badge } from "@/components/ui/badge.js";
import { Button } from "@/components/ui/button.js";
import { Spinner } from "@/components/ui/spinner.js";
import { useProtectionEnabled } from "@/hooks/useProtectionEnabled.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { useANetPageFocus, useANetTasksTarget } from "@/anet-link/app/anetPageNavigation.js";
import { useANetInbox } from "@/anet-link/app/useANetInbox.js";
import { useANetRemoteTasks } from "@/anet-link/app/useANetRemoteTasks.js";
import { useANetSessions } from "@/anet-link/app/useANetSessions.js";
import { useANetTasks } from "@/anet-link/app/useANetTasks.js";
import type { ANetTranscriptCache } from "@/anet-link/app/useANetTranscript.js";
import { useDocumentVisible } from "@/anet-link/app/useDocumentVisible.js";
import { useANetTaskSources } from "@/task-list/index.js";
import { useNowSeconds } from "@/anet-link/app/useNowSeconds.js";
import { canSurfaceAllowHighRisk } from "@/anet-link/domain/asks.js";
import {
  ANET_TASKS_ALL_COMPUTERS,
  ANET_TASKS_THIS_COMPUTER,
  normalizeComputerFilter,
  remoteTaskKey,
} from "@/anet-link/domain/remoteTasks.js";
import {
  sessionRowKey,
  sessionStatusOf,
  taskAreaRowsOf,
  turnsFromTasks,
  type ANetSessionSource,
} from "@/anet-link/domain/sessions.js";
import {
  adjacentRowKey,
  askRowKey,
  orderedRowsOf,
  rowForRequest,
  rowForTarget,
  taskListGroupsOf,
  taskListRowsOf,
  waitingRequestCount,
  type ANetTaskListRow,
} from "@/anet-link/domain/taskList.js";
import { ANetRemoteNewTaskDialog } from "@/anet-link/ui/ANetRemoteNewTaskDialog.js";
import { ANetRemoteTaskDetailPane } from "@/anet-link/ui/ANetRemoteTaskDetailPane.js";
import { ANetSessionPane } from "@/anet-link/ui/ANetSessionPane.js";
import { ANetSessionRow } from "@/anet-link/ui/ANetSessionRow.js";
import { ANetTaskDetailPane } from "@/anet-link/ui/ANetTaskDetailPane.js";
import {
  AskPane,
  AskRow,
  ComputerFilter,
  GroupHeading,
  TaskRow,
} from "@/anet-link/ui/ANetTaskListParts.js";

/** With open requests the clock ticks every second (expiry), otherwise every 15 seconds. */
const NOW_TICK_WITH_ASKS_MS = 1_000;
const NOW_TICK_MS = 15_000;
const EMPTY_ASKS: readonly ANetInboxAsk[] = [];

/** What the detail pane shows; `back` returns to the session a turn was opened from. */
type ANetTaskDetail =
  | { readonly kind: "session"; readonly key: string }
  | { readonly kind: "task" | "remote"; readonly key: string; readonly back: (() => void) | null }
  | { readonly kind: "ask"; readonly key: string };

/**
 * The Tasks destination of the workspace navigation (specs/anet-inbox-link.md, "Tasks
 * destination"): on the left the sessions and tasks of every agent on this computer and on the
 * owner's other computers, grouped as Waiting for you, Working and Recent, with the requests that
 * belong to neither; on the right the selected session as one conversation (open requests at the end,
 * the compact transcript with a header per turn, the message box at the bottom), or the selected
 * task or request. Narrow widths and the phone show the list and the detail as two levels with a
 * back action. The conversation log store is read first, so the list and the conversations appear
 * at once, also while ANet Inbox or a computer cannot be reached.
 */
export function ANetTasksPage({
  service,
  active,
  remoteControl = false,
  onOpenSession,
  layout = "two-pane",
}: ANetTasksPageProps) {
  const detailOnly = layout === "detail";
  const { intl } = useANetOneIntl();
  const documentVisible = useDocumentVisible();
  const visible = active && documentVisible;
  // The window's Inbox sources (2.4.3) when they read this service; otherwise the page's own.
  const windowSources = useANetTaskSources();
  const shared = windowSources?.service === service ? windowSources : null;
  const ownInbox = useANetInbox(service, active && !shared);
  const inbox = shared?.inbox ?? ownInbox;
  const { state } = inbox;
  const connected = state.connection === "connected";
  const asks = state.panel?.asks ?? EMPTY_ASKS;
  const nowSeconds = useNowSeconds(asks.length > 0 ? NOW_TICK_WITH_ASKS_MS : NOW_TICK_MS, active);
  const remoteHighRiskRestricted = useProtectionEnabled("remoteHighRiskApproval");
  const canAllowHighRisk = canSurfaceAllowHighRisk({
    remoteControl,
    remoteHighRiskApprovalRestricted: remoteHighRiskRestricted,
  });
  const ownTasks = useANetTasks(service, visible && connected && !shared);
  const tasks = shared?.tasks ?? ownTasks;
  const ownRemote = useANetRemoteTasks(service, visible && connected && !shared);
  const remote = shared?.remote ?? ownRemote;
  const computers = remote.state.computers;
  const ownSessions = useANetSessions(service, visible && !shared, computers);
  const sessions = shared?.sessions ?? ownSessions;
  // Transcripts read while the destination is open; the Host keeps its own store.
  const [transcriptCache] = useState<ANetTranscriptCache>(() => new Map());
  const [chosenFilter, setFilter] = useState<string>(ANET_TASKS_ALL_COMPUTERS);
  const filter = normalizeComputerFilter(chosenFilter, computers);
  const [newTask, setNewTask] = useState<{ open: boolean; generation: number }>({
    open: false,
    generation: 0,
  });
  const [detail, setDetail] = useState<ANetTaskDetail | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const { supported, tasks: list } = tasks.state;
  const remoteTasks = remote.state.tasks;
  const sources = sessions.sources;
  const localName = state.identity?.name ?? null;

  const sessionSources = useMemo(
    (): ANetSessionSource[] => [
      { computer: null, sessions: sources.get("")?.sessions ?? null },
      ...computers
        .filter((computer) => !computer.peer)
        .map((computer) => ({ computer, sessions: sources.get(computer.aid)?.sessions ?? null })),
    ],
    [computers, sources],
  );
  const areaRows = useMemo(
    () =>
      taskAreaRowsOf({
        local: list ?? [],
        remote: remoteTasks ?? [],
        sources: sessionSources,
        filter,
      }),
    [filter, list, remoteTasks, sessionSources],
  );
  const listRows = useMemo(
    () =>
      taskListRowsOf({
        rows: areaRows,
        asks: asks.filter(
          (ask) =>
            filter === ANET_TASKS_ALL_COMPUTERS ||
            (filter === ANET_TASKS_THIS_COMPUTER ? ask.inbox === "" : ask.inbox === filter),
        ),
        nowSeconds,
      }),
    [areaRows, asks, filter, nowSeconds],
  );
  const groups = useMemo(() => taskListGroupsOf(listRows), [listRows]);
  const ordered = useMemo(() => orderedRowsOf(groups), [groups]);
  const waiting = waitingRequestCount(asks, nowSeconds);
  const loading = connected && list === null && supported !== false && ordered.length === 0;
  const hasComputers = remote.state.supported === true && computers.length > 0;

  // Another person's computers, from the panel (which every request comes with): their requests
  // offer no Allow, even before the list of computers is read.
  const upstreams = state.panel?.upstreams;
  const peerInboxes = useMemo(
    () =>
      new Set(
        (upstreams ?? []).filter((upstream) => upstream.peer).map((upstream) => upstream.aid),
      ),
    [upstreams],
  );
  const computerRef = (aid: string | null): ANetInboxComputerRef | null =>
    aid === null
      ? null
      : (computers.find((computer) => computer.aid === aid) ?? {
          aid,
          name: aid.slice(0, 12),
          peer: peerInboxes.has(aid),
        });

  const closeAll = () => {
    sessions.close();
    tasks.close();
    remote.close();
  };

  // The window's shared controllers outlive this page: its selection is closed when the page is
  // left (unmounted) or hidden, so that the detail of a task is no longer read from its computer.
  // Shown again (the workspace comes back), the page opens the same selection again.
  const sharedControllers = useRef(shared);
  sharedControllers.current = shared;
  const parked = useRef<(() => void) | null>(null);
  const isShared = shared !== null;
  useEffect(() => {
    if (!isShared || !active) return;
    const resume = parked.current;
    parked.current = null;
    resume?.();
    return () => {
      const current = sharedControllers.current;
      if (!current) return;
      const session = current.sessions.selected;
      const task = current.tasks.selected;
      const remoteTask = current.remote.selected;
      parked.current = () => {
        const next = sharedControllers.current;
        if (!next) return;
        if (session) {
          next.sessions.open(
            session.computer,
            session.summary,
            session.derived,
            session.fallbackTurns,
          );
        } else if (remoteTask) next.remote.open(remoteTask.computer, remoteTask.id);
        else if (task) next.tasks.open(task.id);
      };
      current.sessions.close();
      current.tasks.close();
      current.remote.close();
    };
  }, [active, isShared]);

  // Each selection by the owner; a deep link resolved later does not replace a newer one.
  const selection = useRef(0);

  const select = (row: ANetTaskListRow) => {
    selection.current += 1;
    closeAll();
    switch (row.kind) {
      case "session":
        sessions.open(
          row.computer?.aid ?? null,
          row.session,
          row.derived,
          row.derived ? turnsFromTasks(row.tasks) : [],
        );
        setDetail({ kind: "session", key: row.key });
        return;
      case "task":
        if (row.computer) remote.open(row.computer.aid, row.task.id);
        else tasks.open(row.task.id);
        setDetail({ kind: row.computer ? "remote" : "task", key: row.key, back: null });
        return;
      case "ask":
        setDetail({ kind: "ask", key: row.key });
    }
  };

  const openTask = (computer: string | null, id: string, back: (() => void) | null) => {
    selection.current += 1;
    closeAll();
    if (computer) remote.open(computer, id);
    else tasks.open(id);
    setDetail({
      kind: computer ? "remote" : "task",
      key: computer ? `${computer}:${id}` : `this:${id}`,
      back,
    });
  };

  /** A turn's Details: the turn as a task, with a way back to its session. */
  const openTurnTask = (computer: string | null, id: string) => {
    const from = sessions.selected;
    const back = from
      ? () => {
          closeAll();
          sessions.open(from.computer, from.summary, from.derived, from.fallbackTurns);
          setDetail({ kind: "session", key: sessionRowKey(from.computer, from.id) });
        }
      : null;
    openTask(computer, id, back);
  };

  const backToList = () => {
    selection.current += 1;
    closeAll();
    setDetail(null);
  };

  // Notifications and deep links select their row once the lists hold it.
  const latest = useRef({ select, openTask, openById: sessions.openById });
  latest.current = { select, openTask, openById: sessions.openById };
  const [focus, clearFocus] = useANetPageFocus();
  // The tasks and the panel (requests without a task, notices) are both read before a focus is
  // given up as not found.
  const listsRead = (list !== null && state.panel !== null) || state.connection !== "connected";
  const [target, clearTarget] = useANetTasksTarget();
  // A notification or a deep link outside the chosen computer shows all computers again.
  const pending = focus !== null || target !== null;
  useEffect(() => {
    if (pending && active && chosenFilter !== ANET_TASKS_ALL_COMPUTERS) {
      setFilter(ANET_TASKS_ALL_COMPUTERS);
    }
  }, [active, chosenFilter, pending]);
  useEffect(() => {
    if (!focus || !active) return;
    const row = rowForRequest(listRows, focus);
    if (row) {
      latest.current.select(row);
      clearFocus();
      return;
    }
    if (!listsRead) return;
    if (focus.taskId) latest.current.openTask(focus.inbox || null, focus.taskId, null);
    clearFocus();
  }, [active, clearFocus, focus, listRows, listsRead]);
  const targetSourceRead = target ? sources.has(target.computer ?? "") : false;
  useEffect(() => {
    if (!target || !active) return;
    const row = rowForTarget(listRows, target);
    if (row) {
      latest.current.select(row);
      clearTarget();
      return;
    }
    if (!listsRead || (!targetSourceRead && connected)) return;
    clearTarget();
    if (target.session) {
      const { computer, session } = target;
      const asked = selection.current;
      const current = () => selection.current === asked;
      void latest.current.openById(computer, session, current).then((found) => {
        if (found && current()) {
          setDetail({ kind: "session", key: sessionRowKey(computer, session) });
        }
      });
    } else if (target.task) {
      latest.current.openTask(target.computer, target.task, null);
    }
  }, [active, clearTarget, connected, listRows, listsRead, target, targetSourceRead]);

  const onListKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const direction =
      event.key === "ArrowDown"
        ? "down"
        : event.key === "ArrowUp"
          ? "up"
          : event.key === "Home"
            ? "first"
            : event.key === "End"
              ? "last"
              : null;
    if (!direction) return;
    const focused =
      event.target instanceof HTMLElement ? (event.target.dataset.rowKey ?? null) : null;
    const next = adjacentRowKey(
      ordered.map((row) => row.key),
      focused,
      direction,
    );
    if (next === null) return;
    event.preventDefault();
    const element = Array.from(
      listRef.current?.querySelectorAll<HTMLElement>("[data-row-key]") ?? [],
    ).find((candidate) => candidate.dataset.rowKey === next);
    element?.focus();
    element?.scrollIntoView({ block: "nearest" });
  };

  const selectedSession = sessions.selected;
  const selectedRemote = remote.selected;
  const selectedAsk =
    detail?.kind === "ask"
      ? (asks.find((ask) => askRowKey(ask.inbox, ask.id) === detail.key) ?? null)
      : null;
  const detailBack = detail && "back" in detail ? detail.back : null;

  const detailPane = (() => {
    if (!detail) return null;
    switch (detail.kind) {
      case "session":
        return selectedSession ? (
          <ANetSessionPane
            key={sessionRowKey(selectedSession.computer, selectedSession.id)}
            service={service}
            sessions={sessions}
            source={sources.get(selectedSession.computer ?? "") ?? null}
            computer={computerRef(selectedSession.computer)}
            localName={localName}
            asks={asks}
            transcriptCache={transcriptCache}
            visible={visible}
            nowSeconds={nowSeconds}
            inbox={inbox}
            remoteControl={remoteControl}
            canAllowHighRisk={canAllowHighRisk}
            onOpenTask={openTurnTask}
          />
        ) : null;
      case "task":
        return (
          <ANetTaskDetailPane
            key={tasks.selected?.id ?? "none"}
            tasks={tasks}
            summary={list?.find((task) => task.id === tasks.selected?.id) ?? null}
            nowSeconds={nowSeconds}
            inbox={inbox}
            remoteControl={remoteControl}
            canAllowHighRisk={canAllowHighRisk}
            {...(onOpenSession ? { onOpenSession } : {})}
          />
        );
      case "remote":
        return (
          <ANetRemoteTaskDetailPane
            key={selectedRemote ? `${selectedRemote.computer}:${selectedRemote.id}` : "none"}
            tasks={remote}
            summary={
              selectedRemote
                ? (remoteTasks?.find(
                    (task) =>
                      remoteTaskKey(task) === `${selectedRemote.computer}:${selectedRemote.id}`,
                  ) ?? null)
                : null
            }
            nowSeconds={nowSeconds}
            inbox={inbox}
            remoteControl={remoteControl}
            canAllowHighRisk={canAllowHighRisk}
          />
        );
      case "ask":
        return (
          <AskPane
            ask={selectedAsk}
            nowSeconds={nowSeconds}
            inbox={inbox}
            remoteControl={remoteControl}
            canAllowHighRisk={canAllowHighRisk}
            peer={
              selectedAsk !== null &&
              (peerInboxes.has(selectedAsk.inbox) ||
                computerRef(selectedAsk.inbox || null)?.peer === true)
            }
          />
        );
    }
  })();

  const groupLabel = (id: string) => intl.formatMessage({ id: `anetLink.tasksPage.group.${id}` });

  return (
    <div
      className="@container/anet-tasks flex h-full min-h-0 w-full min-w-0 flex-1 flex-col"
      data-testid="anet-tasks-page"
      data-connection={state.connection}
      data-detail={detail?.kind ?? "none"}
      data-layout={layout}
    >
      <div className="flex min-h-0 flex-1 flex-col @3xl/anet-tasks:flex-row">
        {detailOnly ? null : (
          <div
            className={cn(
              "flex min-h-0 w-full flex-1 flex-col gap-2 p-3 @3xl/anet-tasks:w-80 @3xl/anet-tasks:flex-none @3xl/anet-tasks:border-r @3xl/anet-tasks:border-border @5xl/anet-tasks:w-96",
              detail && "@max-3xl/anet-tasks:hidden",
            )}
            data-testid="anet-tasks-list-pane"
          >
            <div className="flex min-w-0 items-center gap-2 px-2 pt-1">
              <h2 className="min-w-0 flex-1 text-ui-lg font-semibold text-foreground">
                <TitleWithHint hint={intl.formatMessage({ id: "anetLink.tasksPage.description" })}>
                  {intl.formatMessage({ id: "anetLink.tasks.title" })}
                </TitleWithHint>
              </h2>
              {waiting > 0 ? (
                <Badge
                  variant="secondary"
                  className="tabular-nums"
                  aria-label={intl.formatMessage(
                    { id: "anetLink.tasksPage.waitingBadge" },
                    { count: waiting },
                  )}
                  data-testid="anet-tasks-waiting"
                >
                  {waiting}
                </Badge>
              ) : null}
            </div>
            {hasComputers ? (
              <div className="flex min-w-0 items-center gap-2 px-2">
                <ComputerFilter value={filter} onChange={setFilter} computers={computers} />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setNewTask((current) => ({ open: true, generation: current.generation + 1 }))
                  }
                  data-testid="anet-tasks-new-remote"
                >
                  <Plus className="size-4" aria-hidden="true" />
                  {intl.formatMessage({ id: "anetLink.remoteTasks.newTask" })}
                </Button>
              </div>
            ) : null}
            {state.offline ? (
              <div
                className="flex min-w-0 flex-wrap items-center gap-2 px-2 text-ui-sm text-foreground-subtle"
                data-testid="anet-tasks-offline"
              >
                <span className="min-w-0 flex-1">
                  {intl.formatMessage({ id: "anetLink.tasksPage.offline" })}
                </span>
                <Button type="button" variant="ghost" size="sm" onClick={inbox.recheck}>
                  {intl.formatMessage({ id: "anetLink.offline.recheck" })}
                </Button>
              </div>
            ) : null}
            <div
              ref={listRef}
              className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1"
              onKeyDown={onListKeyDown}
              role="navigation"
              aria-label={intl.formatMessage({ id: "anetLink.tasksPage.listLabel" })}
              data-testid="anet-tasks-list"
            >
              {loading || state.connection === "checking" ? (
                <div className="flex items-center gap-2 px-2 text-ui-sm text-foreground-subtle">
                  <Spinner className="size-3.5" />
                  {intl.formatMessage({ id: "anetLink.tasks.loading" })}
                </div>
              ) : ordered.length === 0 ? (
                <p
                  className="px-2 text-ui-base text-foreground-subtle"
                  data-testid="anet-tasks-empty"
                >
                  {intl.formatMessage({
                    id: supported === false ? "anetLink.tasks.unsupported" : "anetLink.tasks.empty",
                  })}
                </p>
              ) : (
                groups.map((group) => (
                  <section
                    key={group.id}
                    data-testid="anet-tasks-group"
                    data-group={group.id}
                    aria-label={groupLabel(group.id)}
                  >
                    <GroupHeading count={group.rows.length}>{groupLabel(group.id)}</GroupHeading>
                    <ul className="flex flex-col">
                      {group.rows.map((row) => {
                        const selected = detail?.key === row.key;
                        if (row.kind === "session") {
                          const reach = sources.get(row.computer?.aid ?? "")?.reach ?? null;
                          return (
                            <ANetSessionRow
                              key={row.key}
                              rowKey={row.key}
                              selected={selected}
                              session={row.session}
                              computer={row.computer}
                              localName={localName}
                              status={sessionStatusOf(row.session, reach)}
                              reach={reach}
                              nowSeconds={nowSeconds}
                              onOpen={() => select(row)}
                            />
                          );
                        }
                        if (row.kind === "task") {
                          return (
                            <TaskRow
                              key={row.key}
                              rowKey={row.key}
                              task={row.task}
                              computer={row.computer}
                              selected={selected}
                              nowSeconds={nowSeconds}
                              onOpen={() => select(row)}
                            />
                          );
                        }
                        return (
                          <AskRow
                            key={row.key}
                            rowKey={row.key}
                            ask={row.ask}
                            selected={selected}
                            nowSeconds={nowSeconds}
                            canAllowHighRisk={canAllowHighRisk}
                            onOpen={() => select(row)}
                          />
                        );
                      })}
                    </ul>
                  </section>
                ))
              )}
              {remote.state.supported === false ? (
                <p
                  className="px-2 pt-3 text-ui-sm text-foreground-subtle"
                  data-testid="anet-tasks-remote-unsupported"
                >
                  {intl.formatMessage({ id: "anetLink.remoteTasks.unsupported" })}
                </p>
              ) : null}
            </div>
          </div>
        )}
        <div
          className={cn(
            "flex min-h-0 min-w-0 flex-1 flex-col gap-2 p-4",
            !detail && !detailOnly && "@max-3xl/anet-tasks:hidden",
          )}
          data-testid="anet-tasks-detail-pane"
        >
          {detail && (!detailOnly || detailBack) ? (
            <div className="flex min-w-0 flex-wrap items-center gap-1">
              {detailOnly ? null : (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="@3xl/anet-tasks:hidden"
                  onClick={backToList}
                  data-testid="anet-tasks-back"
                >
                  <ArrowLeft className="size-4" aria-hidden="true" />
                  {intl.formatMessage({ id: "anetLink.tasksPage.back" })}
                </Button>
              )}
              {detailBack ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={detailBack}
                  data-testid="anet-tasks-back-to-session"
                >
                  <ArrowLeft className="size-4" aria-hidden="true" />
                  {intl.formatMessage({ id: "anetLink.tasksPage.backToSession" })}
                </Button>
              ) : null}
            </div>
          ) : null}
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            {detailPane ?? (
              <div
                className="flex flex-1 flex-col items-center justify-center gap-2 text-center text-ui-base text-foreground-subtle"
                data-testid="anet-tasks-no-selection"
              >
                <Inbox className="size-6" strokeWidth={1.75} aria-hidden="true" />
                {intl.formatMessage({ id: "anetLink.tasksPage.noSelection" })}
              </div>
            )}
          </div>
        </div>
      </div>
      {hasComputers ? (
        <ANetRemoteNewTaskDialog
          key={newTask.generation}
          open={newTask.open}
          onOpenChange={(open) => setNewTask((current) => ({ ...current, open }))}
          computers={computers}
          initialComputer={
            filter !== ANET_TASKS_ALL_COMPUTERS && filter !== ANET_TASKS_THIS_COMPUTER
              ? filter
              : null
          }
          tasks={remote}
        />
      ) : null}
    </div>
  );
}
