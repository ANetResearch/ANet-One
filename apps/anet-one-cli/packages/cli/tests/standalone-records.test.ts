import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { ALL_RECORDS_OFF } from "@anet-one/shared";
import { readStandaloneRecordState } from "../src/standalone-records.js";

/* Records on this computer (docs/anet/control.rst): a command run from a terminal follows the
   switches ANet One stores for the user; without stored settings it keeps only its log file. */

async function withHome(run: (home: string) => Promise<void>): Promise<void> {
  const home = await mkdtemp(join(tmpdir(), "anet-one-cli-records-"));
  try {
    await run(home);
  } finally {
    await rm(home, { recursive: true, force: true });
  }
}

async function writeSettings(home: string, content: string): Promise<void> {
  await mkdir(join(home, ".anet-one", "v2"), { recursive: true });
  await writeFile(join(home, ".anet-one", "v2", "setting.json"), content);
}

test("a terminal command keeps only its log file without stored ANet One settings", async () => {
  await withHome(async (home) => {
    assert.deepEqual(readStandaloneRecordState({ HOME: home }), {
      ...ALL_RECORDS_OFF,
      logFiles: true,
    });
  });
});

test("a terminal command follows the stored switches once the upgrade step has run", async () => {
  await withHome(async (home) => {
    await writeSettings(
      home,
      JSON.stringify({ records: { usageRecords: true }, recordsOffMigrationVersion: 1 }),
    );
    assert.deepEqual(readStandaloneRecordState({ HOME: home }), {
      ...ALL_RECORDS_OFF,
      usageRecords: true,
    });
  });
});

test("a terminal command records nothing for earlier or unreadable settings", async () => {
  await withHome(async (home) => {
    await writeSettings(home, JSON.stringify({ modelIoRecordingEnabled: true }));
    assert.deepEqual(readStandaloneRecordState({ HOME: home }), ALL_RECORDS_OFF);
    await writeSettings(home, "{");
    assert.deepEqual(readStandaloneRecordState({ HOME: home }), ALL_RECORDS_OFF);
  });
});
