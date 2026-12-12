// Byte-identity golden test for fixed guidance that the tool executor puts into tool results
// (declined plan or workflow approval, automation limit, invalid hook rewrite).
//
// The fixture was written once from the code before the migration (PROMPT_GOLDEN_UPDATE=1) and is
// never regenerated.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { AutomationCreateLimitError, CoreErrorType } from "@anet-one/contracts";
import {
  withAutomationCreateLimitTurnStop,
  withPlanExitDeniedTurnStop,
  withWorkflowRefineDeniedFollowUp,
} from "../src/tool/executor/turn-control.js";
import { validateHookUpdatedInput } from "../src/tool/executor/validation.js";
import { readToolEntry } from "../src/tool/handlers/read.js";
import type { ToolExecutionResult } from "../src/tool/types.js";

const FIXTURE_PATH = join(
  dirname(fileURLToPath(import.meta.url)),
  "fixtures",
  "prompt-registry",
  "tool-executor.json",
);

function deniedResult(reasonSource: string): ToolExecutionResult {
  return {
    success: false,
    error: {
      type: CoreErrorType.PermissionDenied,
      message: "Please split the plan into two phases.",
      reasonSource,
    },
  } as unknown as ToolExecutionResult;
}

export function collectToolExecutorOutputs(): Record<string, string> {
  const out: Record<string, string> = {};
  const failed = { success: false } as unknown as ToolExecutionResult;
  out["automation.limit"] = String(
    withAutomationCreateLimitTurnStop(failed, {
      error: new AutomationCreateLimitError("limit"),
      toolName: "CronCreate",
    }).modelContent,
  );
  out["planExit.denied"] = String(
    withPlanExitDeniedTurnStop(deniedResult("plan_approval_feedback"), {
      mode: "plan",
      toolName: "ExitPlanMode",
    }).modelContent,
  );
  out["workflowRefine.denied"] = String(
    withWorkflowRefineDeniedFollowUp(deniedResult("workflow_refine_feedback"), {
      toolName: "CreateWorkflow",
    }).modelContent,
  );
  out["hookRewrite.invalid"] =
    validateHookUpdatedInput({ file_path: 42 }, readToolEntry)?.message ?? "";
  return out;
}

describe("prompt registry golden: tool executor notices", () => {
  it("keeps fixed executor guidance byte-identical", () => {
    const actual = collectToolExecutorOutputs();
    if (process.env.PROMPT_GOLDEN_UPDATE === "1") {
      mkdirSync(dirname(FIXTURE_PATH), { recursive: true });
      writeFileSync(FIXTURE_PATH, `${JSON.stringify(actual, null, 2)}\n`);
    }
    expect(existsSync(FIXTURE_PATH)).toBe(true);
    const expected = JSON.parse(readFileSync(FIXTURE_PATH, "utf8")) as Record<string, string>;
    expect(actual).toEqual(expected);
  });
});
