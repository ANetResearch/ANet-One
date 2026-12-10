import {
  ServiceChannels,
  type ClientConfigReadOptions,
  type ClientConfigSnapshot,
  type DynamicWorkflowClientConfig,
} from "@anet-one/shared";
import { createServiceDescriptor } from "../descriptors.js";

/** 窗口级公开配置读取。业务模块只消费自己的字段，不拥有第二份请求缓存。 */
export interface IClientConfigService {
  getSnapshot(options?: ClientConfigReadOptions): Promise<ClientConfigSnapshot>;
  /**
   * 动态工作流灰度快照：服务端 `configs.dynamicWorkflow.mode` 与本地覆盖、用户选择折叠后的生效值；
   * forceRefresh 绕过快照缓存。读取失败按需加载提供，不抛给调用方。
   */
  getDynamicWorkflowClientConfig(
    options?: ClientConfigReadOptions,
  ): Promise<DynamicWorkflowClientConfig>;
}

export const IClientConfigService = createServiceDescriptor<IClientConfigService>(
  ServiceChannels.ClientConfig,
);
