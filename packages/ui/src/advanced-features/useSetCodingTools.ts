import { useCallback } from "react";
import { hasStoredAdvancedFeatures, normalizeAdvancedFeatures } from "@anet-one/shared";
import { setPendingCodingToolsChoice } from "@/advanced-features/app/codingToolsChoice.js";
import { useUpdateAdvancedFeatures } from "@/advanced-features/useUpdateAdvancedFeatures.js";
import { useOptionalPlatform } from "@/hooks/usePlatform.js";
import { useOptionalSettingsSnapshot } from "@/hooks/useSettingService.js";
import { useOptionalBaseWorkspaceServices } from "@/hooks/useWorkspaceServices.js";
import { interfaceModeOfCodingTools } from "@/lib/interfaceMode.js";
import { useANetOneStore } from "@/store/StoreProvider.js";

/** How a Coding tools change is carried out (pure, for the hook and tests). */
export type CodingToolsWrite =
  /** Not a desktop window: this window's interface mode only, as before the switches existed. */
  | { readonly kind: "window" }
  /** The switches are not stored yet: the migration takes the choice when it writes them. */
  | { readonly kind: "pending" }
  /** The switches are stored: write all four with Coding tools changed. */
  | { readonly kind: "write" };

export function codingToolsWriteOf(input: {
  readonly desktopWindow: boolean;
  readonly stored: unknown;
}): CodingToolsWrite {
  if (!input.desktopWindow) return { kind: "window" };
  if (!hasStoredAdvancedFeatures({ advancedFeatures: input.stored })) return { kind: "pending" };
  return { kind: "write" };
}

/**
 * Sets Coding tools from a shortcut or a menu (⇧⌘U, the profile menu of the Settings page). Only
 * Coding tools changes; the other three switches keep their stored values. Before the migration has
 * written `advancedFeatures`, nothing is stored: the provisional values would otherwise be written
 * and the migration would never run (ia-spec 2.10.4).
 */
export function useSetCodingTools(): (codingTools: boolean) => Promise<void> {
  const services = useOptionalBaseWorkspaceServices();
  const settings = useOptionalSettingsSnapshot(services);
  const desktopWindow = typeof useOptionalPlatform()?.syncAppSettings === "function";
  const setInterfaceMode = useANetOneStore((state) => state.setInterfaceMode);
  const updateAdvancedFeatures = useUpdateAdvancedFeatures();
  const stored = settings?.advancedFeatures;
  return useCallback(
    async (codingTools: boolean) => {
      const write = codingToolsWriteOf({ desktopWindow, stored });
      if (write.kind === "write") {
        await updateAdvancedFeatures({ ...normalizeAdvancedFeatures(stored), codingTools });
        return;
      }
      if (write.kind === "pending") setPendingCodingToolsChoice(codingTools);
      setInterfaceMode(interfaceModeOfCodingTools(codingTools));
    },
    [desktopWindow, setInterfaceMode, stored, updateAdvancedFeatures],
  );
}
