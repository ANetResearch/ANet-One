import { describe, expect, it, vi } from "vitest";
import type { ToolExecutionResult, TraceContext, UsageStorePort } from "@anet-one/contracts";
import type { AgentRuntimeInternal } from "../src/runtime/internal.js";
import { recordToolUsageFromResult } from "../src/runtime/methods/turn-tool-usage.js";

describe("recordToolUsageFromResult", () => {
  it("写入本地 Usage 的工具记录，写失败不阻断主链路", async () => {
    const upsertToolUsage = vi
      .fn<UsageStorePort["upsertToolUsage"]>()
      .mockRejectedValue(new Error("database locked"));
    const warn = vi.fn();
    const runtime = {
      logger: { warn },
      registry: { get: () => undefined },
      sessionId: "session-tool-usage",
      sessionStore: {
        recordModelUsage: vi.fn(),
        upsertToolUsage,
        upsertTurnUsage: vi.fn(),
      },
    } as unknown as AgentRuntimeInternal;
    const result = {
      completedAt: new Date("2026-07-27T00:00:00.100Z"),
      durationMs: 100,
      output: { stdout: "" },
      startedAt: new Date("2026-07-27T00:00:00.000Z"),
      success: true,
      toolCallId: "tool-call-usage",
      toolName: "Bash",
    } as ToolExecutionResult;
    const traceContext = {
      spanId: "span-tool-usage",
      traceId: "trace-tool-usage",
      turnId: "turn-tool-usage",
    } as TraceContext;

    await expect(
      recordToolUsageFromResult(runtime, result, traceContext),
    ).resolves.toBeUndefined();
    expect(upsertToolUsage).toHaveBeenCalledWith(
      expect.objectContaining({ toolCallID: "tool-call-usage", toolName: "Bash" }),
    );
    const [record] = upsertToolUsage.mock.calls[0]!;
    expect(record).not.toHaveProperty("exitCode");
    expect(record).not.toHaveProperty("traceID");
    expect(record).not.toHaveProperty("errorMessage");
    expect(warn).toHaveBeenCalledWith(
      "Usage tool fact write failed",
      expect.objectContaining({ toolCallId: "tool-call-usage" }),
    );
  });
});
