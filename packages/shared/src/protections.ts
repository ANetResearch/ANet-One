import { z } from "zod";

/**
 * Protections under the user's control (docs/anet/control.rst).
 *
 * Every protection is a switch in Settings > Security and control, on by default for new
 * installations and for upgrades. The master switch `fullControl` turns all of them off at once
 * without changing the individual switches, so turning it off again restores each protection as
 * it was set.
 *
 * Each process sets its own copy of the effective state from its authority (the desktop main
 * process and the Host from `setting.json`, the renderer from the settings it reads, the agent
 * from the `workspace/updateProtections` request of the Host that started it). Code that enforces
 * a protection reads it only through `isProtectionEnabled`. Until a process has been told
 * otherwise, every protection is on.
 *
 * Process boundaries (IPC and RPC allowlists, internal path validation, preload isolation) are
 * not protections in this sense and are never switched.
 */
export const PROTECTION_IDS = [
  "permissionPrompts",
  "riskConfirmation",
  "configurationProtection",
  "remoteHighRiskApproval",
  "privateNetworkGuard",
  "promptInjectionFraming",
  "contentIsolation",
  "secretRedaction",
  "shareConfirmation",
  "updateVerification",
  "repetitionGuard",
  "executableOpenConfirmation",
] as const;

export type ProtectionId = (typeof PROTECTION_IDS)[number];
export type ProtectionState = Readonly<Record<ProtectionId, boolean>>;

const switchSchema = z.boolean().default(true);

/** Stored form under the `protections` key of `setting.json`. */
export const protectionSettingsSchema = z.object({
  fullControl: z.boolean().default(false),
  permissionPrompts: switchSchema,
  riskConfirmation: switchSchema,
  configurationProtection: switchSchema,
  remoteHighRiskApproval: switchSchema,
  privateNetworkGuard: switchSchema,
  promptInjectionFraming: switchSchema,
  contentIsolation: switchSchema,
  secretRedaction: switchSchema,
  shareConfirmation: switchSchema,
  updateVerification: switchSchema,
  repetitionGuard: switchSchema,
  executableOpenConfirmation: switchSchema,
});

export type ProtectionSettings = z.infer<typeof protectionSettingsSchema>;

/**
 * A settings patch carries the complete object: the settings service merges top-level keys only,
 * so a partial object would reset the switches it leaves out. A patch without every field is refused.
 */
export const protectionSettingsPatchSchema = z
  .object({
    fullControl: z.boolean(),
    permissionPrompts: z.boolean(),
    riskConfirmation: z.boolean(),
    configurationProtection: z.boolean(),
    remoteHighRiskApproval: z.boolean(),
    privateNetworkGuard: z.boolean(),
    promptInjectionFraming: z.boolean(),
    contentIsolation: z.boolean(),
    secretRedaction: z.boolean(),
    shareConfirmation: z.boolean(),
    updateVerification: z.boolean(),
    repetitionGuard: z.boolean(),
    executableOpenConfirmation: z.boolean(),
  })
  .strict();

export const DEFAULT_PROTECTION_SETTINGS: ProtectionSettings = protectionSettingsSchema.parse({});

/**
 * Reader for `setting.json`: a missing key (new installation, upgrade) means every protection on;
 * unknown fields are dropped; a malformed value falls back to every protection on instead of
 * invalidating the whole settings file.
 */
export const storedProtectionSettingsSchema = protectionSettingsSchema
  .default(DEFAULT_PROTECTION_SETTINGS)
  .catch(DEFAULT_PROTECTION_SETTINGS);

/**
 * Effective state as carried between processes. A protection missing from the payload (a sender
 * that predates it) is on; unknown entries (a newer sender) are ignored.
 */
export const protectionStateSchema = z.object({
  permissionPrompts: switchSchema,
  riskConfirmation: switchSchema,
  configurationProtection: switchSchema,
  remoteHighRiskApproval: switchSchema,
  privateNetworkGuard: switchSchema,
  promptInjectionFraming: switchSchema,
  contentIsolation: switchSchema,
  secretRedaction: switchSchema,
  shareConfirmation: switchSchema,
  updateVerification: switchSchema,
  repetitionGuard: switchSchema,
  executableOpenConfirmation: switchSchema,
});

function allOn(): ProtectionState {
  return Object.freeze(
    Object.fromEntries(PROTECTION_IDS.map((id) => [id, true])) as Record<ProtectionId, boolean>,
  );
}

export const ALL_PROTECTIONS_ON: ProtectionState = allOn();

/** The one rule from stored settings to effective state: full control turns every protection off. */
export function resolveProtectionState(
  settings: Partial<ProtectionSettings> | null | undefined,
): ProtectionState {
  const fullControl = settings?.fullControl === true;
  return Object.freeze(
    Object.fromEntries(
      PROTECTION_IDS.map((id) => [id, !fullControl && settings?.[id] !== false]),
    ) as Record<ProtectionId, boolean>,
  );
}

/** Normalises a state received from another process; anything not explicitly `false` is on. */
export function normalizeProtectionState(
  state: Partial<Record<ProtectionId, boolean>> | null | undefined,
): ProtectionState {
  return Object.freeze(
    Object.fromEntries(PROTECTION_IDS.map((id) => [id, state?.[id] !== false])) as Record<
      ProtectionId,
      boolean
    >,
  );
}

let currentState: ProtectionState = ALL_PROTECTIONS_ON;
const listeners = new Set<(state: ProtectionState) => void>();

/** The settings accessor every enforcement point reads. */
export function isProtectionEnabled(id: ProtectionId): boolean {
  return currentState[id] !== false;
}

export function getProtectionState(): ProtectionState {
  return currentState;
}

/** Sets this process's effective state; called only by the process's settings bridge. */
export function setProtectionState(state: Partial<Record<ProtectionId, boolean>>): void {
  const next = normalizeProtectionState(state);
  if (PROTECTION_IDS.every((id) => next[id] === currentState[id])) return;
  currentState = next;
  for (const listener of listeners) {
    try {
      listener(next);
    } catch {
      // A failing listener must not keep the others from learning the new state.
    }
  }
}

export function subscribeProtectionState(listener: (state: ProtectionState) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Whether a settings patch changes the protections (used to refuse such patches from a phone). */
export function settingsPatchChangesProtections(patch: unknown): boolean {
  return (
    typeof patch === "object" &&
    patch !== null &&
    Object.prototype.hasOwnProperty.call(patch, "protections")
  );
}
