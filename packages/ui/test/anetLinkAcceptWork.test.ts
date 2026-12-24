// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ANetInboxComputer, IANetInboxService } from "@anet-one/services";
import { useANetInboxPresence } from "@/anet-link/app/useANetInboxPresence.js";
import { ANetComputersSection } from "@/anet-link/ui/ANetComputersSection.js";
import { TooltipProvider } from "@/components/ui/tooltip.js";
import { ANetOneIntlProvider } from "@/i18n/IntlProvider.js";

/* The switch "Accept work from agents on <computer>" in the Computers tab and the window's
   presence report (contract 1.3), against a fake ANet Inbox service. */

const toastMock = vi.hoisted(() => vi.fn());
vi.mock("@/components/ui/toast.js", () => ({ toast: toastMock }));

function computer(aid: string, name: string, peer = false): ANetInboxComputer {
  return { aid, name, added: 1, peer, openTasks: 0, waiting: 0 };
}

function owner(aid: string, name: string, acceptsWork = false) {
  return { aid, name, via: "upstream" as const, acceptsWork, takesWork: true, lastSeen: 5 };
}

/** A service with the given operations; every other operation answers "offline". */
function fakeService(overrides: Record<string, unknown>): IANetInboxService {
  return new Proxy(overrides, {
    get(target, key) {
      if (typeof key !== "string") return undefined;
      if (key in target) return target[key];
      return async () => ({ state: "offline" });
    },
  }) as unknown as IANetInboxService;
}

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  toastMock.mockReset();
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

const flush = async () => {
  for (let index = 0; index < 6; index += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  }
};

async function renderSection(service: IANetInboxService, remoteControl = false): Promise<void> {
  await act(async () =>
    root.render(
      createElement(ANetOneIntlProvider, {
        initialLocale: "en-US",
        children: createElement(TooltipProvider, {
          children: createElement(ANetComputersSection, { service, active: true, remoteControl }),
        }),
      }),
    ),
  );
  await flush();
}

const switches = () =>
  [...container.querySelectorAll('[data-testid="anet-computer-accept-work"]')].map((row) => ({
    text: row.textContent ?? "",
    control: row.querySelector('[role="switch"]') as HTMLButtonElement,
  }));

describe("the switch Accept work from agents", () => {
  const listed = {
    listComputers: async () => ({
      state: "connected",
      supported: true,
      computers: [
        computer("inbox-2", "Server"),
        computer("peer-1", "Partner", true),
        computer("inbox-3", "Laptop"),
      ],
    }),
    listOwnerComputers: async () => ({
      state: "connected",
      supported: true,
      // The peer is listed too: the row still has no switch for it.
      computers: [owner("inbox-2", "Server"), owner("peer-1", "Partner")],
    }),
  };

  it("appears only for the owner's computers that the Inbox lists, off by default", async () => {
    await renderSection(fakeService(listed));
    const shown = switches();
    expect(shown).toHaveLength(1);
    expect(shown[0]!.text).toContain("Accept work from agents on Server");
    expect(shown[0]!.control.getAttribute("aria-checked")).toBe("false");
    expect(shown[0]!.control.disabled).toBe(false);
  });

  it("is absent with an Inbox older than contract 1.3", async () => {
    await renderSection(
      fakeService({
        ...listed,
        listOwnerComputers: async () => ({ state: "connected", supported: false, computers: [] }),
      }),
    );
    expect(switches()).toHaveLength(0);
  });

  it("is read-only in the phone's remote control", async () => {
    const setAcceptWork = vi.fn();
    await renderSection(fakeService({ ...listed, setAcceptWork }), true);
    const [shown] = switches();
    expect(shown!.control.disabled).toBe(true);
    await act(async () => shown!.control.click());
    expect(setAcceptWork).not.toHaveBeenCalled();
  });

  it("is disabled while saving and shows the saved state", async () => {
    let release: (() => void) | undefined;
    const setAcceptWork = vi.fn(
      (request: { computer: string; accept: boolean }) =>
        new Promise((resolve) => {
          release = () =>
            resolve({
              state: "connected",
              result: {
                outcome: "done",
                reason: null,
                detail: null,
                computer: owner(request.computer, "Server", request.accept),
              },
            });
        }),
    );
    await renderSection(fakeService({ ...listed, setAcceptWork }));
    await act(async () => switches()[0]!.control.click());
    expect(setAcceptWork).toHaveBeenCalledWith({ computer: "inbox-2", accept: true });
    expect(switches()[0]!.control.disabled).toBe(true);
    await act(async () => release!());
    await flush();
    expect(switches()[0]!.control.disabled).toBe(false);
    expect(switches()[0]!.control.getAttribute("aria-checked")).toBe("true");
    expect(toastMock).not.toHaveBeenCalled();
  });

  it("says so when the Inbox refuses the change", async () => {
    const setAcceptWork = vi.fn(async () => ({
      state: "connected",
      result: { outcome: "refused", reason: "unknown_computer", detail: null, computer: null },
    }));
    await renderSection(fakeService({ ...listed, setAcceptWork }));
    await act(async () => switches()[0]!.control.click());
    await flush();
    expect(toastMock).toHaveBeenCalledWith("The setting could not be changed.");
    expect(switches()[0]!.control.getAttribute("aria-checked")).toBe("false");
  });
});

describe("the window's presence", () => {
  const session = { workspacePath: "/work/web", sessionId: "s1" };

  function Probe({ service, enabled }: { service: IANetInboxService | null; enabled: boolean }) {
    useANetInboxPresence(service, session, enabled);
    return null;
  }

  it("reports on mount, on visibility and focus changes, and when the page goes away", async () => {
    const reportPresence = vi.fn(async () => ({ ok: true }));
    const service = fakeService({ reportPresence });
    await act(async () => root.render(createElement(Probe, { service, enabled: true })));
    expect(reportPresence).toHaveBeenCalledTimes(1);
    expect(reportPresence.mock.calls[0]![0]).toMatchObject({
      window: expect.stringMatching(/^w-/u),
      visible: true,
      session,
    });
    await act(async () => document.dispatchEvent(new Event("visibilitychange")));
    await act(async () => window.dispatchEvent(new Event("focus")));
    await act(async () => window.dispatchEvent(new Event("blur")));
    expect(reportPresence).toHaveBeenCalledTimes(4);
    await act(async () => window.dispatchEvent(new Event("pagehide")));
    expect(reportPresence.mock.calls.at(-1)![0]).toMatchObject({
      visible: false,
      focused: false,
      session: null,
    });
  });

  it("reports nothing when disabled (remote control) or without the service", async () => {
    const reportPresence = vi.fn(async () => ({ ok: true }));
    await act(async () =>
      root.render(
        createElement(Probe, { service: fakeService({ reportPresence }), enabled: false }),
      ),
    );
    await act(async () => document.dispatchEvent(new Event("visibilitychange")));
    await act(async () => window.dispatchEvent(new Event("pagehide")));
    await act(async () => root.render(createElement(Probe, { service: null, enabled: true })));
    await act(async () => window.dispatchEvent(new Event("focus")));
    expect(reportPresence).not.toHaveBeenCalled();
  });
});
