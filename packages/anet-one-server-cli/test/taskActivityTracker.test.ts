import { describe, expect, it } from "vitest";
import { Emitter } from "@anet-one/rpc";
import type { ANetOneAgentRuntimeLifecycleEvent } from "@anet-one/services";
import type { SessionActivity } from "@anet-one/shared/anet-one-protocol-v4";
import { createTaskActivityTracker } from "../src/server-core/taskActivityTracker.js";

/* 运行中任务计数只看 `v4/session/activity` 的轮次起止。 */

function lifecycle(state: "available" | "unavailable"): ANetOneAgentRuntimeLifecycleEvent {
  return {
    workspacePath: "/workspace/a",
    workspaceKey: "/workspace/a",
    runtimeIdentity: { generation: 1, identity: "runtime-1", workspaceKey: "/workspace/a" },
    state,
  };
}

describe("task activity tracker", () => {
  it("counts sessions between turn start and turn end", () => {
    const runtime = new Emitter<ANetOneAgentRuntimeLifecycleEvent>();
    const activity = new Emitter<SessionActivity>();
    const tracker = createTaskActivityTracker({
      onAgentRuntimeLifecycle: runtime.event,
      onDynamicSessionActivity: () => activity.event,
    });
    const counts: number[] = [];
    tracker.onDidChangeRunningTaskCount((count) => counts.push(count));

    runtime.fire(lifecycle("available"));
    activity.fire({ kind: "turn.started", sessionId: "s-1", occurredAt: 1 });
    activity.fire({
      kind: "generation",
      sessionId: "s-2",
      occurredAt: 2,
      requestId: "r-1",
      phase: "started",
    });
    expect(tracker.readRunningTasks()).toEqual([
      { workspacePath: "/workspace/a", sessionId: "s-1" },
    ]);
    activity.fire({ kind: "turn.ended", sessionId: "s-1", occurredAt: 3 });
    expect(tracker.readRunningTasks()).toEqual([]);

    activity.fire({ kind: "turn.started", sessionId: "s-3", occurredAt: 4 });
    runtime.fire(lifecycle("unavailable"));
    expect(tracker.readRunningTasks()).toEqual([]);
    expect(counts).toEqual([1, 0, 1, 0]);
    tracker.dispose();
  });
});
