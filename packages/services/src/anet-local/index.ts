// 浏览器安全的公共入口：合同、数据类型与手机只读包装。Renderer 与 Web 经 @anet-one/services 引到这里。
export {
  ANET_LOCAL_READ_METHODS,
  ANET_LOCAL_TRY_CAPABILITIES,
  IANetLocalService,
} from "./contract.js";
export type {
  ANetLocalCardSettingsChange,
  ANetLocalCheckResult,
  ANetLocalDeviceChange,
  ANetLocalEngineChange,
  ANetLocalInferenceChange,
  ANetLocalNodeAction,
  ANetLocalProviderChange,
  ANetLocalServiceChange,
  ANetLocalStorageChange,
  ANetLocalTryRequest,
} from "./contract.js";
export type * from "./types.js";
export { ANET_LOCAL_READ_ONLY, scopeANetLocalServiceForMobile } from "./readOnly.js";
