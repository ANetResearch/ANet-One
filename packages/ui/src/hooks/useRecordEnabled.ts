import { useSyncExternalStore } from "react";
import {
  isRecordEnabled,
  resolveRecordState,
  setRecordState,
  subscribeRecordState,
  type RecordId,
  type RecordSettings,
} from "@anet-one/shared";

/**
 * Settings > Security and control > Records on this computer (docs/anet/control.rst) in the
 * renderer. Root applies the settings it reads through `applyRendererRecordSettings`; components
 * that depend on a record (Export logs, the Usage page, developer tools) read it with this hook,
 * which re-renders them when the state changes. Until the settings are read, every record is off.
 */
export function useRecordEnabled(id: RecordId): boolean {
  return useSyncExternalStore(
    subscribeRecordState,
    () => isRecordEnabled(id),
    () => isRecordEnabled(id),
  );
}

export function applyRendererRecordSettings(
  settings: Partial<RecordSettings> | null | undefined,
): void {
  setRecordState(resolveRecordState(settings));
}
