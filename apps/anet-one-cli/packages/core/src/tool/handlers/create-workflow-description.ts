// CreateWorkflow 的常驻描述（docs/dynamic-workflow/authoring.md「The authoring surface」）。
//
// 2026-09-21 起刻意收短：facade 声明、写作规则、阶段与命名规则、字段的完整语义都搬进了
// `dynamic-workflows` 技能的「Tool reference」一节，由 resolveInput 上的技能门
// （handlers/workflow-skill-gate.ts）保证模型在写脚本之前一定读过。此前这段描述连同 facade
// 约 8k token，随每一次模型请求重发；现在只留三件必须常驻的事——它是什么、何时（不）用、
// 先读技能。路由规则留在这里而不是技能里，因为它决定的是「要不要调这个工具」，在技能加载之前
// 就得被读到。

import { DYNAMIC_WORKFLOW_SKILL_NAME } from "@anet-one/contracts";
import {
  defaultPromptText,
  promptText,
  TOOL_CREATE_WORKFLOW_PROMPT,
} from "@anet-one/shared/prompts";

// 文案在提示词注册表（TOOL_CREATE_WORKFLOW_PROMPT）；工具描述在读取时生成，保存的覆盖从下一次请求起生效。

/** 发给模型的描述（覆盖优先）。 */
export function createWorkflowToolDescription(): string {
  return promptText(TOOL_CREATE_WORKFLOW_PROMPT, { skillName: DYNAMIC_WORKFLOW_SKILL_NAME });
}

/** 默认文案；只供测试读取，模型面一律经 createWorkflowToolDescription()。 */
export const CREATE_WORKFLOW_TOOL_DESCRIPTION = defaultPromptText(TOOL_CREATE_WORKFLOW_PROMPT, {
  skillName: DYNAMIC_WORKFLOW_SKILL_NAME,
});
