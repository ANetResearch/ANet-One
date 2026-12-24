import { beforeEach, describe, expect, it, vi } from "vitest";
import { formatNavigationLink, parseNavigationLink, type NavigationLink } from "@anet-one/shared";
import {
  clearLocalRequestFocus,
  getLocalRequestFocus,
  rememberLocalRequest,
  rememberLocalTaskLocation,
  rememberTaskNotification,
  resetLocalRequestsForTest,
  routeNavigationLink,
  routeNavigationUrl,
  syncLocalRequestsOfTask,
} from "@/native-surfaces/index.js";
import { openLocalTaskById, routeRootNavigationLink } from "@/root/rootNativeSurfaceRoutes.js";
import { useANetOneSessionStore } from "@/store/anetOneSessionStore.js";
import { useTaskQueryCacheStore } from "@/store/taskQueryCacheStore.js";

/* Navigation links (ia-spec 2.12.2): they only navigate, never send, answer or change settings;
   unknown links are ignored. The parser is shared by the main process and the window. */

describe("parsing navigation links", () => {
  it("reads every link of the table", () => {
    expect(parseNavigationLink("anet-one://needs-you")).toEqual({ kind: "needs-you" });
    expect(parseNavigationLink("anet-one://task?id=s-1")).toEqual({
      kind: "local-task",
      taskId: "s-1",
    });
    expect(parseNavigationLink("anet-one://task?computer=aid.2&session=k-9")).toEqual({
      kind: "remote-task",
      computer: "aid.2",
      session: "k-9",
    });
    expect(parseNavigationLink("anet-one://task?computer=aid.2&task=t-4")).toEqual({
      kind: "remote-task",
      computer: "aid.2",
      task: "t-4",
    });
    expect(parseNavigationLink("anet-one://request?id=ask-1")).toEqual({
      kind: "request",
      requestId: "ask-1",
      computer: null,
    });
    expect(parseNavigationLink("anet-one://anet")).toEqual({ kind: "anet", section: null });
    expect(parseNavigationLink("anet-one://anet/pair")).toEqual({ kind: "anet", section: "pair" });
    expect(parseNavigationLink("anet-one://settings/notifications")).toEqual({
      kind: "settings",
      pageId: "notifications",
    });
    expect(parseNavigationLink("anet-one://new")).toEqual({ kind: "new-task" });
  });

  it("ignores any text a link to New task carries", () => {
    expect(parseNavigationLink("anet-one://new?prompt=rm%20-rf%20%2F&send=1")).toEqual({
      kind: "new-task",
    });
  });

  it("accepts the path form of the scheme", () => {
    expect(parseNavigationLink("anet-one:needs-you")).toEqual({ kind: "needs-you" });
    expect(parseNavigationLink("anet-one:/anet/pair")).toEqual({ kind: "anet", section: "pair" });
  });

  it("rejects unknown and malformed links", () => {
    for (const link of [
      "https://needs-you",
      "anet-one://unknown",
      "anet-one://callback?code=1",
      "anet-one://workspace/open?path=/tmp",
      "anet-one://task",
      "anet-one://task?computer=aid.2",
      "anet-one://task?id=has%20space",
      "anet-one://task?id=a%2Fb",
      `anet-one://task?id=${"x".repeat(201)}`,
      "anet-one://request",
      "anet-one://anet/a/b",
      "anet-one://anet/Not_A_Section",
      "anet-one://settings",
      "anet-one://settings/general%20page",
      "anet-one://needs-you/extra",
      "not a url",
    ]) {
      expect(parseNavigationLink(link), link).toBeNull();
    }
  });

  it("formats links that parse back to themselves", () => {
    const links: NavigationLink[] = [
      { kind: "needs-you" },
      { kind: "new-task" },
      { kind: "local-task", taskId: "s-1" },
      { kind: "remote-task", computer: "aid.2", session: "k-9" },
      { kind: "request", requestId: "ask-1", computer: "aid.2" },
      { kind: "anet", section: "computers" },
      { kind: "settings", pageId: "advancedFeatures" },
    ];
    for (const link of links) {
      expect(parseNavigationLink(formatNavigationLink(link))).toEqual(link);
    }
  });
});

describe("routing navigation links", () => {
  it("opens a request in its local task when this window knows the task", () => {
    const localTaskOfRequest = (id: string) => (id === "ask-1" ? "s-1" : null);
    expect(routeNavigationUrl("anet-one://request?id=ask-1", { localTaskOfRequest })).toEqual({
      open: "local-task",
      taskId: "s-1",
      requestId: "ask-1",
    });
  });

  it("opens Needs you with the request selected otherwise", () => {
    expect(routeNavigationUrl("anet-one://request?id=ask-2")).toEqual({
      open: "inbox-request",
      requestId: "ask-2",
      inbox: "",
    });
    // A request of another computer never resolves to a local task.
    expect(
      routeNavigationUrl("anet-one://request?id=ask-1&computer=aid.2", {
        localTaskOfRequest: () => "s-1",
      }),
    ).toEqual({ open: "inbox-request", requestId: "ask-1", inbox: "aid.2" });
  });

  it("sends the Automations settings page to the Automations view", () => {
    expect(routeNavigationLink({ kind: "settings", pageId: "automations" })).toEqual({
      open: "automations",
    });
    expect(routeNavigationLink({ kind: "settings", pageId: "notifications" })).toEqual({
      open: "settings",
      pageId: "notifications",
    });
  });

  it("routes the remaining links to their places", () => {
    expect(routeNavigationUrl("anet-one://needs-you")).toEqual({ open: "needs-you" });
    expect(routeNavigationUrl("anet-one://new")).toEqual({ open: "new-task" });
    expect(routeNavigationUrl("anet-one://anet/pair")).toEqual({ open: "anet", section: "pair" });
    expect(routeNavigationUrl("anet-one://task?computer=aid.2&task=t-4")).toEqual({
      open: "remote-task",
      computer: "aid.2",
      task: "t-4",
    });
    expect(routeNavigationUrl("anet-one://unknown")).toBeNull();
  });
});

describe("opening local tasks in the window", () => {
  // The real stores: the legacy per-project list (taskListCache) stays empty, as in production.
  beforeEach(() => {
    resetLocalRequestsForTest();
    clearLocalRequestFocus();
    useTaskQueryCacheStore.getState().clearAll();
  });

  function taskMeta(taskId: string, workspacePath: string, workspaceIdentity?: string) {
    return {
      taskId,
      workspacePath,
      ...(workspaceIdentity ? { workspaceIdentity } : {}),
      title: "Fix the build",
      createdAt: 1,
      updatedAt: 2,
    } as never;
  }

  it("finds a listed task that is not open through the task query cache", () => {
    useTaskQueryCacheStore.getState().upsertTaskMeta(taskMeta("sess_123", "/projects/app"));
    const activate = vi.fn(() => true);
    expect(
      routeRootNavigationLink("anet-one://task?id=sess_123", {
        activateTabByPath: activate,
        startNewTask: vi.fn(),
        openSettingsTab: vi.fn(),
      }),
    ).toBe(true);
    expect(activate).toHaveBeenCalledWith("/projects/app", undefined);
    expect(useANetOneSessionStore.getState().getWorkspaceState("/projects/app").activeTaskId).toBe(
      "sess_123",
    );
  });

  it("keeps the project identity of a remote task", () => {
    useTaskQueryCacheStore
      .getState()
      .upsertTaskMeta(taskMeta("sess_remote", "/srv/app", "remote:aid.7:/srv/app"));
    const activate = vi.fn(() => true);
    expect(openLocalTaskById("sess_remote", activate)).toBe(true);
    expect(activate).toHaveBeenCalledWith("/srv/app", {
      workspaceIdentity: "remote:aid.7:/srv/app",
    });
  });

  it("finds a task the sessions-index reported, and ignores unknown ones", () => {
    rememberLocalTaskLocation("sess_9", { workspacePath: "/projects/tools" });
    const activate = vi.fn(() => true);
    expect(openLocalTaskById("sess_9", activate)).toBe(true);
    expect(activate).toHaveBeenCalledWith("/projects/tools", undefined);
    expect(openLocalTaskById("sess_unknown", activate)).toBe(false);
    expect(
      routeRootNavigationLink("anet-one://task?id=sess_unknown", {
        activateTabByPath: activate,
        startNewTask: vi.fn(),
        openSettingsTab: vi.fn(),
      }),
    ).toBe(false);
  });

  it("brings the request into view only when the clicked notice was a request", () => {
    rememberLocalTaskLocation("sess_5", { workspacePath: "/projects/app" });
    rememberLocalRequest("sess_5", "req-1");
    rememberTaskNotification("sess_5", "req-1");
    expect(openLocalTaskById("sess_5", () => true, { focusNotifiedRequest: true })).toBe(true);
    expect(getLocalRequestFocus()).toMatchObject({ taskId: "sess_5", requestId: "req-1" });
    clearLocalRequestFocus();
    // The request was answered, then the task finished and its Done notice was clicked.
    syncLocalRequestsOfTask("sess_5", []);
    rememberTaskNotification("sess_5", null);
    expect(openLocalTaskById("sess_5", () => true, { focusNotifiedRequest: true })).toBe(true);
    expect(getLocalRequestFocus()).toBeNull();
  });

  it("opens the task of a local request link and brings the request into view", () => {
    rememberLocalTaskLocation("sess_6", { workspacePath: "/projects/app" });
    rememberLocalRequest("sess_6", "req-6");
    expect(
      routeRootNavigationLink("anet-one://request?id=req-6", {
        activateTabByPath: () => true,
        startNewTask: vi.fn(),
        openSettingsTab: vi.fn(),
      }),
    ).toBe(true);
    expect(getLocalRequestFocus()).toMatchObject({ taskId: "sess_6", requestId: "req-6" });
  });
});
