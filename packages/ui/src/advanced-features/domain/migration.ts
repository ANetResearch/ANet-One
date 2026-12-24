import {
  DEFAULT_ADVANCED_FEATURES,
  hasStoredAdvancedFeatures,
  normalizeAdvancedFeatures,
  type AdvancedFeatures,
} from "@anet-one/shared";
import type {
  AdvancedFeaturesMigrationInput,
  AutomationConfiguration,
  ConnectionsConfiguration,
  SidebarViewPreference,
} from "@/advanced-features/contract.js";

/** Interface-mode values of earlier versions that meant the office mode. */
const OFFICE_MODES: ReadonlySet<string> = new Set(["office", "general", "concise"]);

/** The switches of a new installation whose first run chooses Coding. */
export const CODING_ADVANCED_FEATURES: AdvancedFeatures = Object.freeze({
  codingTools: true,
  agentDetails: true,
  automationDetails: false,
  connections: true,
});

/** Rule C: Connections is on when anything it reveals is configured. */
export function connectionsRuleOf(configured: ConnectionsConfiguration): boolean {
  return (
    configured.mcpServer ||
    configured.hook ||
    configured.command ||
    configured.remoteHost ||
    configured.dataSync ||
    configured.browserControl ||
    configured.computerControl
  );
}

/** Rule A: Automation details is on when Dynamic workflows is not Off or an expert schedule exists. */
export function automationRuleOf(configured: AutomationConfiguration): boolean {
  return configured.dynamicWorkflowsOn || configured.agentOrCronSchedule;
}

/**
 * The switches of an existing installation, from the interface mode it used. Agent details is on for
 * every existing installation, because the model picker was visible to everyone.
 */
export function existingInstallationFeatures(
  coding: boolean,
  rules: { readonly automationDetails: boolean; readonly connections: boolean },
): AdvancedFeatures {
  return {
    codingTools: coding,
    agentDetails: true,
    automationDetails: rules.automationDetails,
    connections: rules.connections,
  };
}

/**
 * The one-time migration to `advancedFeatures` (pure). A stored value wins and is only normalised,
 * so that running the migration again changes nothing. Otherwise:
 *
 * | Installation                                             | Coding | Agent | Automation | Conn. |
 * | -------------------------------------------------------- | ------ | ----- | ---------- | ----- |
 * | New, first run chooses Everyday (preselected)            | off    | off   | off        | off   |
 * | New, first run chooses Coding                            | on     | on    | off        | on    |
 * | Existing, mode `coding`, or absent with onboarding done  | on     | on    | rule A     | rule C|
 * | Existing, mode `office`, `general` or `concise`          | off    | on    | rule A     | rule C|
 *
 * A stored mode that is not one of the office values reads as `coding`, as the interface mode of
 * earlier versions did. A new installation that has not made its first-run choice yet gets the
 * Everyday defaults.
 */
export function migrateAdvancedFeatures(input: AdvancedFeaturesMigrationInput): AdvancedFeatures {
  if (hasStoredAdvancedFeatures({ advancedFeatures: input.stored })) {
    return normalizeAdvancedFeatures(input.stored);
  }
  if (input.firstRunChoice === "coding") return CODING_ADVANCED_FEATURES;
  if (input.firstRunChoice === "everyday") return DEFAULT_ADVANCED_FEATURES;
  const rules = {
    automationDetails: automationRuleOf(input.automation),
    connections: connectionsRuleOf(input.connections),
  };
  const mode = input.interfaceMode?.trim() ?? "";
  if (mode !== "") return existingInstallationFeatures(!OFFICE_MODES.has(mode), rules);
  if (input.onboardingCompleted) return existingInstallationFeatures(true, rules);
  return DEFAULT_ADVANCED_FEATURES;
}

/**
 * The switches to show while `advancedFeatures` is absent (before the migration has run, or while
 * the settings are being read): the existing-installation defaults computed from the interface mode
 * alone. Rules A and C need configuration this reader does not have; they read as on, which keeps
 * every surface that is visible today visible until the migration writes the real values.
 */
export function provisionalAdvancedFeatures(interfaceMode: "office" | "coding"): AdvancedFeatures {
  return existingInstallationFeatures(interfaceMode === "coding", {
    automationDetails: true,
    connections: true,
  });
}

/** The switches in effect: the stored value when present, else the provisional defaults. */
export function effectiveAdvancedFeatures(
  stored: unknown,
  interfaceMode: "office" | "coding",
): AdvancedFeatures {
  return hasStoredAdvancedFeatures({ advancedFeatures: stored })
    ? normalizeAdvancedFeatures(stored)
    : provisionalAdvancedFeatures(interfaceMode);
}

/**
 * The switches a window shows (pure):
 *
 * - Coding tools always follows the interface mode of the renderer store, the mirror of the stored
 *   value (`"coding"` when on), which every window receives at once. The new gates and the existing
 *   uses of the interface mode can therefore never disagree.
 * - Once the settings are read: the stored value, or the provisional defaults when it is absent.
 * - Before the first read resolves: the copy kept in local storage by an earlier read, so that a
 *   window that opens does not show hidden surfaces for a moment; without a copy, the provisional
 *   defaults (the migration has not run yet).
 */
export function resolveAdvancedFeatures(input: {
  readonly settingsLoaded: boolean;
  readonly stored: unknown;
  readonly mirrored: AdvancedFeatures | null;
  readonly interfaceMode: "office" | "coding";
}): AdvancedFeatures {
  const base = input.settingsLoaded
    ? effectiveAdvancedFeatures(input.stored, input.interfaceMode)
    : (input.mirrored ?? provisionalAdvancedFeatures(input.interfaceMode));
  return { ...base, codingTools: input.interfaceMode === "coding" };
}

/**
 * The sidebar view on its first read after the change: `projects` stays; `grouped` stays while a
 * task group exists and becomes `state` otherwise; `timeline`, `unread`, an absent or an unknown
 * value become `state`. A value already migrated (`state`) stays.
 */
export function migrateSidebarView(stored: unknown, hasTaskGroups: boolean): SidebarViewPreference {
  if (stored === "projects") return "projects";
  if (stored === "grouped") return hasTaskGroups ? "grouped" : "state";
  return "state";
}
