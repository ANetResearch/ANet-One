import { lstat, mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * 早期版本留在本机、当前版本不再读写的文件：设备标识、更新暂存标识、崩溃转储、
 * 默认开启时写下的模型 I/O 记录、Agent 内存采样、手机与中继日志、反馈归档。
 * 新版本首次启动时尽力删除一次，完成后写入标记文件，之后不再执行。
 */
export const RETIRED_LOCAL_DATA_CLEANUP_MARKER = "retired-local-data-cleanup.json";
const RETIRED_LOCAL_DATA_CLEANUP_VERSION = 1;

export interface RetiredLocalDataCleanupPaths {
  /** `.anet-one` 数据根：用户主目录下的一份，以及自定义数据路径下的一份（可相同）。 */
  dataRootDirs: readonly string[];
  /** Electron userData 目录；标记文件写在这里，不随数据路径变更而丢失。 */
  userDataDir: string;
}

export interface RetiredLocalDataCleanupResult {
  removed: string[];
  failed: string[];
}

interface CleanupLogger {
  info: (...args: unknown[]) => void;
}

export function listRetiredLocalDataPaths(paths: RetiredLocalDataCleanupPaths): string[] {
  const targets = new Set<string>();
  for (const root of paths.dataRootDirs) {
    const v2 = join(root, "v2");
    targets.add(join(v2, "telemetry-state.json"));
    targets.add(join(v2, "telemetry-state.lock"));

    targets.add(join(v2, "crash"));
    targets.add(join(v2, "logs", "mobile"));
    targets.add(join(v2, "logs", "web-remote-control"));
    targets.add(join(root, "feedback"));
    targets.add(join(root, "cli", "rollout"));
    targets.add(join(root, "cli", "memory-diagnostics"));
  }
  targets.add(join(paths.userDataDir, ".updaterId"));
  return [...targets];
}

async function pathExists(path: string): Promise<boolean> {
  try {
    await lstat(path);
    return true;
  } catch {
    return false;
  }
}

/** 已执行过（标记文件存在）时返回 null；否则删除可删的项，写标记并记一行日志。 */
export async function cleanupRetiredLocalData(options: {
  paths: RetiredLocalDataCleanupPaths;
  logger: CleanupLogger;
  now?: () => Date;
}): Promise<RetiredLocalDataCleanupResult | null> {
  const markerPath = join(options.paths.userDataDir, RETIRED_LOCAL_DATA_CLEANUP_MARKER);
  if (await pathExists(markerPath)) {
    return null;
  }

  const result: RetiredLocalDataCleanupResult = { removed: [], failed: [] };
  for (const target of listRetiredLocalDataPaths(options.paths)) {
    if (!(await pathExists(target))) {
      continue;
    }
    try {
      await rm(target, { recursive: true, force: true });
      result.removed.push(target);
    } catch {
      result.failed.push(target);
    }
  }

  try {
    await mkdir(options.paths.userDataDir, { recursive: true });
    await writeFile(
      markerPath,
      `${JSON.stringify({
        version: RETIRED_LOCAL_DATA_CLEANUP_VERSION,
        completedAt: (options.now?.() ?? new Date()).toISOString(),
      })}\n`,
      "utf8",
    );
  } catch {
    // 标记写入失败时下次启动再尝试一次；删除本身幂等。
  }

  options.logger.info(
    `[retired-data-cleanup] removed=${result.removed.length} failed=${result.failed.length}`,
    result,
  );
  return result;
}
