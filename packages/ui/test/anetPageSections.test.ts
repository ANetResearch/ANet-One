// @vitest-environment jsdom
import { act, createElement, useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const toasts = vi.hoisted(() => [] as string[]);
// The QR code is drawn without waiting for real I/O, so fake timers drive the dialog.
vi.mock("qrcode", () => ({
  default: { toDataURL: async () => "data:image/png;base64,AAAA" },
}));
vi.mock("@/components/ui/toast.js", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/components/ui/toast.js")>()),
  toast: (message: string) => {
    toasts.push(message);
    return toasts.length;
  },
}));
import type {
  ANetInboxComputer,
  ANetInboxOwnerComputer,
  ANetInboxDevice,
  ANetInboxGrant,
  ANetInboxIdentity,
  ANetLocalDeviceSummary,
  IANetInboxService,
} from "@/anet-link/contract.js";
import {
  addANetPageOpenListener,
  addANetSettingsOpenListener,
  addANetTasksOpenListener,
  addNewTaskOnListener,
  addShowComputerTasksListener,
  clearANetPairRequest,
  getANetPageSection,
  getANetPairRequest,
  requestANetPageOpen,
  requestNewTaskOn,
  requestShowComputerTasks,
  selectANetPageSection,
} from "@/anet-link/app/anetPageNavigation.js";
import {
  ANET_PAIRING_MINUTES,
  COMPUTER_PRESENCE_ACTIVE_S,
  anetDetailRefusalMessageId,
  anetSetupStateOf,
  computerStateOf,
  deviceAccessOf,
  mergeComputers,
  pairingMinutesLeft,
  thisComputerSummaryOf,
} from "@/anet-link/domain/anetPage.js";
import { mergeDevices, newlyPairedPhoneOf } from "@/anet-link/domain/devices.js";
import {
  ANET_OVERVIEW_SECTION,
  ANET_PAGE_SECTIONS,
  anetPageDestinationOf,
  anetPageSectionElementId,
} from "@/anet-link/domain/sections.js";
import { anetLinkNextMessagesEnUS } from "@/anet-link/messages/next/en-US.js";
import { anetLinkNextMessagesZhCN } from "@/anet-link/messages/next/zh-CN.js";
import { ANetPage } from "@/anet-link/ui/ANetPage.js";
import { ANetPairDialog } from "@/anet-link/ui/ANetPairDialog.js";
import { TooltipProvider } from "@/components/ui/tooltip.js";
import { ANetOneIntlProvider } from "@/i18n/IntlProvider.js";

/* The ANet page (ia-spec 2.8): the mapping of old section ids, the merged lists and the page. */

const NOW = 1_765_000_000;

function device(overrides: Partial<ANetInboxDevice> = {}): ANetInboxDevice {
  return {
    aid: "phone.aid",
    kind: "phone",
    name: "Phone",
    added: NOW - 86_400,
    lastSeen: NOW - 60,
    registeredBy: "local",
    maxRisk: 2,
    ...overrides,
  };
}

function local(overrides: Partial<ANetLocalDeviceSummary> = {}): ANetLocalDeviceSummary {
  return {
    id: "card-1",
    aid: "card.aid",
    kind: "card",
    name: "Desk card",
    online: true,
    lastSeen: NOW - 30,
    pairedAt: NOW - 3_600,
    ...overrides,
  };
}

function computer(overrides: Partial<ANetInboxComputer> = {}): ANetInboxComputer {
  return {
    aid: "studio.aid",
    name: "Studio",
    added: NOW - 7_200,
    peer: false,
    openTasks: 0,
    waiting: 0,
    ...overrides,
  };
}

function accept(overrides: Partial<ANetInboxOwnerComputer> = {}): ANetInboxOwnerComputer {
  return {
    aid: "studio.aid",
    name: "Studio",
    via: "upstream",
    acceptsWork: true,
    takesWork: true,
    lastSeen: NOW - 300,
    ...overrides,
  };
}

describe("where an old section id leads (ia-spec 2.8.5)", () => {
  afterEach(() => {
    selectANetPageSection(ANET_OVERVIEW_SECTION);
  });

  it("maps every row of the table", () => {
    for (const section of ["overview", "computers", "collaborators", "devices"]) {
      expect(anetPageDestinationOf(section)).toEqual({ kind: "page", section });
    }
    expect(anetPageDestinationOf("tasks")).toEqual({ kind: "needs-you" });
    expect(anetPageDestinationOf("routing")).toEqual({ kind: "settings", page: "anetDelivery" });
    expect(anetPageDestinationOf("services")).toEqual({ kind: "settings", page: "anetServices" });
    expect(anetPageDestinationOf("models")).toEqual({ kind: "settings", page: "anetServices" });
    expect(anetPageDestinationOf("components")).toEqual({
      kind: "settings",
      page: "anetComponents",
    });
    expect(anetPageDestinationOf("data")).toEqual({ kind: "settings", page: "anetDiagnostics" });
    expect(anetPageDestinationOf("diagnostics")).toEqual({
      kind: "settings",
      page: "anetDiagnostics",
    });
    expect(anetPageDestinationOf("pair")).toEqual({ kind: "pair" });
    // Ids that name inherited properties of a plain object are unknown ids too.
    for (const unknown of [
      undefined,
      "",
      "approvals",
      "Not A Section",
      "../x",
      "constructor",
      "hasownproperty",
      "tostring",
    ]) {
      expect(anetPageDestinationOf(unknown)).toEqual({ kind: "page", section: null });
    }
  });

  it("names the four sections of the page in order, each with an element to scroll to", () => {
    expect(ANET_PAGE_SECTIONS).toEqual(["overview", "computers", "devices", "collaborators"]);
    expect(anetPageSectionElementId("devices")).toBe("anet-page-devices");
  });

  it("opens the page, Needs you or Settings for each request", () => {
    const page = vi.fn();
    const tasks = vi.fn();
    const settings: string[] = [];
    const stops = [
      addANetPageOpenListener(page),
      addANetTasksOpenListener(tasks),
      addANetSettingsOpenListener((target) => settings.push(target)),
    ];
    requestANetPageOpen("collaborators");
    expect(page).toHaveBeenCalledTimes(1);
    expect(getANetPageSection()).toBe("collaborators");
    requestANetPageOpen("tasks");
    expect(tasks).toHaveBeenCalledTimes(1);
    for (const section of ["routing", "services", "models", "components", "data", "diagnostics"]) {
      requestANetPageOpen(section);
    }
    expect(settings).toEqual([
      "anetDelivery",
      "anetServices",
      "anetServices",
      "anetComponents",
      "anetDiagnostics",
      "anetDiagnostics",
    ]);
    expect(page).toHaveBeenCalledTimes(1);
    // An unknown id opens the page as it was.
    requestANetPageOpen("approvals");
    expect(page).toHaveBeenCalledTimes(2);
    requestANetPageOpen("constructor");
    expect(page).toHaveBeenCalledTimes(3);
    expect(settings).toHaveLength(6);
    expect(getANetPageSection()).toBe("collaborators");
    // pair opens the page (with Pair a device, which the page opens); the section stays.
    requestANetPageOpen("pair");
    expect(page).toHaveBeenCalledTimes(4);
    expect(getANetPageSection()).toBe("collaborators");
    expect(getANetPairRequest()).toBeGreaterThan(0);
    clearANetPairRequest(getANetPairRequest());
    expect(getANetPairRequest()).toBe(0);
    for (const stop of stops) stop();
  });
});

describe("links out of the computer panel", () => {
  it("are offered only while someone takes them", () => {
    const target = { aid: "studio.aid", name: "Studio" };
    expect(requestNewTaskOn(target)).toBe(false);
    expect(requestShowComputerTasks(target)).toBe(false);
    const taken: unknown[] = [];
    const stopNew = addNewTaskOnListener((value) => taken.push(["new", value]));
    const stopShow = addShowComputerTasksListener((value) => taken.push(["show", value]));
    expect(requestNewTaskOn(target)).toBe(true);
    expect(requestShowComputerTasks(target)).toBe(true);
    stopNew();
    stopShow();
    expect(requestNewTaskOn(target)).toBe(false);
    expect(taken).toEqual([
      ["new", target],
      ["show", target],
    ]);
  });
});

describe("devices merge", () => {
  it("keeps one row per device id", () => {
    const rows = mergeDevices(
      [
        device(),
        device({ aid: "card.aid", kind: "card", name: "Card (Inbox)", lastSeen: NOW - 600 }),
        device({ aid: "phone.aid", name: "Duplicate" }),
        device({ aid: "desk.aid", kind: "desktop", name: "Desk" }),
        device({ aid: "reg.aid", kind: "registrar", name: "Mac" }),
      ],
      [local(), local({ id: "card-2", aid: "", name: "Spare card", lastSeen: null })],
    );
    expect(rows.map((row) => row.key)).toEqual(["phone.aid", "card.aid", "local:card-2"]);
    const card = rows[1]!;
    // The local core's name and the later contact win; both sources are kept.
    expect(card.name).toBe("Desk card");
    expect(card.lastSeen).toBe(NOW - 30);
    expect(card.inbox?.aid).toBe("card.aid");
    expect(card.local?.id).toBe("card-1");
    expect(card.pairedAt).toBe(NOW - 86_400);
    expect(new Set(rows.map((row) => row.key)).size).toBe(rows.length);
  });

  it("lists phones, then cards, then others, by name", () => {
    const rows = mergeDevices(
      [
        device({ aid: "x.aid", kind: "watch", name: "Watch" }),
        device({ aid: "b.aid", kind: "card", name: "B card" }),
        device({ aid: "z.aid", name: "Z phone" }),
        device({ aid: "a.aid", kind: "card", name: "A card" }),
      ],
      null,
    );
    expect(rows.map((row) => [row.kind, row.name])).toEqual([
      ["phone", "Z phone"],
      ["card", "A card"],
      ["card", "B card"],
      ["other", "Watch"],
    ]);
  });

  it("finds the phone that paired while the dialog was open", () => {
    const before = new Set(["phone.aid"]);
    expect(newlyPairedPhoneOf(before, [device()])).toBeNull();
    expect(
      newlyPairedPhoneOf(before, [
        device(),
        device({ aid: "card.aid", kind: "card" }),
        device({ aid: "new.aid", name: "New phone" }),
      ])?.name,
    ).toBe("New phone");
  });
});

describe("computers", () => {
  it("merges joined Inboxes, desktops of the group and the accept switch", () => {
    const rows = mergeComputers(
      [computer({ openTasks: 2 }), computer({ aid: "peer.aid", name: "Alex", peer: true })],
      [device(), device({ aid: "studio.aid", kind: "desktop", lastSeen: NOW - 10 })].concat(
        device({ aid: "mini.aid", kind: "desktop", name: "Mini", lastSeen: null }),
      ),
      [
        accept(),
        accept({ aid: "peer.aid", name: "Alex" }),
        accept({ aid: "mini.aid", via: "device", name: "Mini" }),
      ],
    );
    expect(rows.map((row) => row.aid)).toEqual(["mini.aid", "studio.aid", "peer.aid"]);
    const studio = rows[1]!;
    expect(studio.upstream?.aid).toBe("studio.aid");
    expect(studio.device?.kind).toBe("desktop");
    expect(studio.accept?.acceptsWork).toBe(true);
    expect(studio.lastSeen).toBe(NOW - 10);
    expect(studio.working).toBe(2);
    // Another person's computer has no accept switch.
    expect(rows[2]!.accept).toBeNull();
    expect(rows[0]!.upstream).toBeNull();
    expect(rows[0]!.accept?.via).toBe("device");
  });

  it("lists only desktops, and never this computer itself", () => {
    const rows = mergeComputers(
      [computer(), computer({ aid: "this.aid", name: "Workstation" })],
      [
        device({ aid: "reg.aid", kind: "registrar", name: "ANet Local" }),
        device({ aid: "this.aid", kind: "desktop", name: "Workstation" }),
        device({ aid: "mini.aid", kind: "desktop", name: "Mini" }),
      ],
      null,
      "this.aid",
    );
    expect(rows.map((row) => row.aid)).toEqual(["mini.aid", "studio.aid"]);
    // A registrar is not one of the owner's devices either.
    expect(
      mergeDevices([device({ aid: "reg.aid", kind: "registrar" }), device()], null).map(
        (row) => row.key,
      ),
    ).toEqual(["phone.aid"]);
  });

  it("has no accept switch with an Inbox older than 0.4", () => {
    const rows = mergeComputers([computer()], null, null);
    expect(rows[0]!.accept).toBeNull();
  });

  it("shows a state word only when it is known", () => {
    expect(computerStateOf({ lastSeen: null }, null)).toBeNull();
    expect(computerStateOf({ lastSeen: NOW }, null)).toEqual({ kind: "last-seen", at: NOW });
    expect(
      computerStateOf({ lastSeen: NOW }, {
        outcome: "reachable",
        version: "0.4.0",
        reason: null,
        detail: null,
      } as never),
    ).toEqual({ kind: "connected" });
    expect(
      computerStateOf({ lastSeen: NOW }, {
        outcome: "refused",
        reason: "timeout",
        detail: null,
      } as never),
    ).toEqual({ kind: "not-responding", since: NOW });
  });

  it("reads Connected from the contract 1.3 presence of a recent contact", () => {
    // A contact younger than the presence window (180 s) reads as Connected.
    expect(computerStateOf({ lastSeen: NOW - 60 }, null, NOW)).toEqual({ kind: "connected" });
    expect(computerStateOf({ lastSeen: NOW - COMPUTER_PRESENCE_ACTIVE_S + 1 }, null, NOW)).toEqual({
      kind: "connected",
    });
    // An older contact is the last contact, never Not responding: a quiet computer has not failed.
    expect(computerStateOf({ lastSeen: NOW - COMPUTER_PRESENCE_ACTIVE_S }, null, NOW)).toEqual({
      kind: "last-seen",
      at: NOW - COMPUTER_PRESENCE_ACTIVE_S,
    });
    expect(computerStateOf({ lastSeen: null }, null, NOW)).toBeNull();
    // A failed check during the page's life still wins: Not responding since the last contact.
    expect(
      computerStateOf(
        { lastSeen: NOW - 60 },
        {
          outcome: "refused",
          reason: "timeout",
          detail: null,
        } as never,
        NOW,
      ),
    ).toEqual({ kind: "not-responding", since: NOW - 60 });
  });

  it("names the refusals of the accept switch in words", () => {
    expect(anetDetailRefusalMessageId("not_supported")).toBe("anetDetail.refusal.unsupported");
    expect(anetDetailRefusalMessageId("unsupported")).toBe("anetDetail.refusal.unsupported");
    expect(anetDetailRefusalMessageId("unknown_computer")).toBe(
      "anetDetail.refusal.unknown_computer",
    );
  });

  it("counts devices and the grants in force for This computer", () => {
    const grants = [{ state: "active" }, { state: "expired" }, { state: "active" }] as Pick<
      ANetInboxGrant,
      "state"
    >[];
    expect(thisComputerSummaryOf(3, grants)).toEqual({ devices: 3, collaborators: 2 });
    expect(thisComputerSummaryOf(0, null)).toEqual({ devices: 0, collaborators: 0 });
  });
});

describe("what a device receives and may read", () => {
  const switches = (
    on: Partial<Record<"decisions" | "lifecycle" | "progress" | "conversation", boolean>>,
  ) => ({
    decisions: false,
    lifecycle: false,
    progress: false,
    conversation: false,
    ...on,
  });

  it("follows the routing access of its class", () => {
    const routing = {
      classes: {
        phone: switches({ decisions: true, lifecycle: true, conversation: true }),
        card: switches({ decisions: true, progress: true }),
        desktop: switches({}),
      },
    };
    expect(deviceAccessOf("phone", routing)).toEqual({
      receives: ["requests", "results"],
      canRead: ["taskList", "conversations"],
    });
    expect(deviceAccessOf("card", routing)).toEqual({
      receives: ["requests", "notices"],
      canRead: [],
    });
    expect(deviceAccessOf("other", routing)).toEqual({ receives: [], canRead: [] });
  });

  it("uses the Inbox defaults without routing", () => {
    expect(deviceAccessOf("phone", null)).toEqual({
      receives: ["requests", "results"],
      canRead: ["taskList"],
    });
    expect(deviceAccessOf("card", null)).toEqual({ receives: ["requests"], canRead: [] });
  });
});

describe("setup states and pairing", () => {
  it("maps the connection to the states of ia-spec 2.8.4", () => {
    expect(anetSetupStateOf("connected")).toBe("ready");
    expect(anetSetupStateOf("checking")).toBe("checking");
    expect(anetSetupStateOf("not-installed")).toBe("not-set-up");
    expect(anetSetupStateOf("unsupported")).toBe("unavailable");
    expect(anetSetupStateOf("unavailable")).toBe("not-responding");
  });

  it("counts whole minutes left of the pairing code", () => {
    expect(ANET_PAIRING_MINUTES).toBe(10);
    expect(pairingMinutesLeft(NOW + 600, NOW)).toBe(10);
    expect(pairingMinutesLeft(NOW + 61, NOW)).toBe(2);
    expect(pairingMinutesLeft(NOW + 1, NOW)).toBe(1);
    expect(pairingMinutesLeft(NOW, NOW)).toBe(0);
    expect(pairingMinutesLeft(NOW - 5, NOW)).toBe(0);
  });
});

describe("copy of ia-spec 6.7", () => {
  it("is complete in Simplified Chinese and restrained in English", () => {
    expect(Object.keys(anetLinkNextMessagesZhCN).sort()).toEqual(
      Object.keys(anetLinkNextMessagesEnUS).sort(),
    );
    expect(anetLinkNextMessagesEnUS["anetPair.paired"]).toBe("{name} is paired.");
    for (const text of Object.values(anetLinkNextMessagesEnUS)) {
      expect(text).not.toMatch(/!/);
      // Terms that everyday copy never uses (ia-spec 1.2).
      expect(text).not.toMatch(/\b(node|Inbox|peer|upstream|offline|online)\b/i);
    }
    for (const text of Object.values(anetLinkNextMessagesZhCN)) {
      // "最后在线" is the frozen label of 6.7; "离线" as a state is not.
      expect(text).not.toMatch(/您|节点|离线|！/);
    }
  });

  it("explains every refusal in words, never with the Inbox's code", () => {
    for (const reason of [
      "unknown_device",
      "unknown_computer",
      "not_writer",
      "remote_read_only",
      "unsupported",
      "node_unavailable",
      "node_refused",
    ]) {
      const id = anetDetailRefusalMessageId(reason);
      expect(id).toBe(`anetDetail.refusal.${reason}`);
      expect(anetLinkNextMessagesEnUS[id]).toBeDefined();
      expect(anetLinkNextMessagesEnUS[id]).not.toContain(reason);
    }
    for (const reason of [null, "bad_request", "constructor"]) {
      expect(anetDetailRefusalMessageId(reason)).toBe("anetDetail.refusal.other");
    }
    expect(anetLinkNextMessagesEnUS["anetDetail.refusal.other"]).not.toMatch(/\{/);
  });
});

// ---------------------------------------------------------------- the page

const IDENTITY: ANetInboxIdentity = {
  aid: "this.aid",
  name: "Workstation",
  version: "0.4.0",
  nodeUp: true,
  nodeVersion: "0.4.0",
  pendingAsks: 0,
  devices: 1,
  contract: "1.2",
  features: [],
};

function pageService(overrides: Record<string, unknown> = {}): IANetInboxService {
  const base: Record<string, unknown> = {
    getStatus: async () => ({ state: "connected", inbox: IDENTITY }),
    listDevices: async () => ({ state: "connected", devices: [device()] }),
    getPanel: async () => {
      throw new Error("the ANet page does not read the panel");
    },
    onDidChangePanel: () => ({ dispose: () => {} }),
    listComputers: async () => ({ state: "connected", supported: true, computers: [computer()] }),
    listGrants: async () => ({ state: "connected", supported: true, grants: [] }),
    listOwnerComputers: async () => ({
      state: "connected",
      supported: true,
      computers: [accept()],
    }),
    getRouting: async () => ({ state: "not-installed" }),
  };
  return { ...base, ...overrides } as unknown as IANetInboxService;
}

function grant(overrides: Partial<ANetInboxGrant> = {}): ANetInboxGrant {
  return {
    id: "grant-1",
    aid: "alex.aid",
    label: "Alex",
    threads: ["reports"],
    may: ["task"],
    until: NOW + 86_400,
    created: NOW - 86_400,
    revoked: null,
    state: "active",
    ...overrides,
  };
}

/** The window is wide (the panel beside the page) unless a test makes it narrow. */
let wideWindow = true;

function stubMatchMedia(): void {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("min-width") ? wideWindow : false,
    addEventListener() {},
    removeEventListener() {},
  }));
}

describe("the ANet page", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    wideWindow = true;
    toasts.length = 0;
    stubMatchMedia();
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    clearANetPairRequest(getANetPairRequest());
    vi.unstubAllGlobals();
  });

  const flush = async () => {
    for (let index = 0; index < 6; index += 1) {
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
      });
    }
  };

  const render = async (service: IANetInboxService, props: Record<string, unknown> = {}) => {
    await act(async () =>
      root.render(
        createElement(ANetOneIntlProvider, {
          initialLocale: "en-US",
          children: createElement(TooltipProvider, {
            children: createElement(ANetPage, { service, active: true, ...props }),
          }),
        }),
      ),
    );
    await flush();
  };

  // Dialogs and the narrow sheet render in a portal outside the container.
  const byTestId = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
  const click = async (id: string) => {
    const element = byTestId(id);
    expect(element, id).not.toBeNull();
    await act(async () => element?.click());
    await flush();
  };

  it("has no tabs and the four sections", async () => {
    await render(pageService());
    expect(container.querySelector('[role="tablist"]')).toBeNull();
    const ids = [...container.querySelectorAll("section[id^='anet-page-']")].map(
      (section) => section.id,
    );
    expect(ids).toEqual([
      "anet-page-overview",
      "anet-page-computers",
      "anet-page-devices",
      "anet-page-collaborators",
    ]);
    expect(byTestId("anet-pair")?.textContent).toContain("Pair a device");
    expect(byTestId("anet-stale")).toBeNull();
    expect(container.querySelectorAll('[data-testid="anet-device"]').length).toBe(1);
  });

  it("shows the accept switch only with ANet Inbox 0.4", async () => {
    await render(pageService());
    const row = container.querySelector<HTMLButtonElement>('[data-testid="anet-computer"]');
    await act(async () => row?.click());
    await flush();
    expect(byTestId("anet-computer-detail")).not.toBeNull();
    expect(byTestId("anet-computer-accept")?.textContent).toContain("Accept subtasks from Studio");

    await act(async () => root.unmount());
    root = createRoot(container);
    await render(
      pageService({
        listOwnerComputers: async () => ({ state: "connected", supported: false, computers: [] }),
      }),
    );
    const older = container.querySelector<HTMLButtonElement>('[data-testid="anet-computer"]');
    await act(async () => older?.click());
    await flush();
    expect(byTestId("anet-computer-detail")).not.toBeNull();
    expect(byTestId("anet-computer-accept")).toBeNull();
  });

  it("shows the setup states of ia-spec 2.8.4", async () => {
    const offline = (state: string) => async () => ({ state });
    await render(
      pageService({ getStatus: offline("not-installed"), listDevices: offline("not-installed") }),
      { sections: { setUp: async () => true } },
    );
    expect(byTestId("anet-setup")?.getAttribute("data-state")).toBe("not-set-up");
    expect(byTestId("anet-setup-action")?.textContent).toContain("Set up ANet");
    expect(byTestId("anet-pair")).toBeNull();

    await act(async () => root.unmount());
    root = createRoot(container);
    await render(
      pageService({ getStatus: offline("unsupported"), listDevices: offline("unsupported") }),
    );
    expect(byTestId("anet-setup")?.getAttribute("data-state")).toBe("windows");
    expect(byTestId("anet-setup-action")).toBeNull();
  });

  it("keeps the last content when the Inbox stops answering", async () => {
    vi.useFakeTimers({
      toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"],
    });
    try {
      let answering = true;
      const unavailable = { state: "unavailable", reason: "timeout", detail: "timeout" };
      await act(async () =>
        root.render(
          createElement(ANetOneIntlProvider, {
            initialLocale: "en-US",
            children: createElement(TooltipProvider, {
              children: createElement(ANetPage, {
                service: pageService({
                  getStatus: async () =>
                    answering ? { state: "connected", inbox: IDENTITY } : unavailable,
                  listDevices: async () =>
                    answering ? { state: "connected", devices: [device()] } : unavailable,
                  listGrants: async () =>
                    answering
                      ? { state: "connected", supported: true, grants: [grant()] }
                      : unavailable,
                  listComputers: async () =>
                    answering
                      ? { state: "connected", supported: true, computers: [computer()] }
                      : unavailable,
                }),
                active: true,
              }),
            }),
          }),
        ),
      );
      await act(async () => {
        await vi.advanceTimersByTimeAsync(100);
      });
      expect(container.textContent).toContain("Workstation");
      expect(container.textContent).toContain("Phone");
      expect(byTestId("anet-stale")).toBeNull();
      expect(byTestId("anet-this-computer-row")?.textContent).toContain("1 collaborator");
      // The collaborator's panel is open when the Inbox stops answering.
      await act(async () => byTestId("anet-grant")?.click());
      expect(byTestId("anet-collaborator-detail")).not.toBeNull();
      answering = false;
      await act(async () => {
        await vi.advanceTimersByTimeAsync(30_000);
      });
      expect(byTestId("anet-page")?.getAttribute("data-connection")).toBe("unavailable");
      expect(byTestId("anet-stale")).not.toBeNull();
      expect(container.textContent).toContain("Workstation");
      expect(container.querySelectorAll('[data-testid="anet-device"]').length).toBe(1);
      // The grants, the summary and the open panel stay as last read.
      expect(container.querySelectorAll('[data-testid="anet-grant"]').length).toBe(1);
      expect(byTestId("anet-this-computer-row")?.textContent).toContain("1 collaborator");
      expect(byTestId("anet-collaborator-detail")).not.toBeNull();
      expect(container.querySelectorAll('[data-testid="anet-computer"]').length).toBe(1);
      expect(container.textContent).not.toContain("Loading");
      // Content that may be stale is not changed: no pairing.
      expect(byTestId("anet-pair")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("merges the local core's devices into Devices", async () => {
    function Reader({
      onDevices,
    }: {
      active: boolean;
      onDevices: (devices: readonly ANetLocalDeviceSummary[] | null) => void;
    }) {
      useEffect(() => {
        onDevices([local(), local({ id: "p", aid: "phone.aid", kind: "phone", name: "My phone" })]);
      }, [onDevices]);
      return null;
    }
    await render(pageService(), {
      sections: {
        localDevices: { Reader, renderDetail: () => null, renderCardPairing: null },
      },
    });
    const rows = [...container.querySelectorAll('[data-testid="anet-device"]')];
    expect(rows.map((row) => row.getAttribute("data-source"))).toEqual(["both", "local"]);
    expect(rows[0]!.textContent).toContain("My phone");
  });
  it("says what is not available when nothing was read before ANet stopped answering", async () => {
    const unavailable = async () => ({ state: "unavailable", reason: "timeout", detail: null });
    await render(
      pageService({
        getStatus: unavailable,
        listDevices: unavailable,
        listComputers: unavailable,
        listGrants: unavailable,
        listOwnerComputers: unavailable,
      }),
    );
    expect(byTestId("anet-page")?.getAttribute("data-connection")).toBe("unavailable");
    expect(byTestId("anet-stale")).not.toBeNull();
    for (const id of [
      "anet-this-computer-unavailable",
      "anet-computers-unavailable",
      "anet-devices-unavailable",
      "anet-collaborators-unavailable",
    ]) {
      expect(byTestId(id)?.textContent, id).toBe("Not available while ANet is not responding.");
    }
    // Neither spinners nor the sentences of empty lists, which would not be true.
    expect(container.querySelector('svg[role="status"]')).toBeNull();
    expect(container.textContent).not.toContain("Loading");
    expect(container.textContent).not.toContain("No other computers are linked.");
    expect(container.textContent).not.toContain("No devices are paired.");
    expect(container.textContent).not.toContain("No collaborator holds a grant.");
  });

  it("removes a device after one confirmation", async () => {
    const removeDevice = vi.fn(async () => ({
      state: "connected",
      result: { outcome: "removed" },
    }));
    await render(pageService({ removeDevice }));
    await click("anet-device");
    await click("anet-device-remove");
    expect(byTestId("anet-device-remove-confirm")?.textContent).toContain(
      "Remove Phone? It stops receiving requests and results from this computer.",
    );
    expect(removeDevice).not.toHaveBeenCalled();
    await click("anet-device-remove-confirm-action");
    expect(removeDevice).toHaveBeenCalledWith("phone.aid");
    expect(toasts).toEqual(["Phone was removed."]);
    expect(byTestId("anet-device-detail")).toBeNull();
  });

  it("explains a refused removal in words", async () => {
    const removeDevice = vi.fn(async () => ({
      state: "connected",
      result: { outcome: "refused", reason: "unknown_device", detail: "no device phone.aid" },
    }));
    await render(pageService({ removeDevice }));
    await click("anet-device");
    await click("anet-device-remove");
    await click("anet-device-remove-confirm-action");
    expect(toasts).toEqual(["The device is no longer paired with this computer."]);
    expect(byTestId("anet-device-detail")).not.toBeNull();
  });

  it("removes a computer after one confirmation", async () => {
    const removeComputer = vi.fn(async () => ({
      state: "connected",
      action: { outcome: "done" },
    }));
    const removeDevice = vi.fn();
    await render(pageService({ removeComputer, removeDevice }));
    await click("anet-computer");
    await click("anet-computer-remove");
    expect(byTestId("anet-computer-remove-confirm")?.textContent).toContain(
      "Remove Studio? Its tasks stay on Studio. This computer stops receiving its requests.",
    );
    await click("anet-computer-remove-confirm-action");
    expect(removeComputer).toHaveBeenCalledWith({ aid: "studio.aid" });
    // A joined Inbox that is not a desktop of this group is not a device.
    expect(removeDevice).not.toHaveBeenCalled();
    expect(toasts).toEqual(["Studio was removed."]);
  });

  it("names the computer panel in everyday words and links the switch to its description", async () => {
    await render(pageService());
    await click("anet-computer");
    const panel = byTestId("anet-computer-detail");
    expect(panel?.textContent).toContain("ID");
    expect(panel?.textContent).not.toMatch(/node|Inbox/i);
    const toggle = byTestId("anet-computer-accept-switch");
    const description = document.getElementById(toggle?.getAttribute("aria-describedby") ?? "");
    expect(description?.textContent).toContain("Agents on Studio may start subtasks");
    await click("anet-this-computer-row");
    const status = byTestId("anet-this-computer-detail");
    expect(status?.textContent).toContain("Network");
    expect(status?.textContent).not.toMatch(/node|Inbox/i);
  });

  it("opens Pair a device for anet-one://anet/pair", async () => {
    const openPairing = vi.fn(async () => ({
      state: "connected",
      result: {
        outcome: "open",
        pairing: { text: "anet-inbox:1;code=x", code: "x", expires: NOW + 600, aid: "this.aid" },
      },
    }));
    await render(pageService({ openPairing }));
    expect(byTestId("anet-pair-dialog")).toBeNull();
    await act(async () => requestANetPageOpen("pair"));
    await flush();
    expect(byTestId("anet-pair-dialog")).not.toBeNull();
    expect(getANetPairRequest()).toBe(0);
    expect(openPairing).toHaveBeenCalledWith(ANET_PAIRING_MINUTES);
  });

  it("only opens the page for anet-one://anet/pair on the phone", async () => {
    const openPairing = vi.fn();
    await render(pageService({ openPairing }), { remoteControl: true });
    expect(byTestId("anet-read-only")?.textContent).toBe(
      "Changes to ANet are made on the computer.",
    );
    await act(async () => requestANetPageOpen("pair"));
    await flush();
    expect(byTestId("anet-pair-dialog")).toBeNull();
    expect(getANetPairRequest()).toBe(0);
    expect(openPairing).not.toHaveBeenCalled();
  });

  it("is a modal sheet in the narrow layout and gives focus back to the row", async () => {
    wideWindow = false;
    await render(pageService());
    const row = byTestId("anet-device");
    await act(async () => {
      row?.focus();
      row?.click();
    });
    await flush();
    const sheet = byTestId("anet-device-detail");
    expect(sheet?.getAttribute("data-layout")).toBe("sheet");
    expect(sheet?.getAttribute("role")).toBe("dialog");
    expect(sheet?.contains(document.activeElement)).toBe(true);
    await act(async () => {
      document.activeElement?.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
      );
    });
    await flush();
    expect(byTestId("anet-device-detail")).toBeNull();
    expect(document.activeElement).toBe(row);
  });

  it("is beside the page in a wide window and gives focus back to the row", async () => {
    await render(pageService());
    const row = byTestId("anet-device");
    await act(async () => {
      row?.focus();
      row?.click();
    });
    await flush();
    expect(byTestId("anet-device-detail")?.getAttribute("data-layout")).toBe("side");
    await click("anet-detail-close");
    expect(byTestId("anet-device-detail")).toBeNull();
    expect(document.activeElement).toBe(row);
  });
});

// ---------------------------------------------------------------- Pair a device

describe("Pair a device", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    vi.useFakeTimers({
      toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"],
    });
    vi.setSystemTime(NOW * 1000);
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    vi.useRealTimers();
  });

  const byTestId = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
  const advance = async (ms: number) => {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(ms);
    });
  };

  const pairing = (expires: number) => ({
    state: "connected",
    result: {
      outcome: "open",
      pairing: {
        text: "anet-inbox:1;aid=this.aid;code=123456",
        code: "123456",
        expires,
        aid: "this.aid",
      },
    },
  });

  const render = async (service: Record<string, unknown>, props: Record<string, unknown> = {}) => {
    await act(async () =>
      root.render(
        createElement(ANetOneIntlProvider, {
          initialLocale: "en-US",
          children: createElement(ANetPairDialog, {
            open: true,
            onOpenChange: () => {},
            service: service as unknown as IANetInboxService,
            renderCardPairing: null,
            ...props,
          }),
        }),
      ),
    );
    await advance(50);
  };

  it("shows the code with its expiry, then Show a new code once it has expired", async () => {
    const openPairing = vi
      .fn()
      .mockResolvedValueOnce(pairing(NOW + 60))
      .mockResolvedValueOnce(pairing(NOW + 650));
    await render({
      listDevices: async () => ({ state: "connected", devices: [device()] }),
      openPairing,
    });
    expect(openPairing).toHaveBeenCalledWith(10);
    expect(byTestId("anet-pair-hi")?.textContent).toContain(
      "In ANet Hi, open ANet > Pair a computer and scan this code.",
    );
    expect(byTestId("anet-pair-expiry")?.textContent).toBe("The code expires in 1 minute.");
    expect(byTestId("anet-pair-copy")).not.toBeNull();
    expect(byTestId("anet-pair-new-code")).toBeNull();
    await advance(61_000);
    expect(byTestId("anet-pair-hi")?.getAttribute("data-expired")).toBe("true");
    expect(byTestId("anet-pair-expiry")?.textContent).toBe("The code has expired.");
    expect(byTestId("anet-pair-copy")).toBeNull();
    await act(async () => byTestId("anet-pair-new-code")?.click());
    await advance(50);
    expect(openPairing).toHaveBeenCalledTimes(2);
    expect(byTestId("anet-pair-hi")?.getAttribute("data-expired")).toBe("false");
    expect(byTestId("anet-pair-expiry")?.textContent).toBe("The code expires in 10 minutes.");
  });

  it("says that the phone is paired when it appears in the device list", async () => {
    let devices = [device()];
    await render({
      listDevices: async () => ({ state: "connected", devices }),
      openPairing: async () => pairing(NOW + 600),
    });
    await advance(4_100);
    expect(byTestId("anet-pair-paired")).toBeNull();
    devices = [device(), device({ aid: "card.aid", kind: "card", name: "Card" })];
    await advance(2_100);
    expect(byTestId("anet-pair-paired")).toBeNull();
    devices = [...devices, device({ aid: "new.aid", name: "New phone" })];
    await advance(2_100);
    expect(byTestId("anet-pair-paired")?.textContent).toBe("New phone is paired.");
  });

  it("detects the phone when the device list could not be read at first", async () => {
    let devices: ANetInboxDevice[] | null = null;
    await render({
      listDevices: async () => {
        if (devices === null) throw new Error("busy");
        return { state: "connected", devices };
      },
      openPairing: async () => pairing(NOW + 600),
    });
    expect(byTestId("anet-pair-qr") ?? byTestId("anet-pair-hi")).not.toBeNull();
    devices = [device()];
    await advance(2_100);
    devices = [device(), device({ aid: "new.aid", name: "New phone" })];
    await advance(2_100);
    expect(byTestId("anet-pair-paired")?.textContent).toBe("New phone is paired.");
  });

  it("explains a refusal in words, without the Inbox's code or detail", async () => {
    await render({
      listDevices: async () => ({ state: "connected", devices: [] }),
      openPairing: async () => ({
        state: "connected",
        result: {
          outcome: "refused",
          reason: "not_writer",
          detail: "another program owns this node's service declarations; pair through it",
        },
      }),
    });
    const text = byTestId("anet-pair-failed")?.textContent ?? "";
    expect(text).toContain(
      "A pairing code could not be created: Another ANet program on this computer manages pairing.",
    );
    expect(text).not.toMatch(/not_writer|node/);
  });

  it("stays open and says so while ANet does not answer", async () => {
    await render(
      {
        listDevices: async () => ({ state: "connected", devices: [] }),
        openPairing: async () => pairing(NOW + 600),
      },
      { offline: true },
    );
    expect(byTestId("anet-pair-dialog")).not.toBeNull();
    expect(byTestId("anet-pair-offline")?.textContent).toContain("ANet is not responding.");
  });

  it("offers the ANet Card tab only where the local core pairs cards", async () => {
    const service = {
      listDevices: async () => ({ state: "connected", devices: [] }),
      openPairing: async () => pairing(NOW + 600),
    };
    await render(service);
    expect(byTestId("anet-pair-tabs")).toBeNull();
    await render(service, {
      renderCardPairing: (active: boolean) =>
        createElement("p", { "data-testid": "card-pairing" }, active ? "active" : "idle"),
    });
    expect(byTestId("anet-pair-tab-card")?.textContent).toBe("ANet Card");
    expect(byTestId("anet-pair-tab-hi")).not.toBeNull();
  });
});
