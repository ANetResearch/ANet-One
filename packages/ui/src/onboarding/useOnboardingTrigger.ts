import { useEffect, useRef, useState } from "react";
import type { useOnboardingRecordService } from "@/hooks/useOnboardingRecordService.js";
import { logger } from "@/logger.js";

/**
 * 引导触发判定：本机没有引导结论时 needsOnboarding=true（null 表示异步判定中）。
 *
 * 兜底语义：超时、rejection、record 服务不可用一律保守判 false——失败只代表"结果未知"，
 * 不得据此打扰用户。真新用户在故障场景最坏晚一次启动再弹；真实结果到达后照常覆盖。
 * 3 秒放行预算与判定轮次分离：截止时刻在首个未决判定轮建立并跨轮共享（服务实例变化
 * 触发重跑只使用剩余预算），产生判定结果后预算结束，已有结果时后续轮次的超时兜底不再
 * 生效。
 *
 * 返回 [needsOnboarding, markOnboarded]：markOnboarded 在引导保存成功后把判定置 false
 * （记录已落盘，本次会话不再触发）。
 */
export function useOnboardingTrigger(options: {
  onboardingRecord: ReturnType<typeof useOnboardingRecordService>;
}): [boolean | null, () => void] {
  const { onboardingRecord } = options;
  const [needsOnboarding, setNeedsOnboarding] = useState<boolean | null>(null);
  // 状态镜像：超时回调读"是否已产生判定结果"，避免闭包捕获陈旧 state。
  const needsOnboardingRef = useRef<boolean | null>(null);
  needsOnboardingRef.current = needsOnboarding;
  // 放行预算（截止时刻）与判定轮次分离：服务实例变化触发重跑时只使用剩余预算，
  // 不重新授予主界面阻塞时间；产生判定结果后预算结束，已有结果时后续轮次的超时兜底
  // 不再生效——不得把已放行的主界面或进行中的引导翻掉。
  const releaseDeadlineRef = useRef<number | null>(null);
  useEffect(() => {
    let cancelled = false;
    // 服务不可用（旧测试 double / 未注册的 host）保守判不引导：老用户一定不弹，
    // 真新用户等装配修复后下次启动补弹或走设置页手动入口。
    if (!onboardingRecord) {
      setNeedsOnboarding(false);
      return;
    }
    // shouldOnboard 走 RPC，host 未带上 onboarding-record channel 时调用会挂起，
    // 判定期间渲染 null 会把疑似首跑用户的主界面拦成黑屏，因此保留 3 秒兜底放行。
    if (needsOnboardingRef.current === null) {
      releaseDeadlineRef.current ??= Date.now() + 3000;
    }
    const deadline = releaseDeadlineRef.current;
    const timeout =
      deadline === null
        ? null
        : setTimeout(
            () => {
              if (cancelled || needsOnboardingRef.current !== null) return;
              releaseDeadlineRef.current = null;
              logger.warn("[occupation-onboarding] shouldOnboard 超时，保守判定为不引导");
              setNeedsOnboarding(false);
            },
            Math.max(0, deadline - Date.now()),
          );
    onboardingRecord
      .shouldOnboard()
      .then(
        (result) => {
          if (!cancelled) {
            releaseDeadlineRef.current = null;
            setNeedsOnboarding(result);
          }
        },
        (cause) => {
          logger.warn("[occupation-onboarding] shouldOnboard 检查失败，保守判定为不引导", {
            error: String(cause),
          });
          if (!cancelled) {
            releaseDeadlineRef.current = null;
            setNeedsOnboarding(false);
          }
        },
      )
      .finally(() => {
        if (timeout !== null) clearTimeout(timeout);
      });
    return () => {
      cancelled = true;
      if (timeout !== null) clearTimeout(timeout);
    };
  }, [onboardingRecord]);
  return [
    needsOnboarding,
    () => {
      // 用户完成引导保存成功即产生判定结果，结束放行预算，防止残留轮次的兜底翻转。
      releaseDeadlineRef.current = null;
      setNeedsOnboarding(false);
    },
  ];
}
