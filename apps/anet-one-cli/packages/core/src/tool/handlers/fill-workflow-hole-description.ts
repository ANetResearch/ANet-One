// FillWorkflowHole 的常驻描述（docs/dynamic-workflow/launch.md「What the model is told」）。
//
// 与 AmendWorkflow 同一条收短原则：facade、留白的三种写法与写作规则都在 `dynamic-workflows` 技能里，
// 由技能门保证读过。这里只留决定「要不要调这个工具、怎么写函数体」的那几句：函数体只写语句、在
// 留白处编译、看得见它之前的绑定、要返回留白的类型、先在 EvalWorkflowSnippet 里排练固定逻辑、
// 一处留白只补一次（循环里的函数体每轮都跑）。

import { DYNAMIC_WORKFLOW_SKILL_NAME } from "@anet-one/contracts";
import {
  defaultPromptText,
  promptText,
  TOOL_FILL_WORKFLOW_HOLE_PROMPT,
} from "@anet-one/shared/prompts";

// 文案在提示词注册表（TOOL_FILL_WORKFLOW_HOLE_PROMPT）；工具描述在读取时生成，保存的覆盖从下一次请求起生效。

/** 发给模型的描述（覆盖优先）。 */
export function fillWorkflowHoleToolDescription(): string {
  return promptText(TOOL_FILL_WORKFLOW_HOLE_PROMPT, { skillName: DYNAMIC_WORKFLOW_SKILL_NAME });
}

/** 默认文案；只供测试读取，模型面一律经 fillWorkflowHoleToolDescription()。 */
export const FILL_WORKFLOW_HOLE_TOOL_DESCRIPTION = defaultPromptText(
  TOOL_FILL_WORKFLOW_HOLE_PROMPT,
  {
    skillName: DYNAMIC_WORKFLOW_SKILL_NAME,
  },
);
