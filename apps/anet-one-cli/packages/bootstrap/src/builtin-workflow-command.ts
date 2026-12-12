import { expandCustomCommandPrompt, type CustomCommandContent } from "@anet-one/contracts";
import { BUILTIN_ANET_ONE_SLASH_COMMAND_HELP_ENTRIES } from "@anet-one/shared";
import { PLATFORM_COMMAND_WORKFLOW_PROMPT, promptText } from "@anet-one/shared/prompts";
import { DYNAMIC_WORKFLOW_SKILL_NAME } from "./app/bundled-skills.js";

/**
 * 内置 `/workflow` 命令（docs/dynamic-workflow/authoring.md「The `/workflow` command and the skill」）。
 *
 * 它曾是 anet-one-guide 内置插件的 `commands/workflow.md`：插件一被卸载/停用，命令与加号菜单入口一起消失，
 * 而十个工作流工具仍在（2026-09-19 事故）。现在命令正文随 CLI 编译，与 `/init` 同为代码定义的
 * prompt 型内置命令；名字进入保留字表，用户或插件同名命令不再被展开。
 *
 * 正文刻意复用 contracts 的 custom command 展开（$ARGUMENTS 替换 + `skills:` 前言），
 * 让模型看到的提示词与插件时代逐字同形，不重新调教。
 */
export const BUILTIN_WORKFLOW_COMMAND_NAME = "workflow";

const helpEntry = BUILTIN_ANET_ONE_SLASH_COMMAND_HELP_ENTRIES.find(
  (entry) => entry.name === BUILTIN_WORKFLOW_COMMAND_NAME,
);
if (!helpEntry) {
  // 共享 help 表是保留字、TUI 候选与 App 目录的唯一来源；条目缺席时命令根本不可寻址。
  throw new Error(`Missing builtin slash command help entry: ${BUILTIN_WORKFLOW_COMMAND_NAME}`);
}

const USAGE_PREFIX = `/${BUILTIN_WORKFLOW_COMMAND_NAME} `;
export const BUILTIN_WORKFLOW_COMMAND_DESCRIPTION = helpEntry.summary;
export const BUILTIN_WORKFLOW_COMMAND_ARGUMENT_HINT = helpEntry.usage.startsWith(USAGE_PREFIX)
  ? helpEntry.usage.slice(USAGE_PREFIX.length)
  : "";

/**
 * 命令正文读自提示词注册表（PLATFORM_COMMAND_WORKFLOW_PROMPT），在展开时读取，保存的覆盖从下一次展开起生效。
 * `$ARGUMENTS` 必须在场：否则展开会把参数追加成位置不受控的 "User arguments:" 尾块。
 */
function builtinWorkflowCommandBody(): string {
  return promptText(PLATFORM_COMMAND_WORKFLOW_PROMPT, { skillName: DYNAMIC_WORKFLOW_SKILL_NAME });
}

export const BUILTIN_WORKFLOW_COMMAND: CustomCommandContent = {
  get bytesRead() {
    return Buffer.byteLength(builtinWorkflowCommandBody());
  },
  get content() {
    return builtinWorkflowCommandBody();
  },
  metadata: {
    allowedTools: [],
    argumentHint: BUILTIN_WORKFLOW_COMMAND_ARGUMENT_HINT,
    description: BUILTIN_WORKFLOW_COMMAND_DESCRIPTION,
    disableNonInteractive: false,
    frontmatterKeys: ["description", "argument-hint", "skills"],
    name: BUILTIN_WORKFLOW_COMMAND_NAME,
    path: `builtin:${BUILTIN_WORKFLOW_COMMAND_NAME}`,
    rootPath: "builtin:",
    scope: "system",
    skills: [DYNAMIC_WORKFLOW_SKILL_NAME],
    source: "anetone",
  },
  get sizeBytes() {
    return Buffer.byteLength(builtinWorkflowCommandBody());
  },
  truncated: false,
};

export function expandBuiltinWorkflowCommandPrompt(args: string): string {
  return expandCustomCommandPrompt({ args, command: BUILTIN_WORKFLOW_COMMAND }).prompt;
}
