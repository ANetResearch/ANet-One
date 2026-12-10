import {
  buildRuntimeANetOneEndpointUrls,
  ANET_ONE_ENV,
  type RuntimeANetOneEndpointEnv,
} from "@anet-one/shared";

interface RendererImportMetaEnv {
  VITE_ANET_ONE_BASE_URL?: string;
  VITE_ANET_ONE_ENDPOINT_ORIGIN?: string;
}

function readRendererImportMetaEnv(): RendererImportMetaEnv {
  return ((import.meta as ImportMeta & { env?: RendererImportMetaEnv }).env ??
    {}) as RendererImportMetaEnv;
}

export function createRendererANetOneEndpointEnv(
  env: RendererImportMetaEnv = readRendererImportMetaEnv(),
): RuntimeANetOneEndpointEnv {
  return {
    ANET_ONE_ENV,
    // UI 侧的 anet-one-plan 占位 provider 以前只看 ANET_ONE_ENV，
    // 没有消费 Vite 注入的 base url，导致自定义测试域名时 renderer 和 host/service 可能不一致。
    ANET_ONE_BASE_URL: env.VITE_ANET_ONE_BASE_URL,
    ANET_ONE_ENDPOINT_ORIGIN: env.VITE_ANET_ONE_ENDPOINT_ORIGIN,
  };
}

export const RENDERER_ANET_ONE_ENDPOINT_URLS = buildRuntimeANetOneEndpointUrls(
  createRendererANetOneEndpointEnv(),
);
