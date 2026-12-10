#!/usr/bin/env node
// Mechanical brand and naming checks for the ANet One tree (docs/anet/fork.md, "Checks").
//
//   node scripts/anet-checks.mjs [--root <dir>] [--only <check>[,<check>]] [--summary]
//                                [--baseline <file>] [--write-baseline <file>]
//
// With --baseline, a check fails only when it has more findings than the recorded
// count; this lets the checks run in CI while the brand patches are still being
// written. Lower the recorded counts as patches land (--write-baseline); a check
// whose count is 0 must stay at 0.
//
// Each check has a fixed criterion and a written list of exceptions. The checks run
// after every upstream sync, directly after scripts/anet-rebrand.mjs, and in CI.
//
//   noUpstreamBrand        no upstream product, company or model-platform names in paths or text
//   noVendorEndpoints      no upstream vendor host names in source, configuration or documentation
//   noDaemonNameCollision  no command named `anet` and no `@anet/` package scope (those belong to anet)

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const args = parseArgs(process.argv.slice(2));
const root = path.resolve(args.root ?? process.cwd());

// Text that carries upstream names on purpose: licence texts, the derivation notice,
// generated third-party notices, third-party material, patches (their result is
// checked in the tree), the tables of this script and the rename script, and the
// documentation of the derivation.
const ATTRIBUTION = [
  /(^|\/)LICEN[CS]E(\.[A-Za-z]+)?$/,
  /(^|\/)NOTICE\.md$/,
  /^THIRD-PARTY-NOTICES\.md$/,
  /^third-party\//,
  /^patches\//,
  /^scripts\/anet-(rebrand|checks)\.mjs$/,
  /^docs\/anet\/(index\.rst|news\.rst|fork\/)/,
];
// The modification statement in third-party files changed by upstream and then by the
// rename (scripts/anet-rebrand.mjs keeps the upstream name in it), and the derivation
// statement in the README ("a modified distribution of ZCode", "based on ZCode 4.2.0").
const ATTRIBUTION_LINE =
  /Modified by ZCode and ANet One|(?:modified distribution of|based on|基于) ZCode(?: \d+(?:\.\d+)*)?|ZCode 的修改分发版/g;
// Tests and fixtures may name a vendor host to assert what happens when one appears.
const TESTS = [/(^|\/)tests?\//, /(^|\/)__tests__\//, /\.(test|spec)\.[cm]?[jt]sx?$/, /(^|\/)fixtures?\//, /(^|\/)wdio\.conf\.ts$/];
const LOCK_HASH_LINE = /integrity|resolved|tarball|[Hh]ash|sha(1|256|384|512)/;

const BRAND_WORDS = /zcode|\bz code\b|z\.ai\b|智谱|zhipu|bigmodel|codegeex/i;
const VENDOR_HOSTS = [
  "zcode.z.ai",
  "cdn-zcode.z.ai",
  "zcode-api.z.ai",
  "chat.z.ai",
  "api.z.ai",
  "docs.z.ai",
  "z.ai",
  "zcode.ai",
  "zcode.dev",
  "zcode-ai.com",
  "open.bigmodel.cn",
  "docs.bigmodel.cn",
  "bigmodel.cn",
  "cdn.codegeex.cn",
  "codegeex.cn",
  "zai.site",
  "zai-ai.site",
  "zhipu-ai.feishu.cn",
];
const HOST_RE = new RegExp(
  String.raw`(?<![A-Za-z0-9.-])(?:[A-Za-z0-9-]+\.)*(?:${VENDOR_HOSTS.map((h) => h.replace(/\./g, String.raw`\\{0,2}\.`)).join("|")})(?![A-Za-z0-9-])`,
  "i",
);

const CHECKS = {
  noUpstreamBrand(files) {
    const out = [];
    for (const file of files) {
      if (ATTRIBUTION.some((re) => re.test(file))) continue;
      if (BRAND_WORDS.test(file)) out.push(`${file}: path`);
      eachLine(file, (line, n) => {
        if (BRAND_WORDS.test(line.replace(ATTRIBUTION_LINE, ""))) out.push(`${file}:${n}: ${clip(line, BRAND_WORDS)}`);
      });
    }
    return out;
  },
  noVendorEndpoints(files) {
    const out = [];
    for (const file of files) {
      if (ATTRIBUTION.some((re) => re.test(file)) || TESTS.some((re) => re.test(file))) continue;
      eachLine(file, (line, n) => {
        if (HOST_RE.test(line)) out.push(`${file}:${n}: ${clip(line, HOST_RE)}`);
      });
    }
    return out;
  },
  noDaemonNameCollision(files) {
    const out = [];
    for (const file of files.filter((f) => f === "package.json" || f.endsWith("/package.json"))) {
      let pkg;
      try {
        pkg = JSON.parse(read(file));
      } catch {
        continue;
      }
      if (typeof pkg.name === "string" && pkg.name.startsWith("@anet/")) out.push(`${file}: package name ${pkg.name}`);
      if (pkg.name === "anet") out.push(`${file}: package name anet`);
      const bin = typeof pkg.bin === "string" ? { [pkg.name?.split("/").pop() ?? ""]: pkg.bin } : (pkg.bin ?? {});
      if (Object.hasOwn(bin, "anet")) out.push(`${file}: command anet`);
    }
    return out;
  },
};


function main() {
  const only = args.only ? args.only.split(",") : Object.keys(CHECKS);
  for (const name of only) if (!CHECKS[name]) fail(`unknown check ${name}`);
  const files = execFileSync("git", ["-C", root, "ls-files"], { encoding: "utf8", maxBuffer: 1 << 30 })
    .split("\n")
    .filter(Boolean)
    .filter((f) => fs.existsSync(path.join(root, f)));
  const baseline = args.baseline ? JSON.parse(fs.readFileSync(args.baseline, "utf8")) : null;
  const counts = {};
  let failed = 0;
  for (const name of only) {
    const found = CHECKS[name](files);
    counts[name] = found.length;
    const allowed = baseline ? (baseline[name] ?? 0) : 0;
    const over = found.length > allowed;
    if (over) failed++;
    const verdict = found.length === 0 ? "pass" : baseline && !over ? `${found.length} findings (baseline ${allowed})` : `${found.length} findings`;
    console.log(`${name}: ${verdict}${over && baseline ? ` - more than the baseline ${allowed}` : ""}`);
    if (args.summary) {
      const byTop = new Map();
      for (const f of found) {
        const top = f.split(":")[0].split("/").slice(0, 3).join("/");
        byTop.set(top, (byTop.get(top) ?? 0) + 1);
      }
      for (const [top, n] of [...byTop].sort((a, b) => b[1] - a[1]).slice(0, 25)) console.log(`  ${String(n).padStart(6)}  ${top}`);
    } else {
      for (const f of found) console.log(`  ${f}`);
    }
  }
  if (args["write-baseline"]) fs.writeFileSync(args["write-baseline"], JSON.stringify(counts, null, 2) + "\n");
  process.exit(failed === 0 ? 0 : 1);
}

function eachLine(file, fn) {
  const text = read(file);
  if (text === null) return;
  const lock = /(^|\/)(pnpm-lock\.yaml|package-lock\.json|skills-lock\.json)$/.test(file);
  text.split("\n").forEach((line, i) => {
    if (lock && LOCK_HASH_LINE.test(line)) return;
    fn(line, i + 1);
  });
}

const SOURCE_TEXT = /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs|json|jsonl|md|txt|ya?ml|html|css|py|sh)$/;
const UTF8 = new TextDecoder("utf-8", { fatal: true });
function read(file) {
  const bytes = fs.readFileSync(path.join(root, file));
  let text;
  try {
    text = UTF8.decode(bytes);
  } catch {
    return null;
  }
  return bytes.includes(0) && !SOURCE_TEXT.test(file) ? null : text;
}

function clip(line, re) {
  const m = line.match(re);
  const at = m ? m.index : 0;
  return line.slice(Math.max(0, at - 40), at + 60).trim();
}

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i].replace(/^--/, "");
    if (key === "summary") out.summary = true;
    else if (["root", "only", "baseline", "write-baseline"].includes(key) && argv[i + 1] !== undefined) out[key] = argv[++i];
    else fail("usage: anet-checks.mjs [--root <dir>] [--only <check>[,<check>]] [--summary] [--baseline <file>] [--write-baseline <file>]");
  }
  return out;
}

function fail(message) {
  console.error(`anet-checks: ${message}`);
  process.exit(2);
}

main();
