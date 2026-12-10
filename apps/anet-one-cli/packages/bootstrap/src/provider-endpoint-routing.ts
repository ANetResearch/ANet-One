import type { ConfigResult } from "@anet-one/adapters/config";
import type { SharedANetOneCredentialStore } from "@anet-one/adapters/auth";
import { createProviderEndpointRoutingPort } from "@anet-one/adapters/model";
import type { Logger, LoggerFactory, ProviderEndpointRoutingPort } from "@anet-one/contracts";
import type { ModelProviderSourceTitle } from "./model-config.js";

type NetworkConfig = ConfigResult["config"]["network"];

/**
 * 模型请求地址的路由。本分发不改写请求地址（见 createProviderEndpointRoutingPort），
 * 进程内共用一个直通端口；选项保留原有形状，供调用方不加区分地传入。
 */
const passThroughPort = createProviderEndpointRoutingPort();

export interface ResolveProcessProviderEndpointRoutingPortOptions {
  credentialStore?: SharedANetOneCredentialStore;
  appVersion?: string;
  env?: NodeJS.ProcessEnv;
  logger: Logger;
  network: NetworkConfig;
  sourceTitle?: ModelProviderSourceTitle;
}

export interface CreateDefaultProviderEndpointRoutingPortOptions {
  appVersion?: string;
  env?: NodeJS.ProcessEnv;
  loggerFactory?: LoggerFactory;
  projectConfigPath?: string;
  skipUserConfig?: boolean;
  sourceTitle?: ModelProviderSourceTitle;
  userConfigPath?: string;
  workingDirectory: string;
}

export function resolveProcessProviderEndpointRoutingPort(
  _options: ResolveProcessProviderEndpointRoutingPortOptions,
): ProviderEndpointRoutingPort {
  return passThroughPort;
}

export function createDefaultProviderEndpointRoutingPort(
  _options: CreateDefaultProviderEndpointRoutingPortOptions,
): ProviderEndpointRoutingPort {
  return passThroughPort;
}
