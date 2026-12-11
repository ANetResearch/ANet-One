import { describe, expect, it } from "vitest";
import {
  SessionEventType,
  type EventId,
  type SessionEvent,
  type SessionEventType as SessionEventTypeUnion,
  type SessionId,
  type TraceId,
  type TurnId,
} from "@anet-one/contracts";
import {
  SESSION_ACTIVITY_STREAMING_INTERVAL_MS,
  SessionActivityNormalizer,
} from "../src/anet-one-protocol-v4/session-activity.js";

let seq = 0;
function event(type: SessionEventTypeUnion, payload: unknown, at: number): SessionEvent {
  seq += 1;
  return {
    id: `event-${seq}` as EventId,
    sessionId: "session-1" as SessionId,
    turnId: "turn-1" as TurnId,
    type,
    timestamp: new Date(at),
    traceId: "trace-1" as TraceId,
    sequenceNumber: seq,
    payload,
  };
}

function status(type: string, requestId: string, at: number, extra: Record<string, unknown> = {}) {
  return event(
    SessionEventType.ModelNetworkStatus,
    {
      type,
      requestId,
      querySource: "main_turn",
      providerId: "provider-a",
      modelId: "model-a",
      attempt: 1,
      maxAttempts: 3,
      ...extra,
    },
    at,
  );
}

function delta(text: string, at: number, kind = "text_delta") {
  return event(SessionEventType.ModelStreaming, { kind, delta: text, done: false }, at);
}

describe("SessionActivityNormalizer", () => {
  it("按请求节流 streaming 活动，未发出的字符累加到下一条", () => {
    const normalizer = new SessionActivityNormalizer();
    const out = [
      status("model_request_started", "req-1", 1_000),
      delta("ab", 1_100),
      delta("cde", 1_200),
      delta("fg", 1_100 + SESSION_ACTIVITY_STREAMING_INTERVAL_MS),
      delta("h", 1_400, "reasoning_delta"),
      status("model_request_completed", "req-1", 2_000, { usage: { outputTokens: 7 } }),
    ].map((value) => normalizer.normalize("session-1", value));

    expect(out).toEqual([
      expect.objectContaining({ kind: "generation", phase: "started", occurredAt: 1_000 }),
      expect.objectContaining({ phase: "streaming", chars: 2, occurredAt: 1_100 }),
      null,
      expect.objectContaining({ phase: "streaming", chars: 5, occurredAt: 1_350 }),
      null,
      expect.objectContaining({ phase: "completed", outputTokens: 7, occurredAt: 2_000 }),
    ]);
  });

  it("重试作废未发出的字符，下一条增量立即发出", () => {
    const normalizer = new SessionActivityNormalizer();
    normalizer.normalize("session-1", status("model_request_started", "req-1", 1_000));
    normalizer.normalize("session-1", delta("ab", 1_100));
    normalizer.normalize("session-1", delta("cd", 1_150));
    expect(
      normalizer.normalize("session-1", status("model_retry_scheduled", "req-1", 1_200)),
    ).toMatchObject({ phase: "retry", requestId: "req-1" });
    expect(normalizer.normalize("session-1", delta("e", 1_210))).toMatchObject({
      phase: "streaming",
      chars: 1,
    });
  });

  it("旁路请求、未知请求与工具输入不产生 generation 活动", () => {
    const normalizer = new SessionActivityNormalizer();
    expect(
      normalizer.normalize(
        "session-1",
        status("model_request_started", "req-title", 1_000, { querySource: "session_title" }),
      ),
    ).toBeNull();
    expect(normalizer.normalize("session-1", delta("title", 1_100))).toBeNull();
    normalizer.normalize("session-1", status("model_request_started", "req-1", 1_200));
    expect(normalizer.normalize("session-1", delta("{}", 1_300, "tool_input_delta"))).toBeNull();
    expect(
      normalizer.normalize("session-1", status("model_request_completed", "req-other", 1_400)),
    ).toBeNull();
    expect(
      normalizer.normalize("session-1", status("model_request_failed", "req-1", 1_500)),
    ).toMatchObject({ phase: "failed" });
    expect(normalizer.normalize("session-1", delta("late", 1_600))).toBeNull();
  });

  it("轮次起止只带会话与时间", () => {
    const normalizer = new SessionActivityNormalizer();
    expect(
      normalizer.normalize(
        "session-1",
        event(SessionEventType.TurnStarted, { inputId: "cmd-1", input: "正文" }, 1_000),
      ),
    ).toEqual({ kind: "turn.started", sessionId: "session-1", occurredAt: 1_000 });
    expect(
      normalizer.normalize(
        "session-1",
        event(SessionEventType.TurnError, { error: { message: "失败正文" } }, 2_000),
      ),
    ).toEqual({ kind: "turn.ended", sessionId: "session-1", occurredAt: 2_000 });
  });
});
