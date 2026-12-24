import { useEffect } from "react";
import { addANetSettingsOpenListener } from "@/anet-link/app/anetPageNavigation.js";
import {
  setPendingSettingsSectionIntent,
  type SettingsSectionId,
} from "@/lib/settingsNavigation.js";
import { useTabStore } from "@/store/TabStoreProvider.js";

/**
 * Opens Settings > ANet when a link asks for a part of ANet that lives there (ia-spec 2.8.5:
 * routing, services, models, components, data, diagnostics). The Settings pages are named
 * anetDelivery, anetServices, anetComponents and anetDiagnostics; until Settings knows a page,
 * it opens at its last section. Mounted once by the shell; no listener means no Settings tab.
 */
export function useANetSettingsOpenHandler(enabled: boolean): void {
  const openSettingsTab = useTabStore((state) => state.openSettingsTab);
  useEffect(() => {
    if (!enabled) return undefined;
    return addANetSettingsOpenListener((page) => {
      setPendingSettingsSectionIntent(page as SettingsSectionId);
      openSettingsTab();
    });
  }, [enabled, openSettingsTab]);
}
