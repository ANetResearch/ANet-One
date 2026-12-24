import {
  getSafeLocalStorage,
  readSafeLocalStorage,
  type BrowserStorageLike,
} from "@/lib/browserEnvironment.js";
import { logger } from "@/logger.js";

export type InterfaceMode = "office" | "coding";

/**
 * Browser-storage key of the interface mode of versions before Advanced features. It is read once,
 * by the migration to `advancedFeatures` (ia-spec 2.10.4), and then removed; the interface mode of
 * the store is the mirror of the stored Coding tools switch.
 */
export const INTERFACE_MODE_STORAGE_KEY = "anet-one-interface-mode";

/**
 * Browser-storage copy of the stored switches (written by `advanced-features`, key
 * `ADVANCED_FEATURES_MIRROR_STORAGE_KEY`), read here so that a window starts with the interface
 * mode of the stored Coding tools switch before its first settings read.
 */
const ADVANCED_FEATURES_COPY_STORAGE_KEY = "anet-one-advanced-features";

export function normalizeInterfaceMode(value: unknown): InterfaceMode {
  // localStorage（anet-one-interface-mode）里可能还存着改名前的旧值 "general"/"concise"，
  // 必须映射到新名 office，否则这些存量用户升级后会被归一成 coding，静默丢失选择。
  return value === "office" || value === "general" || value === "concise" ? "office" : "coding";
}

/** The interface mode that Coding tools mirrors: `coding` when the switch is on. */
export function interfaceModeOfCodingTools(codingTools: boolean): InterfaceMode {
  return codingTools ? "coding" : "office";
}

/** The raw value of the old key, for the migration only; null when absent. */
export function readLegacyInterfaceMode(): string | null {
  return readSafeLocalStorage(INTERFACE_MODE_STORAGE_KEY);
}

/** Removes the old key once the migration has written `advancedFeatures`. */
export function removeLegacyInterfaceMode(): void {
  const storage = getSafeLocalStorage() as (BrowserStorageLike & { removeItem?: unknown }) | null;
  if (!storage || typeof storage.removeItem !== "function") return;
  try {
    (storage.removeItem as (key: string) => void).call(storage, INTERFACE_MODE_STORAGE_KEY);
  } catch (error) {
    logger.warn("[InterfaceMode] removing the old interface-mode key failed", {
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

/**
 * The interface mode a window starts with: the stored Coding tools switch as copied into browser
 * storage, else (before the migration has run) the old key, else `coding` as in earlier versions.
 */
export function readInitialInterfaceMode(): InterfaceMode {
  const copy = readSafeLocalStorage(ADVANCED_FEATURES_COPY_STORAGE_KEY);
  if (copy !== null) {
    try {
      const value: unknown = JSON.parse(copy);
      if (typeof value === "object" && value !== null && !Array.isArray(value)) {
        return interfaceModeOfCodingTools(
          (value as { codingTools?: unknown }).codingTools === true,
        );
      }
    } catch {
      // A broken copy falls through to the old key.
    }
  }
  return normalizeInterfaceMode(readLegacyInterfaceMode());
}
