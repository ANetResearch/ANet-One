import { useCallback } from "react";
import type { AdvancedFeatures } from "@/advanced-features/contract.js";
import { useSettings } from "@/hooks/useSettingService.js";
import { useBaseWorkspaceServices } from "@/hooks/useWorkspaceServices.js";
import { interfaceModeOfCodingTools } from "@/lib/interfaceMode.js";
import { useANetOneStore } from "@/store/StoreProvider.js";

/**
 * Writes the four switches of Settings > Advanced features (whole replacement) to this computer's
 * Host and mirrors Coding tools into the interface mode at once, so that the surfaces that read the
 * interface mode follow without waiting for the settings re-read. The write goes through
 * `useSettings().update`, which tells every window (ia-spec 2.10.3). A phone attachment's write is
 * refused by the Host; the interface mode then returns to its previous value.
 */
export function useUpdateAdvancedFeatures(): (next: AdvancedFeatures) => Promise<void> {
  const services = useBaseWorkspaceServices();
  const { update } = useSettings({ services });
  const interfaceMode = useANetOneStore((state) => state.interfaceMode);
  const setInterfaceMode = useANetOneStore((state) => state.setInterfaceMode);
  return useCallback(
    async (next: AdvancedFeatures) => {
      setInterfaceMode(interfaceModeOfCodingTools(next.codingTools));
      try {
        await update({
          advancedFeatures: {
            codingTools: next.codingTools,
            agentDetails: next.agentDetails,
            automationDetails: next.automationDetails,
            connections: next.connections,
          },
        });
      } catch (error) {
        setInterfaceMode(interfaceMode);
        throw error;
      }
    },
    [interfaceMode, setInterfaceMode, update],
  );
}
