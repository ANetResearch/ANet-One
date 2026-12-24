import { describe, expect, it } from "vitest";
import enUSTable from "@/i18n/locales/en-US.js";
import esESTable from "@/i18n/locales/es-ES.js";
import hiINTable from "@/i18n/locales/hi-IN.js";
import idIDTable from "@/i18n/locales/id-ID.js";
import jaJPTable from "@/i18n/locales/ja-JP.js";
import koKRTable from "@/i18n/locales/ko-KR.js";
import ptBRTable from "@/i18n/locales/pt-BR.js";
import ruRUTable from "@/i18n/locales/ru-RU.js";
import trTRTable from "@/i18n/locales/tr-TR.js";
import zhCNTable from "@/i18n/locales/zh-CN.js";

// Renamed labels of the task information architecture (docs/anet/task-states.rst). Keys keep their
// names; the English and Chinese values are fixed, the other locales translate them.
const RENAMED: ReadonlyArray<readonly [key: string, en: string, zh: string]> = [
  ["settings.shortcuts.command.openCommandCenter", "Search", "搜索"],
  ["settings.shortcuts.command.toggleInterfaceMode", "Toggle coding tools", "切换编程工具"],
  ["settings.shortcuts.command.openOnboarding", "Show introduction", "显示介绍"],
  ["settings.shortcuts.command.cycleThoughtLevel", "Cycle reasoning effort", "切换思考强度"],
  ["settings.shortcuts.command.openModelMenu", "Choose model", "选择模型"],
  ["settings.shortcuts.command.cycleSessionMode", "Cycle mode", "切换模式"],
  ["settings.shortcuts.command.openWorkspace", "Open project…", "打开项目…"],
  ["settings.shortcuts.command.closeActiveContext", "Close", "关闭"],
  ["settings.shortcuts.command.newTask", "New task", "新建任务"],
  [
    "commandCenter.placeholder",
    "Search tasks, projects, settings and commands",
    "搜索任务、项目、设置和命令",
  ],
  ["commandCenter.scopeTabs", "Search sections", "搜索范围"],
  ["settings.breadcrumbLabel", "Location", "位置"],
  ["settings.sidebar.group.basics", "General", "通用"],
  ["settings.sidebar.group.agentCapabilities", "Agents", "智能体"],
  ["settings.sidebar.group.dataAndStats", "Data", "数据"],
  ["settings.systemTitle", "General", "常规"],
  ["settings.modelProviderTitle", "Models", "模型"],
  ["settings.subagents.title", "Roles", "角色"],
  ["settings.mcpTitle", "MCP servers", "MCP 服务器"],
  ["settings.browser.title", "Browser control", "浏览器控制"],
  ["settings.computerUse.title", "Computer control", "电脑控制"],
  ["settings.remoteDevicesTitle", "Remote hosts", "远程主机"],
  ["settings.shortcuts.title", "Keyboard shortcuts", "键盘快捷键"],
  ["settings.workspaceFileSearch.title", "File search scope", "文件搜索范围"],
  ["settings.usageTitle", "Usage", "用量"],
  ["projectManagement.nav", "Projects", "项目"],
  ["git.managedWorktree.manage.nav", "Worktrees", "工作树"],
  ["archives.nav", "Archive", "归档"],
  ["conversationShare.manage.nav", "Shares", "分享"],
  ["occupationOnboarding.officeMode", "Everyday", "日常"],
  ["occupationOnboarding.coding", "Coding", "编程"],
  ["settings.interfaceMode.coding", "Coding tools", "编程工具"],
  ["appHeader.copySessionId", "Copy task ID", "复制任务 ID"],
  ["appHeader.goToProviderConfig", "Open model settings", "打开模型设置"],
  ["project.viewByProject", "Project", "项目"],
  [
    "anetLink.permissionBridge.allowed",
    "{tool} was allowed once on {device}.",
    "已在{device}上允许一次 {tool}。",
  ],
  [
    "anetLink.permissionBridge.denied",
    "{tool} was denied on {device}.",
    "已在{device}上拒绝 {tool}。",
  ],
  [
    "anetLink.permissionBridge.allowedOnDevice",
    "{tool} was allowed once on a paired device.",
    "已在配对的设备上允许一次 {tool}。",
  ],
  [
    "anetLink.permissionBridge.deniedOnDevice",
    "{tool} was denied on a paired device.",
    "已在配对的设备上拒绝 {tool}。",
  ],
];

const OTHER_LOCALES: Record<string, Record<string, string>> = {
  "es-ES": esESTable,
  "hi-IN": hiINTable,
  "id-ID": idIDTable,
  "ja-JP": jaJPTable,
  "ko-KR": koKRTable,
  "pt-BR": ptBRTable,
  "ru-RU": ruRUTable,
  "tr-TR": trTRTable,
};

const placeholders = (value: string) => [...value.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe("renamed labels", () => {
  it.each(RENAMED)("%s has the fixed English and Chinese value", (key, en, zh) => {
    expect(enUSTable[key]).toBe(en);
    expect(zhCNTable[key]).toBe(zh);
  });

  it.each(RENAMED)(
    "%s has a value with the same placeholders in every further locale",
    (key, en) => {
      for (const [locale, table] of Object.entries(OTHER_LOCALES)) {
        const value = table[key];
        expect(value, `${locale} ${key}`).toBeTruthy();
        expect(placeholders(value), `${locale} ${key}`).toEqual(placeholders(en));
      }
    },
  );

  it("names the permission bridge without the program name", () => {
    for (const table of [enUSTable, zhCNTable, ...Object.values(OTHER_LOCALES)]) {
      for (const [key] of RENAMED.filter(([k]) => k.startsWith("anetLink.permissionBridge."))) {
        expect(table[key]).not.toContain("ANet Inbox");
      }
    }
  });

  it("writes every shortcut command name in sentence case in English", () => {
    const names = Object.entries(enUSTable).filter(([key]) =>
      key.startsWith("settings.shortcuts.command."),
    );
    expect(names.length).toBeGreaterThan(20);
    for (const [key, value] of names) {
      const words = value.split(/\s+/).slice(1);
      // Proper names and abbreviations may stay capitalised.
      const capitalised = words.filter(
        (w) => /^[A-Z][a-z]/.test(w) && !["ANet", "MCP"].includes(w),
      );
      expect(capitalised, key).toEqual([]);
    }
  });

  it("addresses the reader with 你 and never 您 in Simplified Chinese", () => {
    const formal = Object.entries(zhCNTable).filter(([, value]) => value.includes("您"));
    expect(formal).toEqual([]);
  });
});
