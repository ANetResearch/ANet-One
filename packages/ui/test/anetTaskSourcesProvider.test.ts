// @vitest-environment jsdom
import { act, createElement, memo, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ServiceProvider } from "@/hooks/useServices.js";
import { TooltipProvider } from "@/components/ui/tooltip.js";
import { ANetOneIntlProvider } from "@/i18n/IntlProvider.js";
import { ANetTaskSourcesProvider, useANetTaskSources } from "@/task-list/index.js";
import { ANetTasksPage } from "@/anet-link/ui/ANetTasksPage.js";
import { clearANetTasksTarget, requestANetTasksOpen } from "@/anet-link/app/anetPageNavigation.js";

/*
 * The window's task sources (ia-spec 2.4.3): read once for the window, and a consumer re-renders
 * only when an answer changed. Without an Inbox nothing but the status and the panel is read; the
 * Tasks view closes its selection when it leaves, so a task of another computer is no longer read.
 */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const SERVER = { aid: `bafy${"s".repeat(55)}`, name: "Server", peer: false };

describe("the window's task sources", () => {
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
    clearANetTasksTarget();
    vi.useRealTimers();
  });

  function counter() {
    const calls: Record<string, number> = {};
    return {
      calls,
      count: (name: string) => {
        calls[name] = (calls[name] ?? 0) + 1;
      },
    };
  }

  async function mountConsumer(service: unknown) {
    let renders = 0;
    const Consumer = memo(function Consumer() {
      useANetTaskSources();
      renders += 1;
      return null;
    });
    await act(async () =>
      root.render(
        createElement(ServiceProvider, {
          services: { anetInboxService: service } as never,
          children: createElement(ANetTaskSourcesProvider, { children: createElement(Consumer) }),
        }),
      ),
    );
    return () => renders;
  }

  for (const offline of ["unsupported", "not-installed"] as const) {
    it(`reads no sessions and re-renders nothing without an Inbox (${offline})`, async () => {
      const { calls, count } = counter();
      const service = new Proxy(
        {
          readStoredSessions: async () => ({ sessions: [], syncedAt: null }),
          onDidChangePanel: () => ({ dispose() {} }),
          onDidRequestAttention: () => ({ dispose() {} }),
        } as Record<string, unknown>,
        {
          get(target, key: string) {
            if (key in target) return target[key];
            if (key === "then") return undefined;
            return async () => {
              count(key);
              return { state: offline };
            };
          },
        },
      );
      const renders = await mountConsumer(service);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(3_000);
      });
      const before = renders();
      for (let i = 0; i < 12; i += 1) {
        await act(async () => {
          await vi.advanceTimersByTimeAsync(5_000);
        });
      }
      expect(renders() - before).toBe(0);
      expect(calls.listSessions ?? 0).toBe(0);
      expect(calls.listDevices ?? 0).toBe(0);
    });
  }

  it("re-renders nothing while a connected Inbox answers the same", async () => {
    const { calls, count } = counter();
    const service = {
      getStatus: async () => {
        count("getStatus");
        return { state: "connected", inbox: { aid: "a", name: "Mac" } };
      },
      listDevices: async () => {
        count("listDevices");
        return { state: "connected", devices: [] };
      },
      getPanel: async () => ({ state: "connected", panel: { asks: [], upstreams: [] } }),
      listTasks: async () => ({ state: "connected", supported: true, tasks: [] }),
      listRemoteTasks: async () => ({
        state: "connected",
        supported: true,
        computers: [],
        tasks: [],
      }),
      listSessions: async () => ({
        state: "connected",
        supported: true,
        sessions: [],
        reason: null,
      }),
      readStoredSessions: async () => ({ sessions: [], syncedAt: null }),
      onDidChangePanel: () => ({ dispose() {} }),
      onDidRequestAttention: () => ({ dispose() {} }),
    };
    const renders = await mountConsumer(service);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3_000);
    });
    const before = renders();
    for (let i = 0; i < 60; i += 1) {
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1_000);
      });
    }
    expect(renders() - before).toBe(0);
    expect(calls.listDevices ?? 0).toBe(0);
  });

  it("stops reading a task of another computer once the Tasks view leaves", async () => {
    const { calls, count } = counter();
    const now = Math.floor(Date.now() / 1000);
    const session = {
      id: "s-remote",
      thread: "",
      app: "anet-one",
      agent: null,
      host: null,
      label: "proj",
      title: "Remote task",
      state: "working",
      started: now - 100,
      updated: now - 10,
      turns: 1,
      task: null,
      waiting: [],
      last: null,
      transcript: false,
      resumable: false,
    };
    const base: Record<string, unknown> = {
      getStatus: async () => ({ state: "connected", inbox: { aid: "a", name: "Mac" } }),
      getPanel: async () => ({ state: "connected", panel: { asks: [], upstreams: [] } }),
      listTasks: async () => ({ state: "connected", supported: true, tasks: [] }),
      listRemoteTasks: async () => ({
        state: "connected",
        supported: true,
        computers: [SERVER],
        tasks: [],
      }),
      listSessions: async ({ computer }: { computer?: string }) => ({
        state: "connected",
        supported: true,
        sessions: computer ? [session] : [],
        reason: null,
      }),
      readStoredSessions: async () => ({ sessions: [], syncedAt: null }),
      readStoredSession: async () => ({ detail: null }),
      getSession: async () => {
        count("getSession");
        return { state: "connected", detail: { session, turns: [], more: false }, reason: null };
      },
      onDidChangePanel: () => ({ dispose() {} }),
      onDidRequestAttention: () => ({ dispose() {} }),
    };
    const service = new Proxy(base, {
      get(target, key: string) {
        if (key in target) return target[key];
        if (key === "then") return undefined;
        return async () => ({ state: "unavailable", reason: "x", detail: "" });
      },
    });
    let setShown: (value: boolean) => void = () => {};
    function Shell() {
      const [shown, set] = useState(true);
      setShown = set;
      return shown
        ? createElement(ANetTasksPage, {
            service: service as never,
            active: true,
            layout: "detail",
          })
        : null;
    }
    await act(async () =>
      root.render(
        createElement(ServiceProvider, {
          services: { anetInboxService: service } as never,
          children: createElement(ANetOneIntlProvider, {
            initialLocale: "en-US",
            children: createElement(TooltipProvider, {
              children: createElement(ANetTaskSourcesProvider, { children: createElement(Shell) }),
            }),
          }),
        }),
      ),
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_000);
    });
    await act(async () => requestANetTasksOpen({ computer: SERVER.aid, session: "s-remote" }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2_000);
    });
    expect(calls.getSession ?? 0).toBeGreaterThan(0);
    await act(async () => setShown(false));
    const atClose = calls.getSession ?? 0;
    for (let i = 0; i < 60; i += 1) {
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1_000);
      });
    }
    expect((calls.getSession ?? 0) - atClose).toBe(0);
  });
});
