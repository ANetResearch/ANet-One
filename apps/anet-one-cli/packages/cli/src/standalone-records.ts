import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import {
  ALL_RECORDS_OFF,
  readRecordStateFromRawSettings,
  resolveRecordState,
  type RecordState,
} from "@anet-one/shared";

/**
 * Settings > Security and control > Records on this computer (docs/anet/control.rst) for a command
 * run from a terminal. The protocol server (`app-server`, `agent-server`) waits for the switches of
 * the desktop that started it. A terminal command follows the switches ANet One stores for this
 * user in `~/.anet-one/v2/setting.json`; without that file (no ANet One settings on this computer),
 * it keeps its own log file and records nothing else. An unreadable file means every record off.
 */
export function readStandaloneRecordState(env: NodeJS.ProcessEnv): RecordState {
  const home =
    env.ANET_ONE_DESKTOP_HOME_DIR?.trim() ||
    env.HOME?.trim() ||
    env.USERPROFILE?.trim() ||
    homedir();
  const settingsFile = join(home, ".anet-one", "v2", "setting.json");
  if (!existsSync(settingsFile)) return resolveRecordState({ logFiles: true });
  try {
    return readRecordStateFromRawSettings(JSON.parse(readFileSync(settingsFile, "utf8")));
  } catch {
    return ALL_RECORDS_OFF;
  }
}
