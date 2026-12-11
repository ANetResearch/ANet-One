// Host 侧实现入口，由 @anet-one/services/node 转出。
export {
  createANetComponentsHost,
  createANetComponentsService,
  type ANetComponentsHost,
  type ANetComponentsServiceOptions,
} from "./anetComponentsService.js";
export { ANET_ONE_COMPONENTS_BUNDLE_DIR_ENV } from "./layout.js";
export { quitLocalCoreOnAppQuit } from "./anetComponentsService.js";
