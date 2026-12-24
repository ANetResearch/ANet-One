import { useSyncExternalStore } from "react";
import {
  hasStoredAdvancedFeatures,
  normalizeAdvancedFeatures,
  type AdvancedFeatures,
} from "@anet-one/shared";
import { readSafeLocalStorage, writeSafeLocalStorage } from "@/lib/browserEnvironment.js";

/**
 * A copy of the stored switches in this computer's local storage, so that a window that opens knows
 * them before its first settings read resolves (the interface mode is kept the same way). It is
 * written whenever a window has read the settings: the stored value when present, and `null` when
 * the settings hold none, so that the existing-installation defaults then apply.
 */
export const ADVANCED_FEATURES_MIRROR_STORAGE_KEY = "anet-one-advanced-features";

let cachedRaw: string | null | undefined;
let cachedValue: AdvancedFeatures | null = null;
const listeners = new Set<() => void>();

function parseMirror(raw: string | null): AdvancedFeatures | null {
  if (raw === null) return null;
  try {
    const value: unknown = JSON.parse(raw);
    return hasStoredAdvancedFeatures({ advancedFeatures: value })
      ? normalizeAdvancedFeatures(value)
      : null;
  } catch {
    return null;
  }
}

/** The mirrored switches, or null when none are mirrored. One object per stored text. */
export function readAdvancedFeaturesMirror(): AdvancedFeatures | null {
  const raw = readSafeLocalStorage(ADVANCED_FEATURES_MIRROR_STORAGE_KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedValue = parseMirror(raw);
  }
  return cachedValue;
}

/** Mirrors what a settings read returned: the stored value, or nothing when it is absent. */
export function writeAdvancedFeaturesMirror(stored: unknown): void {
  const next = JSON.stringify(
    hasStoredAdvancedFeatures({ advancedFeatures: stored })
      ? normalizeAdvancedFeatures(stored)
      : null,
  );
  if (readSafeLocalStorage(ADVANCED_FEATURES_MIRROR_STORAGE_KEY) === next) return;
  writeSafeLocalStorage(ADVANCED_FEATURES_MIRROR_STORAGE_KEY, next);
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === ADVANCED_FEATURES_MIRROR_STORAGE_KEY) listener();
  };
  if (typeof window !== "undefined") window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") window.removeEventListener("storage", onStorage);
  };
}

/** The mirrored switches, following writes of this window and of other windows. */
export function useAdvancedFeaturesMirror(): AdvancedFeatures | null {
  return useSyncExternalStore(subscribe, readAdvancedFeaturesMirror, () => null);
}
