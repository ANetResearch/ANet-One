import {
  ANET_ONE_AGENT_PROVIDER,
  ANET_ONE_AGENT_PROVIDER_LABEL,
  type ANetOneProvider,
} from "@anet-one/shared";

export const ANET_ONE_AGENT_PROVIDERS: ANetOneProvider[] = [ANET_ONE_AGENT_PROVIDER];

export const ANET_ONE_AGENT_PROVIDER_LABELS: Record<ANetOneProvider, string> = {
  [ANET_ONE_AGENT_PROVIDER]: ANET_ONE_AGENT_PROVIDER_LABEL,
};

export function supportsANetOneSessionFork(provider: ANetOneProvider): boolean {
  void provider;
  // 功能开关：fork 入口恢复对所有 ANet One provider 开放；实际可操作性仍由 task 状态、
  // assistant 目标和运行中保护 guard 控制，避免把 active/failed 分支暴露为可 fork。
  return true;
}

export function shouldHideANetOneSessionForkAction(provider: ANetOneProvider): boolean {
  return !supportsANetOneSessionFork(provider);
}
