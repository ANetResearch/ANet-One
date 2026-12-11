import {
  DEFAULT_PROTECTION_SETTINGS,
  PROTECTION_IDS,
  protectionSettingsSchema,
  type ProtectionId,
  type ProtectionSettings,
} from "@anet-one/shared";

/** One row of Settings > Security and control, in display order (docs/anet/control.rst). */
export interface ProtectionCatalogEntry {
  readonly id: ProtectionId;
  readonly titleId: string;
  readonly descriptionId: string;
  readonly offId: string;
}

export const PROTECTION_CATALOG: readonly ProtectionCatalogEntry[] = PROTECTION_IDS.map((id) => ({
  id,
  titleId: `settings.securityControl.${id}.title`,
  descriptionId: `settings.securityControl.${id}.description`,
  offId: `settings.securityControl.${id}.off`,
}));

/** The stored object as the page edits it: a missing or malformed value reads as every protection on. */
export function readProtectionSettings(stored: unknown): ProtectionSettings {
  const parsed = protectionSettingsSchema.safeParse(stored ?? {});
  return parsed.success ? parsed.data : { ...DEFAULT_PROTECTION_SETTINGS };
}

/** Changes one switch; the master switch and the other switches are kept. */
export function withProtectionSwitch(
  settings: ProtectionSettings,
  id: ProtectionId,
  enabled: boolean,
): ProtectionSettings {
  return { ...settings, [id]: enabled };
}

/**
 * Turns full control on or off. The individual switches are not touched, so turning full control
 * off restores each protection as it was set before.
 */
export function withFullControl(settings: ProtectionSettings, on: boolean): ProtectionSettings {
  return { ...settings, fullControl: on };
}

/** The protections that turning full control on would turn off, for the confirmation dialog. */
export function protectionsTurnedOffByFullControl(
  settings: ProtectionSettings,
): readonly ProtectionCatalogEntry[] {
  if (settings.fullControl) return [];
  return PROTECTION_CATALOG.filter((entry) => settings[entry.id]);
}
