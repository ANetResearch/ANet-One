#!/usr/bin/env node
// Writes one patch of the series from the working tree's difference to HEAD.
//
//   node scripts/anet-make-patch.mjs --header <text file> --out patches/anet/NNNN-topic.patch [-- <path>...]
//
// The header (subject, explanation, Files: line) is followed by "---" and the output of
// `git diff --binary HEAD -- <path>...` (default: the whole tree). The fork's own files
// (the kit: scripts/anet-*, patches/anet, docs/anet, CI) are never part of a patch.
// New files must be known to git first (`git add -N <path>`).
//
// Binary hunks keep only the forward direction: `git apply` does not need the reverse
// data, which for a replaced image is the whole upstream file; it still checks the
// preimage by its blob id.
//
// Deleted files do not go into the patch, which would carry their whole text. They are
// appended to patches/anet/remove.txt under the patch's name, a directory whose files
// are all deleted as one line.

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const KIT_EXCLUDES = [
  ":(exclude)patches/anet",
  ":(exclude)docs/anet",
  ":(exclude,glob)scripts/anet-*",
  ":(exclude).github/workflows/anet-checks.yml",
  ":(exclude).readthedocs.yaml",
];

const argv = process.argv.slice(2);
const split = argv.indexOf("--");
const options = split >= 0 ? argv.slice(0, split) : argv;
const given = split >= 0 ? argv.slice(split + 1) : [];
const option = (name) => {
  const i = options.indexOf(name);
  return i >= 0 ? options[i + 1] : undefined;
};
const header = option("--header");
const out = option("--out");
if (!header || !out) {
  console.error("usage: anet-make-patch.mjs --header <file> --out <patch> [-- <path>...]");
  process.exit(1);
}
const pathspec = [...(given.length > 0 ? given : ["."]), ...KIT_EXCLUDES];
const git = (args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 512 * 1024 * 1024 });

const diff = git(["diff", "--binary", "--diff-filter=d", "HEAD", "--", ...pathspec]);
const deleted = git(["diff", "--name-only", "-z", "--diff-filter=D", "HEAD", "--", ...pathspec])
  .split("\0")
  .filter(Boolean);
if (!diff.trim() && deleted.length === 0) {
  console.error("anet-make-patch: no difference to HEAD for the given paths");
  process.exit(1);
}

// "GIT binary patch", forward hunk, blank line, reverse hunk, blank line.
const lines = diff.split("\n");
const kept = [];
for (let i = 0; i < lines.length; i++) {
  kept.push(lines[i]);
  if (lines[i] !== "GIT binary patch") continue;
  for (i += 1; lines[i] !== ""; i++) kept.push(lines[i]);
  kept.push("");
  if (/^(literal|delta) \d+$/.test(lines[i + 1] ?? "")) {
    for (i += 1; lines[i] !== ""; i++);
  }
}

const headerText = fs
  .readFileSync(header, "utf8")
  .replace(/\s+$/, "")
  .replace(/\n---$/, "");
if (diff.trim()) {
  let text = headerText + "\n---\n" + kept.join("\n");
  if (!text.endsWith("\n")) text += "\n";
  fs.writeFileSync(out, text);
  const files = kept.filter((line) => line.startsWith("diff --git ")).length;
  console.log(`${out}: ${files} files, ${text.length} bytes`);
}

if (deleted.length > 0) {
  const tracked = git(["ls-tree", "-r", "-z", "--name-only", "HEAD"]).split("\0").filter(Boolean);
  const gone = new Set(deleted);
  const total = new Map();
  const removed = new Map();
  for (const file of tracked) {
    for (let dir = path.posix.dirname(file); dir !== "."; dir = path.posix.dirname(dir)) {
      total.set(dir, (total.get(dir) ?? 0) + 1);
      if (gone.has(file)) removed.set(dir, (removed.get(dir) ?? 0) + 1);
    }
  }
  const whole = (dir) => removed.get(dir) === total.get(dir);
  const entries = new Set();
  for (const file of deleted) {
    let top = null;
    for (let dir = path.posix.dirname(file); dir !== "."; dir = path.posix.dirname(dir)) {
      if (whole(dir)) top = dir;
    }
    entries.add(top ? `${top}/` : file);
  }
  const subject = /^Subject:\s*(.*)$/m.exec(headerText)?.[1] ?? "";
  const list = path.join("patches/anet/remove.txt");
  const name = path.basename(out, ".patch");
  const block = `\n# ${name}: ${subject}\n${[...entries].sort().join("\n")}\n`;
  // Running the script again for the same patch replaces its block.
  const current = fs.readFileSync(list, "utf8");
  const previous = new RegExp(`\\n# ${name}: [^\\n]*\\n(?:[^#\\n][^\\n]*\\n)*`);
  fs.writeFileSync(list, previous.test(current) ? current.replace(previous, block) : current + block);
  console.log(`remove.txt: ${entries.size} lines for ${deleted.length} deleted files`);
}
