import { randomBytes } from "node:crypto";
import { mkdir, open, readFile, rename, stat, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { ANetComponentId } from "./contract.js";
import { ANET_COMPONENT_IDS } from "./contract.js";

/**
 * 本人选择的唯一持久化：`<应用配置目录>/anet-components.json`。
 *
 * { "version": 1, "automatic": true, "uninstalledByOwner": ["anet-inbox"] }
 *
 * 只记录这两项（specs/anet-components.md）：自动安装开关（缺省开启）与本人经 ANet One 卸载过的组件。
 * 已安装的版本、位置与运行状态每次从磁盘和进程表读取，不在这里保存。
 */

export const ANET_COMPONENTS_CHOICES_FILE = "anet-components.json";
export const ANET_COMPONENTS_LOCK_FILE = "anet-components.lock";
/** 锁文件超过这个时长视为上一次安装中断后留下的，可以接管。 */
export const ANET_COMPONENTS_LOCK_STALE_MS = 10 * 60 * 1000;

export interface ANetComponentsChoices {
  readonly automatic: boolean;
  readonly uninstalledByOwner: readonly ANetComponentId[];
}

export const DEFAULT_ANET_COMPONENTS_CHOICES: ANetComponentsChoices = {
  automatic: true,
  uninstalledByOwner: [],
};

function normalize(value: unknown): ANetComponentsChoices {
  if (typeof value !== "object" || value === null) return DEFAULT_ANET_COMPONENTS_CHOICES;
  const record = value as Record<string, unknown>;
  const held = Array.isArray(record.uninstalledByOwner)
    ? ANET_COMPONENT_IDS.filter((id) => (record.uninstalledByOwner as unknown[]).includes(id))
    : [];
  return { automatic: record.automatic !== false, uninstalledByOwner: held };
}

export async function readANetComponentsChoices(stateDir: string): Promise<ANetComponentsChoices> {
  try {
    return normalize(
      JSON.parse(await readFile(join(stateDir, ANET_COMPONENTS_CHOICES_FILE), "utf8")),
    );
  } catch {
    // 不存在或损坏：按缺省值（自动安装开启，没有卸载记录）。
    return DEFAULT_ANET_COMPONENTS_CHOICES;
  }
}

export async function writeANetComponentsChoices(
  stateDir: string,
  choices: ANetComponentsChoices,
): Promise<void> {
  await mkdir(stateDir, { recursive: true });
  const path = join(stateDir, ANET_COMPONENTS_CHOICES_FILE);
  const temporary = `${path}.${randomBytes(4).toString("hex")}.tmp`;
  const body = {
    version: 1,
    automatic: choices.automatic,
    uninstalledByOwner: ANET_COMPONENT_IDS.filter((id) => choices.uninstalledByOwner.includes(id)),
  };
  await writeFile(temporary, `${JSON.stringify(body, null, 2)}\n`, { mode: 0o600 });
  try {
    await rename(temporary, path);
  } catch (error) {
    await unlink(temporary).catch(() => undefined);
    throw error;
  }
}

/**
 * 跨进程的安装锁：每个窗口有自己的 Host，同一时刻只允许一个 Host 改动组件。
 * 取得时返回释放函数；被占用时返回 null。超时的锁（安装中断）被接管。
 */
export async function acquireANetComponentsLock(
  stateDir: string,
  now: number,
): Promise<(() => Promise<void>) | null> {
  await mkdir(stateDir, { recursive: true });
  const path = join(stateDir, ANET_COMPONENTS_LOCK_FILE);
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const handle = await open(path, "wx", 0o600);
      try {
        await handle.writeFile(`${JSON.stringify({ pid: process.pid, at: now })}\n`);
      } finally {
        await handle.close();
      }
      return async () => {
        await unlink(path).catch(() => undefined);
      };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      const info = await stat(path).catch(() => null);
      if (info && now - info.mtimeMs <= ANET_COMPONENTS_LOCK_STALE_MS) return null;
      await unlink(path).catch(() => undefined);
    }
  }
  return null;
}
