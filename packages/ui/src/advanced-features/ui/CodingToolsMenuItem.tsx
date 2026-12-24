import { PencilRuler } from "lucide-react";
import { useAdvancedFeature } from "@/advanced-features/useAdvancedFeatures.js";
import { useSetCodingTools } from "@/advanced-features/useSetCodingTools.js";
import { DropdownMenuCheckboxItem } from "@/components/ui/dropdown-menu.js";
import { toast } from "@/components/ui/toast.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";

/**
 * Coding tools in a menu (the profile menu of the Settings page), in place of the interface-mode
 * submenu of earlier versions. It changes the stored switch through the same path as Settings >
 * Advanced features and ⇧⌘U, so the change reaches setting.json and every window. Outside this
 * computer's desktop window it is shown read-only (ia-spec 2.10.3).
 */
export function CodingToolsMenuItem({ readOnly = false }: { readonly readOnly?: boolean }) {
  const { intl } = useANetOneIntl();
  const codingTools = useAdvancedFeature("codingTools");
  const setCodingTools = useSetCodingTools();
  return (
    <DropdownMenuCheckboxItem
      data-testid="profile-menu-coding-tools"
      checked={codingTools}
      disabled={readOnly}
      onCheckedChange={(checked) => {
        void setCodingTools(checked === true).catch((error: unknown) => {
          logger.warn("[advanced-features] changing coding tools from the menu failed", {
            error: error instanceof Error ? error.message : String(error),
          });
          toast(intl.formatMessage({ id: "advanced.saveError" }));
        });
      }}
    >
      <PencilRuler className="size-4" />
      {intl.formatMessage({ id: "advanced.codingTools" })}
    </DropdownMenuCheckboxItem>
  );
}
