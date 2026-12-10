#!/usr/bin/env node
// macOS pre-sign plan for ANet One.
//
// electron-builder signs the application bundle itself, but `mac.signIgnore` in
// packages/desktop/electron-builder.config.js excludes the directories under
// Contents/Resources that carry runtime executables (anet-one-agent, tools, cua-helper). Those
// files must be signed before electron-builder copies them into the bundle, otherwise
// notarisation rejects the unsigned or ad-hoc signed Mach-O files.
//
// This module derives the list from the electron-builder configuration instead of a
// hand-written list: every `extraResources` entry whose destination falls under a
// `signIgnore` pattern is a pre-sign root, and every Mach-O file below such a root is
// reported with its kind. scripts/mac-presign.sh consumes the tab-separated output.

import { lstat, open, readdir } from "node:fs/promises";
import { isAbsolute, join, resolve } from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";
import { readComponentsManifest } from "./components-bundle.mjs";

const workspaceRoot = resolve(import.meta.dirname, "..");
const desktopPackageRoot = resolve(workspaceRoot, "packages", "desktop");

const MH_MAGIC = 0xfeedface;
const MH_CIGAM = 0xcefaedfe;
const MH_MAGIC_64 = 0xfeedfacf;
const MH_CIGAM_64 = 0xcffaedfe;
const FAT_MAGIC = 0xcafebabe;
const FAT_MAGIC_64 = 0xcafebabf;

const MH_OBJECT = 0x1;
const MH_EXECUTE = 0x2;
const MH_DYLIB = 0x6;
const MH_DYLINKER = 0x7;
const MH_BUNDLE = 0x8;

// Java class files share the 0xcafebabe magic; their next word is the class file
// version (45 or higher), whereas a universal binary stores a small slice count.
const MAX_FAT_ARCH_COUNT = 44;
const HEADER_BYTES = 4096;
// ANet components (scripts/components-bundle.mjs, specs/anet-components.md) are carried in this
// resource directory. Their binaries are signed one by one and the nested application
// inside-out, after which the manifest records the signed digests.
const COMPONENTS_RESOURCE_DIR = "anet-components";
const NESTED_BUNDLE_PATTERN = /\.(?:app|framework|xpc|appex|bundle|plugin)$/;

/**
 * Classifies a Mach-O header.
 * @param {Buffer} header The first bytes of the file (at least 16 bytes for a thin image).
 * @param {(offset: number) => Buffer | null} [readSliceHeader] Returns the header of a universal slice.
 * @returns {"executable" | "library" | "object" | "other" | null} null when the file is not Mach-O.
 */
export function classifyMachOHeader(header, readSliceHeader) {
  if (!header || header.length < 8) return null;
  const magicBE = header.readUInt32BE(0);
  if (magicBE === FAT_MAGIC || magicBE === FAT_MAGIC_64) {
    const count = header.readUInt32BE(4);
    if (count === 0 || count > MAX_FAT_ARCH_COUNT) return null;
    const firstArchOffset =
      magicBE === FAT_MAGIC_64 ? Number(header.readBigUInt64BE(8 + 8)) : header.readUInt32BE(8 + 8);
    const slice = readSliceHeader ? readSliceHeader(firstArchOffset) : null;
    const kind = slice ? classifyMachOHeader(slice) : null;
    return kind ?? "other";
  }
  if (header.length < 16) return null;
  let fileType;
  if (magicBE === MH_MAGIC || magicBE === MH_MAGIC_64) {
    fileType = header.readUInt32BE(12);
  } else if (magicBE === MH_CIGAM || magicBE === MH_CIGAM_64) {
    fileType = header.readUInt32LE(12);
  } else {
    return null;
  }
  switch (fileType) {
    case MH_EXECUTE:
      return "executable";
    case MH_DYLIB:
    case MH_BUNDLE:
    case MH_DYLINKER:
      return "library";
    case MH_OBJECT:
      return "object";
    default:
      return "other";
  }
}

async function readBytes(handle, position, length) {
  const buffer = Buffer.alloc(length);
  const { bytesRead } = await handle.read(buffer, 0, length, position);
  return buffer.subarray(0, bytesRead);
}

export async function classifyMachOFile(filePath) {
  const handle = await open(filePath, "r");
  try {
    const header = await readBytes(handle, 0, HEADER_BYTES);
    const magicBE = header.length >= 4 ? header.readUInt32BE(0) : 0;
    if (magicBE !== FAT_MAGIC && magicBE !== FAT_MAGIC_64) {
      return classifyMachOHeader(header);
    }
    const count = header.length >= 8 ? header.readUInt32BE(4) : 0;
    if (count === 0 || count > MAX_FAT_ARCH_COUNT || header.length < 32) return null;
    const firstArchOffset =
      magicBE === FAT_MAGIC_64 ? Number(header.readBigUInt64BE(16)) : header.readUInt32BE(16);
    const slice = await readBytes(handle, firstArchOffset, 32);
    return classifyMachOHeader(header, () => slice);
  } finally {
    await handle.close();
  }
}

function toRegExps(patterns) {
  if (patterns == null) return [];
  return (Array.isArray(patterns) ? patterns : [patterns]).map((pattern) => new RegExp(pattern));
}

/**
 * Returns the extraResources entries that electron-builder will not sign because their
 * destination under Contents/Resources matches `mac.signIgnore`.
 */
export function resolvePresignRoots({ config, desktopRoot = desktopPackageRoot }) {
  const ignore = toRegExps(config?.mac?.signIgnore);
  const productName = config?.productName ?? "ANet One";
  const resourcesPrefix = `/${productName}.app/Contents/Resources/`;
  const roots = [];
  for (const entry of config?.extraResources ?? []) {
    const from = typeof entry === "string" ? entry : entry?.from;
    const to = typeof entry === "string" ? entry : (entry?.to ?? entry?.from);
    if (!from || !to) continue;
    const destination = `${resourcesPrefix}${to.replace(/^\.?\/+/, "")}`;
    if (!ignore.some((pattern) => pattern.test(destination))) continue;
    const source = isAbsolute(from) ? from : resolve(desktopRoot, from);
    if (to.replace(/^\.?\/+/, "").replace(/\/+$/, "") === COMPONENTS_RESOURCE_DIR) {
      roots.push({ source, destination: to, kind: "components" });
      continue;
    }
    // A nested .app was signed, notarised and stapled on its own; re-signing it would
    // change its CDHash and invalidate the stapled ticket, so it is only verified.
    const kind = /\.app\/?$/.test(source) ? "bundle-verify" : "scan";
    roots.push({ source, destination: to, kind });
  }
  return roots;
}

async function* walkFiles(root) {
  let stat;
  try {
    stat = await lstat(root);
  } catch {
    return;
  }
  if (stat.isSymbolicLink()) return;
  if (stat.isFile()) {
    yield root;
    return;
  }
  if (!stat.isDirectory()) return;
  const entries = await readdir(root, { withFileTypes: true });
  for (const entry of entries) {
    const child = join(root, entry.name);
    if (entry.isSymbolicLink()) continue;
    if (entry.isDirectory()) {
      yield* walkFiles(child);
    } else if (entry.isFile()) {
      yield child;
    }
  }
}

async function* walkBundle(root) {
  for (const entry of await readdir(root, { withFileTypes: true })) {
    const child = join(root, entry.name);
    if (entry.isSymbolicLink()) continue;
    if (entry.isDirectory()) {
      yield* walkBundle(child);
      if (NESTED_BUNDLE_PATTERN.test(entry.name)) yield { path: child, bundle: true };
    } else if (entry.isFile()) {
      yield { path: child, bundle: false };
    }
  }
}

/**
 * The signing plan of the ANet components directory: each carried binary; for the
 * application, every Mach-O file and nested bundle below it (deepest first, so that code is
 * signed before the bundle that contains it) and then the application itself; finally the
 * manifest, whose digests must be recomputed after signing.
 */
export async function collectComponentsPresignItems(dir) {
  const manifest = await readComponentsManifest(dir);
  if (!manifest) return [{ kind: "missing-root", path: dir }];
  const items = [];
  for (const component of manifest.components) {
    const path = join(dir, component.path);
    if (component.kind !== "app") {
      items.push({ kind: "component-binary", path });
      continue;
    }
    for await (const entry of walkBundle(path)) {
      if (entry.bundle || (await classifyMachOFile(entry.path)) != null) {
        items.push({ kind: "component-app-code", path: entry.path });
      }
    }
    items.push({ kind: "component-app", path });
  }
  if (manifest.components.length > 0) items.push({ kind: "components-manifest", path: dir });
  return items;
}

function depth(filePath) {
  return filePath.split(/[\\/]/).length;
}

/**
 * Collects the pre-sign plan. Libraries come first (deepest path first), then
 * executables, so that a binary is never signed before the code it loads.
 */
export async function collectPresignPlan(roots) {
  const items = [];
  for (const root of roots) {
    let exists = true;
    try {
      await lstat(root.source);
    } catch {
      exists = false;
    }
    if (!exists) {
      items.push({ kind: "missing-root", path: root.source });
      continue;
    }
    if (root.kind === "bundle-verify") {
      items.push({ kind: "bundle-verify", path: root.source });
      continue;
    }
    if (root.kind === "components") {
      items.push(...(await collectComponentsPresignItems(root.source)));
      continue;
    }
    for await (const filePath of walkFiles(root.source)) {
      const kind = await classifyMachOFile(filePath);
      if (kind == null) continue;
      items.push({ kind, path: filePath });
    }
  }
  const order = {
    library: 0,
    other: 1,
    executable: 2,
    object: 3,
    "bundle-verify": 4,
    "component-binary": 5,
    "component-app-code": 6,
    "component-app": 7,
    "components-manifest": 8,
  };
  return items.sort((left, right) => {
    if (left.kind === "missing-root" || right.kind === "missing-root") {
      return left.kind === right.kind ? 0 : left.kind === "missing-root" ? -1 : 1;
    }
    const byKind = order[left.kind] - order[right.kind];
    if (byKind !== 0) return byKind;
    const byDepth = depth(right.path) - depth(left.path);
    return byDepth !== 0 ? byDepth : left.path.localeCompare(right.path);
  });
}

function parseArgs(argv) {
  const options = {
    arch: process.env.ANET_ONE_TARGET_ARCH || process.arch,
    json: false,
    roots: false,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--") continue;
    if (arg === "--json") options.json = true;
    else if (arg === "--roots") options.roots = true;
    else if (arg === "--arch") options.arch = argv[++index];
    else if (arg.startsWith("--arch=")) options.arch = arg.slice("--arch=".length);
    else if (arg === "-h" || arg === "--help") options.help = true;
    else throw new Error(`Unknown option: ${arg}`);
  }
  if (!options.help && !["arm64", "x64"].includes(options.arch)) {
    throw new Error(`Unsupported architecture: ${options.arch} (expected arm64 or x64)`);
  }
  return options;
}

const usage = `Usage: node scripts/mac-signing-plan.mjs [--arch arm64|x64] [--roots] [--json]

Prints the Mach-O files that must be signed before electron-builder runs, derived from
mac.signIgnore and extraResources in packages/desktop/electron-builder.config.js.
Output lines are "<kind><TAB><path>"; kinds: library, executable, other, object,
bundle-verify, missing-root, and for the ANet components component-binary,
component-app-code, component-app and components-manifest. --roots prints the pre-sign
roots only.`;

async function loadDesktopBuilderConfig(arch) {
  // The configuration reads the target platform when it is imported.
  process.env.ANET_ONE_TARGET_OS = "darwin";
  process.env.ANET_ONE_TARGET_ARCH = arch;
  const configUrl = pathToFileURL(resolve(desktopPackageRoot, "electron-builder.config.js")).href;
  const { default: config } = await import(configUrl);
  return config;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    console.log(usage);
    return;
  }
  // Configuration hooks log to stdout; keep stdout for the plan only.
  const log = console.log;
  console.log = (...args) => console.error(...args);
  let config;
  try {
    config = await loadDesktopBuilderConfig(options.arch);
  } finally {
    console.log = log;
  }
  const roots = resolvePresignRoots({ config });
  if (options.roots) {
    if (options.json) {
      process.stdout.write(`${JSON.stringify(roots, null, 2)}\n`);
    } else {
      for (const root of roots) process.stdout.write(`${root.kind}\t${root.source}\n`);
    }
    return;
  }
  const plan = await collectPresignPlan(roots);
  if (options.json) {
    process.stdout.write(`${JSON.stringify({ arch: options.arch, roots, plan }, null, 2)}\n`);
    return;
  }
  for (const item of plan) process.stdout.write(`${item.kind}\t${item.path}\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await main();
  } catch (error) {
    console.error(`[mac-signing-plan] ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}
