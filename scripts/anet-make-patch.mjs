#!/usr/bin/env node
// Writes one patch of the series from the working tree's difference to HEAD.
//
//   node scripts/anet-make-patch.mjs --header <text file> --out patches/anet/NNNN-topic.patch -- <path>...
//
// The header (subject, explanation, Files: line) is followed by "---" and the output of
// `git diff --binary HEAD -- <path>...`. New files must be known to git first
// (`git add -N <path>`). Binary hunks keep only the forward direction: `git apply`
// does not need the reverse data, which for a replaced image is the whole upstream
// file. `git apply` still checks the preimage by its blob id.

import { execFileSync } from "node:child_process";
import fs from "node:fs";

const argv = process.argv.slice(2);
const split = argv.indexOf("--");
const options = split >= 0 ? argv.slice(0, split) : argv;
const paths = split >= 0 ? argv.slice(split + 1) : [];
const option = (name) => {
  const i = options.indexOf(name);
  return i >= 0 ? options[i + 1] : undefined;
};
const header = option("--header");
const out = option("--out");
if (!header || !out || paths.length === 0) {
  console.error("usage: anet-make-patch.mjs --header <file> --out <patch> -- <path>...");
  process.exit(1);
}

const diff = execFileSync("git", ["diff", "--binary", "HEAD", "--", ...paths], {
  encoding: "utf8",
  maxBuffer: 256 * 1024 * 1024,
});
if (!diff.trim()) {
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

let text = fs.readFileSync(header, "utf8").replace(/\s+$/, "") + "\n---\n" + kept.join("\n");
if (!text.endsWith("\n")) text += "\n";
fs.writeFileSync(out, text);
const files = kept.filter((line) => line.startsWith("diff --git ")).length;
console.log(`${out}: ${files} files, ${text.length} bytes`);
