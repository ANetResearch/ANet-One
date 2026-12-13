#!/usr/bin/env node
// ANet components carried by ANet One (specs/anet-components.md).
//
// The desktop package carries the anet daemon, ANet Inbox and, on macOS, ANet Local in
// Contents/Resources/anet-components (resources/anet-components on Linux and Windows; on
// Windows only anet.exe, since ANet Inbox does not run there), with a
// manifest that records each component's version, platform, architecture, file name and
// SHA-256. The Host installs them on first launch and verifies every copy against the
// manifest.
//
//   stage    assembles packages/desktop/bundled-components/<os>-<arch>/anet-components from
//            the local input directory named by ANET_ONE_COMPONENTS_DIR and writes the
//            manifest. Without the variable the directory holds an empty manifest and the
//            build carries no components. Nothing is downloaded.
//   refresh  recomputes the SHA-256 values after signing (scripts/mac-presign.sh).
//   verify   checks a directory against its manifest; with --codesign also the signatures.
//
// Input layout: $ANET_ONE_COMPONENTS_DIR/<os>-<arch>/{anet, anet-inbox, ANet Local.app}, and
// $ANET_ONE_COMPONENTS_DIR/win32-x64/anet.exe for Windows
// and, when the binaries cannot run on the build host, $ANET_ONE_COMPONENTS_DIR/versions.json
// ({"anet": "0.3.9", "anet-inbox": "0.1.0"}).
//
// The tree digest of an application bundle is defined in
// packages/services/src/anet-components/manifest.ts; both implementations are compared by
// packages/desktop/test/anetComponentsPackaging.test.ts.

import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import {
  chmod,
  copyFile,
  cp,
  lstat,
  mkdir,
  open,
  readFile,
  readdir,
  readlink,
  rm,
  writeFile,
} from "node:fs/promises";
import { join, resolve } from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";
import { getTargetPlatform } from "../packages/desktop/scripts/target-platform.mjs";

const workspaceRoot = resolve(import.meta.dirname, "..");
const desktopRoot = resolve(workspaceRoot, "packages", "desktop");

export const COMPONENTS_INPUT_ENV = "ANET_ONE_COMPONENTS_DIR";
export const MANIFEST_FILE = "manifest.json";
export const MANIFEST_SCHEMA = 1;
const TREE_DIGEST_HEADER = "anet-components-tree/1\n";

/** The components, in installation order. */
export const COMPONENTS = [
  {
    id: "anet",
    file: "anet",
    kind: "binary",
    versionArgs: ["--version"],
    platforms: ["darwin", "linux", "win32"],
  },
  {
    id: "anet-local",
    file: "ANet Local.app",
    kind: "app",
    versionArgs: null,
    platforms: ["darwin"],
  },
  {
    id: "anet-inbox",
    file: "anet-inbox",
    kind: "binary",
    versionArgs: ["version"],
    platforms: ["darwin", "linux"],
  },
];

/** The file name of a component on a platform: Windows executables end in .exe. */
export function componentFile(component, os) {
  return os === "win32" && component.kind === "binary" ? `${component.file}.exe` : component.file;
}

const VERSION_PATTERN =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;
const VERSION_IN_TEXT =
  /(?:^|[\s(v])((?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?)(?=$|[\s),;])/;

function log(message) {
  console.error(`[anet-components] ${message}`);
}

export function isComponentVersion(value) {
  return typeof value === "string" && value.length <= 64 && VERSION_PATTERN.test(value);
}

/** The version in the first non-empty line of a `--version` output. */
export function versionFromOutput(output) {
  const line = String(output)
    .split(/\r?\n/)
    .map((item) => item.trim())
    .find((item) => item.length > 0);
  if (!line) return null;
  const match = VERSION_IN_TEXT.exec(line);
  return match && isComponentVersion(match[1]) ? match[1] : null;
}

export async function fileDigest(path) {
  const hash = createHash("sha256");
  await new Promise((resolvePromise, reject) => {
    const stream = createReadStream(path);
    stream.on("data", (chunk) => hash.update(chunk));
    stream.on("error", reject);
    stream.on("end", resolvePromise);
  });
  return hash.digest("hex");
}

function checkName(name) {
  if (/[\t\n\r]/.test(name))
    throw new Error(`unsupported file name in bundle: ${JSON.stringify(name)}`);
}

/**
 * Digest of an application bundle: one line per entry below the root, sorted by the UTF-8
 * bytes of the relative path: `d\t<path>` for a directory, `f\t<path>\t<x|->\t<sha256>` for
 * a file (x when any execute bit is set), `l\t<path>\t<target>` for a symbolic link;
 * preceded by `anet-components-tree/1`, hashed with SHA-256. Links are not followed.
 */
export async function treeDigest(root) {
  const lines = [];
  const walk = async (dir, prefix) => {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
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

export function componentDigest(kind, path) {
  return kind === "app" ? treeDigest(path) : fileDigest(path);
}

export function defaultStageDir(platformKey) {
  return join(desktopRoot, "bundled-components", platformKey, "anet-components");
}

/** Reads `<dir>/manifest.json`; null when it does not exist. */
export async function readComponentsManifest(dir) {
  let text;
  try {
    text = await readFile(join(dir, MANIFEST_FILE), "utf8");
  } catch (error) {
    if (error?.code === "ENOENT" || error?.code === "ENOTDIR") return null;
    throw error;
  }
  const manifest = JSON.parse(text);
  if (manifest?.schema !== MANIFEST_SCHEMA || !Array.isArray(manifest.components)) {
    throw new Error(
      `${join(dir, MANIFEST_FILE)} is not an ANet components manifest (schema ${MANIFEST_SCHEMA})`,
    );
  }
  return manifest;
}

async function writeManifest(dir, manifest) {
  await writeFile(join(dir, MANIFEST_FILE), `${JSON.stringify(manifest, null, 2)}\n`, {
    mode: 0o644,
  });
}

async function readHeader(path, length) {
  const handle = await open(path, "r");
  try {
    const buffer = Buffer.alloc(length);
    const { bytesRead } = await handle.read(buffer, 0, length, 0);
    return buffer.subarray(0, bytesRead);
  } finally {
    await handle.close();
  }
}

const MACHO_CPU = { arm64: 0x0100000c, x64: 0x01000007 };
const ELF_MACHINE = { arm64: 183, x64: 62 };
const PE_MACHINE = { arm64: 0xaa64, x64: 0x8664 };

/**
 * Whether a binary is an executable for the target: Mach-O on macOS (thin or universal), ELF on
 * Linux, PE (MZ header, PE signature, machine type) on Windows.
 */
export async function binaryMatchesTarget(path, os, arch) {
  const header = await readHeader(path, 4096);
  if (header.length < 20) return false;
  if (os === "darwin") {
    const magicLE = header.readUInt32LE(0);
    if (magicLE === 0xfeedfacf || magicLE === 0xfeedface)
      return header.readUInt32LE(4) === MACHO_CPU[arch];
    const magicBE = header.readUInt32BE(0);
    if (magicBE === 0xcafebabe) {
      const count = header.readUInt32BE(4);
      if (count === 0 || count > 16) return false;
      for (let index = 0; index < count; index += 1) {
        const offset = 8 + index * 20;
        if (offset + 4 > header.length) return false;
        if (header.readUInt32BE(offset) === MACHO_CPU[arch]) return true;
      }
    }
    return false;
  }
  if (os === "linux") {
    if (header.readUInt32BE(0) !== 0x7f454c46) return false;
    const machine = header[5] === 1 ? header.readUInt16LE(18) : header.readUInt16BE(18);
    return machine === ELF_MACHINE[arch];
  }
  if (os === "win32") {
    if (header.toString("latin1", 0, 2) !== "MZ" || header.length < 64) return false;
    const offset = header.readUInt32LE(60);
    if (offset + 6 > header.length) return false;
    if (header.toString("latin1", offset, offset + 4) !== "PE\0\0") return false;
    return header.readUInt16LE(offset + 4) === PE_MACHINE[arch];
  }
  return false;
}

function runVersionCommand(path, args) {
  return new Promise((resolvePromise) => {
    execFile(
      path,
      args,
      { timeout: 10_000, encoding: "utf8", windowsHide: true },
      (error, stdout, stderr) => {
        resolvePromise(error ? null : (versionFromOutput(stdout) ?? versionFromOutput(stderr)));
      },
    );
  });
}

function plistString(xml, key) {
  const match = new RegExp(`<key>\\s*${key}\\s*</key>\\s*<string>([^<]*)</string>`).exec(xml);
  if (!match) return null;
  return match[1]
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&apos;", "'")
    .replaceAll("&amp;", "&")
    .trim();
}

async function readInfoPlist(appPath) {
  const plistPath = join(appPath, "Contents", "Info.plist");
  const raw = await readFile(plistPath);
  if (raw.subarray(0, 6).toString("latin1") !== "bplist") return raw.toString("utf8");
  if (process.platform !== "darwin") {
    throw new Error(
      `${plistPath} is a binary property list; stage it on a Mac or convert it to XML`,
    );
  }
  return new Promise((resolvePromise, reject) => {
    execFile(
      "/usr/bin/plutil",
      ["-convert", "xml1", "-o", "-", plistPath],
      { encoding: "utf8" },
      (error, stdout) => (error ? reject(error) : resolvePromise(stdout)),
    );
  });
}

async function appVersion(appPath) {
  const xml = await readInfoPlist(appPath);
  const version = plistString(xml, "CFBundleShortVersionString");
  const executable = plistString(xml, "CFBundleExecutable");
  if (!isComponentVersion(version)) {
    throw new Error(
      `${appPath}: CFBundleShortVersionString is missing or not a version (${version})`,
    );
  }
  if (!executable) throw new Error(`${appPath}: CFBundleExecutable is missing`);
  const main = await lstat(join(appPath, "Contents", "MacOS", executable)).catch(() => null);
  if (!main?.isFile()) throw new Error(`${appPath}: Contents/MacOS/${executable} is missing`);
  return version;
}

async function readDeclaredVersions(inputDir) {
  try {
    const versions = JSON.parse(await readFile(join(inputDir, "versions.json"), "utf8"));
    return typeof versions === "object" && versions !== null ? versions : {};
  } catch (error) {
    if (error?.code === "ENOENT") return {};
    throw new Error(`${join(inputDir, "versions.json")}: ${error.message}`);
  }
}

/**
 * Assembles the components directory for one target. Returns the manifest written.
 *
 * @param {object} options
 * @param {string | null | undefined} options.inputDir  ANET_ONE_COMPONENTS_DIR; empty: no components.
 * @param {string} options.outDir  The directory to (re)create.
 * @param {"darwin" | "linux" | "win32"} options.os
 * @param {"arm64" | "x64"} options.arch
 * @param {boolean} [options.checkBinaryFormat]  Check the Mach-O or ELF header (tests turn it off).
 * @param {(path: string, args: string[]) => Promise<string | null>} [options.runVersion]
 */
export async function stageComponents({
  inputDir,
  outDir,
  os,
  arch,
  checkBinaryFormat = true,
  runVersion = runVersionCommand,
}) {
  await rm(outDir, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });
  const manifest = { schema: MANIFEST_SCHEMA, platform: os, arch, components: [] };
  if (!inputDir) {
    log(`${COMPONENTS_INPUT_ENV} is not set: this build carries no ANet components`);
    await writeManifest(outDir, manifest);
    return manifest;
  }
  if (os !== "darwin" && os !== "linux" && os !== "win32") {
    log(`ANet components are not carried on ${os}`);
    await writeManifest(outDir, manifest);
    return manifest;
  }
  const root = resolve(inputDir);
  const sourceDir = join(root, `${os}-${arch}`);
  const sourceInfo = await lstat(sourceDir).catch(() => null);
  if (!sourceInfo?.isDirectory()) {
    throw new Error(`${COMPONENTS_INPUT_ENV} has no directory ${os}-${arch}: ${sourceDir}`);
  }
  const declared = await readDeclaredVersions(root);
  const hostMatches = process.platform === os && process.arch === arch;
  for (const component of COMPONENTS) {
    if (!component.platforms.includes(os)) continue;
    const file = componentFile(component, os);
    const source = join(sourceDir, file);
    const info = await lstat(source).catch(() => null);
    if (!info) {
      log(`${component.id}: ${source} not found; not carried`);
      continue;
    }
    let version;
    if (component.kind === "app") {
      if (!info.isDirectory()) throw new Error(`${source} is not an application bundle`);
      version = await appVersion(source);
    } else {
      if (!info.isFile()) throw new Error(`${source} is not a file`);
      // Windows has no executable bit; the PE header below identifies the program.
      if (os !== "win32" && (info.mode & 0o111) === 0)
        throw new Error(`${source} is not executable`);
      if (checkBinaryFormat && !(await binaryMatchesTarget(source, os, arch))) {
        throw new Error(`${source} is not a ${os}-${arch} executable`);
      }
      const measured = hostMatches ? await runVersion(source, component.versionArgs) : null;
      const listed = declared[component.id] ?? null;
      if (measured && listed && measured !== listed) {
        throw new Error(
          `${component.id}: the binary reports ${measured}, versions.json lists ${listed}`,
        );
      }
      version = measured ?? listed;
      if (!isComponentVersion(version)) {
        throw new Error(
          `${component.id}: version unknown; run the build on ${os}-${arch} or list it in ${join(root, "versions.json")}`,
        );
      }
    }
    const target = join(outDir, file);
    if (component.kind === "app") {
      await cp(source, target, {
        recursive: true,
        verbatimSymlinks: true,
        preserveTimestamps: true,
      });
    } else {
      await copyFile(source, target);
      await chmod(target, 0o755);
    }
    manifest.components.push({
      id: component.id,
      kind: component.kind,
      version,
      platform: os,
      arch,
      path: file,
      sha256: await componentDigest(component.kind, target),
    });
    log(`${component.id} ${version} staged`);
  }
  await writeManifest(outDir, manifest);
  return manifest;
}

/** Recomputes the digests after the files were signed. */
export async function refreshManifest(dir) {
  const manifest = await readComponentsManifest(dir);
  if (!manifest) throw new Error(`no manifest in ${dir}`);
  for (const component of manifest.components) {
    component.sha256 = await componentDigest(component.kind, join(dir, component.path));
  }
  await writeManifest(dir, manifest);
  return manifest;
}

function codesignVerify(path, deep) {
  return new Promise((resolvePromise) => {
    execFile(
      "codesign",
      ["--verify", "--strict", ...(deep ? ["--deep"] : []), path],
      { encoding: "utf8" },
      (error, _stdout, stderr) => resolvePromise(error ? stderr.trim() || error.message : null),
    );
  });
}

/**
 * Checks a components directory against its manifest. Returns the problems found (empty
 * when everything matches, or when the directory carries no manifest at all).
 */
export async function verifyComponents(dir, { os, arch, codesign = false } = {}) {
  const manifest = await readComponentsManifest(dir);
  if (!manifest) return { manifest: null, problems: [] };
  const problems = [];
  const known = new Map(COMPONENTS.map((component) => [component.id, component]));
  for (const component of manifest.components) {
    const spec = known.get(component.id);
    if (
      !spec ||
      spec.kind !== component.kind ||
      componentFile(spec, component.platform) !== component.path
    ) {
      problems.push(`${component.id}: unexpected entry`);
      continue;
    }
    if ((os && component.platform !== os) || (arch && component.arch !== arch)) {
      problems.push(`${component.id}: built for ${component.platform}-${component.arch}`);
    }
    const path = join(dir, component.path);
    let digest = null;
    try {
      digest = await componentDigest(component.kind, path);
    } catch (error) {
      problems.push(`${component.id}: ${path} cannot be read (${error.code ?? error.message})`);
      continue;
    }
    if (digest !== component.sha256)
      problems.push(`${component.id}: SHA-256 differs from the manifest`);
    if (codesign) {
      const failure = await codesignVerify(path, component.kind === "app");
      if (failure) problems.push(`${component.id}: signature does not verify: ${failure}`);
    }
  }
  return { manifest, problems };
}

const usage = `Usage:
  node scripts/components-bundle.mjs stage [--os darwin|linux|win32] [--arch arm64|x64] [--out <dir>]
  node scripts/components-bundle.mjs refresh --dir <dir>
  node scripts/components-bundle.mjs verify --dir <dir> [--os <os>] [--arch <arch>] [--codesign]

stage reads ${COMPONENTS_INPUT_ENV}/<os>-<arch>/{anet, anet-inbox, ANet Local.app}; without the
variable the build carries no components. The target defaults to ANET_ONE_TARGET_OS and
ANET_ONE_TARGET_ARCH, or this computer.`;

function parseArgs(argv) {
  const command = argv[0] === "-h" || argv[0] === "--help" ? "help" : argv[0];
  const options = { command, codesign: false };
  for (let index = 1; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--os") options.os = argv[++index];
    else if (arg === "--arch") options.arch = argv[++index];
    else if (arg === "--out") options.out = argv[++index];
    else if (arg === "--dir") options.dir = argv[++index];
    else if (arg === "--codesign") options.codesign = true;
    else if (arg === "-h" || arg === "--help") options.command = "help";
    else throw new Error(`unknown option: ${arg}`);
  }
  return options;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  switch (options.command) {
    case "stage": {
      if (options.os) process.env.ANET_ONE_TARGET_OS = options.os;
      if (options.arch) process.env.ANET_ONE_TARGET_ARCH = options.arch;
      const target = getTargetPlatform();
      const manifest = await stageComponents({
        inputDir: process.env[COMPONENTS_INPUT_ENV]?.trim() || null,
        outDir: options.out ? resolve(options.out) : defaultStageDir(target.key),
        os: target.os,
        arch: target.arch,
      });
      log(`${manifest.components.length} component(s) for ${target.key}`);
      return;
    }
    case "refresh": {
      if (!options.dir) throw new Error("refresh needs --dir");
      const manifest = await refreshManifest(resolve(options.dir));
      log(
        `manifest refreshed: ${manifest.components.map((c) => `${c.id} ${c.sha256.slice(0, 12)}`).join(", ") || "no components"}`,
      );
      return;
    }
    case "verify": {
      if (!options.dir) throw new Error("verify needs --dir");
      const { manifest, problems } = await verifyComponents(resolve(options.dir), options);
      if (problems.length > 0) throw new Error(`verification failed:\n- ${problems.join("\n- ")}`);
      log(
        manifest
          ? `${manifest.components.length} component(s) verified`
          : "no manifest: no components carried",
      );
      return;
    }
    case "help":
    case undefined:
      console.log(usage);
      return;
    default:
      throw new Error(`unknown command: ${options.command}\n${usage}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await main();
  } catch (error) {
    log(`error: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}
