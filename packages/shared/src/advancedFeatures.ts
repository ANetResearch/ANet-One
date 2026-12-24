import { z } from "zod";

/**
 * Advanced features (Settings > Advanced features).
 *
 * Four switches reveal coding and expert surfaces. Pages they hide keep their settings in effect:
 *
 * - `codingTools`: terminal, Git review, changes as diffs, command output, branches, worktrees and
 *   editor buttons. Mirrored into the interface mode of the renderer store ("coding" when on).
 * - `agentDetails`: model, mode and reasoning effort in the composer; task and agent IDs; Roles.
 * - `automationDetails`: cron schedules and schedules created by agents.
 * - `connections`: MCP servers, hooks, commands, remote hosts, data sync, browser control, computer
 *   control and ANet messages.
 *
 * Stored in `setting.json` as `advancedFeatures`. The value is absent until the one-time migration
 * from the interface mode has run; readers then use the defaults of an existing installation (see
 * `ui:advanced-features`). Only the desktop application is meant to change the switches: the Host
 * refusal of a phone attachment's settings patch that carries `advancedFeatures` is added by lane
 * ia-o4 (`dt:host/windowHostAttachmentRpcPolicy.ts`, using `settingsPatchChangesAdvancedFeatures`);
 * until it lands, the patch schema accepts the key from any attachment.
 *
 * Every window must learn about a change made in another window: writers go through
 * `useSettings().update` (or call `platform.syncAppSettings(patch)` after writing), and the main
 * process then tells every window to re-read the settings when
 * `settingsPatchChangesWindowSwitches(patch)` holds.
 */
export interface AdvancedFeatures {
  readonly codingTools: boolean;
  readonly agentDetails: boolean;
  readonly automationDetails: boolean;
  readonly connections: boolean;
}

export type AdvancedFeatureName = keyof AdvancedFeatures;

export const ADVANCED_FEATURE_NAMES: readonly AdvancedFeatureName[] = [
  "codingTools",
  "agentDetails",
  "automationDetails",
  "connections",
];

/** Every switch off: the defaults of a new installation that chooses Everyday. */
export const DEFAULT_ADVANCED_FEATURES: AdvancedFeatures = Object.freeze({
  codingTools: false,
  agentDetails: false,
  automationDetails: false,
  connections: false,
});

/**
 * The stored value in the full settings schema. A field that is missing or not a boolean reads as
 * off; a value that is not an object reads as absent, so that the migration runs again instead of
 * the whole settings file failing validation.
 */
export const advancedFeaturesSettingSchema = z
  .object({
    codingTools: z.boolean().catch(false),
    agentDetails: z.boolean().catch(false),
    automationDetails: z.boolean().catch(false),
    connections: z.boolean().catch(false),
  })
  .optional()
  .catch(undefined);

/** The patch shape: always the complete object of four switches (whole replacement). */
export const advancedFeaturesPatchSchema = z.object({
  codingTools: z.boolean(),
  agentDetails: z.boolean(),
  automationDetails: z.boolean(),
  connections: z.boolean(),
});

/** Reads any value leniently: a switch is on only when it is `true`. */
export function normalizeAdvancedFeatures(value: unknown): AdvancedFeatures {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return DEFAULT_ADVANCED_FEATURES;
  }
  const record = value as Record<string, unknown>;
  return {
    codingTools: record.codingTools === true,
    agentDetails: record.agentDetails === true,
    automationDetails: record.automationDetails === true,
    connections: record.connections === true,
  };
}

/** Whether the settings hold a stored value (the migration has run). */
export function hasStoredAdvancedFeatures(
  settings: { advancedFeatures?: unknown } | null | undefined,
): boolean {
  const value = settings?.advancedFeatures;
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Whether a settings patch changes the advanced features (for the Host refusal of lane ia-o4). */
export function settingsPatchChangesAdvancedFeatures(patch: unknown): boolean {
  return (
    typeof patch === "object" &&
    patch !== null &&
    Object.prototype.hasOwnProperty.call(patch, "advancedFeatures")
  );
}

/**
 * Notification switches of Settings > Notifications. Absent values read as on; only an explicit
 * `false` turns a kind off. The full settings schema gives each switch the default `true`, so a
 * parsed `AppSettings` always carries a boolean.
 */
export type NotificationKindSetting = "notifyNeedsYou" | "notifyFailed" | "notifyDone";

export const NOTIFICATION_KIND_SETTINGS: readonly NotificationKindSetting[] = [
  "notifyNeedsYou",
  "notifyFailed",
  "notifyDone",
];

/** A notification switch in the full settings schema: default on; a value that is not a boolean reads as on. */
export const notificationKindSettingSchema = z.boolean().default(true).catch(true);

/**
 * Whether a settings patch changes a switch that every open window reads for its gates: the
 * advanced features or a notification switch. The main process then sends `SettingsChanged` to
 * every window, as it does for shortcut bindings.
 */
export function settingsPatchChangesWindowSwitches(patch: unknown): boolean {
  if (typeof patch !== "object" || patch === null) return false;
  return (
    settingsPatchChangesAdvancedFeatures(patch) ||
    NOTIFICATION_KIND_SETTINGS.some((key) => Object.prototype.hasOwnProperty.call(patch, key))
  );
}

export function isNotificationKindOn(
  settings: Partial<Record<NotificationKindSetting, unknown>> | null | undefined,
  kind: NotificationKindSetting,
): boolean {
  return settings?.[kind] !== false;
}
