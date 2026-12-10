import { z } from "zod";
import type { CommandAgentSource } from "./command-types.js";
import type { ANetOneProvider } from "./anet-one-task-types-core.js";

export const ANET_ONE_AGENT_PROVIDER = "glm" satisfies ANetOneProvider;
export const ANET_ONE_AGENT_PROVIDER_LABEL = "ANet One Agent";
export const ANET_ONE_COMMAND_AGENT_SOURCE = "anetOneAgent" satisfies CommandAgentSource;

/**
 * 解析持久化/relay 数据时的 provider 归一 schema：
 * 已移除的第三方 provider 历史值仅作为归一化输入保留，统一收敛为 ANET_ONE_AGENT_PROVIDER；
 * 其它非法值保持拒绝，与收窄前的校验边界一致。
 */
export const legacyANetOneProviderSchema = z
  .enum(["claude", "opencode", "gemini", "codex", "glm"])
  .transform((): typeof ANET_ONE_AGENT_PROVIDER => ANET_ONE_AGENT_PROVIDER);

export const ANET_ONE_ENABLED_AGENT_PROVIDERS = [
  ANET_ONE_AGENT_PROVIDER,
] as const satisfies readonly ANetOneProvider[];

export const ANET_ONE_COMMAND_AGENT_SOURCES = [
  ANET_ONE_COMMAND_AGENT_SOURCE,
] as const satisfies readonly CommandAgentSource[];

export function normalizeAgentProviderToANetOneAgent(
  _provider?: ANetOneProvider | null,
): ANetOneProvider {
  return ANET_ONE_AGENT_PROVIDER;
}

export function normalizeAgentProvidersToANetOneAgent(
  _providers?: ReadonlyArray<ANetOneProvider> | null,
): ANetOneProvider[] {
  return [...ANET_ONE_ENABLED_AGENT_PROVIDERS];
}

export function normalizeCommandAgentSourceToANetOneAgent(
  _agentSource?: CommandAgentSource | null,
): CommandAgentSource {
  return ANET_ONE_COMMAND_AGENT_SOURCE;
}

export function isANetOneAgentProvider(
  provider: ANetOneProvider | null | undefined,
): provider is typeof ANET_ONE_AGENT_PROVIDER {
  return provider === ANET_ONE_AGENT_PROVIDER;
}
