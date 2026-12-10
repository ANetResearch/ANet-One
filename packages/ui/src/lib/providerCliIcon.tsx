import { ANET_ONE_AGENT_PROVIDER, type ANetOneProvider } from "@anet-one/shared";
import { ANetMark } from "@/components/ui/ANetMark.js";

export function renderProviderCliIcon(
  _provider: ANetOneProvider = ANET_ONE_AGENT_PROVIDER,
  className?: string,
) {
  // 仅剩内置 Agent 运行时，统一使用 ANet 标志。
  return <ANetMark className={className} />;
}
