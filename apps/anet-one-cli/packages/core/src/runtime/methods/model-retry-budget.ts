import { ModelRetryBudget, type SessionTaskType } from "@anet-one/contracts";

/**
 * workflow actor（含嵌套 workflow 的 actor）的模型请求拿**无上限**重试预算：模型错误绝不是
 * workflow 错误，由 runner 以最大努力恢复。
 * 其余 session（主会话、subagent、fork…）沿用 adapter 的默认预算。
 */
export function resolveModelRetryBudgetFromTaskType(
  taskType: SessionTaskType | undefined,
): ModelRetryBudget {
  if (taskType === "workflow_child" || taskType === "nested_workflow_child") {
    return ModelRetryBudget.Unbounded;
  }
  return ModelRetryBudget.Default;
}
