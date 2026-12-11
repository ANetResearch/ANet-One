import { describe, expect, it } from "vitest";
import { Emitter, type Event } from "@anet-one/rpc";
import type {
  GenerationMetrics,
  WorkbenchReport,
  WorkspaceRef,
} from "@anet-one/shared/extension-host";
import type { SessionActivity } from "@anet-one/shared/anet-one-protocol-v4";
import { createGenerationPump } from "../src/extensions/generationPump.js";
import type { WorkbenchState } from "../src/extensions/workbenchState.js";

/* 生成速率只来自 `v4/session/activity` 的主轮 generation 活动（docs/plugins/extension-host.md §10）。 */

const WORKSPACE: WorkspaceRef = { workspacePath: "/workspace/a" };

function harness() {
  const activity = new Emitter<SessionActivity>();
  const reports = new Emitter<WorkbenchReport>();
  let clock = 0;
  const subscribed: WorkspaceRef[] = [];
  const workbench = {
    workspaces: () => [WORKSPACE],
    onDidChangeReport: reports.event,
  } as unknown as WorkbenchState;
  const pump = createGenerationPump({
    agent: {
      onDynamicSessionActivity: (target): Event<SessionActivity> => {
        subscribed.push(target);
        return activity.event;
      },
    },
    workbench,
    logger: { debug: () => undefined, info: () => undefined },
    now: () => clock,
  });
  const metrics: GenerationMetrics[] = [];
  return {
    activity,
    metrics,
    pump,
    subscribed,
    advance: (ms: number) => {
      clock += ms;
    },
    listen: () => pump.onDidGenerate((value) => metrics.push(value)),
  };
}

function generation(
  phase: Extract<SessionActivity, { kind: "generation" }>["phase"],
  occurredAt: number,
  extra: Partial<Extract<SessionActivity, { kind: "generation" }>> = {},
): SessionActivity {
  return { kind: "generation", sessionId: "s-1", requestId: "r-1", phase, occurredAt, ...extra };
}

describe("generation pump", () => {
  it("does not subscribe until an extension listens", () => {
    const test = harness();
    expect(test.subscribed).toEqual([]);
    const listener = test.listen();
    expect(test.subscribed).toEqual([WORKSPACE]);
    listener.dispose();
    test.pump.dispose();
  });

  it("estimates streaming speed from characters and reports the provider count at the end", () => {
    const test = harness();
    test.listen();
    test.activity.fire(
      generation("started", 1_000, { providerId: "provider-a", modelId: "model-a" }),
    );
    test.activity.fire(generation("streaming", 1_500, { chars: 30 }));
    test.advance(1_000);
    test.activity.fire(generation("streaming", 2_500, { chars: 30 }));
    test.activity.fire(
      generation("completed", 3_500, {
        providerId: "provider-a",
        modelId: "model-a",
        outputTokens: 40,
      }),
    );

    expect(test.metrics).toEqual([
      {
        sessionId: "s-1",
        workspace: WORKSPACE,
        requestId: "r-1",
        model: { providerId: "provider-a", modelId: "model-a" },
        phase: "streaming",
        outputTokensPerSecond: 20,
      },
      {
        sessionId: "s-1",
        workspace: WORKSPACE,
        requestId: "r-1",
        model: { providerId: "provider-a", modelId: "model-a" },
        phase: "final",
        outputTokensPerSecond: 20,
        outputTokens: 40,
        timeToFirstTokenMs: 500,
      },
    ]);
    test.pump.dispose();
  });

  it("restarts the measurement on retry and emits nothing for a failed request", () => {
    const test = harness();
    test.listen();
    test.activity.fire(generation("started", 0, { providerId: "p", modelId: "m" }));
    test.activity.fire(generation("streaming", 100, { chars: 300 }));
    test.activity.fire(generation("retry", 200));
    test.activity.fire(generation("streaming", 1_000, { chars: 3 }));
    test.activity.fire(generation("completed", 2_000, { outputTokens: 10 }));
    expect(test.metrics.at(-1)).toMatchObject({
      phase: "final",
      outputTokensPerSecond: 10,
      timeToFirstTokenMs: 1_000,
    });

    test.metrics.length = 0;
    test.activity.fire({ ...generation("started", 3_000), requestId: "r-2" });
    test.activity.fire({ ...generation("failed", 4_000), requestId: "r-2" });
    test.activity.fire({ kind: "turn.ended", sessionId: "s-1", occurredAt: 4_100 });
    expect(test.metrics).toEqual([]);
    test.pump.dispose();
  });
});
