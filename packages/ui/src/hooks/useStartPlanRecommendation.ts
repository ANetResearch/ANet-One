import { useCallback } from "react";
import type { ModelSelectionView } from "@anet-one/provider";
import type { ModelSelection } from "@anet-one/shared";

/**
 * Start Plan 推荐以厂商计费监控提供的实时余额为前提；该监控已移除，余额始终未知。
 * 原逻辑在余额未知时跳过推荐，因此提交一律沿用原选择。
 */
export function useStartPlanRecommendation(
  _view: ModelSelectionView | null | undefined,
  _surface?: "subagent",
) {
  return useCallback(
    async (selection: ModelSelection): Promise<ModelSelection | null> => selection,
    [],
  );
}
