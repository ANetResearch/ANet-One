// EvalWorkflowSnippet 的常驻描述（docs/dynamic-workflow/authoring.md「EvalWorkflowSnippet」）。
//
// 2026-09-21 起收短：snippet facade 的范围与写作规则在 `dynamic-workflows` 技能的「Tool
// reference」里，由技能门保证读过；这里只说它是什么、拿来干什么、先读技能。

import { DYNAMIC_WORKFLOW_SKILL_NAME } from "@anet-one/contracts";
import {
  defaultPromptText,
  promptText,
  TOOL_EVAL_WORKFLOW_SNIPPET_PROMPT,
} from "@anet-one/shared/prompts";

// 文案在提示词注册表（TOOL_EVAL_WORKFLOW_SNIPPET_PROMPT）；工具描述在读取时生成，保存的覆盖从下一次请求起生效。

/** 发给模型的描述（覆盖优先）。 */
export function evalWorkflowSnippetToolDescription(): string {
  return promptText(TOOL_EVAL_WORKFLOW_SNIPPET_PROMPT, { skillName: DYNAMIC_WORKFLOW_SKILL_NAME });
}

/** 默认文案；只供测试读取，模型面一律经 evalWorkflowSnippetToolDescription()。 */
export const EVAL_WORKFLOW_SNIPPET_TOOL_DESCRIPTION = defaultPromptText(
  TOOL_EVAL_WORKFLOW_SNIPPET_PROMPT,
  {
    skillName: DYNAMIC_WORKFLOW_SKILL_NAME,
  },
);
