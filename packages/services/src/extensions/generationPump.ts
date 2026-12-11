import { Emitter, type Event } from "@anet-one/rpc";
import { ESTIMATED_TOKEN_CHAR_DIVISOR, calculateOutputTps } from "@anet-one/shared";
import {
  GENERATION_STREAMING_PUSH_INTERVAL_MS,
  type GenerationMetrics,
  type WorkspaceRef,
} from "@anet-one/shared/extension-host";
import type { SessionActivity } from "@anet-one/shared/anet-one-protocol-v4";
import type { IANetOneAgentService } from "#src/anet-one-agent/anetOneAgent.js";
import type { ServiceLogger } from "#src/logger/serviceLogger.js";
import {
  createWorkspaceSubscriptions,
  type WorkbenchState,
} from "#src/extensions/workbenchState.js";

// 生成速率（docs/plugins/extension-host.md §10）：Window Host 是唯一聚合点，数据来自 `v4/session/activity`
// 的主轮 generation 活动（Agent 只为主轮请求发出）。
// - 流式估算：streaming 字符数累计 ÷ 除数常量 ÷ 距本请求首个 streaming 的时间，每个请求最多每 500ms 推一次。
// - 准确值：completed 的服务商 output tokens ÷（完成时间 − 首个 streaming 时间）。
// - 没有扩展订阅时不聚合。

interface StreamState {
  requestId: string;
  workspace: WorkspaceRef;
  model: { providerId: string; modelId: string };
  /** 本次尝试开始的时间（Agent 记录的 occurredAt）。 */
  startedAt: number;
  /** 本请求首个 streaming 活动的时间（Agent 记录的 occurredAt）。 */
  firstChunkAt?: number;
  chars: number;
  /** 本地时钟：上一次推送的时间，用于每请求 500ms 节流。 */
  lastPushAt: number;
}

export interface GenerationPump {
  readonly onDidGenerate: Event<GenerationMetrics>;
  dispose(): void;
}

export function createGenerationPump(deps: {
  agent: Pick<IANetOneAgentService, "onDynamicSessionActivity">;
  workbench: WorkbenchState;
  logger: Pick<ServiceLogger, "debug" | "info">;
  now?: () => number;
}): GenerationPump {
  const now = deps.now ?? Date.now;
  /** streaming 活动不带模型身份：按会话记当前进行中的主轮请求（来自 started）。 */
  const streams = new Map<string, StreamState>();

  const handleActivity = (workspace: WorkspaceRef, activity: SessionActivity) => {
    if (activity.kind !== "generation") return;
    const { sessionId } = activity;
    if (activity.phase === "started") {
      streams.set(sessionId, {
        requestId: activity.requestId,
        workspace,
        model: { providerId: activity.providerId ?? "", modelId: activity.modelId ?? "" },
        startedAt: activity.occurredAt,
        chars: 0,
        lastPushAt: Number.NEGATIVE_INFINITY,
      });
      return;
    }
    const stream = streams.get(sessionId);
    if (stream?.requestId !== activity.requestId) return;
    if (activity.phase === "retry") {
      // 重试从头流：首个 chunk 时间与字符数作废。
      delete stream.firstChunkAt;
      stream.chars = 0;
      return;
    }
    if (activity.phase === "failed") {
      streams.delete(sessionId);
      return;
    }
    if (activity.phase === "completed") {
      streams.delete(sessionId);
      emitFinal(stream, activity);
      return;
    }
    stream.firstChunkAt ??= activity.occurredAt;
    stream.chars += activity.chars ?? 0;
    const elapsedMs = activity.occurredAt - stream.firstChunkAt;
    // 回放或批量到达的流可能同一时刻到达：没有经过时间就没有速率。
    if (elapsedMs <= 0) return;
    const pushedAt = now();
    if (pushedAt - stream.lastPushAt < GENERATION_STREAMING_PUSH_INTERVAL_MS) return;
    stream.lastPushAt = pushedAt;
    const outputTokensPerSecond = (stream.chars / ESTIMATED_TOKEN_CHAR_DIVISOR / elapsedMs) * 1000;
    emitter.fire({
      sessionId,
      workspace: stream.workspace,
      requestId: stream.requestId,
      model: stream.model,
      phase: "streaming",
      outputTokensPerSecond,
    });
    // 每请求每秒最多 2 次，和消息流同数量级：只记 debug。
    deps.logger.debug(
      undefined,
      `generation streaming sessionId=${sessionId} requestId=${stream.requestId} tps=${outputTokensPerSecond.toFixed(2)}`,
    );
  };

  const emitFinal = (
    stream: StreamState,
    activity: Extract<SessionActivity, { kind: "generation" }>,
  ) => {
    const firstChunkAt = stream.firstChunkAt;
    // 生成时长 = 完成时间 − 首个 streaming 时间；没有正文或推理输出时没有准确值。
    const generationMs =
      firstChunkAt !== undefined && activity.occurredAt > firstChunkAt
        ? activity.occurredAt - firstChunkAt
        : null;
    const outputTokensPerSecond = calculateOutputTps(activity.outputTokens, generationMs);
    if (outputTokensPerSecond === null) return;
    const timeToFirstTokenMs =
      firstChunkAt !== undefined && firstChunkAt >= stream.startedAt
        ? firstChunkAt - stream.startedAt
        : undefined;
    emitter.fire({
      sessionId: activity.sessionId,
      workspace: stream.workspace,
      requestId: activity.requestId,
      model: {
        providerId: activity.providerId ?? stream.model.providerId,
        modelId: activity.modelId ?? stream.model.modelId,
      },
      phase: "final",
      outputTokensPerSecond,
      ...(activity.outputTokens !== undefined ? { outputTokens: activity.outputTokens } : {}),
      ...(timeToFirstTokenMs !== undefined ? { timeToFirstTokenMs } : {}),
    });
    deps.logger.debug(
      undefined,
      `generation final sessionId=${activity.sessionId} requestId=${activity.requestId} tps=${outputTokensPerSecond.toFixed(2)}`,
    );
  };

  const activities = createWorkspaceSubscriptions(
    (workspace) => deps.agent.onDynamicSessionActivity(workspace),
    handleActivity,
    (workspaceKey) => deps.logger.info(undefined, `generation pump subscribed ${workspaceKey}`),
  );
  let active = false;
  const sync = () => {
    const workspaces = deps.workbench.workspaces();
    activities.sync(workspaces);
  };
  const emitter = new Emitter<GenerationMetrics>({
    // 没有扩展订阅 models.onDidGenerate 时不做聚合。
    onWillAddFirstListener: () => {
      active = true;
      sync();
      deps.logger.info(undefined, `generation pump started workspaces=${activities.size()}`);
    },
    onDidRemoveLastListener: () => {
      active = false;
      activities.disposeAll();
      streams.clear();
      deps.logger.info(undefined, "generation pump stopped");
    },
  });
  const reportSubscription = deps.workbench.onDidChangeReport(() => {
    if (active) sync();
  });

  return {
    onDidGenerate: emitter.event,
    dispose() {
      reportSubscription.dispose();
      activities.disposeAll();
      streams.clear();
      emitter.dispose();
    },
  };
}
