import { promptText, TOOL_WORKFLOW_PROMPT } from "@anet-one/shared/prompts";

// Workflow 工具描述（提示词注册表 tool.workflow），在构造工具描述时读取。
export function workflowToolDescription(): string {
  return promptText(TOOL_WORKFLOW_PROMPT);
}
