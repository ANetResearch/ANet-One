import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import { BUILTIN_MODEL_PROVIDER_IDS, isStartPlanModelProviderId } from "@anet-one/shared";
import type { SessionErrorInfo } from "@anet-one/shared/anet-one-protocol-v4";
import {
  resolveGlmQuotaBannerBusinessCode,
  resolveStartPlanConcurrentLimitBannerReason,
  resolveStartPlanConcurrentLimitBusinessCode,
  resolveStartPlanQuotaExhaustedBusinessCode,
} from "@/lib/providerBusinessError.js";
import {
  buildSessionQuotaBannerDismissKey,
  buildSessionQuotaBannerState,
  resolveQuotaBannerUpgradeProviderId,
} from "@/v4/sessionQuotaBannerState.js";
import { logger } from "@/logger.js";
import { sessionQuotaBannerDismissalStore } from "@/v4/sessionQuotaBannerDismissalStore.js";

function isGlmQuotaBannerProviderId(providerId: string | null): boolean {
  return (
    providerId === BUILTIN_MODEL_PROVIDER_IDS.zaiIndividualCodingPlan ||
    providerId === BUILTIN_MODEL_PROVIDER_IDS.zaiStartPlan ||
    providerId === BUILTIN_MODEL_PROVIDER_IDS.bigmodelIndividualCodingPlan ||
    providerId === BUILTIN_MODEL_PROVIDER_IDS.bigmodelStartPlan
  );
}

/**
 * V4 quota 业务状态：conversation snapshot 提供当前 provider/model/错误，横幅只由服务端
 * 业务错误驱动，不查询额度，也不把购买或额度状态写回 conversation。
 */
export function useV4SessionQuotaBanner(params: {
  sessionId: string | null;
  error: SessionErrorInfo | null;
  errorKey: string | null;
  providerId: string | null;
  modelId: string | null;
}) {
  const activeProviderId = params.providerId?.trim() || null;
  const modelId = params.modelId?.trim() || null;
  const isStartPlanProvider = Boolean(
    activeProviderId && isStartPlanModelProviderId(activeProviderId),
  );
  const quotaExhaustedCode = resolveStartPlanQuotaExhaustedBusinessCode(
    params.error?.code,
    params.error?.message,
  );
  const concurrentLimitCode = resolveStartPlanConcurrentLimitBusinessCode(
    params.error?.code,
    params.error?.message,
  );
  const providerLimitedCode = resolveGlmQuotaBannerBusinessCode(params.error?.code);
  const serverQuotaExhausted = quotaExhaustedCode === "1005" && isStartPlanProvider;
  const serverConcurrentLimited = Boolean(concurrentLimitCode) && isStartPlanProvider;
  const serverProviderLimited = Boolean(
    providerLimitedCode && isGlmQuotaBannerProviderId(activeProviderId),
  );
  const takesOverError = serverQuotaExhausted || serverConcurrentLimited || serverProviderLimited;

  const state = buildSessionQuotaBannerState({
    activeProviderId,
    modelId,
    serverQuotaExhausted,
    serverConcurrentLimited,
    ...(concurrentLimitCode ? { serverConcurrentLimitBusinessCode: concurrentLimitCode } : {}),
    ...(concurrentLimitCode
      ? {
          serverConcurrentLimitReason: resolveStartPlanConcurrentLimitBannerReason(
            params.error?.message,
          ),
        }
      : {}),
    ...(providerLimitedCode ? { serverProviderLimitedBusinessCode: providerLimitedCode } : {}),
    ...(serverProviderLimited
      ? { serverProviderLimitedMessage: params.error?.message ?? null }
      : {}),
  });

  const dismissKey = buildSessionQuotaBannerDismissKey(
    state,
    takesOverError ? params.errorKey : null,
  );
  useSyncExternalStore(
    sessionQuotaBannerDismissalStore.subscribe,
    sessionQuotaBannerDismissalStore.getSnapshot,
    sessionQuotaBannerDismissalStore.getSnapshot,
  );
  const dismissalOwner = params.sessionId ?? `draft:${activeProviderId ?? ""}`;
  const dismissed = Boolean(
    dismissalOwner &&
    dismissKey &&
    sessionQuotaBannerDismissalStore.isDismissed(dismissalOwner, dismissKey),
  );
  const restoredDismissalRef = useRef<string | null>(null);
  useEffect(() => {
    if (!dismissed || !params.sessionId || !dismissKey) return;
    const fingerprint = `${params.sessionId}\u0000${dismissKey}`;
    if (restoredDismissalRef.current === fingerprint) return;
    restoredDismissalRef.current = fingerprint;
    logger.debug("session quota banner dismissal restored", {
      dismissKey,
      sessionId: params.sessionId,
    });
  }, [dismissKey, dismissed, params.sessionId]);

  const dismiss = useCallback(() => {
    if (!dismissKey) return;
    sessionQuotaBannerDismissalStore.dismiss(dismissalOwner, dismissKey);
  }, [dismissKey, dismissalOwner]);

  return {
    state,
    dismissed,
    dismiss,
    takesOverError,
    upgradeProviderId: resolveQuotaBannerUpgradeProviderId(activeProviderId),
  } as const;
}
