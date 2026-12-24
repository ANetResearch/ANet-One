import {
  hasStoredAdvancedFeatures,
  normalizeAdvancedFeatures,
  type AdvancedFeatures,
} from "@anet-one/shared";
import type {
  AutomationConfiguration,
  ConnectionsConfiguration,
  FirstRunChoice,
} from "@/advanced-features/contract.js";
import { migrateAdvancedFeatures } from "@/advanced-features/domain/migration.js";

/** What the one-time migration reads and writes; the caller supplies each step. */
export interface AdvancedFeaturesMigrationDeps {
  /** `advancedFeatures` as stored in setting.json; undefined when absent. */
  readonly stored: unknown;
  readonly onboardingCompleted: boolean;
  readonly firstRunChoice: FirstRunChoice | null;
  /** The old browser-storage key `anet-one-interface-mode`; null when absent. */
  readonly readLegacyInterfaceMode: () => string | null;
  readonly removeLegacyInterfaceMode: () => void;
  /** Rules A and C; read only when the migration runs for an existing installation. */
  readonly readFacts: () => Promise<{
    readonly connections: ConnectionsConfiguration;
    readonly automation: AutomationConfiguration;
  }>;
  /**
   * A Coding tools choice made before the switches were stored (⇧⌘U, a menu, the introduction of an
   * existing installation); it replaces the computed Coding tools. Read just before the write.
   */
  readonly readCodingToolsChoice?: () => boolean | null;
  /**
   * Writes `{ advancedFeatures }` to setting.json and tells every window (`useSettings().update`,
   * or `settingService.update` followed by `platform.syncAppSettings`).
   */
  readonly write: (features: AdvancedFeatures) => Promise<void>;
}

export interface AdvancedFeaturesMigrationResult {
  /** The migration wrote the switches in this call. */
  readonly ran: boolean;
  readonly features: AdvancedFeatures;
}

const NO_FACTS = {
  connections: {
    mcpServer: false,
    hook: false,
    command: false,
    remoteHost: false,
    dataSync: false,
    browserControl: false,
    computerControl: false,
  },
  automation: { dynamicWorkflowsOn: false, agentOrCronSchedule: false },
} as const;

/**
 * The one-time migration to `advancedFeatures` (ia-spec 2.10.4 and 5.1). It runs when the value is
 * absent from setting.json and writes all four switches; the old interface-mode key is read for
 * this purpose only and removed once the value is stored. When the value is already stored the
 * call changes nothing except removing a leftover old key, so running it again is harmless.
 * A failed write leaves the old key in place, so the next start migrates again.
 */
export async function runAdvancedFeaturesMigration(
  deps: AdvancedFeaturesMigrationDeps,
): Promise<AdvancedFeaturesMigrationResult> {
  if (hasStoredAdvancedFeatures({ advancedFeatures: deps.stored })) {
    deps.removeLegacyInterfaceMode();
    return { ran: false, features: normalizeAdvancedFeatures(deps.stored) };
  }
  const interfaceMode = deps.readLegacyInterfaceMode();
  // A first-run choice decides alone; an existing installation needs the facts of rules A and C.
  const existing =
    deps.firstRunChoice === null && (interfaceMode !== null || deps.onboardingCompleted);
  const facts = existing ? await deps.readFacts() : NO_FACTS;
  const migrated = migrateAdvancedFeatures({
    stored: undefined,
    interfaceMode,
    onboardingCompleted: deps.onboardingCompleted,
    firstRunChoice: deps.firstRunChoice,
    connections: facts.connections,
    automation: facts.automation,
  });
  const choice = deps.readCodingToolsChoice?.() ?? null;
  const features = choice === null ? migrated : { ...migrated, codingTools: choice };
  await deps.write(features);
  deps.removeLegacyInterfaceMode();
  return { ran: true, features };
}
