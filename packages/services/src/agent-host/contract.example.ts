/**
 * agent-host 标准调用示例：读取一个任务的协作状态，给出界面在「进行中」下显示的一行。
 * 示例只读取，不投递、不回答任何请求。
 */
import type { AgentHostSessionRef, IAgentHostService } from "./contract.js";

export async function exampleWaitingForSubtasks(
  service: IAgentHostService,
  task: AgentHostSessionRef,
): Promise<string | null> {
  const activity = await service.getTaskActivity(task);
  if (activity.workingSubtasks === 0) return null;
  return activity.workingSubtasks === 1
    ? "Waiting for 1 subtask"
    : `Waiting for ${activity.workingSubtasks} subtasks`;
}
