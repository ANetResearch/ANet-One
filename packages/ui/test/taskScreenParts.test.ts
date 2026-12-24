// @vitest-environment jsdom
import { act, createElement, type ReactElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const advanced = vi.hoisted(() => ({
  value: { codingTools: false, agentDetails: false, automationDetails: false, connections: false },
}));
vi.mock("@/advanced-features/index.js", async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    useAdvancedFeatures: () => advanced.value,
    useAdvancedFeature: (name: keyof typeof advanced.value) => advanced.value[name],
  };
});

import type { ANetOneTaskMeta } from "@anet-one/shared";
import { TooltipProvider } from "@/components/ui/tooltip.js";
import { ANetOneIntlProvider } from "@/i18n/IntlProvider.js";
import {
  clearTaskLiveFacts,
  clearTaskRequestFocus,
  getTaskLiveFacts,
  NO_TASK_SCREEN_CAPABILITIES,
  oneButtonOf,
  PillRow,
  publishTaskLiveFacts,
  requestTaskRequestFocus,
  requestTaskStop,
  showsNextStepNotice,
  armsNextStepNotice,
  nextStepNoticeRevoked,
  refusalMessageOf,
  refusalSentence,
  delegationAllowedByStatus,
  useTaskDelegationPort,
  nextRunOnOptionIndex,
  RUN_ON_STORAGE_KEY,
  serializeRunOnChoice,
  taskMenuOf,
  taskMenuItemIds,
  TaskHeaderPlace,
  taskDelegationPortOf,
  taskPillsOf,
  taskScreenCapabilitiesOf,
  useTaskStopRequests,
} from "@/task-screen/index.js";
import { TaskActionMenuContent } from "@/TaskActionMenuContent.js";
import { localTaskStateInputOf, localTaskStateOf } from "@/v4/localTaskState.js";
import { useComposerSteering } from "@/v4/composer/useComposerSteering.js";
import { composerModelMenuOptionsOf } from "@/v4/composer/composerModelMenu.js";
import { resolveOppositeFollowupDelivery } from "@/v4/composer/followupModeSettings.js";
import { DraftRunOnOtherComputers } from "@/v4/composer/DraftRunOnOtherComputers.js";
import { ServiceProvider } from "@/hooks/useServices.js";
import { attachTaskListRowActivity } from "@/v4/taskListRowActivity.js";
import { V4RequestFocusAnchor } from "@/v4/V4RequestFocusAnchor.js";
import { foldKindOfToolCall } from "@/v4/conversationFoldSentence.js";

function wrap(element: ReactElement): ReactElement {
  return createElement(ANetOneIntlProvider, {
    initialLocale: "en-US",
    children: createElement(TooltipProvider, { children: element }),
  });
}

function render(element: ReactElement): string {
  return renderToStaticMarkup(wrap(element));
}

function meta(overrides: Partial<ANetOneTaskMeta> = {}): ANetOneTaskMeta {
  return {
    taskId: "task-1",
    traceId: "trace-1",
    title: "Draft the Q1 report",
    workspacePath: "/work/reports",
    createdAt: 1,
    updatedAt: 2,
    mode: "agent",
    ...overrides,
  } as ANetOneTaskMeta;
}

describe("the state of a local task (ia-spec 4.2)", () => {
  it("reads the live snapshot first, then the list row, then the stored status", () => {
    expect(
      localTaskStateOf(meta(), {
        phase: "running",
        pendingInteractions: 0,
        queuedOrSubtaskWorking: false,
      }),
    ).toEqual({
      state: "working",
      canContinue: false,
    });
    expect(
      localTaskStateOf(meta(), {
        phase: "running",
        pendingInteractions: 1,
        queuedOrSubtaskWorking: false,
      }).state,
    ).toBe("needs-you");
    expect(
      localTaskStateOf(meta(), {
        phase: "completedInterrupted",
        pendingInteractions: 0,
        queuedOrSubtaskWorking: false,
      }),
    ).toEqual({ state: "failed", canContinue: true });
    expect(
      localTaskStateOf(meta(), {
        phase: "error",
        pendingInteractions: 0,
        queuedOrSubtaskWorking: false,
      }).state,
    ).toBe("failed");
    // Queued input or a working subtask keeps the task working after its turn.
    expect(
      localTaskStateOf(meta(), {
        phase: "completedSuccess",
        pendingInteractions: 0,
        queuedOrSubtaskWorking: true,
      }).state,
    ).toBe("working");

    const row = attachTaskListRowActivity(meta(), {
      phase: "completedSuccess",
      lastActivityAt: 3,
      hasBackgroundWork: false,
      pendingInteractions: { permissionCount: 0, userInputCount: 2 },
    });
    expect(localTaskStateOf(row).state).toBe("needs-you");
    expect(localTaskStateOf(meta({ status: "error" })).state).toBe("failed");
    expect(localTaskStateOf(meta({ status: "completed" })).state).toBe("done");
  });
});

describe("the parts of the task screen", () => {
  it("offers steering and delegation only when their services exist", () => {
    expect(taskScreenCapabilitiesOf({ inputRoutingMode: "queue", inboxService: {} })).toEqual(
      NO_TASK_SCREEN_CAPABILITIES,
    );
    const capabilities = taskScreenCapabilitiesOf({
      inputRoutingMode: "guide",
      inboxService: { delegateTask: () => undefined },
    });
    expect(capabilities.steering).toBe(true);
    expect(capabilities.delegation).toBe(true);
    expect(capabilities.handover).toBe(false);
    expect(capabilities.secondOpinion).toBe(false);
    expect(taskDelegationPortOf({ delegateTask: () => undefined })).toBeNull();
    expect(
      taskDelegationPortOf({ delegateTask: () => undefined, listOwnerComputers: () => undefined }),
    ).not.toBeNull();
  });

  it("shows one button: Send with content, Stop while working, Stop and send with steering", () => {
    expect(
      oneButtonOf({ hasContent: true, working: false, canSend: true, steering: true }),
    ).toEqual({
      action: "send",
      menu: [],
    });
    expect(
      oneButtonOf({ hasContent: true, working: true, canSend: true, steering: true }).menu,
    ).toEqual(["stop-and-send"]);
    expect(
      oneButtonOf({ hasContent: true, working: true, canSend: true, steering: false }).menu,
    ).toEqual([]);
    expect(
      oneButtonOf({ hasContent: false, working: true, canSend: false, steering: true }).action,
    ).toBe("stop");
    expect(
      oneButtonOf({ hasContent: false, working: false, canSend: false, steering: true }).action,
    ).toBe("send-disabled");
    expect(showsNextStepNotice({ sentWhileWorking: true, working: true, steering: true })).toBe(
      true,
    );
    expect(showsNextStepNotice({ sentWhileWorking: true, working: true, steering: false })).toBe(
      false,
    );
    expect(showsNextStepNotice({ sentWhileWorking: true, working: false, steering: true })).toBe(
      false,
    );
  });

  it("renders the pill row and the place line", () => {
    const pills = taskPillsOf({
      subtasks: { working: 2, done: 1 },
      steps: { completed: 2, total: 5 },
      changedFiles: 4,
    });
    const html = render(createElement(PillRow, { pills }));
    expect(html).toContain("Subtasks 2 working · 1 done");
    expect(html).toContain("Steps 3 of 5");
    expect(html).toContain("Changed 4 files");
    expect(taskPillsOf({ subtasks: null, steps: null, changedFiles: 0 })).toEqual([]);

    const line = render(
      createElement(TaskHeaderPlace, {
        line: {
          place: "This computer",
          project: "Reports",
          state: "needs-you",
          canContinue: false,
        },
      }),
    );
    expect(line).toContain('data-testid="task-header-place"');
    expect(line).toContain("This computer · Reports · Needs you");
    const failed = render(
      createElement(TaskHeaderPlace, {
        line: { place: "Mac mini", project: null, state: "failed", canContinue: true },
      }),
    );
    expect(failed).toContain("Can continue");
  });

  it("classifies tool calls for the sentence of a folded turn", () => {
    const call = (toolName: string) =>
      ({
        kind: "toolCall",
        rowId: 1,
        toolCallId: `call-${toolName}`,
        toolName,
        status: "completed",
        input: {},
        inputText: "",
      }) as never;
    expect(foldKindOfToolCall(call("Read"))).toBe("read");
    expect(foldKindOfToolCall(call("Bash"))).toBe("ran");
    expect(foldKindOfToolCall(call("Edit"))).toBe("changed");
    expect(foldKindOfToolCall(call("WebSearch"))).toBe("searched");
    expect(foldKindOfToolCall(call("Grep"))).toBe("read");
  });
});

describe("the task menu of this computer (ia-spec 2.5.2)", () => {
  const Item = ({
    children,
    "data-testid": testId,
    disabled,
  }: {
    children: ReactNode;
    "data-testid"?: string;
    disabled?: boolean;
  }) =>
    createElement(
      "li",
      { "data-testid": testId, "data-disabled": disabled ? "true" : undefined },
      children,
    );
  const Separator = () => createElement("hr");
  const file = { loading: false, path: "/x", exists: true };
  const props = {
    intl: { formatMessage: ({ id }: { id: string }) => id },
    isPinned: false,
    fileManagerLabel: "Show in Finder",
    taskSessionFile: file,
    taskNativeSessionLogFile: file,
    providerConfigFile: file,
    activeSessionId: "s-1",
    Item,
    Separator,
    onTogglePinTask: () => {},
    onStartRenameTask: () => {},
    onMarkTaskAsUnread: () => {},
    onOpenTaskPathInFileManager: () => {},
    onCopyWorkspacePath: () => {},
    onCopyTaskPath: () => {},
    onCopyTaskLogPath: () => {},
    onCopySessionId: () => {},
    onOpenProviderConfig: () => {},
  };
  const items = (html: string) =>
    [...html.matchAll(/<li[^>]*>(.*?)<\/li>|<hr\/>/g)].map((match) =>
      match[1] === undefined ? "—" : match[1].replace(/<[^>]+>/g, ""),
    );

  afterEach(() => {
    advanced.value = {
      codingTools: false,
      agentDetails: false,
      automationDetails: false,
      connections: false,
    };
  });

  it("lists the items in order and leaves out those without a service or a switch", () => {
    const html = render(
      createElement(TaskActionMenuContent, {
        ...props,
        state: "working",
        onArchiveTask: () => {},
        onStopTask: () => {},
        onShareTask: () => {},
      }),
    );
    expect(items(html)).toEqual([
      "taskMenu.pin",
      "taskMenu.rename",
      "taskMenu.share",
      "—",
      "taskMenu.stop",
      "taskMenu.archive",
    ]);
  });

  it("adds Mark as unread for an ended task and the advanced items under their switches", () => {
    advanced.value = { ...advanced.value, agentDetails: true, codingTools: true };
    const html = render(
      createElement(TaskActionMenuContent, { ...props, state: "done", onArchiveTask: () => {} }),
    );
    expect(items(html)).toEqual([
      "taskMenu.pin",
      "taskMenu.rename",
      "taskMenu.markUnread",
      "—",
      "taskMenu.archive",
      "—",
      "taskMenu.copyTaskId",
      "taskMenu.openModelSettings",
      "Show in Finder",
      "appHeader.copyPath",
      "appHeader.copyTaskPath",
      "appHeader.copyLogPath",
    ]);
  });

  it("offers Move to another computer only with the delegation service", () => {
    const without = render(
      createElement(TaskActionMenuContent, {
        ...props,
        state: "done",
        onMoveTaskToComputer: () => {},
      }),
    );
    expect(without).not.toContain("taskMenu.moveToComputer");
    const withService = render(
      createElement(TaskActionMenuContent, {
        ...props,
        state: "done",
        capabilities: { ...NO_TASK_SCREEN_CAPABILITIES, delegation: true },
        onMoveTaskToComputer: () => {},
      }),
    );
    expect(withService).toContain("taskMenu.moveToComputer");
  });
});

describe("live facts, Stop and request focus", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    clearTaskRequestFocus();
  });

  it("shares the live facts of an open task and routes Stop to its pane", async () => {
    publishTaskLiveFacts("s-1", {
      phase: "running",
      pendingInteractions: 0,
      queuedOrSubtaskWorking: false,
      pauseReason: null,
      changedFiles: 2,
    });
    expect(getTaskLiveFacts("s-1")?.changedFiles).toBe(2);
    clearTaskLiveFacts("s-1");
    expect(getTaskLiveFacts("s-1")).toBeNull();

    const stop = vi.fn();
    function Pane() {
      useTaskStopRequests("s-1", stop);
      return null;
    }
    expect(requestTaskStop("s-1")).toBe(false);
    await act(async () => root.render(createElement(Pane)));
    expect(requestTaskStop("s-1")).toBe(true);
    expect(stop).toHaveBeenCalledTimes(1);
    expect(requestTaskStop("s-2")).toBe(false);
  });

  it("scrolls to a request opened from Needs you, once", async () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    requestTaskRequestFocus({ sessionId: "s-1", requestId: "r-1" });
    await act(async () =>
      root.render(
        createElement(V4RequestFocusAnchor, {
          sessionId: "s-1",
          openRequestIds: ["r-1"],
          children: createElement("div", null, "Approval"),
        }),
      ),
    );
    expect(scroll).toHaveBeenCalledTimes(1);
    await act(async () =>
      root.render(
        createElement(V4RequestFocusAnchor, {
          sessionId: "s-1",
          openRequestIds: ["r-1", "r-2"],
          children: createElement("div", null, "Approval"),
        }),
      ),
    );
    expect(scroll).toHaveBeenCalledTimes(1);
  });
});

// ── Review follow-up: the next-step line, the running fact, the model menu, delegation, Run on ──

describe("the next-step line follows only an accepted guide send (D3)", () => {
  const working = { steering: true, working: true } as const;

  it("arms only for a sent message with the guide delivery while the task works", () => {
    expect(armsNextStepNotice({ ...working, requestedDelivery: undefined, result: "sent" })).toBe(
      true,
    );
    expect(armsNextStepNotice({ ...working, requestedDelivery: "guide", result: "sent" })).toBe(
      true,
    );
    // Cmd/Ctrl+Enter reverses guide to queue; Stop and send uses startNow.
    expect(
      armsNextStepNotice({
        ...working,
        requestedDelivery: resolveOppositeFollowupDelivery("guide"),
        result: "sent",
      }),
    ).toBe(false);
    expect(armsNextStepNotice({ ...working, requestedDelivery: "startNow", result: "sent" })).toBe(
      false,
    );
    for (const result of ["blocked", "confirmationRequired", "failed"] as const) {
      expect(armsNextStepNotice({ ...working, requestedDelivery: undefined, result })).toBe(false);
    }
    expect(
      armsNextStepNotice({
        steering: false,
        working: true,
        requestedDelivery: undefined,
        result: "sent",
      }),
    ).toBe(false);
    expect(
      armsNextStepNotice({
        steering: true,
        working: false,
        requestedDelivery: undefined,
        result: "sent",
      }),
    ).toBe(false);
  });

  it("is revoked once the runtime admits the message to the queue", () => {
    const item = (admitted: string, steer = "steering") => ({
      sourceCommandId: "c-1",
      delivery: { admitted },
      steer: { state: steer },
    });
    expect(nextStepNoticeRevoked([item("guide")], "c-1")).toBe(false);
    expect(nextStepNoticeRevoked([item("queue")], "c-1")).toBe(true);
    expect(nextStepNoticeRevoked([item("guide", "fellBack")], "c-1")).toBe(true);
    expect(nextStepNoticeRevoked([item("queue")], "c-2")).toBe(false);
    expect(nextStepNoticeRevoked(undefined, "c-1")).toBe(false);
  });

  it("shows the line in the composer hook only for that send, and clears it on Stop and send", async () => {
    const container = document.createElement("div");
    const root = createRoot(container);
    let api: ReturnType<typeof useComposerSteering> | null = null;
    const sendNow = vi.fn();
    function Probe(props: { queue?: Parameters<typeof nextStepNoticeRevoked>[0] }) {
      api = useComposerSteering({
        steering: true,
        working: true,
        hasContent: true,
        canSend: true,
        sendNow,
        queueItems: props.queue,
      });
      return null;
    }
    await act(async () => root.render(createElement(Probe)));
    await act(async () =>
      api!.noteSent({ requestedDelivery: "queue", result: "sent", commandId: "c-1" }),
    );
    expect(api!.showNextStepNotice).toBe(false);
    await act(async () =>
      api!.noteSent({ requestedDelivery: undefined, result: "blocked", commandId: null }),
    );
    expect(api!.showNextStepNotice).toBe(false);
    await act(async () =>
      api!.noteSent({ requestedDelivery: undefined, result: "sent", commandId: "c-2" }),
    );
    expect(api!.showNextStepNotice).toBe(true);
    // The runtime fell back to the queue for that message.
    await act(async () =>
      root.render(
        createElement(Probe, {
          queue: [
            {
              sourceCommandId: "c-2",
              delivery: { admitted: "queue" },
              steer: { state: "fellBack" },
            },
          ],
        }),
      ),
    );
    expect(api!.showNextStepNotice).toBe(false);
    await act(async () => root.render(createElement(Probe)));
    await act(async () =>
      api!.noteSent({ requestedDelivery: "guide", result: "sent", commandId: "c-3" }),
    );
    expect(api!.showNextStepNotice).toBe(true);
    await act(async () => api!.stopAndSend());
    expect(sendNow).toHaveBeenCalledTimes(1);
    expect(api!.showNextStepNotice).toBe(false);
    await act(async () => root.unmount());
  });
});

describe("Stop and Archive read the running fact, not the derived state", () => {
  it("treats a running turn with an open request as running", () => {
    const live = { phase: "running", pendingInteractions: 1, queuedOrSubtaskWorking: false };
    expect(localTaskStateOf(meta(), live).state).toBe("needs-you");
    expect(localTaskStateInputOf(meta(), live).running).toBe(true);
  });

  it("offers Stop for a running task that needs the owner", () => {
    const base = {
      place: "local" as const,
      pinned: false,
      archived: false,
      shareAvailable: false,
      agentDetails: false,
      codingTools: false,
      restartOffered: false,
      trajectoryOffered: false,
      capabilities: NO_TASK_SCREEN_CAPABILITIES,
    };
    expect(taskMenuItemIds(taskMenuOf({ ...base, state: "needs-you" }))).not.toContain("stop");
    expect(taskMenuItemIds(taskMenuOf({ ...base, state: "needs-you", running: true }))).toContain(
      "stop",
    );
  });

  it("reads a row's state from the live facts of an open task when no state is given", async () => {
    publishTaskLiveFacts("s-row", {
      phase: "running",
      pendingInteractions: 0,
      queuedOrSubtaskWorking: false,
      pauseReason: null,
      changedFiles: 0,
    });
    const Item = ({
      children,
      "data-testid": testId,
    }: {
      children: ReactNode;
      "data-testid"?: string;
    }) => createElement("li", { "data-testid": testId }, children);
    const file = { loading: false, path: "/x", exists: true };
    const container = document.createElement("div");
    const root = createRoot(container);
    await act(async () =>
      root.render(
        wrap(
          createElement(TaskActionMenuContent, {
            intl: { formatMessage: ({ id }: { id: string }) => id },
            isPinned: false,
            fileManagerLabel: "Show in Finder",
            taskSessionFile: file,
            taskNativeSessionLogFile: file,
            providerConfigFile: file,
            activeSessionId: "s-row",
            Item,
            Separator: () => createElement("hr"),
            onTogglePinTask: () => {},
            onStartRenameTask: () => {},
            onArchiveTask: () => {},
            onMarkTaskAsUnread: () => {},
            onOpenTaskPathInFileManager: () => {},
            onCopyWorkspacePath: () => {},
            onCopyTaskPath: () => {},
            onCopyTaskLogPath: () => {},
            onOpenProviderConfig: () => {},
          }),
        ),
      ),
    );
    const html = container.innerHTML;
    await act(async () => root.unmount());
    clearTaskLiveFacts("s-row");
    expect(html).not.toContain("taskMenu.markUnread");
    expect(html).toContain("taskMenu.stop");
  });
});

describe("the model in the [+] menu without Agent details (ia-spec 2.7, 2.10.2)", () => {
  it("lists each model once, with its service, and marks the chosen one", () => {
    const select = vi.fn();
    const options = composerModelMenuOptionsOf(
      [
        { key: "a", label: "Service A", items: [{ key: "1", value: "a/m1", name: "Model 1" }] },
        {
          key: "b",
          label: "Service B",
          items: [
            { key: "2", value: "b/m2", name: "Model 2" },
            { key: "1b", value: "a/m1", name: "Model 1" },
          ],
        },
      ],
      "b/m2",
      select,
    );
    expect(options.map((option) => [option.label, option.description, option.selected])).toEqual([
      ["Model 1", "Service A", false],
      ["Model 2", "Service B", true],
    ]);
    options[0]!.onSelect();
    expect(select).toHaveBeenCalledWith("a/m1");
  });
});

describe("refusals and the delegation gate", () => {
  const intl = {
    formatMessage: ({ id }: { id: string }, values?: Record<string, string>) =>
      values ? `${id}(${Object.values(values).join("|")})` : id,
  };

  it("names a refusal in a sentence, never as the Inbox's code", () => {
    expect(refusalSentence(intl, "runOn.refused", "Mac mini", "unknown_project")).toBe(
      "runOn.refusedProject(Mac mini)",
    );
    expect(refusalSentence(intl, "taskMenu.move.refused", "Mac mini", "remote_read_only")).toBe(
      "taskMenu.move.refused(Mac mini|taskScreen.reason.remoteReadOnly)",
    );
    expect(refusalMessageOf("delegation_off")).toEqual({
      kind: "reason",
      reasonId: "taskScreen.reason.delegationOff",
    });
    expect(refusalMessageOf("something_new")).toEqual({
      kind: "reason",
      reasonId: "taskScreen.reason.other",
    });
  });

  it("offers Move to another computer only with contract 1.3 and feature delegate", async () => {
    expect(
      delegationAllowedByStatus({ state: "connected", one: { supported: true, delegate: true } }),
    ).toBe(true);
    expect(
      delegationAllowedByStatus({ state: "connected", one: { supported: true, delegate: false } }),
    ).toBe(false);
    expect(delegationAllowedByStatus({ state: "unavailable" })).toBe(false);

    const container = document.createElement("div");
    const root = createRoot(container);
    let port: unknown = "unset";
    const service = (delegate: boolean) => ({
      delegateTask: async () => ({ state: "unavailable" }),
      listOwnerComputers: async () => ({ state: "unavailable" }),
      getOneStatus: async () => ({ state: "connected", one: { supported: true, delegate } }),
    });
    function Probe({ svc, enabled }: { svc: unknown; enabled: boolean }) {
      port = useTaskDelegationPort(svc, { enabled });
      return null;
    }
    const withDelegate = service(true);
    await act(async () => root.render(createElement(Probe, { svc: withDelegate, enabled: true })));
    await act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
    expect(port).toBe(withDelegate);
    const withoutDelegate = service(false);
    await act(async () =>
      root.render(createElement(Probe, { svc: withoutDelegate, enabled: true })),
    );
    await act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
    expect(port).toBeNull();
    // The phone's remote control: never.
    await act(async () => root.render(createElement(Probe, { svc: withDelegate, enabled: false })));
    expect(port).toBeNull();
    // A service without the status (an Inbox before contract 1.3): never.
    await act(async () =>
      root.render(
        createElement(Probe, {
          svc: {
            delegateTask: withDelegate.delegateTask,
            listOwnerComputers: withDelegate.listOwnerComputers,
          },
          enabled: true,
        }),
      ),
    );
    expect(port).toBeNull();
    await act(async () => root.unmount());
  });
});

describe("the Other computers chip of New task", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
    localStorage.clear();
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    localStorage.clear();
  });

  const MINI = { aid: `bafy${"m".repeat(55)}`, name: "Mac mini", peer: false };

  it("sends to another computer only once the chip shows it, and reads Run on otherwise", async () => {
    localStorage.setItem(
      RUN_ON_STORAGE_KEY,
      serializeRunOnChoice({ kind: "computer", aid: MINI.aid, name: MINI.name, project: null }),
    );
    let resolveList: (value: unknown) => void = () => {};
    const service = {
      listComputers: () =>
        new Promise((resolve) => {
          resolveList = resolve;
        }),
    };
    const sendRef: { current: ((text: string) => Promise<boolean>) | null } = { current: null };
    await act(async () =>
      root.render(
        createElement(ServiceProvider, {
          services: { anetInboxService: service } as never,
          children: wrap(createElement(DraftRunOnOtherComputers, { sendRef })),
        }),
      ),
    );
    // Still loading: nothing armed and no chip, so nothing leaves unseen.
    expect(sendRef.current).toBeNull();
    expect(container.querySelector('[data-testid="run-on-chip"]')).toBeNull();
    await act(async () => {
      resolveList({ state: "connected", supported: true, computers: [MINI] });
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(container.querySelector('[data-testid="run-on-chip"]')?.textContent).toContain(
      "Mac mini",
    );
    expect(sendRef.current).not.toBeNull();
  });

  it("reads Run on while the task runs on this computer", async () => {
    const service = {
      listComputers: async () => ({ state: "connected", supported: true, computers: [MINI] }),
    };
    const sendRef: { current: ((text: string) => Promise<boolean>) | null } = { current: null };
    await act(async () =>
      root.render(
        createElement(ServiceProvider, {
          services: { anetInboxService: service } as never,
          children: wrap(createElement(DraftRunOnOtherComputers, { sendRef })),
        }),
      ),
    );
    await act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
    const chip = container.querySelector('[data-testid="run-on-chip"]');
    expect(chip?.textContent).toBe("Run on");
    expect(chip?.textContent).not.toContain("No project");
    expect(sendRef.current).toBeNull();
  });

  it("moves the focus through the options with the arrow keys", () => {
    expect(nextRunOnOptionIndex("ArrowDown", -1, 3)).toBe(0);
    expect(nextRunOnOptionIndex("ArrowDown", 2, 3)).toBe(2);
    expect(nextRunOnOptionIndex("ArrowUp", 0, 3)).toBe(-1);
    expect(nextRunOnOptionIndex("ArrowUp", 2, 3)).toBe(1);
    expect(nextRunOnOptionIndex("End", 0, 3)).toBe(2);
    expect(nextRunOnOptionIndex("Home", 2, 3)).toBe(0);
    expect(nextRunOnOptionIndex("a", 0, 3)).toBeNull();
    expect(nextRunOnOptionIndex("ArrowDown", -1, 0)).toBeNull();
  });
});
