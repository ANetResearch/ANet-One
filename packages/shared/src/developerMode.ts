import { z } from "zod";

/**
 * Developer mode (docs/anet/developer-mode.rst).
 *
 * Settings > Security and control holds the switch, off by default. While it is on, Settings shows
 * Developer > Prompts, where the prompts that ANet One sends to models can be viewed and changed.
 * Turning it off hides the page; the saved prompt overrides stay in effect unless the user also
 * restores every default. Overrides are read from their files whether developer mode is on or not.
 *
 * Only the desktop application may change the switch: a phone attachment's settings patch that
 * carries `developerMode` is refused by the Host.
 */
export const developerModeSettingSchema = z.boolean().default(false).catch(false);

/** Whether a settings patch changes developer mode (used to refuse such patches from a phone). */
export function settingsPatchChangesDeveloperMode(patch: unknown): boolean {
  return (
    typeof patch === "object" &&
    patch !== null &&
    Object.prototype.hasOwnProperty.call(patch, "developerMode")
  );
}

/** The stored value, read leniently: anything but `true` is off. */
export function isDeveloperModeOn(
  settings: { developerMode?: unknown } | null | undefined,
): boolean {
  return settings?.developerMode === true;
}
