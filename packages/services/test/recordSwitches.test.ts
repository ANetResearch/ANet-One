import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { ALL_RECORDS_OFF, setRecordState } from "@anet-one/shared";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createAuditLog } from "../src/extensions/auditLog.js";
import {
  clearLocalRecords,
  type LocalRecordLocations,
} from "../src/local-records/clearLocalRecords.js";

/* Settings > Security and control > Records on this computer (docs/anet/control.rst): what the
   services write for each switch, on and off, and what turning a switch off may delete. */

afterEach(() => setRecordState(ALL_RECORDS_OFF));

async function withTemp<T>(run: (root: string) => Promise<T>): Promise<T> {
  const root = await mkdtemp(join(tmpdir(), "anet-one-records-"));
  try {
    return await run(root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

describe("extension audit file", () => {
  it("off: writes nothing; on: appends the entry", async () => {
    await withTemp(async (root) => {
      const dir = join(root, "audit");
      const audit = createAuditLog({ dir, logger: { warn: vi.fn() } });
      const entry = {
        gen: 1,
        pluginId: "p@m",
        capability: "sessions.read",
        outcome: "ok",
      } as const;
      await audit.append(entry);
      expect(await readdir(root)).toEqual([]);
      setRecordState({ logFiles: true });
      await audit.append(entry);
      expect(await readdir(dir)).toHaveLength(1);
    });
  });
});

async function seedLocations(root: string): Promise<LocalRecordLocations> {
  const desktopLogDir = join(root, "v2", "logs");
  const agentLogDir = join(root, "cli", "log");
  const modelIoDir = join(root, "cli", "rollout");
  const extensionAuditDir = join(root, "v2", "extensions", "audit");
  for (const dir of [desktopLogDir, agentLogDir, modelIoDir, extensionAuditDir]) {
    await mkdir(dir, { recursive: true });
  }
  await writeFile(join(desktopLogDir, "2026-12-01.log"), "line\n");
  await writeFile(join(desktopLogDir, "keep.txt"), "not a log\n");
  await writeFile(join(root, "v2", "setting.json"), "{}");
  await writeFile(join(agentLogDir, "anet-one-2026-12-01.jsonl"), "{}\n");
  await writeFile(join(agentLogDir, "other.jsonl"), "{}\n");
  await writeFile(join(root, "local-core.log"), "core\n");
  await writeFile(join(root, "v2", "skills-audit.log"), "{}\n");
  await writeFile(join(extensionAuditDir, "2026-12-01.jsonl"), "{}\n");
  await writeFile(join(modelIoDir, "model-io-sess_1.jsonl"), "{}\n");
  await writeFile(join(modelIoDir, "notes.jsonl"), "{}\n");
  const dbPath = join(root, "cli", "db.sqlite");
  const db = new DatabaseSync(dbPath);
  db.exec(`
    CREATE TABLE sessions (id TEXT PRIMARY KEY);
    CREATE TABLE model_usage (id TEXT PRIMARY KEY);
    CREATE TABLE turn_usage (id TEXT PRIMARY KEY);
    INSERT INTO sessions VALUES ('s1');
    INSERT INTO model_usage VALUES ('m1'), ('m2');
    INSERT INTO turn_usage VALUES ('t1');
  `);
  db.close();
  return {
    desktopLogDir,
    agentLogDirs: [agentLogDir],
    coreLogFile: join(root, "local-core.log"),
    skillsAuditLog: join(root, "v2", "skills-audit.log"),
    extensionAuditDir,
    modelIoDirs: [modelIoDir, join(root, "cli", "debug")],
    agentSessionDb: async () => dbPath,
  };
}

describe("deleting what a switch recorded", () => {
  it("Log files: removes only the log files", async () => {
    await withTemp(async (root) => {
      const locations = await seedLocations(root);
      await expect(clearLocalRecords("logFiles", locations)).resolves.toEqual({
        id: "logFiles",
        removedFiles: 5,
        clearedRows: 0,
      });
      expect(await readdir(locations.desktopLogDir)).toEqual(["keep.txt"]);
      expect(await readdir(join(root, "cli", "log"))).toEqual(["other.jsonl"]);
      expect((await readdir(join(root, "v2"))).sort()).toEqual([
        "extensions",
        "logs",
        "setting.json",
      ]);
      expect(await readdir(join(root, "cli", "rollout"))).toHaveLength(2);
    });
  });

  it("Usage records: empties the usage ledger and keeps the sessions", async () => {
    await withTemp(async (root) => {
      const locations = await seedLocations(root);
      await expect(clearLocalRecords("usageRecords", locations)).resolves.toEqual({
        id: "usageRecords",
        removedFiles: 0,
        clearedRows: 3,
      });
      const db = new DatabaseSync(join(root, "cli", "db.sqlite"));
      try {
        expect(db.prepare("SELECT COUNT(*) AS n FROM model_usage").get()).toEqual({ n: 0 });
        expect(db.prepare("SELECT COUNT(*) AS n FROM sessions").get()).toEqual({ n: 1 });
      } finally {
        db.close();
      }
      expect(await readdir(locations.desktopLogDir)).toHaveLength(2);
    });
  });

  it("Model input and output: removes only the model input and output files", async () => {
    await withTemp(async (root) => {
      const locations = await seedLocations(root);
      await expect(clearLocalRecords("modelIo", locations)).resolves.toMatchObject({
        removedFiles: 1,
      });
      expect(await readdir(join(root, "cli", "rollout"))).toEqual(["notes.jsonl"]);
      expect(await readdir(locations.desktopLogDir)).toHaveLength(2);
    });
  });

  it("Session debug snapshots: nothing on disk to delete", async () => {
    await withTemp(async (root) => {
      const locations = await seedLocations(root);
      await expect(clearLocalRecords("debugSnapshots", locations)).resolves.toEqual({
        id: "debugSnapshots",
        removedFiles: 0,
        clearedRows: 0,
      });
    });
  });

  it("does nothing where nothing was recorded", async () => {
    await withTemp(async (root) => {
      const missing = join(root, "missing");
      const locations: LocalRecordLocations = {
        desktopLogDir: missing,
        agentLogDirs: [missing],
        coreLogFile: null,
        skillsAuditLog: join(missing, "skills-audit.log"),
        extensionAuditDir: missing,
        modelIoDirs: [missing],
        agentSessionDb: async () => join(missing, "db.sqlite"),
      };
      for (const id of ["logFiles", "usageRecords", "modelIo"] as const) {
        await expect(clearLocalRecords(id, locations)).resolves.toMatchObject({
          removedFiles: 0,
          clearedRows: 0,
        });
      }
    });
  });
});
