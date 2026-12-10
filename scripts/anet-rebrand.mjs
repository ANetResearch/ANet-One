#!/usr/bin/env node
// Produces the ANet One source tree from an unmodified ZCode release.
//
//   node scripts/anet-rebrand.mjs --from <upstream checkout> --to <new directory> [--report <file.json>]
//
// The input is a checkout of the `upstream` branch (one commit per ZCode release,
// never edited). The output is the renamed tree on which the patch series in
// patches/anet/ is applied. The script is deterministic: the same input always
// gives the same output, so a new upstream release is merged by running it again
// rather than by merging histories.
//
// Rules (docs/anet/fork.md describes them in full):
//   ZCODE  -> ANET_ONE        (environment variables, constants)
//   Zcode  -> AnetOne
//   ZCode  -> ANetOne         in identifiers, paths and qualified names
//          -> "ANet One"      in prose, user-facing strings and comments
//   zcode  -> anet-one        package scope (@anet-one/), kebab names, paths, commands, schemes
//          -> anet_one        snake_case names
//          -> anetone         bare identifiers, property names and the bare string "zcode",
//                             which code uses as a key, id or scheme together with the
//                             identifier; lower case is valid in all of those
//          -> anetOne/anetone when glued to a following word (camelCase or lower case)
// Vendor host names (z.ai, zcode.ai, zcode.dev, zcode-ai.com) are left unchanged so
// that the endpoint check reports them; the patch series removes them. Licence texts,
// third-party material and dependency patches are copied byte for byte.

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const args = parseArgs(process.argv.slice(2));
const ts = loadTypeScript();

// Copied byte for byte.
const VERBATIM = [
  /(^|\/)LICEN[CS]E(\.[A-Za-z]+)?$/,
  /(^|\/)NOTICE\.md$/,
  /^THIRD-PARTY-NOTICES\.md$/,
  /^third-party\//,
  /^patches\//,
];

// Lockfiles: renamed like other text, except lines that carry hashes or download URLs.
const LOCKFILE = /(^|\/)(pnpm-lock\.yaml|package-lock\.json|skills-lock\.json)$/;
const LOCK_SKIP_LINE = /integrity|resolved|tarball|[Hh]ash|sha(1|256|384|512)/;

const JS_FILE = /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/;
const JSON_FILE = /\.(json|jsonc|json5)$/;
// Languages where "ZCode" can only be a symbol (module, class or resource name).
const SYMBOL_FILE = /\.(xba|xlb|kt|kts|java|swift|c|cc|cpp|h|hpp|m|mm|gradle|plist|entitlements|pbxproj)$/;

// Vendor hosts, also in regular-expression form (zcode\.z\.ai, zcode\\.z\\.ai).
const DOT = String.raw`(?:\\{0,2}\.)`;
const VENDOR_HOST = new RegExp(
  String.raw`(?<=^|[^A-Za-z0-9_.-]|%2F|%40)(?:[a-z0-9-]+${DOT})*[a-z0-9-]*zcode[a-z0-9-]*${DOT}(?:z${DOT}ai|ai|dev|com|cn)(?![A-Za-z0-9_-])(?!${DOT}[A-Za-z])`,
  "g",
);

// Corrections after the rules, as exact text. Without `files` an entry applies to every
// rewritten file, so a test that asserts the same value is corrected with the source.
// Each entry must match at least once; an upstream change that moves the text stops the
// run instead of passing silently.
//
// The bare string "zcode" becomes "anetone"; where it names a command, scheme, package,
// file or process prefix that other text spells anet-one, it is corrected here.
const NAME = (from, files) => ({ from, to: from.replace('"anetone"', '"anet-one"'), files });
const OVERRIDES = [
  NAME('CLI_COMMAND_NAME = "anetone"'),
  NAME('cli = "anetone"'),
  NAME('schemes: ["anetone"]'),
  NAME('DEV_ELECTRON_PROTOCOL_SCHEME = "anetone"'),
  NAME('DEEP_LINK_SCHEME = "anetone"'),
  NAME('const scheme = "anetone"', ["packages/desktop/src/main/desktopOAuthDeepLink.ts"]),
  NAME('linuxExecutableName: "anetone"'),
  NAME('linuxPackageName: "anetone"'),
  NAME('LINUX_APP_ICON_NAME = "anetone"'),
  NAME('params.iconName ?? "anetone"'),
  NAME('ANET_ONE_PROCESS_PREFIX = "anetone"'),
  NAME('packageDirName = "anetone"'),
  // The process-cleanup helper lowercases the product name "ANet One E2E".
  { from: "/(?:^|\\/)anet-one e2e(?:\\.exe)?", to: "/(?:^|\\/)anet one e2e(?:\\.exe)?" },
  // A Windows path fixture compared without regard to case: C:\ANet One\Node.
  { from: 'execPath: "c:/anet-one/node/node.exe"', to: 'execPath: "c:/anet one/node/node.exe"' },
  // NSIS: the executable name now contains a space and must be quoted with its switch.
  { from: 'File /oname=ANet One.exe "', to: 'File "/oname=ANet One.exe" "' },
  // Third-party files modified upstream keep that statement; the rename is a further change.
  { from: "Modified by ANet One", to: "Modified by ZCode and ANet One" },
  // Reverse-DNS identifiers take the namespace chat.anet.one: the application id (macOS
  // bundle id, Windows AppUserModelID) and its variants, the computer-use helper, the
  // server's service units and the MCP _meta key namespace.
  { from: "dev.anetone.app", to: "chat.anet.one" },
  { from: "dev.anetone.", to: "chat.anet.one." },
  { from: "com.zhipu.anetone.server", to: "chat.anet.one.server" },
  { from: "com.anetone/", to: "chat.anet.one/" },
];

const report = { files: 0, rewritten: 0, renamedPaths: 0, verbatim: 0, binary: 0, rules: {}, keys: [], unhandled: [], overrides: [] };


function main() {
  const from = path.resolve(args.from);
  const to = path.resolve(args.to);
  if (fs.existsSync(to) && fs.readdirSync(to).length > 0) fail(`${to} is not empty`);
  const listing = execFileSync("git", ["-C", from, "ls-files", "-s", "-z"], { maxBuffer: 1 << 30 })
    .toString()
    .split("\0")
    .filter(Boolean)
    .map((line) => {
      const [meta, file] = line.split("\t");
      return { mode: meta.split(" ")[0], file };
    })
    .sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : 0));

  const outputs = new Map();
  const rewrittenFiles = [];
  for (const { mode, file } of listing) {
    report.files++;
    const outPath = renamePath(file);
    if (outPath !== file) report.renamedPaths++;
    if (outputs.has(outPath)) fail(`two inputs map to ${outPath}: ${outputs.get(outPath)} and ${file}`);
    outputs.set(outPath, file);
    const source = path.join(from, file);
    const target = path.join(to, outPath);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    if (mode === "120000") {
      fs.symlinkSync(renamePath(fs.readlinkSync(source)), target);
      continue;
    }
    const bytes = fs.readFileSync(source);
    let out = bytes;
    if (VERBATIM.some((re) => re.test(file))) {
      report.verbatim++;
    } else if (isBinary(bytes, file)) {
      report.binary++;
    } else {
      const text = bytes.toString("utf8");
      const next = rewriteFile(outPath, text);
      if (next !== text) {
        report.rewritten++;
        rewrittenFiles.push(outPath);
        out = Buffer.from(next, "utf8");
      }
    }
    fs.writeFileSync(target, out);
    if (mode === "100755") fs.chmodSync(target, 0o755);
  }

  for (const o of OVERRIDES) {
    let hits = 0;
    for (const file of o.files ?? rewrittenFiles) {
      const target = path.join(to, file);
      const text = fs.readFileSync(target, "utf8");
      const n = text.split(o.from).length - 1;
      if (n === 0) continue;
      hits += n;
      fs.writeFileSync(target, text.split(o.from).join(o.to));
      report.overrides.push(`${file}: ${o.from} -> ${o.to}`);
    }
    if (hits === 0) fail(`correction matched nothing: ${o.from}`);
    count("override");
  }

  if (args.report) fs.writeFileSync(args.report, JSON.stringify(report, null, 2) + "\n");
  const rules = Object.entries(report.rules)
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `${k}=${v}`)
    .join(" ");
  console.log(
    `files=${report.files} rewritten=${report.rewritten} renamed_paths=${report.renamedPaths} verbatim=${report.verbatim} binary=${report.binary} unhandled=${report.unhandled.length}`,
  );
  console.log(rules);
}

// ---------------------------------------------------------------------------

function renamePath(file) {
  return file
    .split("/")
    .map((segment) => rewriteText(segment, () => "path", "path"))
    .join("/");
}

function rewriteFile(file, text) {
  if (!/zcode/i.test(text)) return text;
  if (LOCKFILE.test(file)) {
    return text
      .split("\n")
      .map((line) => (LOCK_SKIP_LINE.test(line) ? line : rewriteText(line, () => "text", "text", file)))
      .join("\n");
  }
  if (JS_FILE.test(file)) return rewriteText(text, jsClassifier(file, text), "text", file);
  if (JSON_FILE.test(file)) return rewriteText(text, jsonClassifier(text), "text", file);
  return rewriteText(text, () => "text", SYMBOL_FILE.test(file) ? "symbol" : "text", file);
}

// Replaces every occurrence of the upstream name. `classify(index)` tells whether the
// occurrence sits in an identifier ("id"), in a string that is exactly "zcode" ("key"),
// or in other text; `kind` is "text", "symbol" or "path".
function rewriteText(text, classify, kind, file) {
  const shielded = vendorRanges(text);
  let out = "";
  let last = 0;
  for (const m of text.matchAll(/zcode/gi)) {
    const i = m.index;
    if (shielded.some(([a, b]) => i >= a && i < b)) {
      count("vendor-host");
      continue;
    }
    const replacement = replace(text, i, m[0], classify(i), kind);
    if (replacement === null) {
      if (file) report.unhandled.push(`${file}:${lineOf(text, i)}: ${text.slice(Math.max(0, i - 20), i + 25).replace(/\s+/g, " ")}`);
      continue;
    }
    out += text.slice(last, i) + replacement;
    last = i + 5;
  }
  return out + text.slice(last);
}

function replace(text, i, word, mode, kind) {
  // An escape (\n, \b) or a percent-encoded byte (%2F) before the name is not a glued word.
  const escaped = (text[i - 2] === "\\" && /[A-Za-z]/.test(text[i - 1] ?? "")) || /%[0-9A-Fa-f]{2}$/.test(text.slice(Math.max(0, i - 3), i));
  const L = escaped ? "" : (text[i - 1] ?? "");
  const R = text[i + 5] ?? "";
  const alnum = /[A-Za-z0-9]/;
  // Beside a hyphen the capitalised forms keep the hyphen of the lower-case form, so that
  // X-ZCode-Version and x-zcode-version still name the same header after the rename.
  // The hyphen must join two words: in ${NAME:-ZCode Helper} it is shell syntax.
  const hyphen = (L === "-" && alnum.test(text[i - 2] ?? "")) || (R === "-" && alnum.test(text[i + 6] ?? ""));
  const glued = alnum.test(L) || alnum.test(R) || L === "_" || R === "_" || L === "$" || R === "$";
  if (word === "ZCODE") return !glued && hyphen ? rule("ZCODE-kebab", "ANET-ONE") : rule("ZCODE", "ANET_ONE");
  if (word === "Zcode") return !glued && hyphen ? rule("Zcode-kebab", "Anet-One") : rule("Zcode", "AnetOne");
  if (word === "zCode") return rule("zCode", "anetOne");
  if (word === "ZCode") {
    if (glued) return rule("ZCode-glued", "ANetOne");
    if (mode === "id" || kind === "symbol" || kind === "path") return rule("ZCode-symbol", "ANetOne");
    const after = text.slice(i + 6, i + 20);
    if (R === "." && /^(app|exe|zip|dmg|workflow)\b/.test(after)) return rule("ZCode-artifact", "ANet One");
    if (R === "." && /^[A-Za-z]/.test(after)) return rule("ZCode-qualified", "ANetOne");
    // Joined by a hyphen, also in versioned file names (ZCode-1.3.0-mac-arm64.dmg), which
    // must stay free of spaces for the release scripts.
    if (hyphen) return rule("ZCode-kebab", "ANet-One");
    // A directory named after the product: /Applications/ZCode Helper, AppData\Local\ZCode.
    if (L === "/" || L === "\\") return rule("ZCode-directory", "ANet One");
    // A product token (User-Agent ZCode/1.2), a handle or a qualified name.
    if (/[@#.]/.test(L) || /[/\\@#]/.test(R)) return rule("ZCode-qualified", "ANetOne");
    return rule("ZCode-prose", "ANet One");
  }
  if (word === "zcode") {
    if (alnum.test(R)) return /[A-Z]/.test(R) ? rule("zcode-camel", "anetOne") : rule("zcode-lower", "anetone");
    if (alnum.test(L)) return null;
    if (R === "-" || (L === "-" && R !== "_")) return rule("zcode-kebab", "anet-one");
    if (R === "_" || L === "_") return rule("zcode-snake", "anet_one");
    if (mode === "id") return rule("zcode-identifier", "anetone");
    if (mode === "key") return rule("zcode-key", "anetone");
    if (kind === "path") return rule("zcode-path", "anet-one");
    // Code quoted in prose or strings: `window.zcode`, `zcode.openExternal(...)`.
    if (L === "." && /[A-Za-z0-9_$)\]]/.test(text[i - 2] ?? "")) return rule("zcode-property", "anetone");
    if (R === "." && /^[a-z][A-Za-z0-9]*[A-Z]/.test(text.slice(i + 6, i + 60))) return rule("zcode-api", "anetone");
    return rule("zcode-name", "anet-one");
  }
  return null;
}

function rule(name, value) {
  count(name);
  return value;
}

function count(name) {
  report.rules[name] = (report.rules[name] ?? 0) + 1;
}

function vendorRanges(text) {
  const ranges = [];
  for (const m of text.matchAll(VENDOR_HOST)) ranges.push([m.index, m.index + m[0].length]);
  return ranges;
}

// JavaScript and TypeScript: identifiers by syntax, and string literals whose whole
// value is "zcode" (object keys, ids, union members that code pairs with identifiers).
function jsClassifier(file, text) {
  const kind = /x$/.test(file) ? ts.ScriptKind.TSX : /\.(m|c)?js$/.test(file) ? ts.ScriptKind.JS : ts.ScriptKind.TS;
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, kind);
  const ranges = [];
  const visit = (node) => {
    if (ts.isIdentifier(node) || ts.isPrivateIdentifier(node)) {
      if (/zcode/i.test(node.text)) ranges.push([node.getStart(sf), node.end, "id"]);
    } else if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) && node.text === "zcode") {
      ranges.push([node.getStart(sf), node.end, "key"]);
      if (file) report.keys.push(`${file}:${lineOf(text, node.getStart(sf))}`);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return (i) => {
    for (const [a, b, mode] of ranges) if (i >= a && i < b) return mode;
    return "text";
  };
}

// JSON: object keys and whole values "zcode" follow the identifier rule, except the
// keys of "bin", which are command names.
function jsonClassifier(text) {
  const keys = [];
  for (const m of text.matchAll(/"zcode"/g)) {
    const before = text.slice(0, m.index);
    const open = before.lastIndexOf("{");
    const inBin = open >= 0 && /"bin"\s*:\s*$/.test(before.slice(0, open)) && !before.slice(open).includes("}");
    if (!inBin) keys.push(m.index + 1);
  }
  return (i) => (keys.includes(i) ? "key" : "text");
}

// Binary: not valid UTF-8, or a NUL byte in a file that is not source text (some
// sources embed NUL characters as separators).
const SOURCE_TEXT = /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs|json|jsonl|md|txt|ya?ml|html|css|py|sh)$/;
const UTF8 = new TextDecoder("utf-8", { fatal: true });
function isBinary(bytes, file) {
  try {
    UTF8.decode(bytes);
  } catch {
    return true;
  }
  return bytes.includes(0) && !SOURCE_TEXT.test(file);
}

function lineOf(text, i) {
  let line = 1;
  for (let k = text.indexOf("\n"); k !== -1 && k < i; k = text.indexOf("\n", k + 1)) line++;
  return line;
}

function loadTypeScript() {
  const bases = [path.join(process.cwd(), "package.json"), fileURLToPath(import.meta.url)];
  if (args.from) bases.unshift(path.join(path.resolve(args.from), "package.json"));
  for (const base of bases) {
    try {
      return createRequire(base)("typescript");
    } catch {}
  }
  fail("typescript is not installed; run pnpm install first");
}

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 2) {
    const key = argv[i]?.replace(/^--/, "");
    if (!["from", "to", "report"].includes(key) || argv[i + 1] === undefined) fail("usage: anet-rebrand.mjs --from <dir> --to <dir> [--report <file>]");
    out[key] = argv[i + 1];
  }
  if (!out.from || !out.to) fail("usage: anet-rebrand.mjs --from <dir> --to <dir> [--report <file>]");
  return out;
}

function fail(message) {
  console.error(`anet-rebrand: ${message}`);
  process.exit(1);
}

main();
