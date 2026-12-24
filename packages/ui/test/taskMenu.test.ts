import { describe, expect, it } from "vitest";
import type { TaskMenuInput } from "@/task-screen/contract.js";
import {
  taskMenuItemIds,
  taskMenuItemMessageId,
  taskMenuOf,
} from "@/task-screen/domain/taskMenu.js";
import { NO_TASK_SCREEN_CAPABILITIES } from "@/task-screen/domain/taskScreen.js";
import { taskScreenMessagesEnUS } from "@/task-screen/messages/en-US.js";
import enUS from "@/i18n/locales/en-US.js";

/** The task menu (ia-spec 2.5.2): one order for the header and the row; absent, never disabled. */
function input(overrides: Partial<TaskMenuInput> = {}): TaskMenuInput {
  return {
    place: "local",
    pinned: false,
    archived: false,
    state: "done",
    shareAvailable: true,
    agentDetails: true,
    codingTools: true,
    restartOffered: true,
    trajectoryOffered: true,
    capabilities: NO_TASK_SCREEN_CAPABILITIES,
    ...overrides,
  };
}

describe("task menu", () => {
  it("lists every item in the order of 2.5.2, with the two dividers", () => {
    const entries = taskMenuOf(input({ state: "failed" }));
    expect(entries.map((entry) => (entry.kind === "divider" ? "—" : entry.id))).toEqual([
      "pin",
      "rename",
      "markUnread",
      "share",
      "—",
      "archive",
      "—",
      "copyTaskId",
      "openModelSettings",
      "restart",
      "revealInFileManager",
      "copyPath",
      "copyTaskPath",
      "copyLogPath",
      "viewModelTrajectory",
    ]);
  });

  it("offers Stop only while the task works, and Mark as unread only once it ended", () => {
    const working = taskMenuItemIds(taskMenuOf(input({ state: "working" })));
    expect(working).toContain("stop");
    expect(working).not.toContain("markUnread");
    expect(working.indexOf("stop")).toBeLessThan(working.indexOf("archive"));
    const waiting = taskMenuItemIds(taskMenuOf(input({ state: "needs-you" })));
    expect(waiting).not.toContain("stop");
    expect(waiting).not.toContain("markUnread");
    expect(taskMenuItemIds(taskMenuOf(input({ state: "done" })))).toContain("markUnread");
    expect(taskMenuItemIds(taskMenuOf(input({ state: "failed" })))).toContain("markUnread");
  });

  it("shows Unpin for a pinned task and Unarchive for an archived one", () => {
    const ids = taskMenuItemIds(taskMenuOf(input({ pinned: true, archived: true })));
    expect(ids[0]).toBe("unpin");
    expect(ids).toContain("unarchive");
    expect(ids).not.toContain("archive");
    expect(ids).not.toContain("pin");
  });

  it("keeps only Pin, Mark as unread, Stop, Archive and the task ID for another computer's task", () => {
    expect(taskMenuItemIds(taskMenuOf(input({ place: "other", state: "working" })))).toEqual([
      "pin",
      "stop",
      "archive",
      "copyTaskId",
    ]);
    expect(
      taskMenuItemIds(taskMenuOf(input({ place: "other", agentDetails: false, state: "done" }))),
    ).toEqual(["pin", "markUnread", "archive"]);
  });

  it("hides the items of Agent details and Coding tools when those switches are off", () => {
    const everyday = taskMenuOf(input({ agentDetails: false, codingTools: false }));
    expect(taskMenuItemIds(everyday)).toEqual(["pin", "rename", "markUnread", "share", "archive"]);
    expect(everyday.filter((entry) => entry.kind === "divider")).toHaveLength(1);
    const agent = taskMenuItemIds(taskMenuOf(input({ codingTools: false })));
    expect(agent).toContain("copyTaskId");
    expect(agent).toContain("openModelSettings");
    expect(agent).not.toContain("copyPath");
    expect(agent).not.toContain("viewModelTrajectory");
    const coding = taskMenuItemIds(taskMenuOf(input({ agentDetails: false })));
    expect(coding).not.toContain("copyTaskId");
    expect(coding).not.toContain("restart");
    expect(coding).toContain("copyLogPath");
  });

  it("leaves out Share without a share service and Restart where it is not offered", () => {
    const ids = taskMenuItemIds(
      taskMenuOf(input({ shareAvailable: false, restartOffered: false, trajectoryOffered: false })),
    );
    expect(ids).not.toContain("share");
    expect(ids).not.toContain("restart");
    expect(ids).not.toContain("viewModelTrajectory");
  });

  it("adds Move to another computer… only with the delegation service, and never the later items", () => {
    const today = taskMenuItemIds(taskMenuOf(input()));
    for (const id of ["continueOnPhone", "moveToComputer", "secondOpinion"] as const) {
      expect(today).not.toContain(id);
    }
    const delegation = taskMenuItemIds(
      taskMenuOf(input({ capabilities: { ...NO_TASK_SCREEN_CAPABILITIES, delegation: true } })),
    );
    expect(delegation.indexOf("moveToComputer")).toBe(delegation.indexOf("archive") + 1);
    expect(
      taskMenuItemIds(
        taskMenuOf(
          input({
            place: "other",
            capabilities: { ...NO_TASK_SCREEN_CAPABILITIES, delegation: true },
          }),
        ),
      ),
    ).not.toContain("moveToComputer");
    expect(
      taskMenuItemIds(
        taskMenuOf(
          input({
            archived: true,
            capabilities: { ...NO_TASK_SCREEN_CAPABILITIES, delegation: true },
          }),
        ),
      ),
    ).not.toContain("moveToComputer");
  });

  it("names every item with a message that exists", () => {
    const all = [
      ...taskMenuItemIds(taskMenuOf(input({ state: "working", pinned: true, archived: true }))),
      ...taskMenuItemIds(
        taskMenuOf(
          input({
            capabilities: { steering: true, delegation: true, handover: true, secondOpinion: true },
          }),
        ),
      ),
    ];
    for (const id of all) {
      const key = taskMenuItemMessageId(id);
      expect(taskScreenMessagesEnUS[key] ?? enUS[key], key).toBeTruthy();
    }
  });
});
