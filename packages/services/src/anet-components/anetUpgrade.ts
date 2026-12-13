import { readdir, stat, statfs } from "node:fs/promises";
import { join } from "node:path";
import type { StepLog } from "./installSteps.js";
import { compareComponentVersions } from "./version.js";

/**
 * anet 0.4.0 的数据格式（specs/anet-components.md「anet」）：0.4.0 第一次启动时把每个身份的
 * 交互存储转换为 user_version 5，之后 0.3 拒绝该数据目录（datadir_too_new）。转换需要该存储大小两倍的
 * 空闲空间；anet 自己在空间不足时不转换、节点不启动。ANet One 在替换前检查同一条件，空间不足时不替换，
 * 节点继续以原版本运行；空间足够时在步骤中注明转换。
 */

/** 第一个改变数据格式的版本。 */
export const ANET_DATA_FORMAT_VERSION = "0.4.0";

/** 交互存储的文件（与 anet internal/runtime/interactions 一致）：数据库与预写日志。 */
const STORE_FILES = ["interactions.db", "interactions.db-wal"] as const;

/** 从低于 0.4.0 升级到 0.4.0 或更高时，数据格式会改变。 */
export function crossesDataFormat(installed: string | null, carried: string): boolean {
  if (!installed) return false;
  const before = compareComponentVersions(installed, ANET_DATA_FORMAT_VERSION);
  const after = compareComponentVersions(carried, ANET_DATA_FORMAT_VERSION);
  return before === -1 && after !== null && after >= 0;
}

async function storeSize(identityDir: string): Promise<number> {
  let size = 0;
  for (const name of STORE_FILES) {
    const info = await stat(join(identityDir, "interactions", name)).catch(() => null);
    if (info?.isFile()) size += info.size;
  }
  return size;
}

/** home 中最大的一个交互存储（默认身份在 home 根目录，其他身份在 `ids/<名称>`）。 */
export async function largestStore(home: string): Promise<number> {
  let largest = await storeSize(home);
  const names = await readdir(join(home, "ids")).catch(() => [] as string[]);
  for (const name of names) largest = Math.max(largest, await storeSize(join(home, "ids", name)));
  return largest;
}

/** home 所在文件系统中本人可用的字节数；无法读取时为 null（anet 自己的检查同样放行）。 */
export async function freeBytes(home: string): Promise<number | null> {
  try {
    const info = await statfs(home);
    return Number(info.bavail) * Number(info.bsize);
  } catch {
    return null;
  }
}

/**
 * 替换前的检查：数据格式不变时不记步骤；空间不足时记失败并返回 false；否则记录转换并返回 true。
 */
export async function checkDataFormatSpace(
  home: string,
  installed: string | null,
  carried: string,
  steps: StepLog,
  free: (path: string) => Promise<number | null> = freeBytes,
): Promise<boolean> {
  if (!crossesDataFormat(installed, carried)) return true;
  const need = 2 * (await largestStore(home));
  const available = need > 0 ? await free(home) : null;
  if (available !== null && available < need) {
    steps.failed(
      "check-space",
      "insufficient-space",
      `${need} bytes needed in ${home}, ${available} available`,
    );
    return false;
  }
  steps.done("check-space", home, "converts-data");
  return true;
}
