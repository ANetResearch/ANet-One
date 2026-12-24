import { describe, expect, it } from "vitest";
import { DEFAULT_ADVANCED_FEATURES, type AdvancedFeatures } from "@anet-one/shared";
import { CODING_ADVANCED_FEATURES, migrateAdvancedFeatures } from "@/advanced-features/index.js";
import enUS from "@/i18n/locales/en-US.js";
import { addAutomationsOpenListener } from "@/lib/automationsNavigation.js";
import { isSettingsSectionId, setPendingSettingsSectionIntent } from "@/lib/settingsNavigation.js";
import { buildSettingsSearchEntries } from "@/settings-search/index.js";
import { SETTINGS_SEARCH_ITEMS } from "@/settings-search/settingsSearchIndex.js";
import { settingsANetAvailabilityOf } from "@/settings/anet/ANetSettingsPages.js";
import {
  ADVANCED_PAGE_SWITCHES,
  createSettingsPageConfig,
  resolveSettingsDestination,
  type SettingsPageConfigOptions,
} from "@/settings/settingsPageConfig.js";

/* Settings groups and pages (ia-spec 2.9.1, 2.9.2): which pages each switch state lists, where an
   intent for a hidden page leads, and how search lists hidden pages. */

const ALL_ON: AdvancedFeatures = {
  codingTools: true,
  agentDetails: true,
  automationDetails: true,
  connections: true,
};
const MAC: SettingsPageConfigOptions = {
  isDesktop: true,
  isMacDesktop: true,
  conversationShareAvailable: true,
  anet: { inbox: true, services: true, servicesSupported: true, components: true },
};

function format(id: string, values?: Record<string, string>): string {
  const template = enUS[id] ?? id;
  return values
    ? Object.entries(values).reduce(
        (text, [key, value]) => text.replace(`{${key}}`, value),
        template,
      )
    : template;
}

function pagesOf(features: AdvancedFeatures, options: SettingsPageConfigOptions = MAC) {
  const config = createSettingsPageConfig({ ...options, advancedFeatures: features });
  return Object.fromEntries(
    config.settingsSectionGroups.map((group) => [group.id, group.sections.map((s) => s.id)]),
  );
}

describe("groups and pages per switch state", () => {
  it("lists the groups of 2.9.2 in order with every switch on (macOS, all services)", () => {
    expect(pagesOf(ALL_ON)).toEqual({
      general: ["general", "appearance", "notifications", "securityControl", "shortcuts"],
      agents: ["modelProvider", "personalization", "agentBehavior", "memory", "skill", "plugin"],
      anet: ["anetSharing", "anetDelivery", "anetServices", "anetComponents", "anetDiagnostics"],
      data: ["usage", "projects", "archives", "shares"],
      advanced: [
        "advancedFeatures",
        "worktrees",
        "workspaceFileSearch",
        "subagents",
        "mcp",
        "hooks",
        "commands",
        "remoteDevices",
        "dataSync",
        "browser",
        "computerUse",
        "anetMessages",
      ],
      developer: ["developerTools"],
    });
    const groups = createSettingsPageConfig({
      ...MAC,
      advancedFeatures: ALL_ON,
    }).settingsSectionGroups;
    expect(groups.map((group) => group.titleId)).toEqual([
      "settingsNav.group.general",
      "settingsNav.group.agents",
      "settingsNav.group.anet",
      "settingsNav.group.data",
      "settingsNav.group.advanced",
      "settingsNav.group.developer",
    ]);
  });

  it("with every switch off (new Everyday installation) lists Advanced features alone", () => {
    const pages = pagesOf(DEFAULT_ADVANCED_FEATURES);
    expect(pages.advanced).toEqual(["advancedFeatures"]);
    expect(pages.general).toContain("notifications");
    // Automations left Settings: it is a view of its own.
    expect(Object.values(pages).flat()).not.toContain("automations");
  });

  it("each switch reveals exactly its own pages", () => {
    const expected: Record<keyof AdvancedFeatures, string[]> = {
      codingTools: ["worktrees", "workspaceFileSearch"],
      agentDetails: ["subagents"],
      automationDetails: [],
      connections: [
        "mcp",
        "hooks",
        "commands",
        "remoteDevices",
        "dataSync",
        "browser",
        "computerUse",
        "anetMessages",
      ],
    };
    for (const name of Object.keys(expected) as (keyof AdvancedFeatures)[]) {
      const pages = pagesOf({ ...DEFAULT_ADVANCED_FEATURES, [name]: true });
      expect(pages.advanced, name).toEqual(["advancedFeatures", ...expected[name]]);
    }
  });

  it("a new Coding installation lists the coding, agent and connection pages", () => {
    const pages = pagesOf(CODING_ADVANCED_FEATURES);
    expect(pages.advanced).toContain("worktrees");
    expect(pages.advanced).toContain("mcp");
    expect(pages.advanced).toContain("subagents");
  });

  it("an existing coding installation keeps every page it had", () => {
    const features = migrateAdvancedFeatures({
      stored: undefined,
      interfaceMode: "coding",
      onboardingCompleted: true,
      firstRunChoice: null,
      connections: {
        mcpServer: true,
        hook: false,
        command: false,
        remoteHost: false,
        dataSync: false,
        browserControl: false,
        computerControl: false,
      },
      automation: { dynamicWorkflowsOn: true, agentOrCronSchedule: false },
    });
    expect(pagesOf(features)).toEqual(pagesOf(ALL_ON));
  });

  it("lists the ANet pages only where their service exists", () => {
    expect(pagesOf(ALL_ON, { isDesktop: true }).anet).toBeUndefined();
    expect(pagesOf(ALL_ON, { isDesktop: true, anet: { inbox: true } }).anet).toEqual([
      "anetSharing",
      "anetDelivery",
    ]);
    expect(
      pagesOf(ALL_ON, { isDesktop: true, anet: { services: true, servicesSupported: false } }).anet,
    ).toEqual(["anetServices"]);
    expect(
      pagesOf(ALL_ON, { isDesktop: true, isWindowsDesktop: true, anet: { components: true } }).anet,
    ).toBeUndefined();
    // ANet messages needs an Inbox and Connections.
    expect(pagesOf(ALL_ON, { isDesktop: true }).advanced).not.toContain("anetMessages");
  });

  it("keeps hidden pages out of the list but names each with its switch", () => {
    const { hiddenSections } = createSettingsPageConfig({
      ...MAC,
      advancedFeatures: DEFAULT_ADVANCED_FEATURES,
    });
    expect(hiddenSections.map((hidden) => [hidden.id, hidden.switchName])).toEqual(
      Object.entries(ADVANCED_PAGE_SWITCHES),
    );
  });
});

describe("intents", () => {
  const config = createSettingsPageConfig({ ...MAC, advancedFeatures: DEFAULT_ADVANCED_FEATURES });

  it("an intent for a hidden page opens Advanced features with the switch named", () => {
    const destination = resolveSettingsDestination("mcp", config);
    expect(destination).toMatchObject({
      kind: "reveal",
      section: "advancedFeatures",
      hidden: { id: "mcp", switchName: "connections", switchTitleId: "advanced.connections" },
    });
    if (destination.kind !== "reveal") throw new Error("expected a reveal");
    expect(
      format("advanced.reveal", {
        switch: format(destination.hidden.switchTitleId),
        page: format(destination.hidden.titleId),
      }),
    ).toBe("Turn on Connections to show MCP servers.");
    expect(resolveSettingsDestination("worktrees", config)).toMatchObject({
      kind: "reveal",
      hidden: { switchName: "codingTools" },
    });
  });

  it("a visible page opens itself; an unknown or unavailable page falls back", () => {
    expect(resolveSettingsDestination("notifications", config)).toEqual({
      kind: "page",
      section: "notifications",
    });
    const web = createSettingsPageConfig({ advancedFeatures: ALL_ON });
    expect(resolveSettingsDestination("anetServices", web)).toEqual({
      kind: "page",
      section: "general",
    });
  });

  it("the automations intent opens the Automations view", () => {
    expect(resolveSettingsDestination("automations", config)).toEqual({
      kind: "view",
      view: "automations",
    });
    const previous = Object.getOwnPropertyDescriptor(globalThis, "window");
    Object.defineProperty(globalThis, "window", { value: new EventTarget(), configurable: true });
    try {
      let opened = 0;
      const remove = addAutomationsOpenListener(() => {
        opened += 1;
      });
      setPendingSettingsSectionIntent("automations");
      remove();
      setPendingSettingsSectionIntent("automations");
      expect(opened).toBe(1);
    } finally {
      if (previous) Object.defineProperty(globalThis, "window", previous);
      else Reflect.deleteProperty(globalThis, "window");
    }
  });

  it("knows the new page ids", () => {
    for (const id of [
      "notifications",
      "anetSharing",
      "anetDelivery",
      "anetServices",
      "anetComponents",
      "anetDiagnostics",
      "anetMessages",
      "advancedFeatures",
      "developerTools",
    ]) {
      expect(isSettingsSectionId(id), id).toBe(true);
    }
  });
});

describe("search", () => {
  it("lists hidden pages only as the notice, and none of their settings", () => {
    const config = createSettingsPageConfig({
      ...MAC,
      advancedFeatures: DEFAULT_ADVANCED_FEATURES,
    });
    const entries = buildSettingsSearchEntries({
      sections: config.settingsSections,
      hiddenSections: config.hiddenSections,
      format,
    });
    const hiddenIds = new Set(config.hiddenSections.map((hidden) => hidden.id));
    const forHidden = entries.filter((entry) => hiddenIds.has(entry.section));
    expect(forHidden.length).toBe(hiddenIds.size);
    for (const entry of forHidden) {
      expect(entry.hiddenBySwitch).toBe(true);
      expect(entry.setting).toBeUndefined();
      expect(entry.label).toMatch(
        /^Turn on (Coding tools|Agent details|Connections) to show .+\.$/,
      );
      expect(entry.sectionLabel).toBe("Advanced features");
    }
    const mcp = forHidden.find((entry) => entry.section === "mcp");
    expect(mcp?.label).toBe("Turn on Connections to show MCP servers.");
    // A setting of a hidden page is never listed by itself.
    const hiddenSettings = SETTINGS_SEARCH_ITEMS.filter((item) => hiddenIds.has(item.section));
    for (const item of hiddenSettings) {
      expect(entries.some((entry) => entry.setting === item.id)).toBe(false);
    }
  });

  it("with the switch on, the page and its settings are listed normally", () => {
    const config = createSettingsPageConfig({ ...MAC, advancedFeatures: ALL_ON });
    const entries = buildSettingsSearchEntries({
      sections: config.settingsSections,
      hiddenSections: config.hiddenSections,
      format,
    });
    expect(config.hiddenSections).toEqual([]);
    expect(entries.some((entry) => entry.hiddenBySwitch)).toBe(false);
    expect(entries.some((entry) => entry.section === "mcp" && entry.setting === undefined)).toBe(
      true,
    );
  });

  it("indexes the new pages and drops the interface mode", () => {
    const sectionOf = (id: string) => SETTINGS_SEARCH_ITEMS.find((item) => item.id === id)?.section;
    expect(sectionOf("notify.show")).toBe("notifications");
    expect(sectionOf("notify.needsYou")).toBe("notifications");
    expect(sectionOf("advanced.codingTools")).toBe("advancedFeatures");
    expect(sectionOf("settings.developer.mode.title")).toBe("developerTools");
    expect(sectionOf("settings.interfaceMode")).toBeUndefined();
    expect(sectionOf("settings.notification")).toBeUndefined();
    for (const item of SETTINGS_SEARCH_ITEMS) {
      expect(enUS[item.id], item.id).toBeTruthy();
    }
  });
});

describe("ANet pages while the local core support is read", () => {
  it("lists Diagnostics while support is unknown, so a first intent for it is kept", () => {
    // Settings works out its first page once, at mount; the support is read afterwards.
    const anet = settingsANetAvailabilityOf({
      inbox: true,
      services: true,
      support: "unknown",
      components: true,
    });
    expect(anet.servicesSupported).toBe(true);
    const config = createSettingsPageConfig({ ...MAC, advancedFeatures: ALL_ON, anet });
    expect(resolveSettingsDestination("anetDiagnostics", config)).toEqual({
      kind: "page",
      section: "anetDiagnostics",
    });
  });

  it("hides Diagnostics only where the core is reported unsupported, or without services", () => {
    for (const [services, support, listed] of [
      [true, "supported", true],
      [true, "unsupported", false],
      [false, "unknown", false],
    ] as const) {
      const anet = settingsANetAvailabilityOf({ inbox: true, services, support, components: true });
      const ids = createSettingsPageConfig({ ...MAC, anet }).settingsSections.map(
        (section) => section.id,
      );
      expect(ids.includes("anetDiagnostics"), `${services} ${support}`).toBe(listed);
    }
  });
});

describe("Developer group", () => {
  it("lists Developer tools first and Prompts below it while developer mode is on", () => {
    const developer = createSettingsPageConfig({
      ...MAC,
      developerMode: true,
    }).settingsSectionGroups.find((group) => group.id === "developer");
    expect(developer?.sections.map((section) => section.id)).toEqual([
      "developerTools",
      "developerPrompts",
    ]);
  });
});
