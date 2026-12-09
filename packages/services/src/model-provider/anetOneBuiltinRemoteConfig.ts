import { downloadANetOneBuiltinRelease, type ANetOneBuiltinDownloadResult } from "@anet-one/provider-node";
import type { ApiClient, ANetOneJwtTokenResolver } from "@anet-one/shared";

export interface FetchANetOneBuiltinRemoteReleaseOptions {
  readonly apiClient: ApiClient;
  readonly endpointOrigin: string;
  readonly appVersion: string;
  readonly platform: string;
  readonly signal?: AbortSignal;
  readonly resolveAnetOneJwtToken?: ANetOneJwtTokenResolver;
  readonly reuseUrl?: string;
}

/** Services 仅注入既有网络装配；URL、预算与 Release 校验由 provider-node 唯一实现。 */
export async function fetchANetOneBuiltinRemoteRelease(
  options: FetchANetOneBuiltinRemoteReleaseOptions,
): Promise<ANetOneBuiltinDownloadResult> {
  return downloadANetOneBuiltinRelease({
    endpointOrigin: options.endpointOrigin,
    appVersion: options.appVersion,
    platform: options.platform,
    signal: options.signal,
    resolveAnetOneJwtToken: options.resolveAnetOneJwtToken,
    request: (url, init) => options.apiClient.request(url, init),
    ...(options.reuseUrl ? { reuseUrl: options.reuseUrl } : {}),
  });
}
