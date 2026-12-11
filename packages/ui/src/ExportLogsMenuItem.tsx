import type { ReactNode } from "react";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu.js";
import { useRecordEnabled } from "@/hooks/useRecordEnabled.js";
import { useANetOneIntl } from "@/i18n/IntlProvider.js";

/**
 * Help > Export logs in the window menus. Settings > Security and control > Records on this
 * computer (docs/anet/control.rst): available only while "Log files" is on; otherwise disabled,
 * with one sentence that states why.
 */
export function ExportLogsMenuItem({ icon, onSelect }: { icon?: ReactNode; onSelect: () => void }) {
  const { intl } = useANetOneIntl();
  const logFiles = useRecordEnabled("logFiles");
  const label = intl.formatMessage({ id: "titleBar.menu.help.exportLogs" });
  if (logFiles) {
    return (
      <DropdownMenuItem onSelect={onSelect}>
        {icon}
        {label}
      </DropdownMenuItem>
    );
  }
  return (
    <DropdownMenuItem disabled className="items-start" data-testid="export-logs-unavailable">
      {icon}
      <span className="flex min-w-0 max-w-72 flex-col">
        <span>{label}</span>
        <span className="text-ui-caption whitespace-normal">
          {intl.formatMessage({ id: "titleBar.menu.help.exportLogsUnavailable" })}
        </span>
      </span>
    </DropdownMenuItem>
  );
}
