import {
  ANET_ONE_VERSION,
  isEndpointConfigured,
  resolveRuntimeANetOneProductServices,
  type ANetOneEnv,
} from "@anet-one/shared";

declare const __ANET_ONE_REMOTE_CDN_RELEASE_ROOTS__: readonly string[] | undefined;

const TEST_REMOTE_CDN_RELEASE_ROOT = "http://intranet.example.invalid:12345/ssh-remote-assets";

export interface ResolveRemoteCdnOptions {
  env?: ANetOneEnv;
  overrideBaseUrl?: string;
  version?: string;
  /** 产品配置的发布根（remoteAssetReleaseRoots）；缺省时从运行环境读取 ANET_ONE_REMOTE_ASSET_RELEASE_ROOTS。 */
  productReleaseRoots?: readonly string[];
}

/**
 * SSH 远端运行时的下载根，按优先级：显式覆盖 → 构建期注入（CDN_DOMAIN/OSS_PATH_PREFIX）→ 产品配置
 * remoteAssetReleaseRoots。都没有时返回空列表：不下载，只使用本地 release 目录。
 */
export function resolveRemoteCdnBaseUrls(options: ResolveRemoteCdnOptions = {}): string[] {
  const overrideBaseUrl = options.overrideBaseUrl?.trim();
  if (overrideBaseUrl) {
    return [normalizeBaseUrl(overrideBaseUrl)];
  }

  const version = options.version ?? ANET_ONE_VERSION;

  if (options.env === "test") {
    return [`${TEST_REMOTE_CDN_RELEASE_ROOT}/${version}`];
  }

  const configuredReleaseRoots =
    typeof __ANET_ONE_REMOTE_CDN_RELEASE_ROOTS__ === "undefined"
      ? []
      : __ANET_ONE_REMOTE_CDN_RELEASE_ROOTS__;
  const releaseRoots =
    configuredReleaseRoots.length > 0
      ? configuredReleaseRoots
      : (options.productReleaseRoots ??
        resolveRuntimeANetOneProductServices(process.env).remoteAssetReleaseRoots);
  return releaseRoots
    .filter((releaseRoot) => isEndpointConfigured(releaseRoot))
    .map((releaseRoot) => `${normalizeBaseUrl(releaseRoot.trim())}/${version}`);
}

function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, "");
}
