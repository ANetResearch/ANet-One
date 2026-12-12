// Byte-identity golden test for fixed guidance that tools put into their results (tool-search miss,
// TaskStop lookup failure).
//
// The fixture was written once from the code before the migration (PROMPT_GOLDEN_UPDATE=1) and is
// never regenerated.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { toolSearchToolEntry } from "../src/tool/handlers/tool-search.js";
import { taskStopToolEntry } from "../src/tool/handlers/task-stop.js";
import type { ToolExecutionContext } from "../src/tool/types.js";

const FIXTURE_PATH = join(
  dirname(fileURLToPath(import.meta.url)),
  "fixtures",
  "prompt-registry",
  "tool-results.json",
);

export async function collectToolResultOutputs(): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  const formatSearch = toolSearchToolEntry.formatModelContent!;
  out["toolSearch.noMatch"] = JSON.stringify(
    formatSearch({ query: "missing", matches: [], total_deferred_tools: 3 }),
  );
  out["toolSearch.noMatch.pending"] = JSON.stringify(
    formatSearch({
      query: "missing",
      matches: [],
      total_deferred_tools: 3,
      pending_mcp_servers: ["slack"],
      failed_mcp_servers: [{ name: "jira", error: "boom" }],
    }),
  );
  const stopped = await taskStopToolEntry.handler({ task_id: "bash-123" }, {
    toolCallId: "stop-call",
    traceId: "trace",
    abortSignal: new AbortController().signal,
    backgroundTaskControlPort: {
      stopBackgroundTask: async () => ({ ok: false, reason: "background_task_not_found" }),
    },
  } as unknown as ToolExecutionContext);
  out["taskStop.notFound"] = JSON.stringify(stopped);
  return out;
}

describe("prompt registry golden: tool results", () => {
  it("keeps fixed result guidance byte-identical", async () => {
    const actual = await collectToolResultOutputs();
    if (process.env.PROMPT_GOLDEN_UPDATE === "1") {
      mkdirSync(dirname(FIXTURE_PATH), { recursive: true });
      writeFileSync(FIXTURE_PATH, `${JSON.stringify(actual, null, 2)}\n`);
    }
    expect(existsSync(FIXTURE_PATH)).toBe(true);
    const expected = JSON.parse(readFileSync(FIXTURE_PATH, "utf8")) as Record<string, string>;
    expect(actual).toEqual(expected);
  });
});
