import { useSyncExternalStore } from "react";
import {
  isProtectionEnabled,
  resolveProtectionState,
  setProtectionState,
  subscribeProtectionState,
  type ProtectionId,
  type ProtectionSettings,
} from "@anet-one/shared";

/**
 * Settings > Security and control (docs/anet/control.rst) in the renderer. Root applies the
 * settings it reads through `applyRendererProtectionSettings`; components that enforce a protection
 * read it with this hook, which re-renders them when the state changes. Until the settings are read,
 * every protection is on.
 */
export function useProtectionEnabled(id: ProtectionId): boolean {
  return useSyncExternalStore(
    subscribeProtectionState,
    () => isProtectionEnabled(id),
    () => isProtectionEnabled(id),
  );
}

export function applyRendererProtectionSettings(
  settings: Partial<ProtectionSettings> | null | undefined,
): void {
  setProtectionState(resolveProtectionState(settings));
}
