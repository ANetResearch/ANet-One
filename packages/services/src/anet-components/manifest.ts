import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { lstat, readFile, readdir, readlink } from "node:fs/promises";
import { join } from "node:path";
import type { ANetComponentId, ANetComponentKind } from "./contract.js";
import { ANET_COMPONENT_IDS } from "./contract.js";
import { isComponentVersion } from "./version.js";

/**
 * 随包组件清单 `anet-components/manifest.json`（scripts/components-bundle.mjs 写入，specs/anet-components.md）。
 *
 * {
 *   "schema": 1,
 *   "components": [
 *     { "id": "anet", "kind": "binary", "version": "0.3.9", "platform": "darwin", "arch": "arm64",
 *       "path": "anet", "sha256": "<64 个十六进制字符>" },
 *     { "id": "anet-local", "kind": "app", ..., "path": "ANet Local.app", "sha256": "<目录摘要>" }
 *   ]
 * }
 *
 * binary 的 sha256 是文件内容的 SHA-256；app 的 sha256 是 treeDigest 定义的目录摘要。
 * 构建脚本与本文件各实现一份同样的算法，工程测试对同一目录比对两者的结果。
 */

export const ANET_COMPONENTS_MANIFEST = "manifest.json";
export const ANET_COMPONENTS_MANIFEST_SCHEMA = 1;
const MAX_MANIFEST_BYTES = 64 * 1024;
const TREE_DIGEST_HEADER = "anet-components-tree/1\n";

export interface ANetComponentManifestEntry {
  readonly id: ANetComponentId;
  readonly kind: ANetComponentKind;
  readonly version: string;
  readonly platform: string;
  readonly arch: string;
  /** 相对 anet-components 目录的单段文件名。 */
  readonly path: string;
  readonly sha256: string;
}

export type ANetComponentsManifestRead =
  | { readonly state: "absent" }
  | { readonly state: "invalid"; readonly reason: string }
  | { readonly state: "ok"; readonly components: readonly ANetComponentManifestEntry[] };

/** 每个组件固定的种类：守护进程与 Inbox 是可执行文件，ANet Local 是应用程序包。 */
export const ANET_COMPONENT_KINDS: Readonly<Record<ANetComponentId, ANetComponentKind>> = {
  anet: "binary",
  "anet-inbox": "binary",
  "anet-local": "app",
};

function isComponentId(value: unknown): value is ANetComponentId {
  return typeof value === "string" && (ANET_COMPONENT_IDS as readonly string[]).includes(value);
}

/** 单段相对文件名：不得为空、不得含路径分隔符、不得是 . 或 ..，不含控制字符。 */
export function isSafeComponentPath(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    value.length <= 128 &&
    value !== "." &&
    value !== ".." &&
    !/[/\\]/.test(value) &&
    ![...value].some((char) => char.charCodeAt(0) < 0x20 || char.charCodeAt(0) === 0x7f)
  );
}

function parseEntry(value: unknown, index: number): ANetComponentManifestEntry | string {
  if (typeof value !== "object" || value === null) return `components[${index}] is not an object`;
  const entry = value as Record<string, unknown>;
  if (!isComponentId(entry.id)) return `components[${index}].id is unknown`;
  if (entry.kind !== ANET_COMPONENT_KINDS[entry.id]) return `components[${index}].kind is wrong`;
  if (!isComponentVersion(entry.version)) return `components[${index}].version is not a version`;
  if (typeof entry.platform !== "string" || typeof entry.arch !== "string") {
    return `components[${index}] has no platform or architecture`;
  }
  if (!isSafeComponentPath(entry.path)) return `components[${index}].path is not a file name`;
  if (typeof entry.sha256 !== "string" || !/^[0-9a-f]{64}$/.test(entry.sha256)) {
    return `components[${index}].sha256 is not a SHA-256`;
  }
  return {
    id: entry.id,
    kind: ANET_COMPONENT_KINDS[entry.id],
    version: entry.version,
    platform: entry.platform,
    arch: entry.arch,
    path: entry.path,
    sha256: entry.sha256,
  };
}

/** 解析 manifest 文本；不认识的字段忽略，同一 id 出现两次视为无效。 */
export function parseANetComponentsManifest(text: string): ANetComponentsManifestRead {
  let document: unknown;
  try {
    document = JSON.parse(text);
  } catch {
    return { state: "invalid", reason: "manifest is not JSON" };
  }
  if (typeof document !== "object" || document === null) {
    return { state: "invalid", reason: "manifest is not an object" };
  }
  const root = document as Record<string, unknown>;
  if (root.schema !== ANET_COMPONENTS_MANIFEST_SCHEMA) {
    return { state: "invalid", reason: "unsupported manifest schema" };
  }
  if (!Array.isArray(root.components)) {
    return { state: "invalid", reason: "manifest has no component list" };
  }
  const components: ANetComponentManifestEntry[] = [];
  const seen = new Set<string>();
  for (const [index, value] of root.components.entries()) {
    const entry = parseEntry(value, index);
    if (typeof entry === "string") return { state: "invalid", reason: entry };
    const key = `${entry.id}:${entry.platform}:${entry.arch}`;
    if (seen.has(key)) return { state: "invalid", reason: `component ${entry.id} is listed twice` };
    seen.add(key);
    components.push(entry);
  }
  return { state: "ok", components };
}

/** 读取 `<dir>/manifest.json`；目录或文件不存在为 absent。 */
export async function readANetComponentsManifest(dir: string): Promise<ANetComponentsManifestRead> {
  const path = join(dir, ANET_COMPONENTS_MANIFEST);
  let info;
  try {
    info = await lstat(path);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT" || code === "ENOTDIR") return { state: "absent" };
    return { state: "invalid", reason: code ?? "manifest cannot be read" };
  }
  if (!info.isFile()) return { state: "invalid", reason: "manifest is not a file" };
  if (info.size > MAX_MANIFEST_BYTES) return { state: "invalid", reason: "manifest is too large" };
  try {
    return parseANetComponentsManifest(await readFile(path, "utf8"));
  } catch (error) {
    return {
      state: "invalid",
      reason: (error as NodeJS.ErrnoException).code ?? "manifest cannot be read",
    };
  }
}

/** 文件内容的 SHA-256（十六进制）。 */
export async function fileDigest(path: string): Promise<string> {
  const hash = createHash("sha256");
  await new Promise<void>((resolvePromise, reject) => {
    const stream = createReadStream(path);
    stream.on("data", (chunk) => hash.update(chunk));
    stream.on("error", reject);
    stream.on("end", () => resolvePromise());
  });
  return hash.digest("hex");
}

function checkName(rel: string): void {
  if (/[\t\n\r]/.test(rel))
    throw new Error(`unsupported file name in bundle: ${JSON.stringify(rel)}`);
}

/**
 * 应用程序包的目录摘要：对包内每一项（不含根目录）按相对路径的 UTF-8 字节序排序，逐项写一行——
 * 目录 `d\t<路径>`，文件 `f\t<路径>\t<x 或 ->\t<内容 SHA-256>`（x 表示有执行权限），
 * 符号链接 `l\t<路径>\t<目标>`——前面加一行 `anet-components-tree/1`，整体取 SHA-256。
 * 不跟随符号链接；其他类型的文件（套接字、管道、设备）视为错误。
 */
export async function treeDigest(root: string): Promise<string> {
  const lines: Array<{ readonly key: Buffer; readonly line: string }> = [];
  const walk = async (dir: string, prefix: string): Promise<void> => {
    const entries = await readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      checkName(rel);
      const full = join(dir, entry.name);
      const info = await lstat(full);
      if (info.isSymbolicLink()) {
        const target = await readlink(full);
        checkName(target);
        lines.push({ key: Buffer.from(rel), line: `l\t${rel}\t${target}\n` });
      } else if (info.isDirectory()) {
        lines.push({ key: Buffer.from(rel), line: `d\t${rel}\n` });
        await walk(full, rel);
      } else if (info.isFile()) {
        const executable = (info.mode & 0o111) !== 0 ? "x" : "-";
        lines.push({
          key: Buffer.from(rel),
          line: `f\t${rel}\t${executable}\t${await fileDigest(full)}\n`,
        });
      } else {
        throw new Error(`unsupported file type in bundle: ${rel}`);
      }
    }
  };
  await walk(root, "");
  lines.sort((left, right) => Buffer.compare(left.key, right.key));
  const hash = createHash("sha256");
  hash.update(TREE_DIGEST_HEADER);
  for (const item of lines) hash.update(item.line);
  return hash.digest("hex");
}

/** 组件的摘要：binary 取文件 SHA-256，app 取目录摘要。 */
export function componentDigest(kind: ANetComponentKind, path: string): Promise<string> {
  return kind === "app" ? treeDigest(path) : fileDigest(path);
}
