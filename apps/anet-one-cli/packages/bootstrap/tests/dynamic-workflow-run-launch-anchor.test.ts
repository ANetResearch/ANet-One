// dwf run 建 run 元数据的读回（run-launched 事件）。
import { describe, expect, it } from "vitest";
import { InMemoryJournalStore } from "@anet-one/dynamic-workflow";
import { readRunScriptPath } from "../src/app/dynamic-workflow-run-launch-anchor.js";
import { runScriptPathField } from "../src/app/dynamic-workflow-run-observation.js";

// 本特性之前发起的 run 要么整条 `run-launched` 都没有（锚点之前），要么有事件但没有这个键。
// 两种都必须让读面上的字段**整个不出现**，而不是出现一个值为 undefined 的键——`GetWorkflowRun`
// 的输出是「无则缺席」的投影，一个 undefined 值会让模型读到一个它无法 `Edit` 的路径。
describe("readRunScriptPath：从 journal 读回脚本文件", () => {
  const seedRun = (journal: InMemoryJournalStore, runId: string): void => {
    journal.createRun({
      runId,
      caps: { maxConcurrency: 1 },
      spentTokens: 0,
      status: "running",
    });
    journal.appendEvent(runId, { type: "run-started", runId, caps: { maxConcurrency: 1 } });
  };

  it("整条 run-launched 都没有（锚点之前的老 run）→ undefined", () => {
    const journal = new InMemoryJournalStore();
    seedRun(journal, "r-old");
    expect(readRunScriptPath(journal, "r-old")).toBeUndefined();
    // 未知 run 与「没有这条事件」对读面是同一件事。
    expect(readRunScriptPath(journal, "missing")).toBeUndefined();
  });

  it("有 run-launched 但没有这个键（本特性之前的 run）→ undefined", () => {
    const journal = new InMemoryJournalStore();
    seedRun(journal, "r-no-key");
    journal.appendEvent("r-no-key", { type: "run-launched", inputId: "launch-1" });
    expect(readRunScriptPath(journal, "r-no-key")).toBeUndefined();
  });

  it("有这个键 → 首条 run-launched 上的绝对路径，resume 再发 run-started 不影响它", () => {
    const journal = new InMemoryJournalStore();
    seedRun(journal, "r-path");
    journal.appendEvent("r-path", {
      type: "run-launched",
      inputId: "launch-2",
      scriptPath: "/repo/.anet-one/workflow-drafts/audit.dwf.ts",
    });
    journal.appendEvent("r-path", {
      type: "run-started",
      runId: "r-path",
      caps: { maxConcurrency: 1 },
    });
    expect(readRunScriptPath(journal, "r-path")).toBe("/repo/.anet-one/workflow-drafts/audit.dwf.ts");
  });

  // 冷读的另一半：读回 undefined 之后，两条读面上的字段必须**整个不出现**。
  it("runScriptPathField 把 undefined 变成空对象：键不出现，不是值为 undefined", () => {
    const absent = runScriptPathField(undefined);
    expect(absent).toEqual({});
    expect("scriptPath" in absent).toBe(false);
    expect(runScriptPathField("/repo/audit.dwf.ts")).toEqual({
      scriptPath: "/repo/audit.dwf.ts",
    });
  });
});
