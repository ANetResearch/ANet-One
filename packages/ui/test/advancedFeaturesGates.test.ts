import { describe, expect, it, vi } from "vitest";
import {
  ANET_ONE_CUA_OFFICIAL_PLUGIN_ID,
  DEFAULT_ADVANCED_FEATURES,
  DEFAULT_BROWSER_USE_DEFAULT_BROWSER,
} from "@anet-one/shared";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  AdvancedFeaturesSection,
  CODING_ADVANCED_FEATURES,
  codingToolsWriteOf,
  registerCodingToolsToggle,
  resolveAdvancedFeatures,
  runAdvancedFeaturesMigration,
  runCodingToolsToggle,
} from "@/advanced-features/index.js";
import { TooltipProvider } from "@/components/ui/tooltip.js";
import { ANetOneIntlProvider } from "@/i18n/IntlProvider.js";
import { pairHintEligible } from "@/onboarding/FirstScreenNotice.js";
import {
  firstRunSaveOf,
  initialFirstRunChoice,
  legacyFirstRunChoiceOf,
  toggledFirstRunChoice,
} from "@/onboarding/firstRunChoice.js";
import { interfaceModeOfCodingTools } from "@/lib/interfaceMode.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { useSlashCommandMentionPanelSections } from "@/slashCommandPanelSections.js";
import { FIRST_RUN_CHOICES } from "@/onboarding/OnboardingModeSelector.js";
import { distinctBreadcrumbItems } from "@/settings/AutomationsMainBreadcrumbFrame.js";
import { collectAdvancedFeaturesFacts, settingsFactsOf } from "@/settings/advancedFeaturesFacts.js";
import {
  hasCustomCronSchedule,
  isAgentCreatedAutomation,
  isExpertAutomation,
  PLAIN_AUTOMATION_FREQUENCIES,
} from "@/settings/automationExpertSchedule.js";

/* Gates of Advanced features (ia-spec 2.10.2) and the first run (2.11). */

describe("first run", () => {
  it("offers Everyday first (preselected), then Coding", () => {
    expect(FIRST_RUN_CHOICES).toEqual(["everyday", "coding"]);
  });

  it("Everyday shows no coding surface; Coding shows them", () => {
    // The choice writes the switches; the store's interface mode mirrors Coding tools, and every
    // coding surface reads either the switch or useIsOfficeMode (interface mode "office").
    for (const [features, office] of [
      [DEFAULT_ADVANCED_FEATURES, true],
      [CODING_ADVANCED_FEATURES, false],
    ] as const) {
      const mode = interfaceModeOfCodingTools(features.codingTools);
      expect(mode === "office").toBe(office);
      const shown = resolveAdvancedFeatures({
        settingsLoaded: true,
        stored: features,
        mirrored: null,
        interfaceMode: mode,
      });
      expect(shown).toEqual(features);
    }
  });
});

describe("Automation details", () => {
  const plain = { cronExpr: "0 9 * * *" };
  it("offers only the plain frequencies without the switch", () => {
    expect(PLAIN_AUTOMATION_FREQUENCIES).toEqual(["hourly", "daily", "weekdays", "weekly"]);
  });

  it("recognises agent-created and custom schedules", () => {
    expect(isExpertAutomation(plain)).toBe(false);
    expect(isExpertAutomation({ cronExpr: "0 9 * * 1-5" })).toBe(false);
    expect(isAgentCreatedAutomation({ ...plain, targetTaskId: "task-1" })).toBe(true);
    expect(isExpertAutomation({ ...plain, targetTaskId: "task-1" })).toBe(true);
    expect(hasCustomCronSchedule({ cronExpr: "0 9 1 * *" })).toBe(true);
    expect(hasCustomCronSchedule({ cronExpr: "*/7 3 * * 2" })).toBe(true);
    expect(
      hasCustomCronSchedule({
        cronExpr: "0 9 * * *",
        scheduleRule: { unit: "daily", interval: 2 } as never,
      }),
    ).toBe(true);
    expect(
      hasCustomCronSchedule({
        cronExpr: "0 9 * * *",
        scheduleRule: { unit: "daily", interval: 1 } as never,
      }),
    ).toBe(false);
  });
});

describe("the automations frame", () => {
  it("shows each title once", () => {
    const items = [{ label: "Automations" }, { label: "Automations" }, { label: "Daily report" }];
    expect(distinctBreadcrumbItems(items).map((item) => item.label)).toEqual([
      "Automations",
      "Daily report",
    ]);
  });
});

function fakeServices(overrides: Record<string, unknown> = {}) {
  return {
    systemService: { info: vi.fn(async () => ({ homedir: "/home/user" })) },
    mcpSyncService: { loadMcpFromUserDirectory: vi.fn(async () => ({ servers: [] })) },
    hooksService: { loadHooks: vi.fn(async () => ({ hooks: [] })) },
    commandsService: { list: vi.fn(async () => ({ userCommands: [] })) },
    deviceSyncStateService: { getDeviceSyncStates: vi.fn(async () => ({})) },
    pluginManagementService: {
      listPlugins: vi.fn(async () => ({
        plugins: [{ id: ANET_ONE_CUA_OFFICIAL_PLUGIN_ID, enabled: false }],
      })),
    },
    anetOneAgentService: { listAllAutomations: vi.fn(async () => [{ cronExpr: "0 9 * * *" }]) },
    ...overrides,
  };
}

describe("facts of rules A and C", () => {
  it("reads nothing configured on a fresh Host", async () => {
    const facts = await collectAdvancedFeaturesFacts({
      services: fakeServices() as never,
      settings: {},
      dynamicWorkflowsOn: false,
    });
    expect(Object.values(facts.connections).some(Boolean)).toBe(false);
    expect(facts.automation).toEqual({ dynamicWorkflowsOn: false, agentOrCronSchedule: false });
  });

  it("finds each configured kind", async () => {
    const facts = await collectAdvancedFeaturesFacts({
      services: fakeServices({
        mcpSyncService: { loadMcpFromUserDirectory: async () => ({ servers: [{ name: "x" }] }) },
        pluginManagementService: {
          listPlugins: async () => ({
            plugins: [{ id: ANET_ONE_CUA_OFFICIAL_PLUGIN_ID, enabled: true }],
          }),
        },
        anetOneAgentService: {
          listAllAutomations: async () => [{ cronExpr: "0 9 * * *", targetTaskId: "t" }],
        },
      }) as never,
      settings: { sourceServers: [{ id: "s" }] as never },
      dynamicWorkflowsOn: true,
    });
    expect(facts.connections).toMatchObject({
      mcpServer: true,
      computerControl: true,
      remoteHost: true,
      hook: false,
    });
    expect(facts.automation).toEqual({ dynamicWorkflowsOn: true, agentOrCronSchedule: true });
  });

  it("counts an unreadable fact as configured, so nothing in use is hidden", async () => {
    const facts = await collectAdvancedFeaturesFacts({
      services: fakeServices({
        hooksService: {
          loadHooks: async () => {
            throw new Error("offline");
          },
        },
      }) as never,
      settings: {},
      dynamicWorkflowsOn: false,
    });
    expect(facts.connections.hook).toBe(true);
    expect(facts.connections.mcpServer).toBe(false);
  });

  it("counts browser control as configured only when its options were changed", () => {
    expect(settingsFactsOf({}).browserControl).toBe(false);
    expect(
      settingsFactsOf({ browserUseDefaultBrowser: DEFAULT_BROWSER_USE_DEFAULT_BROWSER })
        .browserControl,
    ).toBe(false);
    expect(settingsFactsOf({ embeddedBrowserAllowInsecureCertificates: true }).browserControl).toBe(
      true,
    );
  });
});

describe("the introduction", () => {
  it("preselects Everyday on a new installation and the old mode on an existing one", () => {
    expect(initialFirstRunChoice(legacyFirstRunChoiceOf(null))).toBe("everyday");
    expect(initialFirstRunChoice(legacyFirstRunChoiceOf("coding"))).toBe("coding");
    for (const office of ["office", "general", "concise"]) {
      expect(initialFirstRunChoice(legacyFirstRunChoiceOf(office))).toBe("everyday");
    }
    expect(legacyFirstRunChoiceOf("  ")).toBeNull();
  });

  it("⇧⌘U on the introduction flips the selected card", () => {
    expect(toggledFirstRunChoice("everyday")).toBe("coding");
    expect(toggledFirstRunChoice("coding")).toBe("everyday");
  });

  it("a new installation writes the preset of its choice", () => {
    expect(
      firstRunSaveOf({ firstRun: true, legacy: null, choice: "everyday", current: "coding" }),
    ).toEqual({ kind: "preset", features: DEFAULT_ADVANCED_FEATURES });
    expect(
      firstRunSaveOf({ firstRun: true, legacy: null, choice: "coding", current: "coding" }),
    ).toEqual({ kind: "preset", features: CODING_ADVANCED_FEATURES });
  });

  it("an existing installation leaves the switches to the migration, with Coding tools as chosen", () => {
    expect(
      firstRunSaveOf({ firstRun: true, legacy: "coding", choice: "coding", current: "coding" }),
    ).toEqual({ kind: "migration", codingTools: true });
    expect(
      firstRunSaveOf({ firstRun: true, legacy: "coding", choice: "everyday", current: "coding" }),
    ).toEqual({ kind: "migration", codingTools: false });
  });

  it("reopened, it writes only a changed choice", () => {
    expect(
      firstRunSaveOf({ firstRun: false, legacy: null, choice: "coding", current: "coding" }),
    ).toEqual({ kind: "none" });
    expect(
      firstRunSaveOf({ firstRun: false, legacy: null, choice: "everyday", current: "coding" }),
    ).toEqual({ kind: "preset", features: DEFAULT_ADVANCED_FEATURES });
  });
});

describe("Coding tools before the migration", () => {
  it("is held for the migration until the switches are stored", () => {
    expect(codingToolsWriteOf({ desktopWindow: true, stored: undefined })).toEqual({
      kind: "pending",
    });
    expect(codingToolsWriteOf({ desktopWindow: true, stored: DEFAULT_ADVANCED_FEATURES })).toEqual({
      kind: "write",
    });
    expect(codingToolsWriteOf({ desktopWindow: false, stored: undefined })).toEqual({
      kind: "window",
    });
  });

  it("the migration applies a choice made before it wrote, and keeps rules A and C", async () => {
    const written: unknown[] = [];
    const result = await runAdvancedFeaturesMigration({
      stored: undefined,
      onboardingCompleted: true,
      firstRunChoice: null,
      readLegacyInterfaceMode: () => "coding",
      removeLegacyInterfaceMode: () => {},
      readCodingToolsChoice: () => false,
      readFacts: async () => ({
        connections: {
          mcpServer: false,
          hook: true,
          command: false,
          remoteHost: false,
          dataSync: false,
          browserControl: false,
          computerControl: false,
        },
        automation: { dynamicWorkflowsOn: true, agentOrCronSchedule: false },
      }),
      write: async (features) => {
        written.push(features);
      },
    });
    expect(result.features).toEqual({
      codingTools: false,
      agentDetails: true,
      automationDetails: true,
      connections: true,
    });
    expect(written).toEqual([result.features]);
  });
});

describe("Toggle coding tools", () => {
  it("runs one action from the keyboard and from the application menu", () => {
    expect(runCodingToolsToggle()).toBe(false);
    const first = vi.fn();
    const second = vi.fn();
    const disposeFirst = registerCodingToolsToggle(first);
    expect(runCodingToolsToggle()).toBe(true);
    expect(first).toHaveBeenCalledTimes(1);
    // A remount registers again; the old cleanup leaves the new handler in place.
    const disposeSecond = registerCodingToolsToggle(second);
    disposeFirst();
    expect(runCodingToolsToggle()).toBe(true);
    expect(second).toHaveBeenCalledTimes(1);
    expect(first).toHaveBeenCalledTimes(1);
    disposeSecond();
    expect(runCodingToolsToggle()).toBe(false);
  });
});

describe("Roles without Agent details", () => {
  function SectionIds({ showRoles }: { showRoles: boolean }) {
    const { intl } = useANetOneIntl();
    const sections = useSlashCommandMentionPanelSections(
      intl,
      0,
      [],
      [],
      false,
      null,
      [],
      false,
      null,
      showRoles,
    );
    return createElement("span", null, sections.map((section) => section.id).join(","));
  }
  const render = (showRoles: boolean) =>
    renderToStaticMarkup(
      createElement(
        ANetOneIntlProvider,
        { initialLocale: "en-US" },
        createElement(SectionIds, { showRoles }),
      ),
    );

  it("leaves the roles out of the / panel", () => {
    expect(render(true)).toContain("commands,skills,subagents");
    expect(render(false)).toContain("commands,skills<");
  });
});

describe("the pair hint", () => {
  const base = {
    hasUsableProvider: true,
    desktopWindow: true,
    windows: false,
    inbox: true,
    taskCount: 0,
    dismissed: false,
  } as const;

  it("shows only with no tasks, on macOS or Linux, with an Inbox and a model service", () => {
    expect(pairHintEligible(base)).toBe(true);
    expect(pairHintEligible({ ...base, taskCount: 3 })).toBe(false);
    expect(pairHintEligible({ ...base, taskCount: null })).toBe(false);
    expect(pairHintEligible({ ...base, windows: true })).toBe(false);
    expect(pairHintEligible({ ...base, inbox: false })).toBe(false);
    expect(pairHintEligible({ ...base, hasUsableProvider: false })).toBe(false);
    expect(pairHintEligible({ ...base, desktopWindow: false })).toBe(false);
    expect(pairHintEligible({ ...base, dismissed: true })).toBe(false);
  });
});

describe("Settings > Advanced features page", () => {
  const render = (props: Parameters<typeof AdvancedFeaturesSection>[0]) =>
    renderToStaticMarkup(
      createElement(
        ANetOneIntlProvider,
        { initialLocale: "en-US" },
        createElement(TooltipProvider, null, createElement(AdvancedFeaturesSection, props)),
      ),
    );
  const onChange = async () => {};
  const reveal = { switchName: "connections" as const, pageTitle: "MCP Servers" };

  it("names the switch for a hidden page until that switch is on", () => {
    expect(render({ features: DEFAULT_ADVANCED_FEATURES, reveal, onChange })).toContain(
      "Turn on Connections to show MCP Servers.",
    );
    expect(
      render({ features: { ...DEFAULT_ADVANCED_FEATURES, connections: true }, reveal, onChange }),
    ).not.toContain("Turn on Connections");
  });

  it("is read-only outside this computer's desktop window", () => {
    const html = render({ features: DEFAULT_ADVANCED_FEATURES, readOnly: true, onChange });
    expect(html).toContain("Advanced features can be changed only on this computer.");
    const switches =
      html.match(/<[^>]*data-testid="advanced-features-switch-[a-zA-Z]+"[^>]*>/g) ?? [];
    expect(switches).toHaveLength(4);
    for (const tag of switches) expect(tag).toMatch(/\sdisabled(=""|\s|>)/);
    const editable = render({ features: DEFAULT_ADVANCED_FEATURES, onChange });
    expect(editable).not.toContain("advanced-features-read-only");
  });
});
