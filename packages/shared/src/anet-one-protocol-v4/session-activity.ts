import { z } from "zod";
import { timestampSchema } from "./core.js";

/**
 * `v4/session/activity`：Agent 进程内会话活动的最小通知，live-only，不进 topic 快照与回放。
 *
 * - `turn.started` / `turn.ended`：任一会话的轮次开始与结束（运行中任务清单据此计数）。
 * - `generation`：只针对主轮模型请求。`started` 在每次尝试开始时发出；`streaming` 带自上一条
 *   streaming 以来的正文与推理字符数（每个请求约 250ms 最多一条）；`completed` 带服务商报告的
 *   输出 token 数。扩展 API `models.onDidGenerate` 据此计算生成速率。
 *
 * 不带正文、提示词、工具输入或服务商地址。对象不设 strict：较新 Agent 增加的字段被旧 App 忽略。
 */
const activityBaseFields = {
  sessionId: z.string().min(1),
  occurredAt: timestampSchema,
} as const;

export const SESSION_ACTIVITY_GENERATION_PHASES = [
  "started",
  "streaming",
  "retry",
  "completed",
  "failed",
] as const;

export const sessionActivitySchema = z.discriminatedUnion("kind", [
  z.object({ ...activityBaseFields, kind: z.literal("turn.started") }),
  z.object({ ...activityBaseFields, kind: z.literal("turn.ended") }),
  z.object({
    ...activityBaseFields,
    kind: z.literal("generation"),
    requestId: z.string().min(1),
    phase: z.enum(SESSION_ACTIVITY_GENERATION_PHASES),
    providerId: z.string().optional(),
    modelId: z.string().optional(),
    chars: z.number().int().nonnegative().optional(),
    outputTokens: z.number().nonnegative().optional(),
  }),
]);
export type SessionActivity = z.infer<typeof sessionActivitySchema>;
export type SessionActivityGenerationPhase = (typeof SESSION_ACTIVITY_GENERATION_PHASES)[number];
