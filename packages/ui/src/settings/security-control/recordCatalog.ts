import {
  DEFAULT_RECORD_SETTINGS,
  RECORD_IDS,
  recordSettingsSchema,
  type RecordId,
  type RecordSettings,
} from "@anet-one/shared";

/**
 * One row of Settings > Security and control > Records on this computer, in display order
 * (docs/anet/control.rst). `deleteId` names what turning the switch off may delete; a record kept
 * only in memory has none, because turning it off discards it.
 */
export interface RecordCatalogEntry {
  readonly id: RecordId;
  readonly titleId: string;
  readonly descriptionId: string;
  readonly offId: string;
  readonly deleteId: string | null;
}

export const RECORD_CATALOG: readonly RecordCatalogEntry[] = RECORD_IDS.map((id) => ({
  id,
  titleId: `settings.securityControl.records.${id}.title`,
  descriptionId: `settings.securityControl.records.${id}.description`,
  offId: `settings.securityControl.records.${id}.off`,
  deleteId: id === "debugSnapshots" ? null : `settings.securityControl.records.${id}.delete`,
}));

/** The stored object as the page edits it: a missing or malformed value reads as every record off. */
export function readRecordSettings(stored: unknown): RecordSettings {
  const parsed = recordSettingsSchema.safeParse(stored ?? {});
  return parsed.success ? parsed.data : { ...DEFAULT_RECORD_SETTINGS };
}

/** Changes one switch; the other switches are kept (the patch always carries the whole object). */
export function withRecordSwitch(
  settings: RecordSettings,
  id: RecordId,
  enabled: boolean,
): RecordSettings {
  return { ...settings, [id]: enabled };
}

/**
 * Whether turning a switch off asks first: only for a record kept on disk, so that the user can
 * choose to delete what was recorded so far.
 */
export function asksBeforeTurningOff(entry: RecordCatalogEntry): boolean {
  return entry.deleteId !== null;
}
