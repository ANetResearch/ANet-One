import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  ANET_ONE_AGENT_PROVIDER,
  LEGACY_ANET_ONE_AGENT_RUNTIME_ID,
  generateTraceId,
  type ANetOneTaskMeta,
} from "@anet-one/shared";
import { getTasksIndexDatabasePath, setDataBaseDir } from "../src/paths.js";
import { TaskIndexRepo } from "../src/session/taskIndexRepo.js";

/* 内置 Agent 运行时标识改名（tasks 迁移 0008）：4.3.0 及更早写入旧标识的 task 行升级后改写为新标识；
   迁移之后旧版本（回滚、旧插件脚本）再写入的旧标识行，列表、项目树与删除记录仍按当前运行时读取。 */
const WORKSPACE_PATH = "/workspace/runtime-id";
const MIGRATION_ID = "0008_agent_runtime_identifier";
const LEGACY = LEGACY_ANET_ONE_AGENT_RUNTIME_ID;

function meta(taskId: string, updatedAt: number): ANetOneTaskMeta {
  return {
    taskId,
    workspacePath: WORKSPACE_PATH,
    traceId: generateTraceId(taskId),
    title: `Task ${taskId}`,
    createdAt: 1,
    updatedAt,
    mode: "default",
    provider: ANET_ONE_AGENT_PROVIDER,
  };
}

function withRawDatabase<T>(run: (db: DatabaseSync) => T): T {
  const db = new DatabaseSync(getTasksIndexDatabasePath());
  try {
    return run(db);
  } finally {
    db.close();
  }
}

/** 模拟旧版本写入：列与 meta_json 都带旧标识。 */
function writeLegacyProvider(db: DatabaseSync, taskId: string, provider = LEGACY): void {
  db.prepare(
    "UPDATE tasks SET provider = ?, meta_json = json_set(meta_json, '$.provider', ?) WHERE task_id = ?",
  ).run(provider, provider, taskId);
}

function readRow(db: DatabaseSync, taskId: string) {
  return db.prepare("SELECT provider, meta_json FROM tasks WHERE task_id = ?").get(taskId) as {
    provider: string;
    meta_json: string;
  };
}

describe("tasks-index 的运行时标识", () => {
  let dir: string;
  let repo: TaskIndexRepo | undefined;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "anet-one-runtime-id-"));
    setDataBaseDir(dir);
  });

  afterEach(async () => {
    repo?.close();
    repo = undefined;
    setDataBaseDir(null);
    await rm(dir, { force: true, recursive: true });
  });

  it("迁移 0008 改写旧标识行，坏 JSON 与第三方历史行按原规则保留", async () => {
    repo = new TaskIndexRepo();
    for (const [index, taskId] of ["legacy", "broken-json", "third-party"].entries()) {
      await repo.applyCliFacts({ meta: meta(taskId, 10 + index), lastOutcome: "completed" });
    }
    repo.close();
    // 回到 4.3.0 的库状态：旧标识行，迁移账本里没有 0008。
    withRawDatabase((db) => {
      writeLegacyProvider(db, "legacy");
      writeLegacyProvider(db, "broken-json");
      db.prepare("UPDATE tasks SET meta_json = '{not json' WHERE task_id = 'broken-json'").run();
      writeLegacyProvider(db, "third-party", "claude");
      db.prepare("DELETE FROM tasks_schema_migration WHERE id = ?").run(MIGRATION_ID);
    });

    repo = new TaskIndexRepo();
    const listed = await repo.listTaskMetas({
      workspacePath: WORKSPACE_PATH,
      provider: ANET_ONE_AGENT_PROVIDER,
    });
    expect(listed.map((task) => task.taskId).sort()).toEqual(["broken-json", "legacy"]);
    expect(listed.every((task) => task.provider === ANET_ONE_AGENT_PROVIDER)).toBe(true);

    withRawDatabase((db) => {
      expect(
        db
          .prepare("SELECT 1 AS applied FROM tasks_schema_migration WHERE id = ?")
          .get(MIGRATION_ID),
      ).toEqual({ applied: 1 });
      const legacy = readRow(db, "legacy");
      expect(legacy.provider).toBe(ANET_ONE_AGENT_PROVIDER);
      expect(JSON.parse(legacy.meta_json)).toMatchObject({
        taskId: "legacy",
        provider: ANET_ONE_AGENT_PROVIDER,
      });
      expect(readRow(db, "broken-json")).toEqual({
        provider: ANET_ONE_AGENT_PROVIDER,
        meta_json: "{not json",
      });
      const thirdParty = readRow(db, "third-party");
      expect(thirdParty.provider).toBe("claude");
      expect(JSON.parse(thirdParty.meta_json)).toMatchObject({ provider: "claude" });
    });
  });

  it("迁移后由旧版本写入的旧标识行，仍按当前运行时列出", async () => {
    repo = new TaskIndexRepo();
    await repo.applyCliFacts({ meta: meta("current", 20), lastOutcome: "completed" });
    await repo.applyCliFacts({ meta: meta("written-by-4.3", 21), lastOutcome: "completed" });
    await repo.applyCliFacts({ meta: meta("deleted-by-4.3", 22), lastOutcome: "completed" });
    withRawDatabase((db) => {
      writeLegacyProvider(db, "written-by-4.3");
      writeLegacyProvider(db, "deleted-by-4.3");
      db.prepare("UPDATE tasks SET deleted = 1 WHERE task_id = 'deleted-by-4.3'").run();
    });

    const listed = await repo.listTaskMetas({
      workspacePath: WORKSPACE_PATH,
      provider: ANET_ONE_AGENT_PROVIDER,
    });
    expect(listed.map((task) => task.taskId)).toEqual(["written-by-4.3", "current"]);
    expect(listed.map((task) => task.provider)).toEqual([
      ANET_ONE_AGENT_PROVIDER,
      ANET_ONE_AGENT_PROVIDER,
    ]);

    const page = await repo.queryTaskList({
      kind: "all",
      workspaceScopes: [{ workspacePath: WORKSPACE_PATH }],
      sortBy: "updated",
      provider: ANET_ONE_AGENT_PROVIDER,
    });
    expect(page.items.map((task) => task.taskId)).toEqual(["written-by-4.3", "current"]);

    expect(
      await repo.listDeletedTaskIds({
        workspacePath: WORKSPACE_PATH,
        provider: ANET_ONE_AGENT_PROVIDER,
      }),
    ).toEqual(["deleted-by-4.3"]);

    const tree = (await repo.getProjectRepository()).readTree();
    const treeTasks = tree.tasks.filter((task) => task.workspacePath === WORKSPACE_PATH);
    expect(treeTasks.map((task) => task.taskId).sort()).toEqual(["current", "written-by-4.3"]);
    expect(treeTasks.every((task) => task.provider === ANET_ONE_AGENT_PROVIDER)).toBe(true);
  });
});
