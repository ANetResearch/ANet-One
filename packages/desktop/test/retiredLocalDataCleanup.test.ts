import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  RETIRED_LOCAL_DATA_CLEANUP_MARKER,
  cleanupRetiredLocalData,
  type RetiredLocalDataCleanupPaths,
} from "../src/main/retiredLocalDataCleanup.js";

let base: string;
let paths: RetiredLocalDataCleanupPaths;

async function touch(path: string): Promise<void> {
  await mkdir(join(path, ".."), { recursive: true });
  await writeFile(path, "x", "utf8");
}

beforeEach(async () => {
  base = await mkdtemp(join(tmpdir(), "anet-one-retired-data-"));
  const homeRoot = join(base, "home", ".anet-one");
  const customRoot = join(base, "custom", ".anet-one");
  paths = {
    dataRootDirs: [homeRoot, customRoot],
    userDataDir: join(base, "userData"),
  };
});

afterEach(async () => {
  await rm(base, { recursive: true, force: true });
});

describe("retired local data cleanup", () => {
  it("removes files left by earlier versions once and keeps current data", async () => {
    const [homeRoot, customRoot] = paths.dataRootDirs as [string, string];
    const retired = [
      join(homeRoot, "v2", "telemetry-state.json"),
      join(customRoot, "v2", "telemetry-state.lock"),
      join(customRoot, "v2", "crash", "archive", "a.dmp"),
      join(customRoot, "v2", "logs", "mobile", "device", "session.jsonl"),
      join(customRoot, "v2", "logs", "web-remote-control", "relay.log"),
      join(customRoot, "feedback", "logs", "bundle.zip"),
      join(homeRoot, "cli", "rollout", "model-io-s1.jsonl"),
      join(homeRoot, "cli", "memory-diagnostics", "memory-1.jsonl"),
      join(paths.userDataDir, ".updaterId"),
    ];
    const kept = [
      join(customRoot, "v2", "logs", "2026-12-11.log"),
      join(customRoot, "v2", "setting.json"),
      join(homeRoot, "cli", "debug", "model-io-s1.jsonl"),
      join(homeRoot, "cli", "log", "agent.log"),
    ];
    for (const file of [...retired, ...kept]) await touch(file);
    const logger = { info: vi.fn() };

    const result = await cleanupRetiredLocalData({ paths, logger });

    expect(result?.failed).toEqual([]);
    expect(result?.removed).toHaveLength(9);
    for (const file of kept) {
      await expect(readdir(join(file, ".."))).resolves.toContain(file.split(/[\\/]/).at(-1));
    }
    expect((await readdir(join(customRoot, "v2"))).sort()).toEqual(["logs", "setting.json"]);
    await expect(readdir(paths.userDataDir)).resolves.toEqual([RETIRED_LOCAL_DATA_CLEANUP_MARKER]);
    expect((await readdir(join(homeRoot, "cli"))).sort()).toEqual(["debug", "log"]);
    expect(logger.info).toHaveBeenCalledTimes(1);

    // 第二次启动：标记已存在，不再执行也不再记日志。
    await touch(join(homeRoot, "cli", "rollout", "model-io-s2.jsonl"));
    await expect(cleanupRetiredLocalData({ paths, logger })).resolves.toBeNull();
    expect(logger.info).toHaveBeenCalledTimes(1);
    await expect(readdir(join(homeRoot, "cli", "rollout"))).resolves.toEqual(["model-io-s2.jsonl"]);
  });

  it("writes the marker when nothing is left to remove", async () => {
    const logger = { info: vi.fn() };
    await expect(cleanupRetiredLocalData({ paths, logger })).resolves.toEqual({
      removed: [],
      failed: [],
    });
    await expect(readdir(paths.userDataDir)).resolves.toEqual([RETIRED_LOCAL_DATA_CLEANUP_MARKER]);
  });
});
