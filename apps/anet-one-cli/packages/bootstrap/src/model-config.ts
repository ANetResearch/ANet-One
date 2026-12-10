import type {
  AiSdkModelExecutionConfig,
  AiSdkNetworkConfig,
  EnvRecord,
} from "@anet-one/adapters/model";
import type { ProviderEndpointRoutingPort } from "@anet-one/contracts";
import { ANET_ONE_APP_VERSION_ENV, ANET_ONE_PRODUCT } from "@anet-one/shared";
import { normalizePrintableHeaderValue } from "./runtime-platform-headers.js";

export type ModelProviderSourceTitle = "cli" | "electron";

interface RuntimeExecutionConfigOptions {
  appVersion?: string;
  endpointRoutingPort?: ProviderEndpointRoutingPort;
  network?: AiSdkNetworkConfig;
  sourceTitle?: ModelProviderSourceTitle;
}

export function createRuntimeAiSdkModelExecutionConfig(
  env: EnvRecord = process.env,
  options: RuntimeExecutionConfigOptions = {},
): AiSdkModelExecutionConfig {
  const network = normalizeAiSdkNetworkConfig(options.network);
  return {
    defaultHeaders: buildCliANetOneSourceHeaders(env, options),
    env,
    ...(network ? { network } : {}),
    ...(options.endpointRoutingPort ? { endpointRoutingPort: options.endpointRoutingPort } : {}),
  };
}

function normalizeAiSdkNetworkConfig(
  network: AiSdkNetworkConfig | undefined,
): AiSdkNetworkConfig | undefined {
  if (!network?.caCertFile && !network?.httpProxy && !network?.noProxy) return undefined;
  return {
    ...(network.caCertFile ? { caCertFile: network.caCertFile } : {}),
    ...(network.httpProxy ? { httpProxy: network.httpProxy } : {}),
    ...(network.noProxy ? { noProxy: network.noProxy } : {}),
  };
}

/**
 * 模型请求的来源 Header：只有产品名与版本（User-Agent、X-Title）和产品主页（HTTP-Referer，
 * 部分模型聚合服务据此识别应用）。不发送设备、系统、语言、时区或发布渠道等信息。
 */
export function buildCliANetOneSourceHeaders(
  env: EnvRecord,
  options: Pick<RuntimeExecutionConfigOptions, "appVersion"> = {},
): Record<string, string> {
  const appVersion = resolveAppVersionForHeaders(env, options);
  return {
    "HTTP-Referer": ANET_ONE_PRODUCT.homepageUrl,
    "User-Agent": `ANetOne/${appVersion ?? "unknown"}`,
    "X-Title": ANET_ONE_PRODUCT.name,
  };
}

function resolveAppVersionForHeaders(
  env: EnvRecord,
  options: Pick<RuntimeExecutionConfigOptions, "appVersion">,
): string | undefined {
  return normalizePrintableHeaderValue(env[ANET_ONE_APP_VERSION_ENV] ?? options.appVersion);
}
