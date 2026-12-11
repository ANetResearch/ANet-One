import {
  SessionEventType,
  type ModelNetworkStatusPayload,
  type ModelStreamingPayload,
  type SessionEvent,
} from "@anet-one/contracts";
import {
  sessionActivitySchema,
  type SessionActivity,
  type SessionActivityGenerationPhase,
} from "@anet-one/shared/anet-one-protocol-v4";

/** 主轮请求的 querySource；标题生成、compact、子代理等旁路请求不产生 generation 活动。 */
const MAIN_TURN_QUERY_SOURCE = "main_turn";
/** 同一请求两条 streaming 活动之间的最短间隔；其间的字符数累加到下一条。 */
export const SESSION_ACTIVITY_STREAMING_INTERVAL_MS = 250;

interface MainRequest {
  requestId: string;
  /** 上一条 streaming 活动的 occurredAt；本次请求（或本次重试）还没有发过时为 undefined。 */
  lastStreamingAt?: number;
  /** 自上一条 streaming 活动以来累计、尚未发出的字符数。 */
  pendingChars: number;
}

function recordValue(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function optionalString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function nonNegative(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;
}

function occurredAt(event: SessionEvent): number {
  const value =
    event.timestamp instanceof Date ? event.timestamp.getTime() : Number(event.timestamp);
  return Number.isFinite(value) && value >= 0 ? value : 0;
}

/** 子代理镜像进父会话的流带父工具调用 id；它们不属于主轮生成。 */
function hasParentToolCall(payload: Record<string, unknown>): boolean {
  const meta = recordValue(payload._meta);
  const anetone = recordValue(meta.anetone);
  return Boolean(
    optionalString(payload.parentToolCallId) ??
    optionalString(payload.parentToolUseId) ??
    optionalString(meta.parentToolCallId) ??
    optionalString(meta.parentToolUseId) ??
    optionalString(anetone.parentToolCallId) ??
    optionalString(anetone.parentToolUseId),
  );
}

/**
 * 把权威会话事件投影成 `v4/session/activity`。只保留轮次起止，以及主轮模型请求的
 * 开始、流式字符数、重试、结束与服务商报告的输出 token 数。流式活动按请求节流：
 * 首个增量立即发出，之后每 250ms 最多一条，`chars` 为自上一条以来的字符数。
 */
export class SessionActivityNormalizer {
  /** 每个会话当前进行中的主轮请求（流式增量不带 requestId，按会话归属）。 */
  private readonly mainRequests = new Map<string, MainRequest>();

  normalize(sessionId: string, event: SessionEvent): SessionActivity | null {
    const at = occurredAt(event);
    switch (event.type) {
      case SessionEventType.TurnStarted:
        return sessionActivitySchema.parse({ kind: "turn.started", sessionId, occurredAt: at });
      case SessionEventType.TurnComplete:
      case SessionEventType.TurnError:
        this.mainRequests.delete(sessionId);
        return sessionActivitySchema.parse({ kind: "turn.ended", sessionId, occurredAt: at });
      case SessionEventType.ModelNetworkStatus:
        return this.normalizeModelStatus(sessionId, event.payload as ModelNetworkStatusPayload, at);
      case SessionEventType.ModelStreaming: {
        const payload = event.payload as ModelStreamingPayload;
        if (payload.kind !== "text_delta" && payload.kind !== "reasoning_delta") return null;
        if (hasParentToolCall(recordValue(event.payload))) return null;
        const request = this.mainRequests.get(sessionId);
        if (request === undefined || payload.delta.length === 0) return null;
        request.pendingChars += payload.delta.length;
        if (
          request.lastStreamingAt !== undefined &&
          at - request.lastStreamingAt < SESSION_ACTIVITY_STREAMING_INTERVAL_MS
        ) {
          return null;
        }
        const chars = request.pendingChars;
        request.pendingChars = 0;
        request.lastStreamingAt = at;
        return this.generation(sessionId, at, request.requestId, "streaming", { chars });
      }
      default:
        return null;
    }
  }

  clearSession(sessionId: string): void {
    this.mainRequests.delete(sessionId);
  }

  private normalizeModelStatus(
    sessionId: string,
    payload: ModelNetworkStatusPayload,
    at: number,
  ): SessionActivity | null {
    const requestId = String(payload.requestId);
    if (payload.type === "model_request_started") {
      if (payload.querySource !== MAIN_TURN_QUERY_SOURCE) return null;
      this.mainRequests.set(sessionId, { requestId, pendingChars: 0 });
      return this.generation(sessionId, at, requestId, "started", {
        providerId: String(payload.providerId),
        modelId: String(payload.modelId),
      });
    }
    const request = this.mainRequests.get(sessionId);
    if (request?.requestId !== requestId) return null;
    if (payload.type === "model_retry_scheduled") {
      // 重试从头流：未发出的字符作废，下一个增量立即发出。
      request.pendingChars = 0;
      delete request.lastStreamingAt;
      return this.generation(sessionId, at, requestId, "retry", {});
    }
    if (payload.type === "model_request_completed") {
      this.mainRequests.delete(sessionId);
      const outputTokens = nonNegative(recordValue(payload.usage).outputTokens);
      return this.generation(sessionId, at, requestId, "completed", {
        providerId: String(payload.providerId),
        modelId: String(payload.modelId),
        ...(outputTokens === undefined ? {} : { outputTokens }),
      });
    }
    if (payload.type === "model_request_failed") {
      this.mainRequests.delete(sessionId);
      return this.generation(sessionId, at, requestId, "failed", {});
    }
    return null;
  }

  private generation(
    sessionId: string,
    at: number,
    requestId: string,
    phase: SessionActivityGenerationPhase,
    fields: { providerId?: string; modelId?: string; chars?: number; outputTokens?: number },
  ): SessionActivity {
    return sessionActivitySchema.parse({
      kind: "generation",
      sessionId,
      occurredAt: at,
      requestId,
      phase,
      ...fields,
    });
  }
}
