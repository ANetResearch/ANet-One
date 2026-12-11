import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";

/**
 * Node dist 下载源的唯一解析点（本包内）。默认使用 Node 官方发布地址；
 * 构建机访问不到时可用 `ANET_ONE_NODE_DIST_MIRROR` 指向镜像，镜像须提供同样的目录结构与 SHASUMS256.txt。
 *
 * 单独成模块而不是留在 stageCli.ts：后者末尾是顶层 `await main()`，import 即执行，
 * 无法在测试里引用。
 */
export const DEFAULT_NODE_DIST_BASE = "https://nodejs.org/dist";

export function resolveNodeDistBase(env: NodeJS.ProcessEnv = process.env): string {
  const mirror = env.ANET_ONE_NODE_DIST_MIRROR?.trim();
  return (mirror || DEFAULT_NODE_DIST_BASE).replace(/\/+$/u, "");
}

/** 从 Node 发布目录的 SHASUMS256.txt 中取出指定归档的 SHA-256；缺失时抛错，不允许跳过校验。 */
export function readNodeArchiveSha256(shasums: string, archiveName: string): string {
  for (const line of shasums.split(/\r?\n/u)) {
    const match = /^([0-9a-f]{64})\s+\*?(\S+)$/iu.exec(line.trim());
    if (match && match[2] === archiveName) return match[1]!.toLowerCase();
  }
  throw new Error(`SHASUMS256.txt has no entry for ${archiveName}`);
}

/** 校验已下载的 Node 归档与 SHASUMS256.txt 中的摘要一致；不一致时抛错。 */
export async function verifyNodeArchive(
  archivePath: string,
  archiveName: string,
  shasums: string,
): Promise<void> {
  const expected = readNodeArchiveSha256(shasums, archiveName);
  const actual = createHash("sha256")
    .update(await readFile(archivePath))
    .digest("hex");
  if (actual !== expected) {
    throw new Error(`SHA-256 mismatch for ${archiveName}: expected ${expected}, got ${actual}`);
  }
}
