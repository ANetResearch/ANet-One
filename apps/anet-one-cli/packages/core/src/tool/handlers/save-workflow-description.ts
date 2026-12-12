// SaveWorkflow 的常驻描述（docs/dynamic-workflow/launch.md「`SaveWorkflow`」）。
//
// 2026-09-21 起收短：文件格式、实参声明与写作规则都在 `dynamic-workflows` 技能的「Tool
// reference」里，由技能门保证读过。留在这里的是唯一一条**在决定调不调之前**就必须看见的
// 规则——绝不主动保存。保存会在用户仓库里留下文件，而模型对「看起来挺通用」的判断远比用户
// 宽松；这条门槛必须常驻，不能等到技能加载之后。

import { DYNAMIC_WORKFLOW_SKILL_NAME } from "@anet-one/contracts";
import { defaultPromptText, promptText, TOOL_SAVE_WORKFLOW_PROMPT } from "@anet-one/shared/prompts";

// 文案在提示词注册表（TOOL_SAVE_WORKFLOW_PROMPT）；工具描述在读取时生成，保存的覆盖从下一次请求起生效。

/** 发给模型的描述（覆盖优先）。 */
export function saveWorkflowToolDescription(): string {
  return promptText(TOOL_SAVE_WORKFLOW_PROMPT, { skillName: DYNAMIC_WORKFLOW_SKILL_NAME });
}

/** 默认文案；只供测试读取，模型面一律经 saveWorkflowToolDescription()。 */
export const SAVE_WORKFLOW_TOOL_DESCRIPTION = defaultPromptText(TOOL_SAVE_WORKFLOW_PROMPT, {
  skillName: DYNAMIC_WORKFLOW_SKILL_NAME,
});
