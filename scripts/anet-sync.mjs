#!/usr/bin/env node
// Builds the ANet One tree for an upstream release: rename, remove the upstream files
// that the fork does not carry, add the fork's own files, apply the patch series, run
// the checks.
//
//   node scripts/anet-sync.mjs --upstream <checkout of the upstream branch> --to <new directory>
//
// Run it from the ANet One repository (main). The result in --to is a complete tree;
// it replaces the contents of main in one commit (docs/anet/fork/sync.rst).

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Files that belong to the fork and have no upstream counterpart.
const KIT = [
  ".github/workflows/anet-checks.yml",
  ".readthedocs.yaml",
  "docs/anet",
  "patches/anet",
  "scripts/anet-brand-assets.mjs",
  "scripts/anet-checks-baseline.json",
  "scripts/anet-checks.mjs",
  "scripts/anet-message-entries.mjs",
  "scripts/anet-make-patch.mjs",
  "scripts/anet-rebrand.mjs",
  "scripts/anet-sync.mjs",
];

const args = parseArgs(process.argv.slice(2));
const upstream = path.resolve(args.upstream);
const to = path.resolve(args.to);
const report = path.join(os.tmpdir(), `anet-rebrand-report-${process.pid}.json`);

run(process.execPath, [path.join(repo, "scripts/anet-rebrand.mjs"), "--from", upstream, "--to", to, "--report", report]);

// Upstream files that the fork does not carry. Entries before the first patch heading
// go now; the entries under "# NNNN-name: ..." go just before that patch is applied,
// so an earlier patch may still change a file that a later one deletes.
const removeList = path.join(repo, "patches/anet/remove.txt");
const removals = fs.existsSync(removeList) ? parseRemoveList(fs.readFileSync(removeList, "utf8")) : { general: [], blocks: new Map() };
console.log(`removed ${removePaths(to, removals.general, "remove.txt")} upstream files (patches/anet/remove.txt)`);

for (const entry of KIT) {
  const source = path.join(repo, entry);
  if (!fs.existsSync(source)) continue;
  const target = path.join(to, entry);
  if (fs.existsSync(target)) fail(`${entry} exists upstream; the fork's copy would replace it`);
  fs.cpSync(source, target, { recursive: true });
}

const patchDir = path.join(to, "patches/anet");
const patches = fs.existsSync(patchDir) ? fs.readdirSync(patchDir).filter((f) => /^\d{4}-.*\.patch$/.test(f)).sort() : [];
for (const name of removals.blocks.keys()) {
  if (!patches.includes(`${name}.patch`)) fail(`remove.txt names ${name}, but patches/anet/${name}.patch does not exist`);
}
for (const patch of patches) {
  const block = removals.blocks.get(patch.replace(/\.patch$/, ""));
  if (block) removePaths(to, block, `remove.txt (${patch})`);
  try {
    execFileSync("git", ["apply", "--whitespace=nowarn", path.join(patchDir, patch)], { cwd: to, stdio: ["ignore", "inherit", "pipe"] });
    console.log(`applied ${patch}`);
  } catch (error) {
    fail(`${patch} does not apply:\n${error.stderr?.toString() ?? error.message}\nRewrite the patch against the renamed tree and run again.`);
  }
}

// The checks list tracked files; record the tree in a throwaway repository.
run("git", ["init", "-q"], { cwd: to });
run("git", ["add", "-A"], { cwd: to });
const baseline = path.join(to, "scripts/anet-checks-baseline.json");
const checkArgs = [path.join(to, "scripts/anet-checks.mjs"), "--root", to, "--summary"];
if (fs.existsSync(baseline)) checkArgs.push("--baseline", baseline);
try {
  run(process.execPath, checkArgs);
} catch {
  console.error("anet-sync: the checks report more findings than the baseline; see above");
  process.exitCode = 1;
}
fs.rmSync(path.join(to, ".git"), { recursive: true, force: true });
console.log(`tree ready in ${to} (${patches.length} patches); rename report in ${report}`);

// remove.txt: one path per line, relative to the renamed tree; a path ending in "/"
// is a directory. "!path" keeps a path inside a removed directory. A line
// "# NNNN-name: subject" starts the entries of patch NNNN-name.patch; entries before the
// first such line belong to no patch.
function parseRemoveList(text) {
  const general = [];
  const blocks = new Map();
  let current = general;
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    const heading = /^#\s*(\d{4}-[A-Za-z0-9._-]+):/.exec(line);
    if (heading) {
      if (blocks.has(heading[1])) fail(`remove.txt has two blocks for ${heading[1]}`);
      current = [];
      blocks.set(heading[1], current);
      continue;
    }
    if (!line || line.startsWith("#")) continue;
    current.push({ keep: line.startsWith("!"), path: line.replace(/^!/, "") });
  }
  return { general, blocks };
}

// Every entry must match at least one file, so that an upstream move is noticed.
function removePaths(root, entries, label) {
  const matches = (file, entry) => (entry.path.endsWith("/") ? file.startsWith(entry.path) : file === entry.path);
  const files = listFiles(root);
  const used = new Set();
  const doomed = [];
  for (const file of files) {
    const hits = entries.filter((entry) => matches(file, entry));
    for (const entry of hits) used.add(entry);
    if (hits.some((entry) => !entry.keep) && !hits.some((entry) => entry.keep)) doomed.push(file);
  }
  const unused = entries.filter((entry) => !used.has(entry));
  if (unused.length > 0) {
    fail(`${label}: lines that match no file: ${unused.map((e) => (e.keep ? "!" : "") + e.path).join(", ")}`);
  }
  for (const file of doomed) fs.rmSync(path.join(root, file));
  for (const dir of [...new Set(doomed.map((file) => path.dirname(file)))].sort((a, b) => b.length - a.length)) {
    for (let d = dir; d !== "."; d = path.dirname(d)) {
      const abs = path.join(root, d);
      if (!fs.existsSync(abs) || fs.readdirSync(abs).length > 0) break;
      fs.rmdirSync(abs);
    }
  }
  return doomed.length;
}

function listFiles(root, dir = "") {
  const out = [];
  for (const entry of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const rel = dir ? `${dir}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...listFiles(root, rel));
    else out.push(rel);
  }
  return out;
}

function run(command, argv, options = {}) {
  execFileSync(command, argv, { stdio: "inherit", ...options });
}

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 2) {
    const key = argv[i]?.replace(/^--/, "");
    if (!["upstream", "to"].includes(key) || argv[i + 1] === undefined) fail("usage: anet-sync.mjs --upstream <dir> --to <dir>");
    out[key] = argv[i + 1];
  }
  if (!out.upstream || !out.to) fail("usage: anet-sync.mjs --upstream <dir> --to <dir>");
  return out;
}

function fail(message) {
  console.error(`anet-sync: ${message}`);
  process.exit(1);
}
