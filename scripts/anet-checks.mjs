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
//   copy-terms             no never-say word of the task vocabulary (docs/anet/task-states.rst) in the
//                          English and Simplified Chinese message values

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import { messageEntries } from "./anet-message-entries.mjs";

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
  "copy-terms"(files) {
    return copyTerms(files);
  },
};

// copy-terms -----------------------------------------------------------------------------------
//
// The vocabulary of tasks, requests and places is frozen (docs/anet/task-states.rst, "Vocabulary").
// Each frozen term has words that are never used for it. The check reads the values of the English
// and Simplified Chinese message files and reports every value that uses such a word.
//
// Two scopes:
//   - the message files of the task modules (task list, task screen, advanced features, native
//     surfaces, the ANet page) carry new copy and are held to the whole list;
//   - every other message file, the two large locale files and the English and Chinese tables of the
//     native menu (packages/shared/src/desktopMenu.ts) are held to the words that the
//     renaming of 2026-12 removed from everyday copy: "ANet Inbox", and in Chinese 您, 本机, 工作区,
//     会话, 代理 and "Agent".
// Words whose meaning depends on the sentence (ask, prompt, error, running, local, host, folder,
// new, general, 失败, 本地, 主机, 终端, 连接, 记录, 日志 and the like) are reviewed by hand and are not
// in the lists. Coding surfaces keep their technical words; they are outside the second scope's
// words by construction.
//
// Exceptions are written below: phrases that name a technical thing and are removed from a value
// before it is checked, and keys whose value must keep a word, each with its reason.
// Without --summary the check also lists, as "remaining", the values outside the task modules that
// still use a word of the whole list; they are not findings.

const MESSAGE_FILE =
  /^packages\/ui\/src\/(?:i18n\/locales\/|(?:.+\/)?messages\/(?:.+\/)?)(en-US|zh-CN)\.ts$/;
// The native menu, tray and Dock labels hold an English and a Chinese table in one file.
const MENU_FILE = "packages/shared/src/desktopMenu.ts";
const TASK_MODULE_FILE =
  /^packages\/ui\/src\/(?:task-list|task-screen|advanced-features|native-surfaces)\/messages\/|^packages\/ui\/src\/anet-link\/messages\/next\//;

// Whole list (ia-spec 1.2, "Never say"), as far as a word is wrong in any sentence of everyday copy.
const EN_NEVER = [
  "conversations?",
  "chats?",
  "sessions?",
  "threads?",
  "subagents?",
  "child sessions?",
  "workflow agents?",
  "pending interactions?",
  "permission requests?",
  "user input",
  "plan mode",
  "exit plan",
  "todos?",
  "diffs?",
  "git changes",
  "workspaces?",
  "loose tasks",
  "this device",
  "this mac",
  "nodes?",
  "peers?",
  "upstream",
  "ANet Inbox",
  "hub",
  "relay",
  "mesh",
  "online",
  "offline",
  "unreachable",
  "reachable",
  "assistants?",
  "bots?",
  "cron jobs?",
  "command palette",
  "command center",
  "quick pick",
  "transcripts?",
  "expert mode",
  "pro mode",
  "coding mode",
  "office mode",
  "integrations",
  "developer mode",
  "providers?",
  "vendors?",
  "thought level",
  "thinking budget",
  "remote devices",
  "browser use",
  "computer use",
  "resumable",
  "idle",
];
const ZH_NEVER = [
  "对话",
  "会话",
  "聊天",
  "子代理",
  "子智能体",
  "子会话",
  "待决事项",
  "权限请求",
  "授权请求",
  "用户输入",
  "计划模式",
  "待处理",
  "待审批",
  "等待中",
  "运行中",
  "处理中",
  "空闲",
  "出错",
  "可恢复",
  "工作区",
  "工作空间",
  "散任务",
  "本机",
  "此电脑",
  "这部手机",
  "节点",
  "好友",
  "联系人",
  "在线",
  "离线",
  "掉线",
  "代理",
  "机器人",
  "Agent",
  "定时任务",
  "命令面板",
  "命令中心",
  "专业模式",
  "编程模式",
  "办公模式",
  "开发者模式",
  "供应商",
  "提供商",
  "思考等级",
  "思考级别",
  "远程设备",
  "您",
  "ANet Inbox",
];
// Words of the 2026-12 renaming, held everywhere.
const EN_RENAMED = ["ANet Inbox"];
const ZH_RENAMED = ["您", "本机", "工作区", "会话", "代理", "Agent", "ANet Inbox"];

// Phrases that name a technical thing or a frozen term; removed before a value is checked.
const COPY_TERM_PHRASES = [
  /Full conversation/gi, // frozen term
  /完整对话/g, // frozen term
  /ANet One Agent/g, // name of the built-in agent runtime
  /Remote hosts?/gi, // frozen term (Connections)
  // A network proxy, only where the sentence leaves no doubt (代理设置 alone can mean the settings of an
  // agent, so it is not neutralised; proxy keys are allowed in COPY_TERM_KEYS instead).
  /(?:系统|网络|HTTP |HTTPS |SOCKS |此)代理|代理(?:服务器|地址)|不使用代理|网络[和或、]代理|核对代理|、代理、/g,
  /对话框/g, // a dialog box
  /等待审批/g, // "waiting for approval", a description and not the name of a place
  /微信会话/g, // a chat of the Weixin platform, not a task
  /远程控制会话/g, // a web remote-control connection, not a task
];
// Keys whose value keeps a word on purpose: [file pattern, key pattern, words, reason].
const COPY_TERM_KEYS = [
  [/./, /^anetComponents\./, ["ANet Inbox"], "the Components page names the installed programs"],
  [
    /./,
    /^anetLink\.(?:tasks|routing|computers|remoteTasks|collaborators)\.unsupported$/,
    ["ANet Inbox"],
    "a version requirement of the program",
  ],
  [
    /./,
    /^anetLink\.offline\.(?:notInstalled\.(?:description|running)|unavailable\.description)$/,
    ["ANet Inbox"],
    "installs, starts or restarts the program",
  ],
  [
    /./,
    /^anetLink\.computers\.addDialog\.(?:install\.|problem\.format$)/,
    ["ANet Inbox"],
    "installs the program on another computer",
  ],
  [
    /./,
    /^anetLink\.collaborators\.theirSide\.text$/,
    ["ANet Inbox"],
    "a computer with the program only",
  ],
  [/./, /^anetLink\.notification\.agentUnknown$/, ["Agent"], "removed with the other anetLink.notification keys (notification copy of native surfaces)"],
  [/./, /^bots\./, ["会话"], "a chat of an instant-messaging platform, not a task"],
  [/./, /^anetPage\.lastSeen$/, ["在线"], "fixed by ia-spec 6.7 (最后在线)"],
  [
    /./,
    /^anetDetail\.item\.conversations$/,
    ["conversations?", "对话"],
    "fixed by ia-spec 6.7: what a computer may read",
  ],
  [
    /./,
    /^advanced\.codingTools\.description$/,
    ["diffs?"],
    "fixed by ia-spec 6.8: changes shown as diffs",
  ],
];

function copyTerms(files) {
  const out = [];
  const remaining = [];
  for (const { file, zh, strict, entries } of copyTermSources(files)) {
    for (const [key, value] of entries) {
      const allowed = COPY_TERM_KEYS.filter(([f, k]) => f.test(file) && k.test(key)).flatMap(
        ([, , words]) => words,
      );
      let checked = value;
      for (const re of COPY_TERM_PHRASES) checked = checked.replace(re, " ");
      const words = (list) =>
        list.filter((w) => !allowed.includes(w) && copyTermHit(checked, w, zh));
      const bad = words(zh ? (strict ? ZH_NEVER : ZH_RENAMED) : strict ? EN_NEVER : EN_RENAMED);
      if (!zh && value.includes("!")) bad.push("!");
      if (zh && value.includes("！")) bad.push("！");
      if (bad.length) out.push(`${file}: ${key}: ${bad.join(", ")}: ${clipValue(value)}`);
      else if (!strict) {
        const more = words(zh ? ZH_NEVER : EN_NEVER);
        if (more.length) remaining.push(`${file}: ${key}: ${more.join(", ")}`);
      }
    }
  }
  out.remaining = remaining;
  return out;
}

// Each message table to check, with its language and scope.
function copyTermSources(files) {
  const sources = [];
  for (const file of files) {
    const m = MESSAGE_FILE.exec(file);
    if (file === MENU_FILE) {
      const text = read(file);
      if (text === null) continue;
      for (const [locale, part] of menuLocaleParts(text))
        sources.push({ file, zh: locale === "zh-CN", strict: false, entries: messageEntries(part) });
      continue;
    }
    if (!m) continue;
    const text = read(file);
    if (text === null) continue;
    sources.push({ file, zh: m[1] === "zh-CN", strict: TASK_MODULE_FILE.test(file), entries: messageEntries(text) });
  }
  return sources;
}

// The `"zh-CN": {` and `"en-US": {` tables of the native menu file, each up to the next table.
function menuLocaleParts(text) {
  const heads = [...text.matchAll(/^\s*"(zh-CN|en-US|[a-z]{2}-[A-Z]{2})"\s*:\s*\{\s*$/gm)];
  return heads
    .map((h, i) => [h[1], text.slice(h.index + h[0].length, heads[i + 1]?.index ?? text.length)])
    .filter(([locale]) => locale === "zh-CN" || locale === "en-US");
}

function copyTermHit(value, word, zh) {
  if (zh && /[\u4e00-\u9fff]/.test(word)) return value.includes(word);
  if (zh && word === "Agent") return /(?<![A-Za-z])Agents?(?![A-Za-z])/.test(value);
  return new RegExp(String.raw`(?<![\p{L}\p{N}_])(?:${word})(?![\p{L}\p{N}_])`, "iu").test(value);
}

function clipValue(value) {
  return value.length > 80 ? `${value.slice(0, 77)}...` : value;
}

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
      for (const f of found.remaining ?? []) console.log(`  remaining (not a finding): ${f}`);
    }
    if (found.remaining?.length)
      console.log(`  ${found.remaining.length} values outside the task modules still use a word of the whole list (not findings)`);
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
