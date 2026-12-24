import { useEffect, useMemo } from "react";
import type { AdvancedFeatureName, AdvancedFeatures } from "@/advanced-features/contract.js";
import {
  useAdvancedFeaturesMirror,
  writeAdvancedFeaturesMirror,
} from "@/advanced-features/app/advancedFeaturesMirror.js";
import { resolveAdvancedFeatures } from "@/advanced-features/domain/migration.js";
import { useOptionalSettingsSnapshot } from "@/hooks/useSettingService.js";
import { useOptionalBaseWorkspaceServices } from "@/hooks/useWorkspaceServices.js";
import { useANetOneStoreWithDefault } from "@/store/StoreProvider.js";

/**
 * The advanced-feature switches in effect for this window (`resolveAdvancedFeatures`). They are read
 * from the shared settings of this computer's Host (the base workspace services, never a remote
 * workspace), the way the developer-mode switch is read by the settings page, and follow changes
 * made in other windows (the main process tells every window to re-read). Coding tools follows the
 * interface mode. Before the first read resolves, the copy in local storage applies; while the
 * stored value is absent, the existing-installation defaults computed from the interface mode apply
 * (`provisionalAdvancedFeatures`), so nothing visible today disappears before the migration. Outside
 * a service provider (tests, previews) the copy or those defaults apply.
 */
export function useAdvancedFeatures(): AdvancedFeatures {
  const services = useOptionalBaseWorkspaceServices();
  const settings = useOptionalSettingsSnapshot(services);
  const mirrored = useAdvancedFeaturesMirror();
  const interfaceMode = useANetOneStoreWithDefault((state) => state.interfaceMode, "coding");
  const settingsLoaded = settings !== null;
  const stored = settings?.advancedFeatures;

  useEffect(() => {
    if (settingsLoaded) writeAdvancedFeaturesMirror(stored);
  }, [settingsLoaded, stored]);

  const { codingTools, agentDetails, automationDetails, connections } = resolveAdvancedFeatures({
    settingsLoaded,
    stored,
    mirrored,
    interfaceMode,
  });
  // The settings object is replaced on every refresh; keep one object per combination of values.
  return useMemo(
    () => ({ codingTools, agentDetails, automationDetails, connections }),
    [codingTools, agentDetails, automationDetails, connections],
  );
}

/** One switch, for a gate: `useAdvancedFeature("agentDetails")`. */
export function useAdvancedFeature(name: AdvancedFeatureName): boolean {
  return useAdvancedFeatures()[name];
}
