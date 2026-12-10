import type { IANetLocalService } from "@anet-one/services";

/** 界面层经本合同取得 ANet Local 服务的数据类型，不直接依赖服务包。 */
export type {
  ANetLocalCallerUsage,
  ANetLocalCore,
  ANetLocalCorePage,
  ANetLocalGrant,
  ANetLocalGrantState,
  ANetLocalInference,
  ANetLocalInferenceChange,
  ANetLocalLimits,
  ANetLocalModel,
  ANetLocalNode,
  ANetLocalOffline,
  ANetLocalOutcome,
  ANetLocalProvider,
  ANetLocalRefusal,
  ANetLocalScope,
  ANetLocalServiceChange,
  ANetLocalServiceEntry,
  ANetLocalServiceUsage,
  ANetLocalSetupOutcome,
  ANetLocalSetupRequest,
  ANetLocalSetupStep,
  ANetLocalTryResult,
  ANetLocalUsageCounts,
} from "@anet-one/services";

/**
 * anet-services 模块合同：ANet 页的「服务」与「模型」分区（specs/anet-local-core-link.md）。
 * 分区由 useANetLocalSections 提供给 ANetPage 的 sections；页面状态由 useANetLocal 唯一持有，
 * 核心的数据不落盘，每次修改之后显示核心读回的值。
 */
export interface ANetLocalSectionProps {
  /** 本机 Host 的 ANet Local 服务（useANetLocalService 的返回值）。 */
  readonly service: IANetLocalService;
  /** 分区可见：页面可见、窗口可见且为当前分区。不可见时停止全部读取。 */
  readonly active: boolean;
  /**
   * 只读（手机远控）：显示核心的值，修改控件停用或隐藏，并用一句话说明修改须在电脑上进行。
   * Host 另行拒绝手机的修改；界面只是不提供无效操作。
   */
  readonly readOnly?: boolean;
}
