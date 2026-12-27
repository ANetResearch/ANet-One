/** bid-studio 标准调用示例：评审一份标书并等待作业结束。 */
import type { BidProjectInput, BidProjectView, IBidStudioService } from "./contract.js";

export async function exampleReviewBid(
  service: IBidStudioService,
  input: BidProjectInput,
): Promise<BidProjectView | null> {
  const project = await service.addProject(input);
  await service.startJob({ kind: "review", projectId: project.id });
  while ((await service.getOverview()).job?.state === "running")
    await new Promise((resolve) => setTimeout(resolve, 1500));
  return service.getProject(project.id);
}
