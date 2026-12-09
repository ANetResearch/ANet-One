#!/usr/bin/env node
// Builds the ANet One tree for an upstream release: rename, add the fork's own files,
// apply the patch series, run the checks.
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
  "scripts/anet-ci",
  "docs/anet",
  "patches/anet",
  "scripts/anet-checks-baseline.json",
  "scripts/anet-checks.mjs",
  "scripts/anet-rebrand.mjs",
  "scripts/anet-sync.mjs",
];

const args = parseArgs(process.argv.slice(2));
const upstream = path.resolve(args.upstream);
const to = path.resolve(args.to);
const report = path.join(os.tmpdir(), `anet-rebrand-report-${process.pid}.json`);

run(process.execPath, [path.join(repo, "scripts/anet-rebrand.mjs"), "--from", upstream, "--to", to, "--report", report]);

for (const entry of KIT) {
  const source = path.join(repo, entry);
  if (!fs.existsSync(source)) continue;
  const target = path.join(to, entry);
  if (fs.existsSync(target)) fail(`${entry} exists upstream; the fork's copy would replace it`);
  fs.cpSync(source, target, { recursive: true });
}

const patchDir = path.join(to, "patches/anet");
const patches = fs.existsSync(patchDir) ? fs.readdirSync(patchDir).filter((f) => /^\d{4}-.*\.patch$/.test(f)).sort() : [];
for (const patch of patches) {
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
