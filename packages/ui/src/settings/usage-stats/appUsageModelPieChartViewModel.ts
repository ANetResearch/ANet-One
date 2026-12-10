import type { AppUsageSnapshot } from "@anet-one/shared";

const MAX_APP_USAGE_MODEL_PIE_SLICES = 6;

interface UsageIntl {
  formatMessage: (descriptor: { id: string }) => string;
}

export interface AppUsageModelPieSlice {
  key: string;
  label: string;
  /** 灰阶级（0 = 最重）：按用量排序的位置，「其他模型」排在最后。 */
  tone: number;
  /** 「其他模型」合并项。 */
  other: boolean;
  totalTokens: number;
  share: number;
}

function resolvePieModelLabel(intl: UsageIntl, modelId: string | null): string {
  return modelId?.trim() || intl.formatMessage({ id: "settings.usage.unknownModel" });
}

export function buildAppUsageModelPieChartViewModel({
  intl,
  snapshot,
}: {
  intl: UsageIntl;
  snapshot: AppUsageSnapshot;
}) {
  const positiveModels = snapshot.models.filter((model) => model.totalTokens > 0);
  const totalModelTokens = positiveModels.reduce((sum, model) => sum + model.totalTokens, 0);
  const shouldMergeOther = positiveModels.length > MAX_APP_USAGE_MODEL_PIE_SLICES;
  const modelSliceLimit = shouldMergeOther
    ? MAX_APP_USAGE_MODEL_PIE_SLICES - 1
    : MAX_APP_USAGE_MODEL_PIE_SLICES;
  const modelSlices = positiveModels.slice(0, modelSliceLimit).map((model, index) => ({
    key: `model${index}`,
    label: resolvePieModelLabel(intl, model.modelId),
    tone: index,
    other: false,
    totalTokens: model.totalTokens,
    share: totalModelTokens > 0 ? model.totalTokens / totalModelTokens : 0,
  }));

  const otherModels = shouldMergeOther ? positiveModels.slice(modelSliceLimit) : [];
  const otherTotalTokens = otherModels.reduce((sum, model) => sum + model.totalTokens, 0);
  const otherSlice: AppUsageModelPieSlice[] =
    otherTotalTokens > 0
      ? [
          {
            key: `model${modelSliceLimit}`,
            label: intl.formatMessage({ id: "settings.usage.modelChart.other" }),
            tone: modelSliceLimit,
            other: true,
            totalTokens: otherTotalTokens,
            share: totalModelTokens > 0 ? otherTotalTokens / totalModelTokens : 0,
          },
        ]
      : [];
  const chartData: AppUsageModelPieSlice[] = [...modelSlices, ...otherSlice];

  return {
    chartData,
    totalModelTokens,
  };
}
