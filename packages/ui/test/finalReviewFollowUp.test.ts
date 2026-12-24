// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ANetOneTaskMeta } from "@anet-one/shared";
import { attachTaskListRowActivity } from "@/v4/taskListRowActivity.js";
import { localTaskStateOf } from "@/v4/localTaskState.js";
import {
  deriveTaskState,
  isTaskUnread,
  localTaskFactsOf,
  localTaskStateInputOf,
  projectSectionsOf,
  remoteSessionStateOf,
} from "@/task-list/index.js";
import { ANetHoldButton, HOLD_TO_ALLOW_MS } from "@/anet-link/ui/ANetHoldButton.js";
import { attentionSubjectOf, attentionTaskTitleOf } from "@/anet-link/domain/attention.js";
import { keepIfSame } from "@/anet-link/app/useANetTasks.js";
import { isPairedDevice } from "@/anet-link/index.js";
import {
  settingsANetAvailabilityOf,
  settingsInboxPresentOf,
} from "@/settings/anet/ANetSettingsPages.js";
import { createSettingsPageConfig } from "@/settings/settingsPageConfig.js";
import { refusalMessageOf } from "@/task-screen/index.js";
import type { ANetTaskAreaRow } from "@/anet-link/domain/sessions.js";

/*
 * Final review follow-up of 5.0.0: one local state derivation for the row and the header, the
 * remote state from the session's latest turn, the Project view's sections for other computers,
 * Hold to allow, unread only after a finished turn, the ANet pages of Settings, notification
 * titles and the refusal sentences.
 */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const NOW = 1_796_800_300;

function meta(overrides: Partial<ANetOneTaskMeta> = {}): ANetOneTaskMeta {
  return {
    taskId: "t-1",
    traceId: "trace",
    title: "Draft the Q1 report",
    workspacePath: "/work/reports",
    createdAt: (NOW - 3_600) * 1000,
    updatedAt: (NOW - 60) * 1000,
    ...overrides,
  } as ANetOneTaskMeta;
}

function withActivity(
  task: ANetOneTaskMeta,
  activity: { phase: string | null; hasBackgroundWork?: boolean; permissions?: number },
): ANetOneTaskMeta {
  return attachTaskListRowActivity(task, {
    phase: activity.phase as never,
    lastActivityAt: task.updatedAt,
    hasBackgroundWork: activity.hasBackgroundWork === true,
    pendingInteractions: { permissionCount: activity.permissions ?? 0, userInputCount: 0 } as never,
  });
}

describe("one local state for the row and the header", () => {
  const cases: [string, ANetOneTaskMeta][] = [
    [
      "finished with background work",
      withActivity(meta(), { phase: "completedSuccess", hasBackgroundWork: true }),
    ],
    ["stored running without activity", meta({ status: "running" } as Partial<ANetOneTaskMeta>)],
    ["running", withActivity(meta(), { phase: "running" })],
    ["waiting for approval", withActivity(meta(), { phase: "running", permissions: 1 })],
    ["interrupted", withActivity(meta(), { phase: "completedInterrupted" })],
    ["failed", withActivity(meta(), { phase: "completedError" })],
  ];
  for (const [name, task] of cases) {
    it(`gives the same state through both paths: ${name}`, () => {
      const row = deriveTaskState(localTaskStateInputOf(localTaskFactsOf(task)));
      const header = localTaskStateOf(task);
      expect(header).toEqual(row);
    });
  }

  it("lays the live facts of the open task over the row facts", () => {
    const task = withActivity(meta(), { phase: "completedSuccess" });
    expect(localTaskStateOf(task).state).toBe("done");
    expect(
      localTaskStateOf(task, { phase: null, pendingInteractions: 0, queuedOrSubtaskWorking: true })
        .state,
    ).toBe("working");
    expect(
      localTaskStateOf(task, {
        phase: "running",
        pendingInteractions: 2,
        queuedOrSubtaskWorking: false,
      }).state,
    ).toBe("needs-you");
  });
});

describe("the state of a session on another computer", () => {
  const session = (state: string, resumable: boolean) =>
    ({ id: "s-1", state, resumable, title: "Q1", task: "k-2" }) as never;

  it("reads Failed with Can continue from a failed latest turn of a resumable session", () => {
    const view = remoteSessionStateOf({
      session: session("ended", true),
      openRequests: 0,
      subtasks: null,
      lastTurnState: "failed",
    });
    expect(view.state).toBe("failed");
    expect(view.canContinue).toBe(true);
  });

  it("reads Failed without Can continue when the session cannot resume", () => {
    const view = remoteSessionStateOf({
      session: session("ended", false),
      openRequests: 0,
      subtasks: null,
      lastTurnState: "failed",
    });
    expect(view.state).toBe("failed");
    expect(view.canContinue).toBe(false);
  });

  it("reads Done after a finished turn and Working while it works", () => {
    expect(
      remoteSessionStateOf({
        session: session("idle", true),
        openRequests: 0,
        subtasks: null,
        lastTurnState: "done",
      }).state,
    ).toBe("done");
    expect(
      remoteSessionStateOf({
        session: session("working", true),
        openRequests: 0,
        subtasks: null,
        lastTurnState: "failed",
      }).state,
    ).toBe("working");
  });
});

describe("the Project view with All computers", () => {
  const entry = (key: string, project: string | null, state: string, updatedAt: number) =>
    ({ key, project, state, updatedAt }) as never;

  it("gives one section per project, No project last, working rows first", () => {
    const sections = projectSectionsOf([
      entry("a", null, "done", 5),
      entry("b", "Reports", "done", 9),
      entry("c", "Reports", "working", 1),
      entry("d", "Legal", "needs-you", 3),
    ]);
    expect(sections.map((section) => section.project)).toEqual(["Legal", "Reports", null]);
    expect(sections[1]!.entries.map((row: { key: string }) => row.key)).toEqual(["c", "b"]);
  });
});

describe("unread follows a finished turn", () => {
  it("is never set on a working or waiting row", () => {
    expect(isTaskUnread({ unreadAt: 1 }, "working")).toBe(false);
    expect(isTaskUnread({ unreadAt: 1 }, "needs-you")).toBe(false);
    expect(isTaskUnread({ unreadAt: 1 }, "done")).toBe(true);
    expect(isTaskUnread({ unreadAt: 1 }, "failed")).toBe(true);
  });
});

describe("Hold to allow", () => {
  let container: HTMLDivElement;
  let root: Root;
  beforeEach(() => {
    vi.useFakeTimers();
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
  });
  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    vi.useRealTimers();
  });

  const render = (onHold: () => void) =>
    act(async () =>
      root.render(
        createElement(ANetHoldButton, {
          label: "Hold to allow",
          onHeld: onHold,
          "data-testid": "hold",
        }),
      ),
    );
  const button = () => container.querySelector("[data-testid='hold']") as HTMLButtonElement;

  it("allows after the hold and not on an early release", async () => {
    const onHold = vi.fn();
    await render(onHold);
    await act(async () => {
      button().dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0 }));
      vi.advanceTimersByTime(HOLD_TO_ALLOW_MS - 100);
      button().dispatchEvent(new PointerEvent("pointerup", { bubbles: true, button: 0 }));
      vi.advanceTimersByTime(500);
    });
    expect(onHold).not.toHaveBeenCalled();
    await act(async () => {
      button().dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0 }));
      vi.advanceTimersByTime(HOLD_TO_ALLOW_MS + 10);
    });
    expect(onHold).toHaveBeenCalledTimes(1);
  });

  it("allows with Space held and ignores a plain click", async () => {
    const onHold = vi.fn();
    await render(onHold);
    await act(async () => {
      button().click();
      vi.advanceTimersByTime(HOLD_TO_ALLOW_MS + 10);
    });
    expect(onHold).not.toHaveBeenCalled();
    await act(async () => {
      button().dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: " " }));
      vi.advanceTimersByTime(HOLD_TO_ALLOW_MS + 10);
    });
    expect(onHold).toHaveBeenCalledTimes(1);
  });
});

describe("Settings > ANet without ANet", () => {
  it("lists Sharing and Delivery only with an Inbox", () => {
    expect(settingsInboxPresentOf(true, "not-installed")).toBe(false);
    expect(settingsInboxPresentOf(true, "unsupported")).toBe(false);
    expect(settingsInboxPresentOf(true, "absent")).toBe(false);
    expect(settingsInboxPresentOf(true, "connected")).toBe(true);
    expect(settingsInboxPresentOf(true, "unavailable")).toBe(true);
    expect(settingsInboxPresentOf(false, "connected")).toBe(false);
  });

  it("keeps only Components when neither the Inbox nor the local core exists", () => {
    const anet = settingsANetAvailabilityOf({
      inbox: settingsInboxPresentOf(true, "not-installed"),
      services: true,
      support: "unsupported",
      components: true,
    });
    const ids = createSettingsPageConfig({ isDesktop: true, anet }).settingsSections.map(
      (section) => section.id,
    );
    expect(ids).toContain("anetComponents");
    for (const id of [
      "anetSharing",
      "anetDelivery",
      "anetServices",
      "anetDiagnostics",
      "anetMessages",
    ]) {
      expect(ids).not.toContain(id);
    }
  });

  it("lists Developer tools only where the desktop offers prompt overrides", () => {
    const ids = (developerToolsAvailable: boolean) =>
      createSettingsPageConfig({ isDesktop: true, developerToolsAvailable }).settingsSections.map(
        (section) => section.id,
      );
    expect(ids(false)).not.toContain("developerTools");
    expect(ids(true)).toContain("developerTools");
  });
});

describe("notifications of other computers", () => {
  const attention = {
    kind: "decision" as const,
    id: "q-1",
    inbox: `bafy${"m".repeat(55)}`,
    inboxName: "Mac mini",
    agent: "Coding agent",
    summary: "Bash: npm test",
    taskId: "k-2",
  };
  const rows = [
    {
      kind: "session",
      key: "s",
      session: { id: "s-1", title: "Quarterly report", task: "k-2" },
      computer: { aid: attention.inbox, name: "Mac mini" },
      derived: false,
      tasks: [],
    },
  ] as unknown as ANetTaskAreaRow[];

  it("are titled with the task when the window knows it", () => {
    expect(attentionTaskTitleOf(attention, rows)).toBe("Quarterly report");
    expect(attentionSubjectOf(attention, "Quarterly report").taskTitle).toBe("Quarterly report");
    expect(attentionTaskTitleOf({ ...attention, inbox: "" }, rows)).toBeNull();
    expect(attentionSubjectOf(attention).taskTitle).toBeNull();
  });
});

describe("unchanged answers keep their value", () => {
  it("returns the current list when the answer is equal", () => {
    const current = [{ id: "a" }];
    expect(keepIfSame(current, [{ id: "a" }])).toBe(current);
    const next = [{ id: "b" }];
    expect(keepIfSame(current, next)).toBe(next);
  });
});

describe("refusal sentences", () => {
  it("names the codes of the start and delegation paths", () => {
    for (const [code, id] of [
      ["unknown_role", "taskScreen.reason.unknownRole"],
      ["not_owner", "taskScreen.reason.notOwner"],
      ["ambiguous_computer", "taskScreen.reason.ambiguousComputer"],
      ["bad_text", "taskScreen.reason.badText"],
    ] as const) {
      expect(refusalMessageOf(code)).toEqual({ kind: "reason", reasonId: id });
    }
  });
});

describe("the pair hint of the first screen", () => {
  it("counts only phones and cards as paired devices", () => {
    expect(isPairedDevice({ kind: "desktop" })).toBe(false);
    expect(isPairedDevice({ kind: "registrar" })).toBe(false);
    expect(isPairedDevice({ kind: "phone" })).toBe(true);
    expect(isPairedDevice({ kind: "card" })).toBe(true);
  });
});
