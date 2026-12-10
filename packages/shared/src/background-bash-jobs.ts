import {
  collectVisibleANetOneBackgroundTaskControlItems,
  getANetOneBackgroundTaskControlItemElapsedMs,
  isActiveANetOneBackgroundTaskControlItem,
  parseANetOneBackgroundTaskControlItems,
  type ANetOneBackgroundTaskControlItem,
  type ANetOneBackgroundTaskControlStatus,
} from "./background-task-controls.js";

export type ANetOneBackgroundBashJobStatus = ANetOneBackgroundTaskControlStatus;
export type ANetOneBackgroundBashJob = ANetOneBackgroundTaskControlItem & {
  taskKind: "bash";
};

export function parseANetOneBackgroundBashJobs(value: unknown): ANetOneBackgroundBashJob[] {
  return parseANetOneBackgroundTaskControlItems(value).filter(isBackgroundBashJob);
}

export function isActiveANetOneBackgroundBashJob(job: ANetOneBackgroundBashJob): boolean {
  return isActiveANetOneBackgroundTaskControlItem(job);
}

export function getANetOneBackgroundBashJobElapsedMs(
  job: ANetOneBackgroundBashJob,
  now = Date.now(),
): number {
  return getANetOneBackgroundTaskControlItemElapsedMs(job, now);
}

export function collectVisibleANetOneBackgroundBashJobs(
  jobs: readonly ANetOneBackgroundBashJob[],
  now = Date.now(),
  thresholdMs = 30_000,
): Array<ANetOneBackgroundBashJob & { elapsedMs: number }> {
  return collectVisibleANetOneBackgroundTaskControlItems(jobs, now, thresholdMs) as Array<
    ANetOneBackgroundBashJob & { elapsedMs: number }
  >;
}

function isBackgroundBashJob(job: ANetOneBackgroundTaskControlItem): job is ANetOneBackgroundBashJob {
  return job.taskKind === "bash";
}
