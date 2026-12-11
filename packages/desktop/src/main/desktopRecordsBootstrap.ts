import { existsSync, readFileSync } from "node:fs";
import {
  ALL_RECORDS_OFF,
  readRecordStateFromRawSettings,
  setRecordState,
  type RecordState,
} from "@anet-one/shared";
import { resolveApplicationLocaleBootstrapSettingsFile } from "./desktopApplicationLocaleBootstrap.js";

/**
 * Settings > Security and control > Records on this computer (docs/anet/control.rst): the main
 * process reads the switches synchronously when its logger loads, before anything is logged, so
 * that a log line is written to disk only when "Log files" is on. A missing or unreadable file, and
 * a file the upgrade step has not yet rewritten, mean every record off. The settings service later
 * confirms the state, and `PlatformChannels` updates it after the settings page changes it.
 */
export function readBootstrapRecordState(
  settingsFile: string = resolveApplicationLocaleBootstrapSettingsFile(),
): RecordState {
  if (!existsSync(settingsFile)) return ALL_RECORDS_OFF;
  try {
    return readRecordStateFromRawSettings(JSON.parse(readFileSync(settingsFile, "utf-8")));
  } catch {
    return ALL_RECORDS_OFF;
  }
}

export function applyBootstrapRecordState(): void {
  setRecordState(readBootstrapRecordState());
}
