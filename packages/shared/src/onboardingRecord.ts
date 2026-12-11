import { z } from "zod";

/**
 * 首次引导结论（~/.anet-one/v2/onboarding-record.json）。
 *
 * 设计约束：
 * - 独立本地 JSON，不混入 AppSettings；引导里选择的模式与偏好只写 settings；
 * - 只记录本机是否已结束首次引导，不含任何身份或作答内容；
 * - 版本 1、2 的旧文件由记录服务读取时折算为本结构并改写，见 onboardingRecordService。
 */
export const onboardingOutcomeSchema = z.enum(["completed", "dismissed", "existing_local_user"]);

export const onboardingRecordFileSchema = z.object({
  version: z.literal(3),
  outcome: onboardingOutcomeSchema,
  decidedAt: z.string().min(1),
});

export type OnboardingOutcome = z.infer<typeof onboardingOutcomeSchema>;
export type OnboardingRecordFile = z.infer<typeof onboardingRecordFileSchema>;
