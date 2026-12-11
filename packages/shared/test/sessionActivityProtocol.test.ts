import { describe, expect, it } from "vitest";
import {
  V4_METHODS,
  V4_NOTIFICATIONS,
  commandAckSchema,
  commandsQueryParamsSchema,
  hostCapabilitiesSchema,
  sessionActivitySchema,
} from "../src/anet-one-protocol-v4/index";

/* `v4/session/activity` 只带轮次起止与主轮生成进度；旧版本两端可能仍携带已移除的字段，读端忽略。 */

describe("v4/session/activity", () => {
  it("is the only session-level observation notification", () => {
    expect(V4_NOTIFICATIONS.sessionActivity).toBe("v4/session/activity");
    const names = Object.values(V4_NOTIFICATIONS).join(" ");
    expect(names).not.toMatch(/telemetry|ttft|metrics|admission|failure/iu);
    expect(Object.values(V4_METHODS)).not.toContain("v4/conversation/inputPrediction");
  });

  it("accepts turn boundaries and generation progress only", () => {
    expect(
      sessionActivitySchema.parse({ kind: "turn.started", sessionId: "s-1", occurredAt: 1 }),
    ).toEqual({ kind: "turn.started", sessionId: "s-1", occurredAt: 1 });
    expect(
      sessionActivitySchema.parse({
        kind: "generation",
        sessionId: "s-1",
        occurredAt: 2,
        requestId: "r-1",
        phase: "streaming",
        chars: 12,
      }),
    ).toMatchObject({ phase: "streaming", chars: 12 });
    expect(
      sessionActivitySchema.safeParse({
        kind: "generation",
        sessionId: "s-1",
        occurredAt: 2,
        requestId: "r-1",
        phase: "streaming",
        chars: -1,
      }).success,
    ).toBe(false);
    expect(
      sessionActivitySchema.safeParse({ kind: "tool.lifecycle", sessionId: "s-1", occurredAt: 3 })
        .success,
    ).toBe(false);
  });

  it("drops content an agent might attach to an activity", () => {
    const parsed = sessionActivitySchema.parse({
      kind: "turn.ended",
      sessionId: "s-1",
      occurredAt: 4,
      input: "private prompt",
    });
    expect(JSON.stringify(parsed)).not.toContain("private prompt");
  });
});

describe("fields from earlier versions", () => {
  it("ignores removed ack fields", () => {
    const ack = commandAckSchema.parse({
      commandId: "c-1",
      status: "accepted",
      revisionAtDecision: 3,
      memoryEnabled: true,
      ttftExcluded: true,
    });
    expect(ack).not.toHaveProperty("memoryEnabled");
    expect(ack).not.toHaveProperty("ttftExcluded");
  });

  it("accepts the clock flag from earlier clients and does not echo it", () => {
    expect(
      commandsQueryParamsSchema.parse({
        commands: [{ commandId: "c-1", sessionId: "s-1" }],
        clock: true,
      }),
    ).toMatchObject({ commands: [{ commandId: "c-1" }] });
  });

  it("ignores the removed host capability", () => {
    const parsed = hostCapabilitiesSchema.parse({
      nativeDialogs: false,
      localTerminal: false,
      binaryFrames: false,
      compression: "none",
      inputPrediction: true,
    });
    expect(parsed).not.toHaveProperty("inputPrediction");
  });
});
