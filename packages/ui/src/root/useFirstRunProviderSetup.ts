import { useEffect, useRef, useState } from "react";
import type { ModelSelectionView } from "@anet-one/services";
import { resolveProviderAvailabilityState } from "@/lib/modelProviderAvailability.js";
import { logger } from "@/logger.js";
import { useOnboardingRecordService } from "@/hooks/useOnboardingRecordService.js";
import { useOnboardingTrigger } from "@/onboarding/useOnboardingTrigger.js";

/**
 * 首次启动的模型服务引导。
 *
 * ANet One 不需要登录。启动时 provider 状态就绪后，如果没有任何可用的模型服务，
 * 打开设置页的“模型服务”分区，让用户添加 OpenAI 或 Anthropic 兼容的服务地址与 API Key。
 * 只在启动检查时执行一次；之后的 provider 变化不再自动跳转。
 *
 * First screen (ia-spec 2.11): only the first run (the introduction is due) opens Settings >
 * Agents > Models after the choice; on later launches the New task screen shows the card "Add a
 * model service to start." instead (FirstScreenNotice), and nothing takes over the window.
 */
export function useFirstRunProviderSetup({
  enabled = true,
  startupStatePending,
  modelSelectionView,
  modelSelectionError,
  openProviderSettings,
}: {
  enabled?: boolean;
  /** provider 状态仍在同步（迁移或首次读取未完成）。 */
  startupStatePending: boolean;
  modelSelectionView: ModelSelectionView | null;
  modelSelectionError?: Error;
  openProviderSettings: () => void;
}) {
  const [startupCheckCompleted, setStartupCheckCompleted] = useState(!enabled);
  const startupCheckCompletedRef = useRef(false);
  const openProviderSettingsRef = useRef(openProviderSettings);
  openProviderSettingsRef.current = openProviderSettings;
  const providerAvailabilityHydrated = modelSelectionView !== null;
  const [noUsableProvider, setNoUsableProvider] = useState(false);
  const [needsOnboarding] = useOnboardingTrigger({
    onboardingRecord: useOnboardingRecordService(),
  });
  const providerSettingsOpenedRef = useRef(false);

  useEffect(() => {
    if (startupCheckCompletedRef.current) {
      return;
    }
    if (!enabled) {
      startupCheckCompletedRef.current = true;
      setStartupCheckCompleted(true);
      return;
    }

    if (modelSelectionError) {
      // 首次读取失败不能当作“没有 provider”，也不能让启动门禁一直停在加载页。
      logger.error("[Root] provider 可用性读取失败，跳过首次启动引导", modelSelectionError);
      startupCheckCompletedRef.current = true;
      setStartupCheckCompleted(true);
      return;
    }

    if (startupStatePending || !providerAvailabilityHydrated) {
      return;
    }

    startupCheckCompletedRef.current = true;
    const availability = resolveProviderAvailabilityState({ modelSelectionView });
    logger.info("[Root] 首次启动 provider 检查完成", {
      source: availability.source,
      providerCount: availability.providerCount,
      hasUsableProvider: availability.hasUsableProvider,
    });
    if (!availability.hasUsableProvider) {
      setNoUsableProvider(true);
    }
    setStartupCheckCompleted(true);
  }, [
    enabled,
    modelSelectionError,
    modelSelectionView,
    providerAvailabilityHydrated,
    startupStatePending,
  ]);

  useEffect(() => {
    if (!noUsableProvider || needsOnboarding === null || providerSettingsOpenedRef.current) return;
    providerSettingsOpenedRef.current = true;
    if (needsOnboarding) openProviderSettingsRef.current();
  }, [needsOnboarding, noUsableProvider]);

  return { startupCheckCompleted };
}
