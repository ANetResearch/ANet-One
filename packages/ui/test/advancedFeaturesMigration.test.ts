import { describe, expect, it } from "vitest";
import {
  appSettingsPatchSchema,
  appSettingsSchema,
  DEFAULT_ADVANCED_FEATURES,
  hasStoredAdvancedFeatures,
  isNotificationKindOn,
  normalizeAdvancedFeatures,
  settingsPatchChangesAdvancedFeatures,
  settingsPatchChangesWindowSwitches,
} from "@anet-one/shared";
import {
  effectiveAdvancedFeatures,
  migrateAdvancedFeatures,
  migrateSidebarView,
  provisionalAdvancedFeatures,
  resolveAdvancedFeatures,
  type AdvancedFeaturesMigrationInput,
  type ConnectionsConfiguration,
} from "@/advanced-features/index.js";

const NOTHING_CONFIGURED: ConnectionsConfiguration = {
  mcpServer: false,
  hook: false,
  command: false,
  remoteHost: false,
  dataSync: false,
  browserControl: false,
  computerControl: false,
};

function input(overrides: Partial<AdvancedFeaturesMigrationInput>): AdvancedFeaturesMigrationInput {
  return {
    stored: undefined,
    interfaceMode: null,
    onboardingCompleted: false,
    firstRunChoice: null,
    connections: NOTHING_CONFIGURED,
    automation: { dynamicWorkflowsOn: false, agentOrCronSchedule: false },
    ...overrides,
  };
}

const ALL_ON = {
  codingTools: true,
  agentDetails: true,
  automationDetails: true,
  connections: true,
};

describe("migrateAdvancedFeatures: rows of the defaults table", () => {
  it("new installation, first run chooses Everyday: every switch off", () => {
    expect(migrateAdvancedFeatures(input({ firstRunChoice: "everyday" }))).toEqual({
      codingTools: false,
      agentDetails: false,
      automationDetails: false,
      connections: false,
    });
  });

  it("new installation before the first-run choice: the preselected Everyday", () => {
    expect(migrateAdvancedFeatures(input({}))).toEqual(DEFAULT_ADVANCED_FEATURES);
  });

  it("new installation, first run chooses Coding: Coding tools, Agent details and Connections", () => {
    expect(migrateAdvancedFeatures(input({ firstRunChoice: "coding" }))).toEqual({
      codingTools: true,
      agentDetails: true,
      automationDetails: false,
      connections: true,
    });
  });

  it("the first-run choice wins over a mode written by the same first run", () => {
    expect(
      migrateAdvancedFeatures(input({ firstRunChoice: "everyday", interfaceMode: "coding" })),
    ).toEqual(DEFAULT_ADVANCED_FEATURES);
  });

  it("existing installation in coding mode: Coding tools and Agent details, rules A and C", () => {
    expect(migrateAdvancedFeatures(input({ interfaceMode: "coding" }))).toEqual({
      codingTools: true,
      agentDetails: true,
      automationDetails: false,
      connections: false,
    });
  });

  it("existing installation without a mode and with onboarding completed reads as coding", () => {
    expect(migrateAdvancedFeatures(input({ onboardingCompleted: true }))).toEqual({
      codingTools: true,
      agentDetails: true,
      automationDetails: false,
      connections: false,
    });
  });

  it("existing installation in office, general or concise mode: Agent details only, rules A and C", () => {
    for (const interfaceMode of ["office", "general", "concise"]) {
      expect(migrateAdvancedFeatures(input({ interfaceMode, onboardingCompleted: true }))).toEqual({
        codingTools: false,
        agentDetails: true,
        automationDetails: false,
        connections: false,
      });
    }
  });

  it("an unknown stored mode reads as coding, as earlier versions did", () => {
    expect(migrateAdvancedFeatures(input({ interfaceMode: "expert" })).codingTools).toBe(true);
  });
});

describe("migrateAdvancedFeatures: rules A and C", () => {
  it("rule C turns Connections on for each configured kind", () => {
    for (const kind of Object.keys(NOTHING_CONFIGURED) as (keyof ConnectionsConfiguration)[]) {
      const connections = { ...NOTHING_CONFIGURED, [kind]: true };
      for (const interfaceMode of ["coding", "office"]) {
        expect(migrateAdvancedFeatures(input({ interfaceMode, connections })).connections).toBe(
          true,
        );
      }
    }
  });

  it("rule A turns Automation details on for Dynamic workflows or an expert schedule", () => {
    for (const automation of [
      { dynamicWorkflowsOn: true, agentOrCronSchedule: false },
      { dynamicWorkflowsOn: false, agentOrCronSchedule: true },
    ]) {
      for (const interfaceMode of ["coding", "office"]) {
        expect(
          migrateAdvancedFeatures(input({ interfaceMode, automation })).automationDetails,
        ).toBe(true);
      }
    }
  });

  it("rules A and C do not apply to new installations", () => {
    const configured = {
      connections: { ...NOTHING_CONFIGURED, mcpServer: true },
      automation: { dynamicWorkflowsOn: true, agentOrCronSchedule: true },
    };
    expect(migrateAdvancedFeatures(input({ ...configured, firstRunChoice: "everyday" }))).toEqual(
      DEFAULT_ADVANCED_FEATURES,
    );
    expect(
      migrateAdvancedFeatures(input({ ...configured, firstRunChoice: "coding" })).automationDetails,
    ).toBe(false);
  });
});

describe("migrateAdvancedFeatures: a stored value", () => {
  it("wins over every other fact, so a second run changes nothing", () => {
    const stored = {
      codingTools: false,
      agentDetails: true,
      automationDetails: false,
      connections: true,
    };
    const first = migrateAdvancedFeatures(input({ stored, interfaceMode: "coding" }));
    expect(first).toEqual(stored);
    expect(migrateAdvancedFeatures(input({ stored: first, firstRunChoice: "coding" }))).toEqual(
      stored,
    );
  });

  it("is normalised: anything but true is off", () => {
    expect(
      migrateAdvancedFeatures(input({ stored: { codingTools: "yes", connections: true } })),
    ).toEqual({
      codingTools: false,
      agentDetails: false,
      automationDetails: false,
      connections: true,
    });
  });
});

describe("switches in effect before the migration", () => {
  it("keeps today's surfaces visible and follows the interface mode for Coding tools", () => {
    expect(provisionalAdvancedFeatures("coding")).toEqual(ALL_ON);
    expect(provisionalAdvancedFeatures("office")).toEqual({ ...ALL_ON, codingTools: false });
    expect(effectiveAdvancedFeatures(undefined, "office")).toEqual({
      ...ALL_ON,
      codingTools: false,
    });
    expect(effectiveAdvancedFeatures(null, "coding")).toEqual(ALL_ON);
  });

  it("uses the stored value once present", () => {
    expect(effectiveAdvancedFeatures(DEFAULT_ADVANCED_FEATURES, "coding")).toEqual(
      DEFAULT_ADVANCED_FEATURES,
    );
  });
});

describe("resolveAdvancedFeatures: the switches a window shows", () => {
  const EVERYDAY = DEFAULT_ADVANCED_FEATURES;

  it("before the first settings read, uses the mirrored copy instead of the provisional defaults", () => {
    expect(
      resolveAdvancedFeatures({
        settingsLoaded: false,
        stored: undefined,
        mirrored: EVERYDAY,
        interfaceMode: "office",
      }),
    ).toEqual(EVERYDAY);
  });

  it("before the first read and without a copy, uses the provisional defaults", () => {
    expect(
      resolveAdvancedFeatures({
        settingsLoaded: false,
        stored: undefined,
        mirrored: null,
        interfaceMode: "office",
      }),
    ).toEqual({ ...ALL_ON, codingTools: false });
  });

  it("once read, the stored value wins over the copy, and absence gives the provisional defaults", () => {
    expect(
      resolveAdvancedFeatures({
        settingsLoaded: true,
        stored: { ...EVERYDAY, connections: true },
        mirrored: EVERYDAY,
        interfaceMode: "office",
      }),
    ).toEqual({ ...EVERYDAY, connections: true });
    expect(
      resolveAdvancedFeatures({
        settingsLoaded: true,
        stored: undefined,
        mirrored: EVERYDAY,
        interfaceMode: "coding",
      }),
    ).toEqual(ALL_ON);
  });

  it("Coding tools always follows the interface mode, so it cannot drift from useIsOfficeMode", () => {
    for (const settingsLoaded of [true, false]) {
      expect(
        resolveAdvancedFeatures({
          settingsLoaded,
          stored: ALL_ON,
          mirrored: ALL_ON,
          interfaceMode: "office",
        }).codingTools,
      ).toBe(false);
      expect(
        resolveAdvancedFeatures({
          settingsLoaded,
          stored: EVERYDAY,
          mirrored: EVERYDAY,
          interfaceMode: "coding",
        }).codingTools,
      ).toBe(true);
    }
  });
});

describe("migrateSidebarView", () => {
  it("keeps projects", () => {
    expect(migrateSidebarView("projects", false)).toBe("projects");
    expect(migrateSidebarView("projects", true)).toBe("projects");
  });

  it("keeps grouped while a task group exists, else state", () => {
    expect(migrateSidebarView("grouped", true)).toBe("grouped");
    expect(migrateSidebarView("grouped", false)).toBe("state");
  });

  it("turns timeline, unread, absent and unknown values into state", () => {
    for (const stored of ["timeline", "unread", undefined, null, "", "chronological", 3]) {
      expect(migrateSidebarView(stored, true)).toBe("state");
    }
  });

  it("keeps an already migrated value", () => {
    expect(migrateSidebarView("state", true)).toBe("state");
  });
});

describe("settings schema", () => {
  it("keeps advancedFeatures absent until the migration writes it", () => {
    expect(appSettingsSchema.parse({}).advancedFeatures).toBeUndefined();
    expect(hasStoredAdvancedFeatures(appSettingsSchema.parse({}))).toBe(false);
  });

  it("stores the four switches and reads a missing or broken field as off", () => {
    expect(appSettingsSchema.parse({ advancedFeatures: ALL_ON }).advancedFeatures).toEqual(ALL_ON);
    expect(
      appSettingsSchema.parse({ advancedFeatures: { codingTools: true, connections: "on" } })
        .advancedFeatures,
    ).toEqual({
      codingTools: true,
      agentDetails: false,
      automationDetails: false,
      connections: false,
    });
  });

  it("reads a value that is not an object as absent instead of failing the settings", () => {
    const parsed = appSettingsSchema.parse({ advancedFeatures: "coding", locale: "en-US" });
    expect(parsed.advancedFeatures).toBeUndefined();
    expect(parsed.locale).toBe("en-US");
  });

  it("accepts only the complete object in a patch", () => {
    expect(appSettingsPatchSchema.parse({ advancedFeatures: ALL_ON })).toEqual({
      advancedFeatures: ALL_ON,
    });
    expect(() =>
      appSettingsPatchSchema.parse({ advancedFeatures: { codingTools: true } }),
    ).toThrow();
  });

  it("detects a patch that changes the switches", () => {
    expect(settingsPatchChangesAdvancedFeatures({ advancedFeatures: ALL_ON })).toBe(true);
    expect(settingsPatchChangesAdvancedFeatures({ advancedFeatures: undefined })).toBe(true);
    expect(settingsPatchChangesAdvancedFeatures({ locale: "en-US" })).toBe(false);
    expect(settingsPatchChangesAdvancedFeatures(null)).toBe(false);
  });

  it("detects a patch that every window must re-read", () => {
    expect(settingsPatchChangesWindowSwitches({ advancedFeatures: ALL_ON })).toBe(true);
    expect(settingsPatchChangesWindowSwitches({ notifyNeedsYou: false })).toBe(true);
    expect(settingsPatchChangesWindowSwitches({ notifyFailed: true })).toBe(true);
    expect(settingsPatchChangesWindowSwitches({ notifyDone: false })).toBe(true);
    expect(settingsPatchChangesWindowSwitches({ locale: "en-US" })).toBe(false);
    expect(settingsPatchChangesWindowSwitches(undefined)).toBe(false);
  });

  it("normalises any value", () => {
    expect(normalizeAdvancedFeatures(undefined)).toEqual(DEFAULT_ADVANCED_FEATURES);
    expect(normalizeAdvancedFeatures([true])).toEqual(DEFAULT_ADVANCED_FEATURES);
    expect(normalizeAdvancedFeatures(ALL_ON)).toEqual(ALL_ON);
  });

  it("keeps an explicit false of the notification switches and defaults them to on", () => {
    const parsed = appSettingsSchema.parse({ notifyNeedsYou: false, notifyDone: true });
    expect(parsed.notifyNeedsYou).toBe(false);
    // Default true in the full schema: a truthy read is correct for every installation.
    expect(parsed.notifyFailed).toBe(true);
    expect(appSettingsSchema.parse({})).toMatchObject({
      notifyNeedsYou: true,
      notifyFailed: true,
      notifyDone: true,
    });
    expect(appSettingsSchema.parse({ notifyDone: "off" }).notifyDone).toBe(true);
    expect(appSettingsPatchSchema.parse({})).toEqual({});
    expect(isNotificationKindOn(parsed, "notifyNeedsYou")).toBe(false);
    expect(isNotificationKindOn(parsed, "notifyFailed")).toBe(true);
    expect(isNotificationKindOn(parsed, "notifyDone")).toBe(true);
    expect(isNotificationKindOn(null, "notifyDone")).toBe(true);
    expect(appSettingsPatchSchema.parse({ notifyFailed: false })).toEqual({ notifyFailed: false });
  });
});
