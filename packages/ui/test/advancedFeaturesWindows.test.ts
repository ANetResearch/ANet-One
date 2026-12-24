// @vitest-environment jsdom
import { act, createElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { IServiceAccessor } from "@anet-one/services";
import {
  DEFAULT_ADVANCED_FEATURES,
  settingsPatchChangesWindowSwitches,
  type AdvancedFeatures,
  type AppSettings,
  type IPlatformService,
} from "@anet-one/shared";
import {
  ADVANCED_FEATURES_MIRROR_STORAGE_KEY,
  useAdvancedFeatures,
} from "@/advanced-features/index.js";
import { usePlatform, PlatformProvider } from "@/hooks/usePlatform.js";
import { useSettings } from "@/hooks/useSettingService.js";
import { ServiceProvider } from "@/hooks/useServices.js";

/**
 * The advanced features across windows: a change made in one window reaches the gates of every other
 * window, and a window that opens shows the mirrored switches before its first settings read.
 *
 * Each simulated window has its own setting service (its own Host and its own settings cache) and its
 * own platform; they share one settings file and one main process, as the desktop application does.
 */

const ALL_ON: AdvancedFeatures = {
  codingTools: true,
  agentDetails: true,
  automationDetails: true,
  connections: true,
};

interface FakeWindow {
  readonly services: IServiceAccessor;
  readonly platform: IPlatformService;
  readonly settingsChanged: Set<() => void>;
  release: (() => void) | null;
}

function createDesktop(initial: Partial<AppSettings>) {
  let file: AppSettings = { ...initial } as AppSettings;
  const windows: FakeWindow[] = [];

  function openWindow(options: { holdFirstRead?: boolean } = {}): FakeWindow {
    let hold = options.holdFirstRead === true;
    const win: FakeWindow = {
      settingsChanged: new Set(),
      release: null,
      services: null as unknown as IServiceAccessor,
      platform: null as unknown as IPlatformService,
    };
    const settingService = {
      get: () =>
        hold
          ? new Promise<AppSettings>((resolve) => {
              win.release = () => {
                hold = false;
                resolve({ ...file });
              };
            })
          : Promise.resolve({ ...file }),
      update: async (patch: Partial<AppSettings>) => {
        file = { ...file, ...patch };
      },
    };
    const send = async () => {};
    win.services = {
      settingService,
      botsService: { syncAppRuntimePreferences: send },
      anetOneAgentService: { syncAppRuntimePreferences: send },
      broadcastService: { send },
    } as unknown as IServiceAccessor;
    win.platform = {
      onSettingsChanged: (callback: () => void) => {
        win.settingsChanged.add(callback);
        return () => win.settingsChanged.delete(callback);
      },
      // The main process: syncImmediateAppSettings tells every window to re-read these switches.
      syncAppSettings: (patch: Partial<AppSettings>) => {
        if (!settingsPatchChangesWindowSwitches(patch)) return;
        for (const other of windows) for (const listener of other.settingsChanged) listener();
      },
    } as unknown as IPlatformService;
    windows.push(win);
    return win;
  }

  return { openWindow };
}

function within(win: FakeWindow, child: ReactNode) {
  return createElement(
    PlatformProvider,
    { platform: win.platform },
    createElement(ServiceProvider, { services: win.services, children: child }),
  );
}

let seen: AdvancedFeatures | null = null;
function GateProbe() {
  seen = useAdvancedFeatures();
  return null;
}

let writeSettings: ((patch: Partial<AppSettings>) => Promise<void>) | null = null;
function SettingsPageProbe() {
  usePlatform();
  writeSettings = useSettings().update;
  return null;
}

async function flush() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

describe("advanced features in more than one window", () => {
  const roots: Root[] = [];

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    window.localStorage.clear();
    seen = null;
    writeSettings = null;
  });

  afterEach(async () => {
    for (const root of roots.splice(0)) await act(async () => root.unmount());
  });

  function mount(node: ReactNode) {
    const root = createRoot(document.createElement("div"));
    roots.push(root);
    return act(async () => root.render(node));
  }

  it("updates the gates of a second window after a change made in the first", async () => {
    const desktop = createDesktop({ advancedFeatures: ALL_ON });
    const windowA = desktop.openWindow();
    const windowB = desktop.openWindow();
    await mount(within(windowA, createElement(SettingsPageProbe)));
    await mount(within(windowB, createElement(GateProbe)));
    await flush();
    expect(seen).toMatchObject({ agentDetails: true, connections: true });

    await act(async () => writeSettings?.({ advancedFeatures: DEFAULT_ADVANCED_FEATURES }));
    await flush();
    // Coding tools follows the interface mode (no store here: coding); the others follow the file.
    expect(seen).toEqual({ ...DEFAULT_ADVANCED_FEATURES, codingTools: true });

    await act(async () => writeSettings?.({ advancedFeatures: ALL_ON }));
    await flush();
    expect(seen).toEqual(ALL_ON);
  });

  it("does not make other windows re-read for a patch without these switches", async () => {
    const desktop = createDesktop({});
    const windowA = desktop.openWindow();
    const windowB = desktop.openWindow();
    let reads = 0;
    const get = windowB.services.settingService.get.bind(windowB.services.settingService);
    windowB.services.settingService.get = () => {
      reads += 1;
      return get();
    };
    await mount(within(windowA, createElement(SettingsPageProbe)));
    await mount(within(windowB, createElement(GateProbe)));
    await flush();
    const before = reads;
    await act(async () => writeSettings?.({ locale: "en-US" }));
    await flush();
    expect(reads).toBe(before);
  });

  it("shows the mirrored switches before the first settings read of a new window resolves", async () => {
    const everyday = { ...DEFAULT_ADVANCED_FEATURES };
    const desktop = createDesktop({ advancedFeatures: everyday });
    // A window read the settings earlier and left its copy.
    const first = desktop.openWindow();
    await mount(within(first, createElement(GateProbe)));
    await flush();
    expect(
      JSON.parse(window.localStorage.getItem(ADVANCED_FEATURES_MIRROR_STORAGE_KEY) ?? "null"),
    ).toEqual(everyday);

    const opened = desktop.openWindow({ holdFirstRead: true });
    await mount(within(opened, createElement(GateProbe)));
    // Before the read resolves: Agent details, Automation details and Connections stay hidden.
    expect(seen).toMatchObject({
      agentDetails: false,
      automationDetails: false,
      connections: false,
    });
    await act(async () => opened.release?.());
    await flush();
    expect(seen).toMatchObject({
      agentDetails: false,
      automationDetails: false,
      connections: false,
    });
  });

  it("without a copy, uses the existing-installation defaults until the settings are read", async () => {
    const desktop = createDesktop({});
    const opened = desktop.openWindow({ holdFirstRead: true });
    await mount(within(opened, createElement(GateProbe)));
    expect(seen).toEqual(ALL_ON);
    await act(async () => opened.release?.());
    await flush();
    expect(seen).toEqual(ALL_ON);
    expect(window.localStorage.getItem(ADVANCED_FEATURES_MIRROR_STORAGE_KEY)).toBe("null");
  });
});
