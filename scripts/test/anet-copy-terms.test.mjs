import { execFile } from "node:child_process";
import { mkdir, mkdtemp, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { promisify } from "node:util";

import { describe, expect, test } from "vitest";

import { messageEntries } from "../anet-message-entries.mjs";

const execFileAsync = promisify(execFile);
const CHECKS = resolve(process.cwd(), "scripts/anet-checks.mjs");

async function tree(files) {
  const root = await mkdtemp(join(tmpdir(), "anet-copy-terms-"));
  for (const [file, text] of Object.entries(files)) {
    await mkdir(dirname(join(root, file)), { recursive: true });
    await writeFile(join(root, file), text);
  }
  await execFileAsync("git", ["init", "-q"], { cwd: root });
  await execFileAsync("git", ["add", "-A"], { cwd: root });
  return root;
}

async function run(root, script = CHECKS, only = "copy-terms") {
  try {
    const { stdout } = await execFileAsync(process.execPath, [
      script,
      "--root",
      root,
      "--only",
      only,
    ]);
    return { code: 0, stdout };
  } catch (error) {
    return { code: error.code, stdout: error.stdout };
  }
}

const messages = (name, entries) =>
  `export const ${name}: Record<string, string> = {\n${Object.entries(entries)
    .map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`)
    .join("\n")}\n};\n`;

describe("copy-terms", () => {
  test("parses double-quoted, single-quoted, template and concatenated values", () => {
    const text = [
      "const t = {",
      '  "a": "one \\"two\\"",',
      "  \"b\":\n    'three',",
      '  "c": `four`,',
      '  "d":\n    "five " +\n    "six",',
      '  "e": `skip ${x}`,',
      "};",
    ].join("\n");
    expect(messageEntries(text)).toEqual([
      ["a", 'one "two"'],
      ["b", "three"],
      ["c", "four"],
      ["d", "five six"],
    ]);
  });

  test("holds the task modules to the whole list and allows the frozen phrases", async () => {
    const root = await tree({
      "packages/ui/src/task-list/messages/en-US.ts": messages("a", {
        "tasks.ok": "Full conversation",
        "tasks.badSession": "Open the session",
        "tasks.badBang": "Done!",
      }),
      "packages/ui/src/task-list/messages/zh-CN.ts": messages("b", {
        "tasks.ok": "完整对话",
        "tasks.dialog": "此对话框会随之更新。",
        "tasks.bad": "本机的会话",
      }),
    });
    const { code, stdout } = await run(root);
    expect(code).toBe(1);
    expect(stdout).toContain("tasks.badSession: sessions?");
    expect(stdout).toContain("tasks.badBang: !");
    expect(stdout).toContain("tasks.bad: 会话, 本机");
    expect(stdout).not.toMatch(/tasks\.ok|tasks\.dialog/);
  });

  test("holds other message files to the renamed words only and lists the rest as remaining", async () => {
    const root = await tree({
      "packages/ui/src/i18n/locales/en-US.ts": messages("c", {
        "git.diff": "Show the diff of the workspace",
        "anetLink.x": "ANet Inbox did not answer.",
        "anetComponents.y": "Install ANet Inbox",
      }),
      "packages/ui/src/i18n/locales/zh-CN.ts": messages("d", {
        "settings.proxy": "请检查网络或代理设置。",
        "settings.proxyServer": "代理服务器地址",
        "bots.chat": "首条微信消息激活会话。",
        "settings.agent": "重启 Agent",
        "onboarding.agentSettings": "正在导入代理设置",
      }),
    });
    const { code, stdout } = await run(root);
    expect(code).toBe(1);
    expect(stdout).toContain("anetLink.x: ANet Inbox");
    expect(stdout).toContain("settings.agent: Agent");
    // 代理设置 alone can name the settings of an agent; only an unambiguous proxy phrase is allowed.
    expect(stdout).toContain("onboarding.agentSettings: 代理");
    expect(stdout).toContain(
      "remaining (not a finding): packages/ui/src/i18n/locales/en-US.ts: git.diff",
    );
    expect(stdout).not.toMatch(
      /: (anetComponents\.y|settings\.proxy|settings\.proxyServer|bots\.chat):/,
    );
  });

  test("reads the Chinese and English tables of the native menu file", async () => {
    const menu = [
      "export const desktopMenuMessages = {",
      '  "zh-CN": {',
      '    "titleBar.menu.help.tap": "抓取 Agent stdio 通信",',
      '    "titleBar.menu.file.new": "新建任务",',
      "  },",
      '  "en-US": {',
      '    "titleBar.menu.help.tap": "Capture agent stdio traffic",',
      '    "titleBar.menu.help.inbox": "Open ANet Inbox",',
      "  },",
      '  "ja-JP": {',
      '    "titleBar.menu.help.inbox": "ANet Inbox を開く",',
      "  },",
      "};",
    ].join("\n");
    const root = await tree({ "packages/shared/src/desktopMenu.ts": menu });
    const { code, stdout } = await run(root);
    expect(code).toBe(1);
    expect(stdout).toContain(
      "packages/shared/src/desktopMenu.ts: titleBar.menu.help.tap: Agent: 抓取 Agent stdio 通信",
    );
    expect(stdout).toContain(
      "packages/shared/src/desktopMenu.ts: titleBar.menu.help.inbox: ANet Inbox: Open ANet Inbox",
    );
    expect(stdout).not.toContain("ANet Inbox を開く");
    expect(stdout).toContain("copy-terms: 2 findings");
  });

  test("runs every check when the script is reached through a symbolic link", async () => {
    const root = await tree({
      "packages/ui/src/task-list/messages/en-US.ts": messages("g", {
        "tasks.bad": "Open the session",
      }),
    });
    const link = join(await mkdtemp(join(tmpdir(), "anet-copy-terms-link-")), "scripts");
    await symlink(dirname(CHECKS), link, "dir");
    const linked = join(link, "anet-checks.mjs");
    const found = await run(root, linked);
    expect(found.code).toBe(1);
    expect(found.stdout).toContain("tasks.bad: sessions?");
    const unknown = await run(root, linked, "no-such-check");
    expect(unknown.code).toBe(2);
  });

  test("passes on a clean tree", async () => {
    const root = await tree({
      "packages/ui/src/task-screen/messages/en-US.ts": messages("e", { "taskScreen.send": "Send" }),
      "packages/ui/src/task-screen/messages/zh-CN.ts": messages("f", { "taskScreen.send": "发送" }),
    });
    const { code, stdout } = await run(root);
    expect(code).toBe(0);
    expect(stdout).toContain("copy-terms: pass");
  });

  test("passes on this repository", async () => {
    const { code, stdout } = await run(process.cwd());
    expect(stdout).toContain("copy-terms: pass");
    expect(code).toBe(0);
  }, 60_000);
});
