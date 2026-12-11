import type { OnboardingOutcome, OnboardingRecordFile } from "@anet-one/shared";
import { ServiceChannels } from "@anet-one/shared";
import { createServiceDescriptor } from "../descriptors.js";

export interface IOnboardingRecordService {
  /** 记录本机已完成首次引导；引导中的模式与偏好由调用方写入 settings。 */
  completeOnboarding(): Promise<void>;
  /**
   * 触发判定：本机没有引导结论且没有已有任务时为 true。存在已有任务时记录
   * existing_local_user 并返回 false，老用户不会被当成新用户引导。
   */
  shouldOnboard(): Promise<boolean>;
  /** 用户关闭首次引导时持久化 dismissed；已完成时为空操作。 */
  dismissOnboarding(): Promise<void>;
  /** 删除记录文件（调试用）。 */
  clearRecords(): Promise<void>;
}

/** 工厂入参：老用户判定注入（正式装配查本地任务与会话库，测试用桩）。 */
export interface CreateOnboardingRecordServiceOptions {
  hasExistingLocalTask: () => Promise<boolean>;
}

export type OnboardingRecordServiceFactory = (
  options: CreateOnboardingRecordServiceOptions,
) => IOnboardingRecordService;

export const IOnboardingRecordService = createServiceDescriptor<IOnboardingRecordService>(
  ServiceChannels.OnboardingRecord,
);

export type { OnboardingOutcome, OnboardingRecordFile };
