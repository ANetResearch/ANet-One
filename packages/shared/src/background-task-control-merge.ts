import type { ANetOneBackgroundTaskControlItem } from "./background-task-controls.js";

export function mergeANetOneBackgroundTaskControlItems(
  current: readonly ANetOneBackgroundTaskControlItem[],
  updates: readonly ANetOneBackgroundTaskControlItem[],
): ANetOneBackgroundTaskControlItem[] {
  const jobsById = new Map(current.map((job) => [job.jobId, job] as const));
  for (const job of updates) {
    jobsById.set(job.jobId, job);
  }
  return Array.from(jobsById.values());
}
