import { z } from "zod";
import type { CommandAgentSource } from "./command-types.js";
import type { ANetOneProvider } from "./anet-one-task-types-core.js";
import {
  ANET_ONE_AGENT_RUNTIME_ID,
  ANET_ONE_AGENT_RUNTIME_ID_VALUES,
} from "./anet-one-agent-runtime-id.js";

export const ANET_ONE_AGENT_PROVIDER = ANET_ONE_AGENT_RUNTIME_ID satisfies ANetOneProvider;
export const ANET_ONE_AGENT_PROVIDER_LABEL = "ANet One Agent";
export const ANET_ONE_COMMAND_AGENT_SOURCE = "anetOneAgent" satisfies CommandAgentSource;

/**
 * 已移除的第三方 CLI provider 历史值。旧 task meta、bot 配置与 settings 中仍可能出现，只作为归一化输入。
 */
export const REMOVED_THIRD_PARTY_AGENT_PROVIDERS = [
  "claude",
  "opencode",
  "gemini",
  "codex",
] as const;

/**
 * 持久化/relay 数据中可能出现的全部 agent provider 取值：当前运行时 id、4.3.0 及更早写入的旧运行时 id、
 * 已移除的第三方 provider。解析时一律归一为 ANET_ONE_AGENT_PROVIDER。
 */
export const STORED_AGENT_PROVIDER_VALUES = [
  ...ANET_ONE_AGENT_RUNTIME_ID_VALUES,
  ...REMOVED_THIRD_PARTY_AGENT_PROVIDERS,
] as const;

/**
 * 解析持久化/relay 数据时的 provider 归一 schema：
 * 当前运行时 id、旧运行时 id 与已移除的第三方 provider 历史值统一收敛为 ANET_ONE_AGENT_PROVIDER；
 * 其它非法值保持拒绝，与收窄前的校验边界一致。
 */
export const legacyANetOneProviderSchema = z
  .enum(STORED_AGENT_PROVIDER_VALUES)
  .transform((): typeof ANET_ONE_AGENT_PROVIDER => ANET_ONE_AGENT_PROVIDER);

/**
 * 进程事件等只会携带运行时 id 的输入：接受当前与旧运行时 id（滚动升级期间仍在运行的旧 Host），
 * 输出当前 id。其它值保持拒绝。
 */
export const anetOneAgentProviderInputSchema = z
  .enum(ANET_ONE_AGENT_RUNTIME_ID_VALUES)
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
