import type { IANetLocalService } from "@anet-one/services";

/** 界面层经本合同取得本机核心服务的数据类型，不直接依赖服务包。 */
export type {
  IANetLocalService,
  ANetLocalAttention,
  ANetLocalCallerUsage,
  ANetLocalCardSettings,
  ANetLocalCardSettingsChange,
  ANetLocalCardSettingsValues,
  ANetLocalChanges,
  ANetLocalCheckResult,
  ANetLocalCore,
  ANetLocalDetectedServer,
  ANetLocalDevice,
  ANetLocalDeviceChange,
  ANetLocalDevices,
  ANetLocalDiagnostics,
  ANetLocalEngineChange,
  ANetLocalEngines,
  ANetLocalGrant,
  ANetLocalGrantState,
  ANetLocalInference,
  ANetLocalInferenceChange,
  ANetLocalLimits,
  ANetLocalMemoryItem,
  ANetLocalMemoryMatch,
  ANetLocalModel,
  ANetLocalNode,
  ANetLocalNodeAction,
  ANetLocalOffline,
  ANetLocalOutcome,
  ANetLocalPairOffer,
  ANetLocalPairOfferItem,
  ANetLocalPermission,
  ANetLocalProviderChange,
  ANetLocalProviderId,
  ANetLocalProviders,
  ANetLocalRecording,
  ANetLocalRefusal,
  ANetLocalScope,
  ANetLocalServiceChange,
  ANetLocalServiceEntry,
  ANetLocalServiceUsage,
  ANetLocalSetupOutcome,
  ANetLocalSetupRequest,
  ANetLocalSetupStep,
  ANetLocalStorage,
  ANetLocalStorageChange,
  ANetLocalTryResult,
  ANetLocalUsageCounts,
  ANetLocalUsageReport,
} from "@anet-one/services";

/**
 * anet-services 模块合同：本机核心的分区（specs/anet-local-core-link.md）——服务、模型、数据、诊断
 * 在「设置 › ANet」；设备由 useANetLocalDevicesExtension 并入 ANet 页的「设备」。每个分区的状态由
 * useANetLocal 唯一持有，核心的数据不落盘，每次修改之后显示核心读回的值。服务商密钥只写不读：
 * 发送之后不留在界面状态中。
 */
export interface ANetLocalSectionProps {
  /** 本机 Host 的本机核心服务（useANetLocalService 的返回值）。 */
  readonly service: IANetLocalService;
  /** 分区可见：页面可见、窗口可见且为当前分区。不可见时停止全部读取。 */
  readonly active: boolean;
  /**
   * 只读（手机远控）：显示核心的值，修改控件停用或隐藏，并用一句话说明修改须在电脑上进行。
   * 密钥与配对在手机上不提供。Host 另行拒绝手机的修改；界面只是不提供无效操作。
   */
  readonly readOnly?: boolean;
}
