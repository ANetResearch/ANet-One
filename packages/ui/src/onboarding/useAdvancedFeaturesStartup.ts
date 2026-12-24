import { useEffect, useRef, useState } from "react";
import {
  hasStoredAdvancedFeatures,
  normalizeAdvancedFeatures,
  type AppSettings,
} from "@anet-one/shared";
import {
  clearPendingCodingToolsChoice,
  readPendingCodingToolsChoice,
  runAdvancedFeaturesMigration,
} from "@/advanced-features/index.js";
import { useOptionalPlatform } from "@/hooks/usePlatform.js";
import { useSettings } from "@/hooks/useSettingService.js";
import { useDynamicWorkflowAvailability } from "@/hooks/useDynamicWorkflowAvailability.js";
import { useOptionalBaseWorkspaceServices } from "@/hooks/useWorkspaceServices.js";
import {
  interfaceModeOfCodingTools,
  readLegacyInterfaceMode,
  removeLegacyInterfaceMode,
} from "@/lib/interfaceMode.js";
import { logger } from "@/logger.js";
import { collectAdvancedFeaturesFacts } from "@/settings/advancedFeaturesFacts.js";
import { resolveDynamicWorkflowModeSettingView } from "@/settings/DynamicWorkflowModeSetting.js";
import { useANetOneStore } from "@/store/StoreProvider.js";

/** How long the migration waits for the dynamic workflow snapshot before reading the setting. */
const DYNAMIC_WORKFLOW_WAIT_MS = 5_000;

/**
 * Start-up duties of Advanced features (ia-spec 2.10.3, 2.10.4), held by the onboarding wrapper
 * that every window mounts:
 *
 * - Mirror: once `advancedFeatures` is stored, the store's interface mode follows Coding tools on
 *   load and on every change, so the surfaces that still read `useIsOfficeMode` agree with it.
 * - Migration: when `advancedFeatures` is absent, it runs once in a desktop window after the
 *   onboarding decision is known and the introduction is not shown (a first-run choice writes the
 *   switches itself). It reads the old interface-mode key and rules A and C, writes all four
 *   switches, then removes the old key. Web and phone windows never write it.
 */
export function useAdvancedFeaturesStartup({
  settings,
  needsOnboarding,
  onboardingVisible,
}: {
  readonly settings: Partial<AppSettings> | null | undefined;
  /** null while the onboarding record is read. */
  readonly needsOnboarding: boolean | null;
  readonly onboardingVisible: boolean;
}): void {
  const services = useOptionalBaseWorkspaceServices();
  const platform = useOptionalPlatform();
  const desktopWindow = typeof platform?.syncAppSettings === "function";
  // Writes through the shared settings cache, which also tells the other windows.
  const { update: updateSettings } = useSettings({ services: services ?? undefined });
  const interfaceMode = useANetOneStore((state) => state.interfaceMode);
  const setInterfaceMode = useANetOneStore((state) => state.setInterfaceMode);
  const dynamicWorkflow = useDynamicWorkflowAvailability();
  const [waitedForWorkflows, setWaitedForWorkflows] = useState(false);
  const ranRef = useRef(false);

  const stored = settings ? hasStoredAdvancedFeatures(settings) : false;
  const storedCodingTools = stored
    ? normalizeAdvancedFeatures(settings?.advancedFeatures).codingTools
    : null;

  // Mirror of Coding tools into the store (every window), on load and whenever the stored switch
  // changes. It does not react to the store itself: a switch being written sets the store first,
  // and reacting to that would flip it back until the write is read again.
  const interfaceModeRef = useRef(interfaceMode);
  interfaceModeRef.current = interfaceMode;
  useEffect(() => {
    if (storedCodingTools === null) return;
    const mode = interfaceModeOfCodingTools(storedCodingTools);
    if (mode !== interfaceModeRef.current) setInterfaceMode(mode);
  }, [setInterfaceMode, storedCodingTools]);

  // The old key has no reader once the switches are stored.
  useEffect(() => {
    if (stored) removeLegacyInterfaceMode();
  }, [stored]);

  useEffect(() => {
    if (!settings || stored || dynamicWorkflow.status === "ready") return undefined;
    const timer = window.setTimeout(() => setWaitedForWorkflows(true), DYNAMIC_WORKFLOW_WAIT_MS);
    return () => window.clearTimeout(timer);
  }, [dynamicWorkflow.status, settings, stored]);

  const workflowsKnown = dynamicWorkflow.status === "ready" || waitedForWorkflows;
  useEffect(() => {
    if (ranRef.current || !settings || stored) return;
    if (!desktopWindow || !services) return;
    if (needsOnboarding === null || onboardingVisible || !workflowsKnown) return;
    ranRef.current = true;
    const view =
      dynamicWorkflow.status === "ready"
        ? resolveDynamicWorkflowModeSettingView(dynamicWorkflow)
        : undefined;
    // Without the snapshot an absent mode follows the server's offer, which cannot be read here:
    // it counts as configured, as every unreadable fact does (ia-spec 2.10.4).
    const dynamicWorkflowsOn =
      view !== undefined
        ? view !== null && view.value !== "disabled"
        : settings.dynamicWorkflowMode
          ? settings.dynamicWorkflowMode !== "disabled"
          : true;
    void (async () => {
      // Read again: another window may have written the switches meanwhile.
      const current = await services.settingService.get();
      const result = await runAdvancedFeaturesMigration({
        stored: current.advancedFeatures,
        onboardingCompleted: needsOnboarding === false,
        firstRunChoice: null,
        readLegacyInterfaceMode,
        removeLegacyInterfaceMode,
        readCodingToolsChoice: readPendingCodingToolsChoice,
        readFacts: () =>
          collectAdvancedFeaturesFacts({ services, settings: current, dynamicWorkflowsOn }),
        write: (features) => updateSettings({ advancedFeatures: features }),
      });
      logger.info("[advanced-features] start-up migration finished", {
        ran: result.ran,
        features: result.features,
      });
      clearPendingCodingToolsChoice();
      setInterfaceMode(interfaceModeOfCodingTools(result.features.codingTools));
    })().catch((error: unknown) => {
      // The old key stays and the migration runs again at the next start, not at every settings
      // refresh of this session (each run probes six facts of the Host).
      logger.warn("[advanced-features] start-up migration failed", {
        error: error instanceof Error ? error.message : String(error),
      });
    });
  }, [
    desktopWindow,
    dynamicWorkflow,
    needsOnboarding,
    onboardingVisible,
    services,
    setInterfaceMode,
    settings,
    stored,
    updateSettings,
    workflowsKnown,
  ]);
}
