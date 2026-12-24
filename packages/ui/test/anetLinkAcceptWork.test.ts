// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ANetInboxComputer, IANetInboxService } from "@anet-one/services";
import { useANetComputerAccept } from "@/anet-link/app/useANetComputerAccept.js";
import type { ANetComputersController } from "@/anet-link/app/useANetComputers.js";
import { useANetInboxPresence } from "@/anet-link/app/useANetInboxPresence.js";
import { mergeComputers } from "@/anet-link/domain/anetPage.js";
import { ANetComputerDetail } from "@/anet-link/ui/ANetComputersSection.js";
import { TooltipProvider } from "@/components/ui/tooltip.js";
import { ANetOneIntlProvider } from "@/i18n/IntlProvider.js";

/* The switch "Accept subtasks from {name}" of the computer panel (ia-spec 2.8.2, D4) through the
   one accept-switch API of the service (listOwnerComputers, setAcceptWork; contract 1.3), and the
   window's presence report, against a fake ANet Inbox service. */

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

const COMPUTERS_CONTROLLER: ANetComputersController = {
  load: { kind: "loading" },
  ownAid: null,
  ownName: null,
  activity: new Map(),
  reload: () => {},
  join: async () => ({ kind: "offline" }),
  addPeer: async () => ({ kind: "offline" }),
  check: async () => {},
  refresh: async () => {},
  remove: async () => ({ kind: "offline" }),
};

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

/** The panel of one computer row, with the page's accept controller (as ANetPage builds it). */
function Panel({
  service,
  upstream,
  remoteControl,
}: {
  service: IANetInboxService;
  upstream: ANetInboxComputer;
  remoteControl: boolean;
}) {
  const accept = useANetComputerAccept(service, true);
  const [row] = mergeComputers([upstream], null, accept.computers);
  return createElement(ANetComputerDetail, {
    row: row!,
    service,
    controller: COMPUTERS_CONTROLLER,
    accept,
    remoteControl,
    onClose: () => {},
  });
}

async function renderPanel(
  service: IANetInboxService,
  upstream: ANetInboxComputer = computer("inbox-2", "Server"),
  remoteControl = false,
): Promise<void> {
  await act(async () =>
    root.render(
      createElement(ANetOneIntlProvider, {
        initialLocale: "en-US",
        children: createElement(TooltipProvider, {
          children: createElement(Panel, { service, upstream, remoteControl }),
        }),
      }),
    ),
  );
  await flush();
}

const panelSwitch = () => {
  const row = document.querySelector('[data-testid="anet-computer-accept"]');
  if (!row) return null;
  return {
    text: row.textContent ?? "",
    control: row.querySelector('[data-testid="anet-computer-accept-switch"]') as HTMLButtonElement,
  };
};

describe("the switch Accept subtasks from {name}", () => {
  const listed = {
    listOwnerComputers: async () => ({
      state: "connected",
      supported: true,
      // The peer is listed too: its panel still has no switch.
      computers: [owner("inbox-2", "Server"), owner("peer-1", "Partner")],
    }),
  };

  it("appears in the panel of the owner's computers that the Inbox lists, off by default", async () => {
    await renderPanel(fakeService(listed));
    const shown = panelSwitch();
    expect(shown).not.toBeNull();
    expect(shown!.text).toContain("Accept subtasks from Server");
    expect(shown!.text).toContain(
      "Agents on Server may start subtasks on this computer. The protections and approvals of this computer still apply.",
    );
    expect(shown!.control.getAttribute("aria-checked")).toBe("false");
    expect(shown!.control.disabled).toBe(false);
  });

  it("is absent for another person's computer", async () => {
    await renderPanel(fakeService(listed), computer("peer-1", "Partner", true));
    expect(panelSwitch()).toBeNull();
  });

  it("is absent with an Inbox older than contract 1.3", async () => {
    await renderPanel(
      fakeService({
        ...listed,
        listOwnerComputers: async () => ({ state: "connected", supported: false, computers: [] }),
      }),
    );
    expect(panelSwitch()).toBeNull();
  });

  it("is absent in the phone's remote control, where the panel only reads", async () => {
    const setAcceptWork = vi.fn();
    await renderPanel(fakeService({ ...listed, setAcceptWork }), undefined, true);
    expect(panelSwitch()).toBeNull();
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
                computer: owner(request.computer, "Server", request.accept),
              },
            });
        }),
    );
    await renderPanel(fakeService({ ...listed, setAcceptWork }));
    await act(async () => panelSwitch()!.control.click());
    expect(setAcceptWork).toHaveBeenCalledWith({ computer: "inbox-2", accept: true });
    expect(panelSwitch()!.control.disabled).toBe(true);
    await act(async () => release!());
    await flush();
    expect(panelSwitch()!.control.disabled).toBe(false);
    expect(panelSwitch()!.control.getAttribute("aria-checked")).toBe("true");
    expect(toastMock).not.toHaveBeenCalled();
  });

  it("says so when the Inbox refuses the change", async () => {
    const setAcceptWork = vi.fn(async () => ({
      state: "connected",
      result: { outcome: "refused", reason: "unknown_computer", detail: null },
    }));
    await renderPanel(fakeService({ ...listed, setAcceptWork }));
    await act(async () => panelSwitch()!.control.click());
    await flush();
    expect(toastMock).toHaveBeenCalledTimes(1);
    expect(String(toastMock.mock.calls[0]![0])).not.toContain("unknown_computer");
    expect(panelSwitch()!.control.getAttribute("aria-checked")).toBe("false");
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
