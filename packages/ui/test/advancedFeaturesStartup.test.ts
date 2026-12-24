// @vitest-environment jsdom
import { act, createElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { IBroadcastService, IServiceAccessor } from "@anet-one/services";
import {
  DEFAULT_ADVANCED_FEATURES,
  type AdvancedFeatures,
  type AppSettings,
  type IPlatformService,
} from "@anet-one/shared";
import {
  clearPendingCodingToolsChoice,
  readPendingCodingToolsChoice,
  useSetCodingTools,
} from "@/advanced-features/index.js";
import { useIsOfficeMode } from "@/hooks/useInterfaceMode.js";
import { PlatformProvider } from "@/hooks/usePlatform.js";
import { ServiceProvider } from "@/hooks/useServices.js";
import { useSettings } from "@/hooks/useSettingService.js";
import { INTERFACE_MODE_STORAGE_KEY } from "@/lib/interfaceMode.js";
import { useAdvancedFeaturesStartup } from "@/onboarding/useAdvancedFeaturesStartup.js";
import {
  resetDynamicWorkflowAvailabilityStoreForTests,
  useDynamicWorkflowAvailabilityStore,
} from "@/store/dynamicWorkflowAvailabilityStore.js";
import { StoreProvider } from "@/store/StoreProvider.js";

/* Start-up duties of Advanced features (ia-spec 2.10.3, 2.10.4) in a rendered window: the
   migration waits for the introduction, runs once, keeps a Coding tools choice made before it, does
   not retry within the session after a failed write, and the interface mode mirrors the stored
   switch. Coding tools from a shortcut or menu writes the stored switch, or waits for the
   migration. */

const facts = vi.hoisted(() => ({ calls: 0 }));
vi.mock("@/settings/advancedFeaturesFacts.js", () => ({
  collectAdvancedFeaturesFacts: async () => {
    facts.calls += 1;
    return {
      connections: {
        mcpServer: true,
        hook: false,
        command: false,
        remoteHost: false,
        dataSync: false,
        browserControl: false,
        computerControl: false,
      },
      automation: { dynamicWorkflowsOn: false, agentOrCronSchedule: false },
    };
  },
}));

interface FakeDesktop {
  readonly services: IServiceAccessor;
  readonly platform: IPlatformService;
  readonly writes: Partial<AppSettings>[];
  file: Partial<AppSettings>;
  failWrites: boolean;
}

function createDesktopWindow(initial: Partial<AppSettings>, desktop = true): FakeDesktop {
  const listeners = new Set<() => void>();
  const fake: FakeDesktop = {
    services: null as unknown as IServiceAccessor,
    platform: null as unknown as IPlatformService,
    writes: [],
    file: { ...initial },
    failWrites: false,
  };
  const send = async () => {};
  const broadcastService = {
    send,
    onMessage: () => ({ dispose: () => {} }),
  } as unknown as IBroadcastService;
  fake.services = {
    settingService: {
      get: async () => ({ ...fake.file }) as AppSettings,
      update: async (patch: Partial<AppSettings>) => {
        if (fake.failWrites) throw new Error("write refused");
        fake.writes.push(patch);
        fake.file = { ...fake.file, ...patch };
      },
    },
    botsService: { syncAppRuntimePreferences: send },
    anetOneAgentService: { syncAppRuntimePreferences: send },
    broadcastService,
  } as unknown as IServiceAccessor;
  fake.platform = {
    onSettingsChanged: (callback: () => void) => {
      listeners.add(callback);
      return () => listeners.delete(callback);
    },
    ...(desktop
      ? {
          syncAppSettings: () => {
            for (const listener of listeners) listener();
          },
        }
      : {}),
  } as unknown as IPlatformService;
  return fake;
}

function within(win: FakeDesktop, child: ReactNode) {
  return createElement(
    PlatformProvider,
    { platform: win.platform },
    createElement(ServiceProvider, {
      services: win.services,
      children: createElement(StoreProvider, {
        broadcastService: win.services.broadcastService as IBroadcastService,
        children: child,
      }),
    }),
  );
}

let office: boolean | null = null;
let setCodingTools: ((value: boolean) => Promise<void>) | null = null;
let writeSettings: ((patch: Partial<AppSettings>) => Promise<void>) | null = null;

function StartupProbe({ onboardingVisible }: { onboardingVisible: boolean }) {
  const { settings, update } = useSettings();
  writeSettings = update;
  useAdvancedFeaturesStartup({ settings, needsOnboarding: false, onboardingVisible });
  office = useIsOfficeMode();
  setCodingTools = useSetCodingTools();
  return null;
}

async function flush() {
  for (let index = 0; index < 4; index += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  }
}

const roots: Root[] = [];
async function mount(node: ReactNode): Promise<Root> {
  const root = createRoot(document.createElement("div"));
  roots.push(root);
  await act(async () => root.render(node));
  await flush();
  return root;
}

function writtenSwitches(win: FakeDesktop): AdvancedFeatures[] {
  return win.writes.flatMap((patch) => (patch.advancedFeatures ? [patch.advancedFeatures] : []));
}

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  window.localStorage.clear();
  facts.calls = 0;
  clearPendingCodingToolsChoice();
  resetDynamicWorkflowAvailabilityStoreForTests();
  // The snapshot is known, so the migration does not wait 5 s for it.
  useDynamicWorkflowAvailabilityStore.setState({ status: "ready", enabled: false, config: null });
  office = null;
  setCodingTools = null;
  writeSettings = null;
});

afterEach(async () => {
  for (const root of roots.splice(0)) await act(async () => root.unmount());
});

describe("start-up migration", () => {
  it("waits while the introduction is shown, then runs once", async () => {
    window.localStorage.setItem(INTERFACE_MODE_STORAGE_KEY, "coding");
    const win = createDesktopWindow({});
    const root = await mount(within(win, createElement(StartupProbe, { onboardingVisible: true })));
    expect(win.writes).toEqual([]);
    expect(facts.calls).toBe(0);

    await act(async () =>
      root.render(within(win, createElement(StartupProbe, { onboardingVisible: false }))),
    );
    await flush();
    expect(writtenSwitches(win)).toEqual([
      { codingTools: true, agentDetails: true, automationDetails: false, connections: true },
    ]);
    expect(window.localStorage.getItem(INTERFACE_MODE_STORAGE_KEY)).toBeNull();

    // A later settings refresh does not run it again.
    await act(async () => writeSettings?.({ locale: "en-US" }));
    await flush();
    expect(writtenSwitches(win)).toHaveLength(1);
    expect(facts.calls).toBe(1);
  });

  it("keeps a Coding tools choice made before it wrote, and still evaluates rules A and C", async () => {
    window.localStorage.setItem(INTERFACE_MODE_STORAGE_KEY, "coding");
    const win = createDesktopWindow({});
    const root = await mount(within(win, createElement(StartupProbe, { onboardingVisible: true })));
    // ⇧⌘U or the profile menu before the switches are stored: nothing is written yet.
    await act(async () => setCodingTools?.(false));
    expect(win.writes).toEqual([]);
    expect(readPendingCodingToolsChoice()).toBe(false);
    expect(office).toBe(true);

    await act(async () =>
      root.render(within(win, createElement(StartupProbe, { onboardingVisible: false }))),
    );
    await flush();
    // Rule C (an MCP server) keeps Connections on; Coding tools is the choice, not the old key.
    expect(writtenSwitches(win)).toEqual([
      { codingTools: false, agentDetails: true, automationDetails: false, connections: true },
    ]);
    expect(readPendingCodingToolsChoice()).toBeNull();
    expect(office).toBe(true);
  });

  it("does not retry within the session after a failed write; the old key stays", async () => {
    window.localStorage.setItem(INTERFACE_MODE_STORAGE_KEY, "office");
    const win = createDesktopWindow({});
    win.failWrites = true;
    await mount(within(win, createElement(StartupProbe, { onboardingVisible: false })));
    expect(facts.calls).toBe(1);
    win.failWrites = false;
    await act(async () => writeSettings?.({ locale: "en-US" }));
    await flush();
    expect(facts.calls).toBe(1);
    expect(writtenSwitches(win)).toEqual([]);
    expect(window.localStorage.getItem(INTERFACE_MODE_STORAGE_KEY)).toBe("office");
  });

  it("never runs in a window that is not the desktop window", async () => {
    window.localStorage.setItem(INTERFACE_MODE_STORAGE_KEY, "coding");
    const win = createDesktopWindow({}, false);
    await mount(within(win, createElement(StartupProbe, { onboardingVisible: false })));
    expect(win.writes).toEqual([]);
    expect(facts.calls).toBe(0);
  });
});

describe("interface mode mirror", () => {
  it("Everyday shows no coding surface; Coding shows them; a stored change is followed", async () => {
    const win = createDesktopWindow({ advancedFeatures: { ...DEFAULT_ADVANCED_FEATURES } });
    await mount(within(win, createElement(StartupProbe, { onboardingVisible: false })));
    // useIsOfficeMode is what the coding surfaces (terminal, Git review, diffs ...) read.
    expect(office).toBe(true);

    await act(async () =>
      writeSettings?.({
        advancedFeatures: {
          codingTools: true,
          agentDetails: true,
          automationDetails: false,
          connections: true,
        },
      }),
    );
    await flush();
    expect(office).toBe(false);
    expect(facts.calls).toBe(0);
  });
});

describe("Coding tools from a shortcut or a menu", () => {
  it("writes all four switches with only Coding tools changed once they are stored", async () => {
    const stored: AdvancedFeatures = {
      codingTools: true,
      agentDetails: false,
      automationDetails: true,
      connections: false,
    };
    const win = createDesktopWindow({ advancedFeatures: stored });
    await mount(within(win, createElement(StartupProbe, { onboardingVisible: false })));
    expect(office).toBe(false);
    await act(async () => setCodingTools?.(false));
    await flush();
    expect(writtenSwitches(win)).toEqual([{ ...stored, codingTools: false }]);
    expect(win.file.advancedFeatures).toEqual({ ...stored, codingTools: false });
    expect(office).toBe(true);
    expect(readPendingCodingToolsChoice()).toBeNull();
  });

  it("changes only this window outside the desktop window", async () => {
    const win = createDesktopWindow(
      { advancedFeatures: { ...DEFAULT_ADVANCED_FEATURES, codingTools: true } },
      false,
    );
    await mount(within(win, createElement(StartupProbe, { onboardingVisible: false })));
    await act(async () => setCodingTools?.(false));
    await flush();
    expect(win.writes).toEqual([]);
    expect(office).toBe(true);
  });
});
