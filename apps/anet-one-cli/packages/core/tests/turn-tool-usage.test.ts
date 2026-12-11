import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ALL_RECORDS_OFF, setRecordState } from "@anet-one/shared";
import type { ToolExecutionResult, TraceContext, UsageStorePort } from "@anet-one/contracts";
import type { AgentRuntimeInternal } from "../src/runtime/internal.js";
import { recordToolUsageFromResult } from "../src/runtime/methods/turn-tool-usage.js";

describe("recordToolUsageFromResult", () => {
  // Records on this computer: the usage ledger is written only while "Usage records" is on.
  beforeEach(() => setRecordState({ usageRecords: true }));
  afterEach(() => setRecordState(ALL_RECORDS_OFF));

  it("records nothing while Usage records is off", async () => {
    setRecordState(ALL_RECORDS_OFF);
    const upsertToolUsage = vi.fn<UsageStorePort["upsertToolUsage"]>();
    const runtime = {
      registry: { get: () => undefined },
      sessionId: "session-tool-usage-off",
      sessionStore: { recordModelUsage: vi.fn(), upsertToolUsage, upsertTurnUsage: vi.fn() },
    } as unknown as AgentRuntimeInternal;
    await recordToolUsageFromResult(
      runtime,
      {
        completedAt: new Date(1),
        durationMs: 1,
        output: { stdout: "" },
        startedAt: new Date(0),
        success: true,
        toolCallId: "tool-call-off",
        toolName: "Bash",
      } as ToolExecutionResult,
      { traceId: "trace-off", turnId: "turn-off" } as TraceContext,
    );
    expect(upsertToolUsage).not.toHaveBeenCalled();
  });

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
