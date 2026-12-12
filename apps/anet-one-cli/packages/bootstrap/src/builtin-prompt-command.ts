import { join } from "node:path";
import {
  PLATFORM_COMMAND_INIT_ADDITIONAL_PROMPT,
  PLATFORM_COMMAND_INIT_PROMPT,
  promptText,
} from "@anet-one/shared/prompts";
import {
  BUILTIN_WORKFLOW_COMMAND_NAME,
  expandBuiltinWorkflowCommandPrompt,
} from "./builtin-workflow-command.js";

const BUILTIN_PROMPT_COMMAND_PATTERN = /^\/([^\s]+)(?:\s+([\s\S]*))?$/;
const INIT_COMMAND_NAME = "init";

export interface ResolveANetOneBuiltinPromptCommandOptions {
  /**
   * 动态工作流灰度门（docs/dynamic-workflow/launch.md「Gray release」）。**只有显式 false 才挡下**
   * `/workflow`：TUI / headless 从不设置该字段，那里的功能始终开启。挡下时返回 undefined，
   * 与「命令不存在」同形——`workflow` 是保留名，后续的自定义命令解析同样拒绝展开，于是原文作为
   * 普通 prompt 交给模型，与目录侧剔除它的结论一致（DWG-03）。
   */
  dynamicWorkflowEnabled?: boolean;
  workingDirectory?: string;
}

export interface ResolvedANetOneBuiltinPromptCommand {
  /** 命中的内置命令名（`init` / `workflow`），调用方据此挂命令特有的副作用（如 onDemand 激活）。 */
  name: string;
  prompt: string;
}

export function resolveANetOneBuiltinPromptCommand(
  input: string,
  options: ResolveANetOneBuiltinPromptCommandOptions = {},
): string | undefined {
  return resolveANetOneBuiltinPromptCommandInvocation(input, options)?.prompt;
}

export function resolveANetOneBuiltinPromptCommandInvocation(
  input: string,
  options: ResolveANetOneBuiltinPromptCommandOptions = {},
): ResolvedANetOneBuiltinPromptCommand | undefined {
  const invocation = parseBuiltinPromptCommandInvocation(input);
  if (!invocation) {
    return undefined;
  }

  if (invocation.name === INIT_COMMAND_NAME) {
    const workingDirectory = options.workingDirectory ?? process.cwd();
    return {
      name: INIT_COMMAND_NAME,
      prompt: buildInitAgentsPrompt({
        args: invocation.args,
        targetPath: join(workingDirectory, "AGENTS.md"),
        workingDirectory,
      }),
    };
  }

  if (invocation.name === BUILTIN_WORKFLOW_COMMAND_NAME) {
    if (options.dynamicWorkflowEnabled === false) {
      return undefined;
    }
    return {
      name: BUILTIN_WORKFLOW_COMMAND_NAME,
      prompt: expandBuiltinWorkflowCommandPrompt(invocation.args),
    };
  }

  return undefined;
}

function parseBuiltinPromptCommandInvocation(input: string): { args: string; name: string } | null {
  const match = BUILTIN_PROMPT_COMMAND_PATTERN.exec(input.trim());
  if (!match?.[1]) {
    return null;
  }
  return {
    args: match[2]?.trim() ?? "",
    name: match[1].toLowerCase(),
  };
}

function buildInitAgentsPrompt(params: {
  args: string;
  targetPath: string;
  workingDirectory: string;
}): string {
  const additionalInstructions = params.args
    ? `\n${promptText(PLATFORM_COMMAND_INIT_ADDITIONAL_PROMPT, { instructions: params.args })}`
    : "";

  return promptText(PLATFORM_COMMAND_INIT_PROMPT, {
    workingDirectory: params.workingDirectory,
    targetPath: params.targetPath,
    anetOneInstructionPath: join(params.workingDirectory, ".anet-one", "AGENTS.md"),
    agentsInstructionPath: join(params.workingDirectory, ".agents", "AGENTS.md"),
    additionalInstructions,
  });
}
