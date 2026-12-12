import { readdir, rm, stat } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { RecordId } from "@anet-one/shared";
import { resolveAgentSessionDbPath } from "#src/onboarding/localUsageEvidence.js";
import { resolveModelIODirs } from "#src/anet-one-agent/modelTrajectoryFileTail.js";
import { getAppConfigDir } from "#src/paths.js";

/**
 * Settings > Security and control > Records on this computer (docs/anet/control.rst): turning a
 * switch off offers to delete what that switch recorded so far. Each switch deletes only its own
 * files; conversations, settings, credentials and paired devices are never touched.
 *
 * - `logFiles`: the desktop application logs (`.log` files at the top of `<data>/v2/logs`), the
 *   agent logs (`anet-one-*.jsonl` in the agent log directory), the local core's standard error
 *   file on macOS, `skills-audit.log` and the extension audit files (`<data>/v2/extensions/audit`).
 * - `usageRecords`: the rows of the usage ledger (`model_usage`, `turn_usage`, `tool_usage`) in
 *   the agent's session database; the sessions themselves stay.
 * - `modelIo`: the `model-io-*.jsonl` files in the record directories (`cli/rollout`, `cli/debug`).
 * - `debugSnapshots`: nothing on disk; agents drop the snapshots they hold when the switch is off.
 */
export interface LocalRecordLocations {
  readonly desktopLogDir: string;
  readonly agentLogDirs: readonly string[];
  readonly coreLogFile: string | null;
  readonly skillsAuditLog: string;
  readonly extensionAuditDir: string;
  readonly modelIoDirs: readonly string[];
  /** Resolves the agent's session database; null when it cannot be determined. */
  readonly agentSessionDb: () => Promise<string | null>;
}

export interface ClearLocalRecordsResult {
  readonly id: RecordId;
  readonly removedFiles: number;
  readonly clearedRows: number;
}

/** Tables of the usage ledger; the session tables are never touched. */
export const USAGE_LEDGER_TABLES = ["model_usage", "turn_usage", "tool_usage"] as const;

function userHome(): string {
  return process.env.HOME?.trim() || process.env.USERPROFILE?.trim() || homedir();
}

export function resolveLocalRecordLocations(): LocalRecordLocations {
  const home = userHome();
  const configuredAgentLogDir = process.env.ANET_ONE_LOG_DIR?.trim();
  return {
    desktopLogDir: join(getAppConfigDir(), "logs"),
    agentLogDirs: [
      ...new Set([
        ...(configuredAgentLogDir ? [configuredAgentLogDir] : []),
        join(home, ".anet-one", "cli", "log"),
      ]),
    ],
    coreLogFile:
      process.platform === "darwin"
        ? join(home, "Library", "Logs", "ANet One", "local-core.log")
        : null,
    skillsAuditLog: join(home, ".anet-one", "v2", "skills-audit.log"),
    extensionAuditDir: join(getAppConfigDir(), "extensions", "audit"),
    modelIoDirs: resolveModelIODirs(),
    agentSessionDb: () => resolveAgentSessionDbPath(),
  };
}

function isMissing(error: unknown): boolean {
  const code = (error as NodeJS.ErrnoException | null)?.code;
  return code === "ENOENT" || code === "ENOTDIR";
}

/** Removes the regular files directly inside `dir` whose names match; returns how many. */
async function removeMatchingFiles(dir: string, matches: (name: string) => boolean) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch (error) {
    if (isMissing(error)) return 0;
    throw error;
  }
  let removed = 0;
  for (const entry of entries) {
    if (!entry.isFile() || !matches(entry.name)) continue;
    await rm(join(dir, entry.name), { force: true });
    removed += 1;
  }
  return removed;
}

async function removeFile(path: string | null): Promise<number> {
  if (!path) return 0;
  try {
    if (!(await stat(path)).isFile()) return 0;
  } catch (error) {
    if (isMissing(error)) return 0;
    throw error;
  }
  await rm(path, { force: true });
  return 1;
}

/**
 * Deletes the usage ledger rows. The agent may hold the database open; SQLite serialises the
 * writers, and a short busy timeout waits for the agent's transaction instead of failing at once.
 */
function clearUsageLedger(dbPath: string): number {
  const db = new DatabaseSync(dbPath);
  try {
    db.exec("PRAGMA busy_timeout = 5000");
    let cleared = 0;
    for (const table of USAGE_LEDGER_TABLES) {
      const exists = db
        .prepare("SELECT 1 AS present FROM sqlite_master WHERE type = 'table' AND name = ?")
        .get(table);
      if (!exists) continue;
      cleared += Number(db.prepare(`DELETE FROM ${table}`).run().changes);
    }
    return cleared;
  } finally {
    db.close();
  }
}

export async function clearLocalRecords(
  id: RecordId,
  locations: LocalRecordLocations = resolveLocalRecordLocations(),
): Promise<ClearLocalRecordsResult> {
  switch (id) {
    case "logFiles": {
      let removedFiles = await removeMatchingFiles(locations.desktopLogDir, (name) =>
        name.endsWith(".log"),
      );
      for (const dir of locations.agentLogDirs) {
        removedFiles += await removeMatchingFiles(
          dir,
          (name) => name.startsWith("anet-one-") && name.endsWith(".jsonl"),
        );
      }
      removedFiles += await removeFile(locations.coreLogFile);
      removedFiles += await removeFile(locations.skillsAuditLog);
      removedFiles += await removeMatchingFiles(locations.extensionAuditDir, (name) =>
        /^\d{4}-\d{2}-\d{2}\.jsonl$/.test(name),
      );
      return { id, removedFiles, clearedRows: 0 };
    }
    case "usageRecords": {
      const dbPath = await locations.agentSessionDb();
      if (!dbPath) return { id, removedFiles: 0, clearedRows: 0 };
      try {
        if (!(await stat(dbPath)).isFile()) return { id, removedFiles: 0, clearedRows: 0 };
      } catch (error) {
        if (isMissing(error)) return { id, removedFiles: 0, clearedRows: 0 };
        throw error;
      }
      return { id, removedFiles: 0, clearedRows: clearUsageLedger(dbPath) };
    }
    case "modelIo": {
      let removedFiles = 0;
      for (const dir of new Set(locations.modelIoDirs)) {
        removedFiles += await removeMatchingFiles(
          dir,
          (name) => name.startsWith("model-io-") && name.endsWith(".jsonl"),
        );
      }
      return { id, removedFiles, clearedRows: 0 };
    }
    case "debugSnapshots":
      return { id, removedFiles: 0, clearedRows: 0 };
  }
}
