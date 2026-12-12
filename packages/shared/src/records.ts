import { z } from "zod";

/**
 * Records on this computer (docs/anet/control.rst, section "Records on this computer").
 *
 * Each record that ANet One can keep on this computer is a switch in Settings > Security and
 * control. Every switch is off for new installations, and an upgrade turns them off once (see
 * `RECORDS_OFF_MIGRATION_VERSION`). Data the product needs to work (conversations, settings,
 * credentials, paired devices) is not a record and is not governed by these switches.
 *
 * Each process sets its own copy of the effective state from its authority (the desktop main
 * process and the Host from `setting.json`, the renderer from the settings it reads, the agent
 * from the `workspace/updateRecords` request of the Host that started it). Code that writes a record
 * reads it only through `isRecordEnabled`, at the point of writing. Until a process has been told
 * otherwise, nothing is recorded.
 */
export const RECORD_IDS = ["logFiles", "usageRecords", "modelIo", "debugSnapshots"] as const;

export type RecordId = (typeof RECORD_IDS)[number];
export const recordIdSchema = z.enum(RECORD_IDS);
export type RecordState = Readonly<Record<RecordId, boolean>>;

const switchSchema = z.boolean().default(false);

/** Stored form under the `records` key of `setting.json`. */
export const recordSettingsSchema = z.object({
  logFiles: switchSchema,
  usageRecords: switchSchema,
  modelIo: switchSchema,
  debugSnapshots: switchSchema,
});

export type RecordSettings = z.infer<typeof recordSettingsSchema>;

/**
 * A settings patch carries the complete object: the settings service merges top-level keys only,
 * so a partial object would reset the switches it leaves out. A patch without every field is refused.
 */
export const recordSettingsPatchSchema = z
  .object({
    logFiles: z.boolean(),
    usageRecords: z.boolean(),
    modelIo: z.boolean(),
    debugSnapshots: z.boolean(),
  })
  .strict();

export const DEFAULT_RECORD_SETTINGS: RecordSettings = recordSettingsSchema.parse({});

/**
 * Reader for `setting.json`: a missing key means every record off; unknown fields are dropped; a
 * malformed value falls back to every record off instead of invalidating the whole settings file.
 */
export const storedRecordSettingsSchema = recordSettingsSchema
  .default(DEFAULT_RECORD_SETTINGS)
  .catch(DEFAULT_RECORD_SETTINGS);

/**
 * Version of the one-time upgrade step that turns every record off. `setting.json` keeps it as
 * `recordsOffMigrationVersion`; once it is present, the step never runs again, so a switch the user
 * turns on later is never reset.
 */
export const RECORDS_OFF_MIGRATION_VERSION = 1 as const;

/**
 * The upgrade step on a raw `setting.json` object: without the marker, every record is turned off,
 * the earlier model input and output switch (`modelIoRecordingEnabled`) is dropped, and the marker
 * is set. With the marker, the object is returned unchanged.
 */
export function migrateRecordsOffOnUpgrade(value: unknown): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) return value;
  const raw = value as Record<string, unknown>;
  if (raw.recordsOffMigrationVersion === RECORDS_OFF_MIGRATION_VERSION) return value;
  const { modelIoRecordingEnabled: _earlierModelIoSwitch, ...rest } = raw;
  return {
    ...rest,
    records: { ...DEFAULT_RECORD_SETTINGS },
    recordsOffMigrationVersion: RECORDS_OFF_MIGRATION_VERSION,
  };
}

/**
 * Effective state as carried between processes. A record missing from the payload is off; unknown
 * entries (a newer sender) are ignored.
 */
export const recordStateSchema = z.object({
  logFiles: switchSchema,
  usageRecords: switchSchema,
  modelIo: switchSchema,
  debugSnapshots: switchSchema,
});

export const ALL_RECORDS_OFF: RecordState = Object.freeze(
  Object.fromEntries(RECORD_IDS.map((id) => [id, false])) as Record<RecordId, boolean>,
);

/** Normalises stored settings or a received state; anything not explicitly `true` is off. */
export function resolveRecordState(
  settings: Partial<Record<RecordId, boolean>> | null | undefined,
): RecordState {
  return Object.freeze(
    Object.fromEntries(RECORD_IDS.map((id) => [id, settings?.[id] === true])) as Record<
      RecordId,
      boolean
    >,
  );
}

/**
 * The state stored in a raw `setting.json` object, read before the settings service has written
 * the upgrade step (the desktop main process reads it synchronously at startup).
 */
export function readRecordStateFromRawSettings(raw: unknown): RecordState {
  const migrated = migrateRecordsOffOnUpgrade(raw);
  if (!migrated || typeof migrated !== "object" || Array.isArray(migrated)) return ALL_RECORDS_OFF;
  const parsed = storedRecordSettingsSchema.parse((migrated as Record<string, unknown>).records);
  return resolveRecordState(parsed);
}

let currentState: RecordState = ALL_RECORDS_OFF;
const listeners = new Set<(state: RecordState, previous: RecordState) => void>();

/** The settings accessor every writer of a record reads, at the point of writing. */
export function isRecordEnabled(id: RecordId): boolean {
  return currentState[id] === true;
}

export function getRecordState(): RecordState {
  return currentState;
}

/** Sets this process's effective state; called only by the process's settings bridge. */
export function setRecordState(state: Partial<Record<RecordId, boolean>>): void {
  const next = resolveRecordState(state);
  if (RECORD_IDS.every((id) => next[id] === currentState[id])) return;
  const previous = currentState;
  currentState = next;
  for (const listener of listeners) {
    try {
      listener(next, previous);
    } catch {
      // A failing listener must not keep the others from learning the new state.
    }
  }
}

export function subscribeRecordState(
  listener: (state: RecordState, previous: RecordState) => void,
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Error code of Export logs while "Log files" is off: nothing is exported. */
export const EXPORT_LOGS_LOG_FILES_OFF_ERROR = "log-files-off";

/** Result of deleting what one switch recorded (desktop only; see `IPlatformService`). */
export interface ClearLocalRecordsResponse {
  success: boolean;
  /** Files removed (log files, model input and output files). */
  removedFiles?: number;
  /** Rows removed from the usage ledger. */
  clearedRows?: number;
  error?: string;
}

/** Whether a settings patch changes the records (used to refuse such patches from a phone). */
export function settingsPatchChangesRecords(patch: unknown): boolean {
  return (
    typeof patch === "object" &&
    patch !== null &&
    Object.prototype.hasOwnProperty.call(patch, "records")
  );
}

/**
 * Whether a settings patch changes the limit of the conversation log store (specs/anet-inbox-link.md,
 * "Conversation log store"): a phone may neither change the limit nor turn the store off, since both
 * delete stored logs, as clearing them does.
 */
export function settingsPatchChangesLogStore(patch: unknown): boolean {
  return (
    typeof patch === "object" &&
    patch !== null &&
    Object.prototype.hasOwnProperty.call(patch, "anetInboxLogStoreLimitMb")
  );
}
