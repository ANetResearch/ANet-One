import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { ANET_ONE_AGENT_PROVIDER, generateTraceId, type ANetOneTaskMeta } from "@anet-one/shared";
import { getTasksIndexDatabasePath, setDataBaseDir } from "../src/paths.js";
import { TaskIndexRepo } from "../src/session/taskIndexRepo.js";

/* 闲时任务退出产品后，tasks.off_peak_task_id 列与 off_peak_tasks 表按迁移纪律保留，
   业务不再读写。旧版本写下的任务行在列和 meta_json 上都带闲时标识，必须照常按普通任务加载。 */
const WORKSPACE_PATH = "/workspace/legacy";
const TASK_ID = "task-legacy";

function legacyMeta(updatedAt: number): ANetOneTaskMeta {
  return {
    taskId: TASK_ID,
    workspacePath: WORKSPACE_PATH,
    traceId: generateTraceId(TASK_ID),
    title: "Legacy run",
    createdAt: 1,
    updatedAt,
    mode: "default",
    provider: ANET_ONE_AGENT_PROVIDER,
  };
}

describe("带闲时标识的存量任务行", () => {
  it("按普通任务读取，旧列与旧表保留不动", async () => {
    const dir = await mkdtemp(join(tmpdir(), "anet-one-retired-off-peak-"));
    setDataBaseDir(dir);
    const repo = new TaskIndexRepo();
    try {
      await repo.applyCliFacts({ meta: legacyMeta(2), lastOutcome: "completed" });
      const legacy = new DatabaseSync(getTasksIndexDatabasePath());
      try {
        legacy
          .prepare(
            `UPDATE tasks
             SET off_peak_task_id = 'off-peak-1',
                 meta_json = json_set(meta_json, '$.offPeakTaskId', 'off-peak-1')
             WHERE task_id = ?`,
          )
          .run(TASK_ID);
      } finally {
        legacy.close();
      }

      const meta = await repo.getTaskMeta({ workspacePath: WORKSPACE_PATH, taskId: TASK_ID });
      expect(meta).toMatchObject({ taskId: TASK_ID, title: "Legacy run", status: "completed" });
      expect(meta).not.toHaveProperty("offPeakTaskId");
      const listed = await repo.listTaskMetas({ workspacePath: WORKSPACE_PATH });
      expect(listed.map((task) => task.taskId)).toEqual([TASK_ID]);
      expect(listed[0]).not.toHaveProperty("offPeakTaskId");

      await repo.applyCliFacts({ meta: legacyMeta(3), lastOutcome: "completed" });
      const check = new DatabaseSync(getTasksIndexDatabasePath(), { readOnly: true });
      try {
        expect(
          check.prepare("SELECT off_peak_task_id AS id FROM tasks WHERE task_id = ?").get(TASK_ID),
        ).toMatchObject({ id: "off-peak-1" });
        expect(
          check
            .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?")
            .get("off_peak_tasks"),
        ).toMatchObject({ name: "off_peak_tasks" });
      } finally {
        check.close();
      }
    } finally {
      repo.close();
      setDataBaseDir(null);
      await rm(dir, { force: true, recursive: true });
    }
  });
});
